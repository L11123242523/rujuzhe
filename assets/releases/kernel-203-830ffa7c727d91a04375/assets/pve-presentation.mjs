import {tiles, anchors} from './rules-kernel/board-data.js';
import {linkCard, lyrLabels, requestText, rollText} from './pve-text.mjs';
import {cardBack, paintCard, prepareCard} from './match-assets.mjs';

function preferences() {
  const key = 'rj.duel.display.v1.' + (globalThis.RJGameAccess?.state?.()?.accountId ?? 'guest');
  let saved;
  try { saved = JSON.parse(localStorage.getItem(key)); }
  catch { saved = null; } // 禁用存储时仍能在本局调整。
  return {saved, write(speed, category) {
    try { localStorage.setItem(key, JSON.stringify({speed, category})); }
    catch { presentToast('浏览器未允许保存，设置只在本局生效'); }
  }};
}
const $ = id => document.getElementById(id);
const seatLabel = (seat, viewer) => seat === viewer ? '你' : '对手';
const declaration = (row, viewer) => row.issuerSeat ? ' · 发令者为' + seatLabel(row.issuerSeat, viewer)
  : row.councilSkill ? ' · ' + row.councilSkill : '';
const anchorMap = Object.fromEntries(anchors.map(anchor => [anchor.id, anchor]));
const labels = {prepare: '准备阶段', main1: '主要阶段 1', roll: '投掷阶段', main2: '主要阶段 2', end: '结束阶段'};
const rollSource = key => ({initiative:'小春 · 先机',c000059:'打起精神来！',c000067:'这不是逃跑！',c000096:'Twice',again:'Again 格'})[key] ?? '正常投掷';
const stageName = (phase,index) => (labels[phase] ?? '') + (index ? ' ' + index : '');
function stageTimeline(viewer) {
  const strip = document.createElement('button'), panel = document.createElement('div');
  strip.type = 'button'; strip.id = 'rollTimeline'; strip.title = '查看回合阶段与追加来源';
  panel.id = 'rollAgenda'; panel.popover = 'auto'; panel.setAttribute('aria-label', '本回合阶段');
  strip.popoverTargetElement = panel;
  $('phaseInfo').after(strip); document.body.append(panel);
  let signature;
  function paint(clock) {
    const {seat,phase,rollStage,rollQueue = [],rollHistory = []} = clock;
    const key = JSON.stringify([clock.status,seat,phase,clock.turn,rollHistory,rollQueue]);
    if (signature === key) return;
    signature = key;
    strip.hidden = clock.status !== 'playing';
    if (strip.hidden) { if(panel.matches(':popover-open')) panel.hidePopover(); return; }
    const exit = phase === 'end' ? 'prepare' : phase === 'main2' ? 'end' : phase === 'roll' ? clock.rollExit ?? 'main2' : 'main2';
    const list = [{exit:'main2'},...rollHistory,...rollQueue.filter(r=>r.seat===seat).map(r=>({...r,exit}))];
    const rows = [{key:'prepare',label:'准备'}, {key:'main1',label:'主1'}];
    const append = end => list.forEach((r,i) => {
      if(r.exit===end) rows.push({key:'roll',idx:i+1,label:list.length===1?'投掷':'投'+(i+1),source:r.source});
    });
    append('main2'); rows.push({key:'main2',label:'主2'}); append('end');
    rows.push({key:'end',label:'结束'}); append('prepare');
    const current = rows.findIndex(row=>row.key===phase && (!row.idx||row.idx===(rollStage?.index??1)));
    const chips=[], lines=[], compact=list.length>3;
    for (const [i,row] of rows.entries()) {
      const state = i===current?'now':i<current?'done':'later';
      const el = document.createElement('span');
      el.className = state+(row.source?' bonus':'');
      el.textContent = (i<current?'✓ ':i===current?'◆ ':'○ ') + stageName(row.key,row.idx) + (row.idx?' · '+rollSource(row.source):'');
      lines.push(el);
      if(compact && row.idx && i!==current && (phase==='roll'||row.idx!==1))continue;
      const chip = el.cloneNode();
      chip.textContent = compact && row.idx ? '投掷 '+(rollStage?.index??1)+'/'+list.length : row.label;
      if(i===current)chip.setAttribute('aria-current','step');
      chips.push(chip);
    }
    const next = rollQueue.filter(r=>r.seat!==seat);
    if(next.length){
      const other=document.createElement('span');
      other.textContent=(seat===viewer?'对手':'自己')+'下回合追加 '+next.length+' 次 · '+next.map(r=>rollSource(r.source)).join('、');
      lines.push(other);
    }
    strip.setAttribute('aria-label','查看阶段顺序，当前'+(lines[current]?.textContent??''));
    strip.replaceChildren(...chips);
    const close=document.createElement('button'); close.type='button'; close.textContent='收起';
    close.onclick=()=>panel.hidePopover();
    panel.replaceChildren(...lines,close);
  }
  return {paint,remove(){strip.remove();panel.remove();}};
}
const coords = position => position.kind === 'anchor' ? anchorMap[position.id] : tiles[position.id];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sources = {hand: '手牌', faceDown: '盖伏区', graveyard: '墓地', removed: '移出区', permanent: '场上', character: '角色', inUse: '效果处理区'};
const resourceLabels = {sync: '同步', shield: '护盾', gold: '金币', inspiration: '激励', level: '等级', fascination: '入迷'};

export function describePrompt(request, context, book, viewer = 'a') {
  if (!context) return requestText(request, book);
  if (context.timing === 'public-timing') {
    const {kind, from, to} = context.summary;
    const text = {'after-grave': '卡已送入墓地', 'after-exile': '卡已移出游戏',
      'after-hand': '卡已从牌组加入手牌', 'after-damage': '伤害已结算'};
    return (kind === 'phase-before' ? `${stageName(from,context.summary.fromIndex)}即将结束，${to==='prepare'?'即将换回合':'将进入'+stageName(to,context.summary.toIndex)}` : text[kind]) + '。要发动效果吗？';
  }
  const actor = context.seat ? seatLabel(context.seat, viewer) : '';
  const card = actor && linkCard(book, context)?.name;
  const source = card ? `${actor}发动了《${card}》${declaration(context,viewer)}。` : actor ? `${actor}触发了效果。` : '';
  if (context.timing === 'activation') {
    const actions = new Set(request.options?.flatMap(option => option.response ? [option.response.kind] : []));
    const special = [actions.has('damage') && '当前已确定对象的伤害', actions.has('walk') && '当前已确定移动者的位移'].filter(Boolean);
    return source + (special.length ? '可响应' + special.join('和') + '。' : '') + '要发动效果吗？';
  }
  if (context.timing === 'judgment') return `${source}${actor}掷出了 ${context.total} 点。判定结果尚未确定。要发动效果吗？`;
  const timing = {'damage-response': '这段伤害即将适用。', 'movement-response': '当前移动可响应。',
    'negative-response': '负面效果已适用。', 'cost-response': '即将处理送墓代价。'};
  return source + (timing[context.timing] ?? '当前效果可响应。') + '要发动效果吗？';
}

export function createPlayback(book, initial, wake = () => {}, from = 0, seedPanels = {}, viewer = 'a', history = [], inspect) {
  const prefs = preferences();
  let speed = [1,1.5,2].includes(prefs.saved?.speed) ? prefs.saved.speed : 1;
  const scaled = ms => ms / speed;
  const other = viewer === 'a' ? 'b' : 'a', slot = {[viewer]:'p1', [other]:'p2'};
  const localSeat = seat => seatLabel(seat, viewer);
  let positions = {p1: initial.sides[viewer].position, p2: initial.sides[other].position}, turnSeat = initial.clock.seat;
  let turn = initial.clock.turn, phase = initial.clock.phase;
  const stages=stageTimeline(viewer);
  let highlight = [], route = [], pick, timer, running = false, alive = true;
  let presented = from, frameId, animation, panels = seedPanels;
  let musicOn = __sfx.bgmOn(), lowHealth = false;
  const music = new Audio('assets/audio/bgm_low.mp3?v=1');
  const minimaps = ['minimapImage', 'minimapExpandMap'].map(id => $(id));
  const previousArt = minimaps.map(node => node.style.backgroundImage);
  music.loop = true;
  music.volume = __sfx.bgmVolume();
  const queue = [], chain = [], resolving = [], reverseShown = new Set();
  const key = event => `${event.chain}/${event.order}`;
  const chainNumber = event => event.realLink ? `C${event.order}` : '';
  const linkTitle = event => linkCard(book, event)?.name ?? (event.realLink ? '效果' : event.action ?? '处理步骤');
  function stepAction(event) {
    const current = resolving.at(-1);
    if (!current || current.realLink) return false;
    const action = event.type === 'phaseChanged' ? `进入${labels[event.phase]}` :
      {rollStarted: '投掷', judged: '最终骰点', movementStep: '移动', cardsDrawn: '抽牌',
        rhythmChanged: event.delta > 0 ? '回复音韵' : '扣除音韵'}[event.type];
    if (!action || action === current.action) return false;
    current.action = action;
    return true;
  }
  const central = document.createElement('div');
  let art = document.createElement('img'), artVersion = 0;
  const badge = document.createElement('strong'), cardTitle = document.createElement('span'), caption = document.createElement('span');
  const remaining = document.createElement('small');
  const currentLink = document.createElement('div');
  currentLink.className = 'pve-current-link'; currentLink.hidden = true;
  currentLink.setAttribute('role', 'status');
  central.className = 'pve-central-chain'; central.hidden = true;
  central.append(art, badge, cardTitle, caption, remaining);
  $('battleScreen').append(central);
  $('duelHeader').before(currentLink);
  function spotlight(event, stage, title) {
    if (!event?.realLink) return;
    const version = ++artVersion, empty = document.createElement('img');
    empty.hidden = true; art.replaceWith(empty); art = empty;
    const card = linkCard(book, event);
    badge.textContent = `C${event.order} · ${stage === 'commit' ? '入链' : '结算'}`;
    cardTitle.textContent = title; caption.textContent = '';
    remaining.textContent = stage === 'resolve' ? chain.filter(row => row.realLink && row.chain === event.chain && row.order < event.order)
      .map(row => 'C' + row.order).reverse().join(' · ') : '';
    central.dataset.link = key(event); central.dataset.stage = stage; central.hidden = false;
    return prepareCard(new Image(), card, true).then(image => {
      if (alive && version === artVersion) { art.replaceWith(image); art = image; }
    }, () => {});
  }
  function beginReverse(event) {
    if (reverseShown.has(event.chain)) return false;
    reverseShown.add(event.chain);
    updateChain();
    central.dataset.link = event.chain + '/0'; central.dataset.stage = 'reverse';
    badge.textContent = '连锁结算'; central.hidden = false;
    audio('chain');
    beat(event, central, [{opacity: .4}, {opacity: 1, offset: .25}, {opacity: 1}], 680, () => hideSpotlight());
    return true;
  }
  function hideSpotlight(event) {
    if (!event || central.dataset.link === key(event)) { artVersion++; central.hidden = true; }
  }
  let timeline = [];
  let pastTurn = [], turnLog = [];
  function syncMusic() {
    if (musicOn && lowHealth && music.paused && !reduced()) music.play().catch(error => {
      if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') console.error('本地背景音乐加载失败', error);
    });
    else if (!musicOn || !lowHealth) music.pause();
    putMusicLabel();
  }
  function putMusicLabel() { __sfx.refresh(); }
  putMusicLabel();
  function audio(name) { if (!reduced()) __sfx.play(name); }
  function sync(after, stepSeconds) {
    const closed = Object.values(panels).flatMap(panel => panel.closedTiles ?? []);
    Map3D.syncLocal({currentPlayer: slot[turnSeat], turn, positions, anchors: route?.some(row=>row.tile!==undefined)
      ? {...anchorMap,...Object.fromEntries(route.filter(row=>row.tile!==undefined).map(row=>[row.id,tiles[row.tile]]))} : anchorMap, instant: reduced(), highlight, route, pick, stepSeconds: stepSeconds && scaled(stepSeconds), closed}, after);
    const mapArt = `url("${Map3D.artUrl}")`;
    for (const node of minimaps) if (node.style.backgroundImage !== mapArt) node.style.backgroundImage = mapArt;
    for (const [side, position] of Object.entries(positions)) {
      const point = coords(position);
      const tag = side === 'p1' ? 'P1' : 'P2';
      for (const key of ['minimap', 'expand']) {
        const mark = $(key + tag + 'Marker');
        if (mark) {
          mark.style.left = `${point.x}%`; mark.style.top = `${point.y}%`;
          mark.title = position.kind === 'anchor' ? `站点 ${position.id}` : point.name;
        }
      }
      $(side + 'PosNum').textContent = position.id;
      $(side + 'PosName').textContent = position.kind === 'anchor' ? '交通站点' : point.name;
      $('expand' + tag + 'Pos').textContent = position.id;
    }
  }
  const records = [], logNode = $('battleLog'), searchBox = $('logSearch'), category = $('logTypeFilter');
  const totals = new Map([viewer, other].map(id => [id, {damage:0, plays:0, longest:0}]));
  const turns = new Map(), chains = new Map();
  const zones = {hand:'手牌', deck:'牌组', graveyard:'墓地', publicGraveyard:'公共墓地', removed:'移出区',
    inUse:'使用区', faceDown:'盖伏区', permanent:'场上', character:'角色区'};
  function tally(e) {
    const data = totals.get(e.seat);
    if (!data) return;
    if (e.type === 'cardMoved' && e.to === 'inUse') data.plays++;
    if (e.type === 'chainCommitted' && e.realLink) {
      let participants = chains.get(e.chain);
      if (!participants) chains.set(e.chain, participants = new Set());
      participants.add(e.seat);
      for (const seat of participants) totals.get(seat).longest = Math.max(totals.get(seat).longest, e.order);
    }
    if (e.type === 'damageResolved' && e.actual > 0 && e.target !== e.seat) {
      data.damage += e.actual;
      const row = turns.get(e.turn) ?? {turn:e.turn, damage:0};
      row.damage += e.actual; turns.set(e.turn, row);
    }
  }
  function review() {
    $('pveReview')?.remove();
    const block = document.createElement('div'); block.id = 'pveReview';
    const table = document.createElement('table');
    const add = (head, values) => {
      const row = table.insertRow();
      for (const text of values) {
        const cell = document.createElement(head ? 'th' : 'td');
        cell.textContent = text; row.append(cell);
      }
    };
    add(true, ['对局复盘','对敌伤害','用卡数','最长参与链']);
    for (const [seat, row] of totals) add(false, [localSeat(seat), row.damage, row.plays, row.longest ? 'C' + row.longest : '—']);
    const peak = [...turns.values()].sort((a,b) => b.damage - a.damage || a.turn - b.turn)[0];
    const summary = document.createElement('p');
    summary.textContent = peak ? '交锋最激烈 · 第 ' + peak.turn + ' 回合，双方共造成 ' + peak.damage + ' 点伤害' : '本局没有对敌伤害';
    block.append(table, summary); $('rbStats').after(block);
  }
  function stopped(e) {
    if (e.type === 'rollTargetLost') return '判定目标已失效';
    return ({'activation-negated':'发动无效','effect-negated':'效果无效',sealed:'效果被封印',
      left:'永续卡已离场，效果不处理',target:'目标已失效',zone:'来源已不在指定区域',
      invalid:'效果失效，处理条件不满足',cancel:'效果已停止'})[e.outcome] ?? '处理条件已不满足';
  }
  function damageText(e) {
    const end = localSeat(e.target) + '实扣 ' + e.actual;
    if (!Number.isFinite(e.base)) return '伤害结算 · ' + end;
    const parts = ['基础 ' + e.base];
    if (Number.isFinite(e.afterDefense)) parts.push('攻防后 ' + e.afterDefense);
    if (e.critical) parts.push('暴击');
    const diff = e.before - e.afterDefense;
    if (diff) parts.push('综合修正 ' + (diff > 0 ? '+' : '') + diff);
    if (e.reduction) parts.push('减伤 −' + e.reduction);
    if (!e.hit) parts.push(e.immune ? '免疫' : '已抵消');
    else {
      if (e.shieldIgnored) parts.push('穿盾 ' + e.shieldIgnored);
      if (e.blocked) parts.push('护盾抵扣 ' + e.blocked);
      if (e.shieldOnly) parts.push('仅扣护盾');
    }
    return '伤害结算 · ' + parts.join(' → ') + ' → ' + end;
  }
  const oldFilter = [searchBox.oninput, category.onchange];
  searchBox.value = '';
  category.value = [...category.options].some(o => o.value === prefs.saved?.category) ? prefs.saved.category : 'all';
  const latest = document.createElement('button');
  latest.type = 'button'; latest.className = 'pve-latest'; latest.hidden = true;
  logNode.before(latest);
  let unread = 0;
  const nearEnd = () => logNode.scrollHeight - logNode.scrollTop - logNode.clientHeight < 12;
  function readLatest() { unread = 0; latest.hidden = true; }
  function jump() { following = true; logNode.scrollTop = logNode.scrollHeight; readLatest(); }
  let following = true;
  const onScroll = () => {
    if (!logNode.clientHeight) return;
    following = nearEnd();
    if (following) readLatest();
  };
  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
    if (following && logNode.clientHeight) jump();
  });
  observer?.observe(logNode);
  logNode.addEventListener('scroll', onScroll);
  latest.onclick = jump;
  function matches(row) {
    const kind = category.value;
    return (kind === 'all' || kind === slot[row.seat] || kind === row.kind || kind === 'key' && row.kind !== 'other')
      && row.text.toLowerCase().includes(searchBox.value.trim().toLowerCase());
  }
  function append(row) {
    const line = document.createElement('div');
    line.className = 'log-entry';
    const card = linkCard(book, row);
    const title = card && '《' + card.name + '》', index = title ? row.text.indexOf(title) : -1;
    if (inspect && index >= 0) {
      const link = document.createElement('button'); link.type = 'button'; link.className = 'pve-log-card';
      link.textContent = title; link.onclick = () => inspect(card);
      line.append(row.text.slice(0,index), link, row.text.slice(index + title.length));
    } else line.textContent = row.text;
    logNode.append(line);
  }
  function filterLog() {
    logNode.replaceChildren();
    for (const row of records) if (matches(row)) append(row);
    jump();
  }
  searchBox.oninput = filterLog;
  category.onchange = () => { filterLog(); prefs.write(speed, category.value); };
  // 只消费本座公开事件。恢复时重建文字，不重播动画或提交答复。
  const missedLabels = {halloween:'琉璃（万圣祭）SP',toma:'现实间冬马 SP',
    'spring-draw':'椎名小春 · 位移抽牌','summer-draw':'琉璃（水着）· 抽牌与增伤'};
  const missedTitle = e => missedLabels[e.ability] ?? '选发效果';
  function showMissed(event) {
    const item=document.createElement('div');
    item.className='pve-missed'; item.setAttribute('role','status');
    item.textContent=missedTitle(event)+' · 错过发动时点';
    let area=$('pveMissedTimings');
    if(!area) {
      area=document.createElement('div'); area.id='pveMissedTimings';
      document.body.append(area);
    }
    area.append(item);
    setTimeout(()=>item.remove(),2500);
  }
  function record(event, restoring = false) {
    const {type, seat, target, field, delta} = event, name = localSeat(seat);
    tally(event);
    let kind = 'other', text;
    if (type === 'turnStarted') {
      pastTurn = turnLog; turnLog = [];
      kind = 'phase'; text = `第 ${event.turn} 回合 · ${name}`;
    } else if (type==='missedTiming') {
      kind='chain';
      text='[错过时点] '+missedTitle(event)+' · 条件满足后又发生了'+(event.cause??'其他处理')+'。'+(event.retained?'同一效果另有一次触发时点。':'');
      if (!restoring && !event.retained) showMissed(event);
    } else if (type==='kickGranted' || type==='kickReady') {
      kind='phase'; text=name+' · 临门一脚！'+(type==='kickGranted'?'本阶段增加一次投掷':'可以进行本阶段的额外投掷');
    } else if (type==='effectRecord' && event.kind==='kick-result') {
      text=name+' · 临门一脚！SP 随机基础伤害 '+event.base+' 点（判定伤害）';
    } else if (type === 'rollPhaseGranted') {
      kind = 'phase'; text = name+' · '+rollSource(event.source)+(event.source==='c000067'?'回收成功，':' · ')+(event.nextTurn?'下回合':'本回合')+'追加一个投掷阶段';
    } else if (type === 'phaseChanged') {
      kind = 'phase'; text = name+' · 进入'+stageName(event.phase,event.rollStage?.index)+(event.rollStage?' · '+rollSource(event.rollStage.source):'');
    } else if (type === 'chainCommitted' && event.realLink) {
      kind = 'chain'; text = `${chainNumber(event)} · ${name}发动《${linkTitle(event)}》` + (event.lyrSkill ? ' · ' + lyrLabels[event.lyrSkill] : declaration(event,viewer));
    } else if (['effectStopped','effectSkipped','effectSourceAbsent','rollTargetLost'].includes(type) && event.realLink) {
      kind = 'chain'; text = chainNumber(event) + ' · 《' + linkTitle(event) + '》' + stopped(event);
    } else if (type === 'orderReveal') {
      if(event.color)text=name+'发令 · 声明'+event.color+'属性';
      else if(event.choices)text=name+'选第 '+event.choices[0]+' 张，对方选第 '+event.choices[1]+' 张 · '+
        ['','完全相同，加入手卡并回复1音韵','属性相同，放回牌顶并回复2同步','完全不同，三张送墓并失去4同步'][event.branch];
      else text=name+'翻开牌顶 · '+event.cards.map(id=>book.get(id)?.name).join('、');
    } else if(type==='orderIssued'||type==='cardDestroyed'){
      text=name+' · 《'+book.get(event.definitionId)?.name+'》'+(type==='cardDestroyed'?'离手销毁':
        ({hand:'加入手卡',deck:'正面放置于牌顶',removed:'移出游戏'})[event.to]);
    } else if (type === 'cardMoved') {
      const card = linkCard(book, event);
      const dest = event.toSeat && event.toSeat !== seat ? localSeat(event.toSeat) + '的' : '';
      text = name + ' · ' + (card ? '《' + card.name + '》' : '卡牌') + ' ' + (zones[event.from] ?? '原区域') + ' → ' + dest + (event.bottom ? '牌组底部' : zones[event.to] ?? '其他区域');
    } else if (event.cost && ['rhythmChanged','duelResourceChanged'].includes(type)) {
      const unit = type === 'rhythmChanged' ? '音韵' : resourceLabels[field];
      if (!unit) return;
      kind = 'chain'; text = name + ' · 支付 ' + Math.abs(delta) + ' 点' + unit;
    } else if (['rollStarted','rollRedone','rollPointsChanged','judged'].includes(type)) {
      kind = 'judge'; text = `${name} · ${rollText(event.label, book)} · ${diceMessage(event)}`;
    } else if (type === 'lyrExchanged') text = name + ' · 自我之源 ' + event.lyrTypes.length + ' 层　' + event.lyrTypes.join('、');
    else if (type === 'lyrAwakened') text = name + ' · 里尔亚斯（本源）　攻击 +' + event.lyrAttack;
    else if (type === 'effectRecord' && event.kind === 'lyr-inspected') text = name + ' · 查看了对手 ' + event.count + ' 张手牌';
    else if (['cardsDrawn','publicObtained','searchRevealed'].includes(type)) text = drawMessage(event);
    else if (type === 'effectRecord' && event.kind === 'landing') text = `${name}到达 ${tiles[event.tileId].name}`;
    else if (type === 'effectRecord' && event.kind === 'damage-coin') {
      kind = 'judge'; text = name + ' · 《' + linkTitle(event) + '》硬币判定 · ' + coinResult(event);
    } else if (type === 'effectRecord' && event.kind === 'game-result') {
      kind = 'judge'; text = gameMessage(event, name);
    } else if (type === 'damageResolved') {
      kind = 'dmg'; text = (event.attached ? '附加伤害 · ' : '') + damageText(event);
    } else if (type === 'walkChanged' || type === 'movementInterrupted') {
      const card = linkCard(book, event);
      const source = card ? '《' + card.name + '》' : '移动响应';
      kind = 'chain';
      text = source + ' · ' + (type === 'movementInterrupted' ? '中断了' + name + '的移动'
        : name + '的移动距离 ' + event.before + ' → ' + event.distance + ' 格');
    } else if (type === 'walkSummary') {
      const reasons = {doubleMove:'能量饮料',moveFixed:'固定移动',moveDelta:'位移增减',moveDirection:'方向修正'};
      const tags = event.kinds.map(k => reasons[k]).filter(Boolean);
      if (event.cheer) tags.push('鼓舞');
      text = [name + '原定' + (event.steps > 0 ? '前进 ' : '后退 ') + Math.abs(event.steps) + ' 格',
        ...tags, '最终路线 ' + event.distance + ' 格'].join(' · ');
    } else if (type === 'roadblockUsed') {
      text = name + '受到路障阻挡，停在 ' + event.tile + ' 号格';
    } else if (type === 'movementAborted') {
      text = name + '的移动随对局任务中止';
    } else if (type === 'movementFinished' && Number.isInteger(event.distance)) {
      text = name + '实际移动 ' + event.distance + ' 格，到达 ' + event.tile + ' 号格';
    } else if (type === 'duelResourceChanged' && delta && ['sync','shield'].includes(field)) {
      kind = 'dmg'; text = `${name} · ${resourceLabels[field]} ${delta > 0 ? '+' : ''}${delta}`;
    } else return;
    const row = {turn:event.turn, definitionId:event.definitionId, lyrSkill:event.lyrSkill, seat:type === 'damageResolved' ? target : seat, kind, text};
    records.push(row); turnLog.push(text);
    if (!restoring && matches(row)) {
      const follow = logNode.clientHeight ? nearEnd() : following;
      following = follow;
      append(row);
      if (follow) jump();
      else {
        latest.textContent = '↓ 新增 ' + (++unread) + ' 条 · 回到最新';
        latest.hidden = false;
      }
    }
  }
  function clearDice() {
    $('diceAnimationArea').style.display = 'none';
    $('diceRolling').style.display = 'none';
    $('diceResult').textContent = '';
    $('diceMessage').textContent = '';
  }
  function diceMessage(event) {
    const label = {rollStarted: '投掷', rollRedone: '重掷', rollPointsChanged: '改点', judged: '最终骰点'}[event.type];
    const result = event.success === true ? ' · 成功' : event.success === false ? ' · 失败' : '';
    return `${label} ${event.total} 点${result}`;
  }
  function dice(event) {
    const final = event.type === 'judged', change = event.type === 'rollPointsChanged', message = diceMessage(event);
    const area = $('diceAnimationArea'); area.style.display = '';
    const spinning = !final && !change && !reduced(), roller = $('diceRolling');
    roller.textContent = '🎲'.repeat(event.dice.length);
    roller.style.display = spinning ? '' : 'none';
    $('diceResult').textContent = event.dice.map(die => die.point).join(' + ');
    $('diceMessage').textContent = `${rollText(event.label, book)} · ${message}`;
    if (final || change || event.type === 'rollRedone') note(message);
    if (final) audio('judge');
    beat(event, spinning ? roller : area, spinning ? [
      {transform: 'perspective(160px) translateY(-18px) rotate3d(1, 1, .4, 0deg)', easing: 'ease-out'},
      {transform: 'perspective(160px) rotate3d(1, 1, .4, 720deg)'}
    ] : [{opacity: .7}, {opacity: 1, offset: .18}, {opacity: 1}], spinning ? 540 : 320, clearDice);
  }
  function waitFrame(done) {
    frameId = requestAnimationFrame(() => { frameId = requestAnimationFrame(done); });
  }
  function hold(event) {
    running = true;
    let pending = true;
    return () => {
      if (!alive || !pending) return;
      pending = false;
      presented = event.cursor;
      running = false;
      run();
      wake();
    };
  }
  function beat(event, node, frames, duration, after = () => {}, ready) {
    const done = hold(event);
    const end = () => { if (alive) { after(); done(); } };
    if (reduced()) waitFrame(end);
    else {
      const start = () => {
        if (!alive) return;
        animation = node.animate(frames, scaled(duration));
        animation.onfinish = end;
      };
      if (ready) void ready.then(start); else start();
    }
    wake();
  }
  function drawMessage(event) {
    if (event.pool === 'event') return localSeat(event.seat) + ' · 事件卡加入手牌' +
      (event.definitionId ? '《' + book.get(event.definitionId).name + '》' : '');
    const search = event.type === 'searchRevealed', faceUp = event.type === 'publicObtained', count = event.count;
    const summary = search ? `检索获得《${linkCard(book, event)?.name ?? '卡牌'}》，已洗切牌组`
      : faceUp ? `抽取馈赠 · ${linkCard(book, event)?.name ?? '馈赠卡'}` : `抽了 ${count} 张牌`;
    return `${localSeat(event.seat)} · ${summary}`;
  }
  function draw(event) {
    const search = event.type === 'searchRevealed', faceUp = search || event.type === 'publicObtained';
    const count = faceUp ? 1 : event.count;
    note(drawMessage(event));
    if (event.pool === 'event' && !event.definitionId) return false;
    if (reduced() && !search) return false;
    const done = hold(event);
    const cards = Array.from({length: count}, (_, index) => {
      const id = faceUp ? event.definitionId : event.seat === viewer && event.cardIds?.[index]?.match(/c\d{6}$/)?.[0];
      const card = id && book.get(id), img = document.createElement('img');
      img.style.cssText = 'max-width:18vw;width:100px;margin:4px;border:2px solid #feca57;border-radius:8px';
      if (faceUp) { img.style.width = search ? '230px' : '184px'; img.style.maxWidth = '52vw'; }
      return prepareCard(img, card, search).catch(() => null);
    });
    audio('draw');
    const flight = faceUp ? undefined : new Promise(resolve => __drawFlyFromDeck(slot[event.seat], count, resolve));
    Promise.all([Promise.all(cards), flight]).then(([images]) => {
      if (!alive) return;
      const ready = images.filter(Boolean);
      if (!ready.length) { done(); return; }
      const show = __animOverlay();
      show.style.zIndex = 90;
      show.style.flexWrap = 'wrap'; show.style.alignContent = 'center';
      show.replaceChildren(...ready.map(img => {
        if (img.getAttribute('src') !== cardBack || img.alt === '牌背') return img;
        const fallback = document.createElement('figure'), name = document.createElement('figcaption');
        fallback.className = 'pve-draw-missing'; name.textContent = img.alt;
        fallback.append(img, name); return fallback;
      }));
      const end = () => { show.style.display = 'none'; done(); };
      if (search) {
        show.dataset.search = event.definitionId;
        timer = setTimeout(() => { delete show.dataset.search; end(); }, 1350);
      } else if (faceUp) {
        animation = ready[0].animate([{transform: 'perspective(500px) translateY(90px) rotateY(-85deg) scale(.65)', opacity: 0},
          {transform: 'none', opacity: 1, offset: .55}, {transform: 'none', opacity: 1}], scaled(850));
        animation.onfinish = end;
      } else waitFrame(() => { timer = setTimeout(end, scaled(360)); });
    });
    return true;
  }
  function updateChain() {
    const row = $('chainLinks'), stack = $('chainStackAnim'), current = resolving.at(-1);
    const playing = resolving.findLast(link => link.realLink), last = playing ?? chain.findLast(link => link.realLink);
    currentLink.hidden = !last;
    if (last) {
      const state = last.outcome ?? (playing ? '结算中' : reverseShown.has(last.chain) ? '等待结算' : '已入链');
      const text = `${chainNumber(last)} · ${linkTitle(last)}${declaration(last,viewer)} · ${state}`;
      if (currentLink.textContent !== text) currentLink.textContent = text;
    }
    const same = current && chain.filter(link => link.chain === current.chain);
    const shown = same?.length ? same : chain;
    row.replaceChildren(...shown.map(event => {
      const link = document.createElement('span');
      link.className = 'chain-link' + (event === current ? ' chain-resolving' : '');
      link.textContent = [chainNumber(event), linkTitle(event)+declaration(event,viewer)].filter(Boolean).join(' ');
      return link;
    }));
    $('chainBar').classList.toggle('show', !!chain.length);
    stack.classList.toggle('show', !!chain.length);
    stack.classList.toggle('csa-stack-resolving', !!current);
    stack.dataset.stage = current ? 'resolve' : 'commit';
    stack.dataset.current = current ? key(current) : '';
    stack.replaceChildren(...chain.map(link => {
      const node = document.createElement('div'), no = document.createElement('span'), label = document.createElement('span');
      const card = linkCard(book, link);
      node.className = `csa-node owner-${slot[link.seat]}`;
      node.dataset.link = key(link);
      node.classList.toggle('csa-resolving', link === current);
      node.classList.toggle('csa-lost', !!link.outcome);
      no.className = 'csa-no'; no.textContent = chainNumber(link);
      label.className = 'csa-txt'; label.textContent = [localSeat(link.seat), linkTitle(link)+declaration(link,viewer), sources[link.sourceZone]].filter(Boolean).join(' · ');
      if (link.realLink) node.append(no);
      if (card) {
        const img = paintCard(document.createElement('img'), card); img.className = 'csa-img';
        node.append(img);
      }
      node.append(label);
      return node;
    }));
    return stack;
  }
  function note(message, complete = false) {
    const current = resolving.at(-1);
    if (!current) return;
    if (central.dataset.link === key(current) && !central.hidden) {
      if (!complete) current.changes = [...(current.changes ?? []), message].slice(-3);
      caption.textContent = complete && current.changes?.length ? current.changes.join(' · ') : message;
    }
    timeline.push([chainNumber(current), message].filter(Boolean).join(' '));
    const body = $('resolveTimelineBody');
    body.replaceChildren(...timeline.map(text => {
      const row = document.createElement('div'); row.className = complete ? 'rt-line pve-link-result' : 'rt-line';
      row.textContent = text; return row;
    }));
    $('resolveTimeline').classList.add('show');
    body.scrollTop = body.scrollHeight;
  }
  function patchPanel(seat, change) {
    if (panels[seat]) panels = {...panels, [seat]: {...panels[seat], ...change}};
  }
  function chainStep(event) {
    const type = event.type;
    let link = chain.find(item => key(item) === key(event));
    const title = linkTitle(link ?? event);
    if (type === 'chainCommitted') {
      link = {...event}; chain.push(link);
      const stack = updateChain();
      let ready;
      if (link.realLink) {
        ready = spotlight(link, 'commit', title);
        audio('chain');
      }
      beat(event, link.realLink ? central : stack.children[chain.length - 1], [{opacity: .4}, {opacity: 1, offset: .24}, {opacity: 1}],
        link.realLink ? 440 : 180, () => { if (link.realLink) hideSpotlight(link); }, ready);
    } else if (type === 'effectStarted' && link) {
      resolving.push(link); updateChain();
      const ready = spotlight(link, 'resolve', title);
      note(`${title} · 开始处理`); link.changes = [];
      beat(event, link.realLink ? central : $('resolveTimelineBody'), [{opacity: .45}, {opacity: 1}], link.realLink ? 320 : 180, undefined, ready);
    } else if (type === 'effectCompleted' && event.continuing) {
      return false;
    } else if (['effectCompleted', 'chainLinkPresentedReady'].includes(type) && link) {
      note(link.outcome ?? `${title} · 处理完成`, true);
      beat(event, link.realLink ? central : $('resolveTimelineBody'), [{opacity: .8}, {opacity: 1}], 680, () => {
        if (link.realLink) hideSpotlight(link);
        chain.splice(chain.indexOf(link), 1);
        const index = resolving.lastIndexOf(link);
        if (index >= 0) resolving.splice(index, 1);
        const parent = resolving.findLast(row => row.realLink);
        if (parent) spotlight(parent, 'resolve', linkCard(book, parent)?.name ?? '效果');
        updateChain();
      });
    } else if (link) {
      link.outcome = stopped(event);
      updateChain();
    }
    return running;
  }
  const coinPanel = document.createElement('div');
  coinPanel.className = 'pve-damage-coin';
  coinPanel.setAttribute('role', 'status');
  coinPanel.hidden = true;
  $('battleScreen').append(coinPanel);
  function coinResult(event) {
    return event.face === 'heads' ? '正面 · ' + localSeat(event.target) + '受到基础 2 点判定伤害'
      : '背面 · 不造成伤害，伤害响应不适用';
  }
  function flipDamageCoin(event, name) {
    const heads = event.face === 'heads', face = document.createElement('b');
    const title = document.createElement('span'), outcome = document.createElement('strong');
    title.textContent = name + ' · ' + linkTitle(event) + ' · 硬币判定';
    outcome.textContent = coinResult(event);
    face.setAttribute('aria-hidden', 'true');
    for (const side of ['正','背']) {
      const stamp = document.createElement('i');
      stamp.textContent = side; face.append(stamp);
    }
    const tilt = heads ? 720 : 900;
    face.style.transform = 'rotateX(' + tilt + 'deg)';
    coinPanel.dataset.face = event.face;
    coinPanel.replaceChildren(title, face, outcome);
    coinPanel.hidden = false;
    const done = hold(event);
    const clear = () => { coinPanel.hidden = true; done(); };
    if (reduced()) {
      timer = setTimeout(clear, scaled(980));
    } else {
      outcome.animate([{opacity:0}, {opacity:0,offset:.43}, {opacity:1,offset:.55}, {opacity:1}], scaled(1480));
      animation = face.animate([
        {transform:'translateY(9px) rotateX(0deg) scale(.82)'},
        {transform:'translateY(-28px) rotateX(335deg) scale(1.14)',offset:.25},
        {transform:'translateY(3px) rotateX(' + tilt + 'deg)',offset:.48},
        {transform:face.style.transform,offset:.55}, {transform:face.style.transform}
      ], scaled(1480));
      animation.onfinish = clear;
    }
    wake();
  }
  function gameMessage(event, name) {
    const sides = {heads:'正面', tails:'反面'};
    return `GAME · ${name}猜${sides[event.guess]} · 结果${sides[event.face]}`
      + (event.kind === 'game-result' ? ` · 实际抽 ${event.count} 张` : '');
  }
  function run() {
    if (!alive || running) return;
    while (queue.length) {
      const event = queue.shift(), name = event.seat && localSeat(event.seat);
      record(event);
      if (stepAction(event)) updateChain();
      if (event.type === 'movementStep') {
        positions = {...positions, [slot[event.seat]]: event.position};
        note(`${name}移动到 ${coords(event.position).name ?? '交通站点'}`);
        sync(hold(event), event.walk ? .18 : undefined);
        return;
      } else if (event.type === 'duelFinished') {
        beat(event, $('duelHeader'), [{opacity: .85}, {opacity: 1}], 680);
        return;
      } else if (event.type === 'turnStarted') {
        turn = event.turn; phase = event.phase; turnSeat = event.seat; sync();
        const banner = document.createElement('div');
        banner.className = 'tb-inner' + (event.seat === other ? ' tb-enemy' : '');
        banner.textContent = `回合 ${event.turn} · ${name}的回合`;
        $('turnBanner').replaceChildren(banner);
        if (reduced()) banner.remove();
        else banner.animate([{opacity: 1, offset: 0.75}, {opacity: 0}], scaled(1950)).onfinish = () => banner.remove();
        clearDice();
        audio('turn');
      } else if (event.type === 'phaseChanged') {
        phase = event.phase;
        note('进入'+stageName(phase,event.rollStage?.index)+(event.rollStage?' · '+rollSource(event.rollStage.source):''));
      } else if (event.type === 'lyrAwakened') {
        note(name + ' · 切换形态　里尔亚斯（本源）');
        if (!reduced()) $(slot[event.seat] + 'Portrait')?.animate([
          {boxShadow:'0 0 0 0 #ffcb57', filter:'brightness(1)'},
          {boxShadow:'0 0 28px 8px #ffca51', filter:'brightness(1.6)', offset:0.4},
          {boxShadow:'0 0 42px 18px #ffca5100', filter:'brightness(1)'}
        ], {duration:scaled(780), easing:'ease-out'});
      } else if (event.type === 'panelChanged') {
        for (const [seat, data] of Object.entries(event.panels)) {
          const prior = panels[seat]?.buffs ?? [];
          for (const buff of data.buffs ?? []) if (!prior.some(row =>
            row.label === buff.label && row.value === buff.value && row.sourceId === buff.sourceId)) {
            note([localSeat(seat), buff.label, buff.value].filter(Boolean).join(' · '));
          }
          patchPanel(seat, data);
        }
        sync();
      } else if (event.type === 'duelResourceChanged') {
        patchPanel(event.seat, {[event.field]: event.value, ...(event.levelCost === undefined ? {} : {levelCost: event.levelCost})});
        if (event.delta) note(`${name} · ${resourceLabels[event.field]} ${event.delta > 0 ? '+' : ''}${event.delta}`);
      } else if (event.type === 'modifierAdded' && event.kind === 'useDiscount') {
        note(`${name} · 下次费用 -${event.value}`);
      } else if (event.type === 'rhythmChanged' || event.type === 'rhythmCapChanged') {
        const rhythm = panels[event.seat]?.rhythm;
        patchPanel(event.seat, {rhythm: {value: event.value, cap: event.cap ?? rhythm?.cap}});
        if (event.delta) note(`${name} · 音韵 ${event.delta > 0 ? '+' : ''}${event.delta}`);
        if (event.cap !== undefined) note(`${name} · 音韵上限 ${event.cap}`);
      } else if (['rollStarted', 'rollRedone', 'rollPointsChanged', 'judged'].includes(event.type)) {
        dice(event);
        return;
      } else if (event.type === 'cardsDrawn' || event.type === 'publicObtained' || event.type === 'searchRevealed') { if (draw(event)) return; }
      else if (event.type === 'effectRecord' && event.kind === 'landing') {
        if ($('pveLandingNotice')) $('pveLandingNotice').hidden = true;
      } else if (event.type === 'effectRecord' && event.kind === 'landing-offer') {
        const notice = landingNotice();
        const disabled = document.createElement('button');
        disabled.className = 'modal-btn'; disabled.disabled = true; disabled.textContent = '参加';
        notice.replaceChildren(`${{bus: '公交', subway: '地铁'}[event.activity] ?? event.activity} · 价格 ${event.price} · 余额 ${event.balance} `, disabled);
      } else if (event.type === 'effectRecord' && event.kind === 'damage-coin') {
        flipDamageCoin(event, name);
        return;
      } else if (event.type === 'effectRecord' && ['game-coin', 'game-result'].includes(event.kind)) {
        const notice = landingNotice();
        notice.classList.toggle('pve-coin-flip', event.kind === 'game-coin');
        notice.textContent = gameMessage(event, name);
        if (event.kind === 'game-coin' && !reduced()) {
          timer = setTimeout(hold(event), scaled(510));
          return;
        }
      }
      else if (event.type === 'damageResolved') {
        note(`${localSeat(event.target)} · ${event.hit ? '抵盾 ' + event.blocked + '／实扣 ' + event.actual : '伤害被抵消或免疫'}`);
        if (event.actual > 0 && !reduced()) { uiHit(slot[event.target]); audio('damage'); }
      }
      else if (event.type === 'chainBoundary') {
        hideSpotlight();
        reverseShown.clear();
        resolving.length = 0; chain.length = 0; timeline = []; updateChain();
        $('resolveTimeline').classList.remove('show');
      } else if (event.type === 'realChainStarted') {
        if (beginReverse(event)) return;
      } else if (event.chain !== undefined) {
        if (chainStep(event)) return;
      }
      presented = event.cursor;
    }
  }
  $('battleLog').replaceChildren();
  function landingNotice() {
    let notice = $('pveLandingNotice');
    if (!notice) {
      notice = document.createElement('div'); notice.id = 'pveLandingNotice'; notice.setAttribute('role', 'status');
      $('diceAnimationArea').after(notice);
    }
    notice.hidden = false;
    return notice;
  }
  function finish() {
    $('pveMissedTimings')?.remove();
    coinPanel.remove();
    alive = false; clearTimeout(timer); cancelAnimationFrame(frameId); animation?.cancel();
    clearDice();
    hideSpotlight();
    music.pause(); $('drawAnimOverlay')?.remove();
    $('turnBanner').replaceChildren();
    resolving.length = 0; chain.length = 0; updateChain(); $('resolveTimeline').classList.remove('show');
  }
  // 恢复已公开的连锁骨架，已播放的事件只用于还原画面。
  for (const event of history) {
    record(event, true);
    stepAction(event);
    if (event.type === 'chainBoundary') {
      chain.length = 0; resolving.length = 0; reverseShown.clear();
    } else if (event.type === 'realChainStarted') reverseShown.add(event.chain);
    else if (event.type === 'chainCommitted') chain.push({...event, changes:[]});
    else if (event.chain !== undefined) {
      const link = chain.find(row => key(row) === key(event));
      if (!link) continue;
      if (event.type === 'effectStarted') resolving.push(link);
      if (event.type === 'chainLinkPresentedReady' || event.type === 'effectCompleted' && !event.continuing) {
        chain.splice(chain.indexOf(link),1);
        const index = resolving.lastIndexOf(link);
        if (index >= 0) resolving.splice(index,1);
      }
    }
  }
  if (history.length) {
    filterLog();
    updateChain();
    const current = resolving.findLast(link => link.realLink);
    if (current) spotlight(current,'resolve',linkCard(book, current)?.name ?? '效果');
  }
  sync();
  if (!Map3D.isReady()) Map3D.init(); else Map3D.resize();
  return Object.freeze({
    push(events) { queue.push(...events); run(); },
    idle: () => alive && !running && !queue.length,
    painted: cursor => alive && cursor !== null && presented >= cursor,
    makeRoom: visible => central.classList.toggle('pve-central-room', visible),
    panel(seat) {
      const panel = panels[seat];
      const links = chain.filter(link => link.slotId && link.seat === seat);
      const extras = links.filter(link => !panel.slots.some(item => item.id === link.slotId));
      const slots = panel.slots.map(item => {
        const link = links.find(itemLink => item.id === itemLink.slotId);
        return item.zone === 'inUse' && link ? {...item, order: link.order, resolving: resolving.includes(link)} : item;
      });
      return {...panel, slots: [...slots, ...extras.map(link => ({id: link.slotId, definitionId: link.definitionId,
        zone: 'inUse', order: link.order, resolving: resolving.includes(link)}))]};
    },
    map(tiles, onTile, anchors = []) { highlight = tiles; pick = onTile; route = anchors; sync(); },
    speed: () => speed,
    setSpeed(value) {
      if ([1, 1.5, 2].includes(value)) { speed = value; prefs.write(speed, category.value); }
    },
    responseChain(ctx) {
      const last = chain.at(-1);
      if (!last?.realLink || ctx?.summary || !ctx?.seat || last.seat !== ctx.seat || resolving.includes(last)) return;
      if (ctx.definitionId && last.definitionId !== ctx.definitionId) return;
      const links = chain.filter(link => link.chain === last.chain && link.realLink && !resolving.includes(link)).reverse();
      return {seat: last.seat, order: last.order, sequence: links.map(chainNumber).join(' → ')};
    },
    toggleMusic() { musicOn = !musicOn; __sfx.bgmRemember(musicOn); syncMusic(); },
    musicVolume() {
      music.volume = music.volume >= 0.95 ? 0 : Math.min(1, music.volume + 0.1);
      __sfx.bgmSetVolume(music.volume);
      return Math.round(music.volume * 100);
    },
    clearLog() { records.length = 0; filterLog(); },
    copyLog() { return records.filter(matches).map(row => row.text).join('\n'); },
    previousTurn() {
      $('localPveReplay')?.remove();
      if (!pastTurn.length) { presentToast('还没有可回看的回合'); return; }
      const block = document.createElement('div'); block.id = 'localPveReplay';
      block.className = 'log-entry'; block.style.whiteSpace = 'pre-line';
      block.textContent = '回看上一回合\n' + pastTurn.join('\n');
      $('battleLog').append(block); block.scrollIntoView({block: 'nearest'});
    },
    status(clock, actor) {
      $('turnInfo').textContent = `回合 ${turn} · ${localSeat(turnSeat)}`;
      const index=clock.rollStage?.index??1, total=index+(clock.rollQueue??[]).filter(r=>r.seat===turnSeat).length;
      const number=phase==='roll' && total>1 ? ' '+index+'/'+total : '';
      $('phaseInfo').textContent = clock.status === 'opening' ? '开局选牌' : (labels[phase] ?? '')+number;
      if(clock.turn===turn && clock.phase===phase || clock.status!=='playing')stages.paint(clock);
      const nextLow = !clock.result && actor.sync * 2 <= actor.syncMax;
      if (lowHealth !== nextLow) { lowHealth = nextLow; syncMusic(); }
    },
    finish, review,
    dispose() {
      $('pveReview')?.remove();
      finish();
      stages.remove();
      observer?.disconnect(); logNode.removeEventListener('scroll', onScroll); latest.remove();
      [searchBox.oninput, category.onchange] = oldFilter;
      central.remove(); currentLink.remove();
      minimaps.forEach((node, index) => { node.style.backgroundImage = previousArt[index]; });
      $('pveLandingNotice')?.remove();
      Map3D.clearPreview(); Map3D.syncLocal(null);
    }
  });
}
