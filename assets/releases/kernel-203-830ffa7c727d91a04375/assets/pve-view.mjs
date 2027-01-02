import {tiles, edges} from './rules-kernel/board-data.js';
import {createPlayback, describePrompt} from './pve-presentation.mjs';
import {formCard, lyrLabels, responseSkills, activationCard, choicePreview, cardBlockText, choiceText, dieText, rejectionText, requestText} from './pve-text.mjs';
import {cardBack, paintCard, thumbnail} from './match-assets.mjs';

const $ = id => document.getElementById(id);
const put = (id, value) => { const el = $(id); if (el) el.textContent = value; };
const note = text => presentToast(text, 'warn');
const response = request => !request.purpose || request.purpose.endsWith('-response');
// 仅在本页面会话内生效。选发、即时适用、对象、费用等选择不接受 pass。
let askMode = 'all';
const canPass = r => r && !r.required && (!r.purpose || ['judgment-response', 'damage-response',
  'movement-response', 'negative-response', 'cost-response'].includes(r.purpose));
const sourceNames = {hand: '手牌', faceDown: '盖伏', permanent: '场上', graveyard: '墓地', removed: '移出区', character: '角色'};
const actionNames = {kanon:'学生会长的从容 · 送墓牌底并取得发令卡',rena:'让我…我来吧 · 移出墓地卡发动',core: '核心升级', recoverPermanent: '支付 6 同步 · 回收永续或盖卡', purge: '整肃', initiative: '先机', ...lyrLabels,
  edwardBreak: '破坏区域内的卡', graveTop: '憧憬的正义② · 正面置顶或置底', rioForce: '强制使用', rioSwap: '换队长', artisan: '发动 · 移出献祭',
  supplier: '发动 · 获得 3 点激励', huiReveal: '松山惠 SP · 公开手牌减费', tomaDeclare: '冬马宣告', lilyRecover: '莉莉回收', phoneBuy: '支付 500 金币购买次数',
  useCard: '确认使用', setCard: '盖放'};
const choiceLabels = {skip: '放弃', stay: '留站', yes: '确认参加', no: '放弃', heads: '正面', tails: '反面',
  a: '自己', b: '对手', top: '牌组顶', bottom: '牌组底'};
const upgradeLabels = {crit: '暴击率 +7%', regeneration: '自然回复音韵 +10%', attack: '攻击力 +1',
  defense: '防御值 +1', sync: '回复3点同步值', rhythm: '回复1点音韵值'};
const effectKinds = {stat: ['＋', '属性与增益'], debuff: ['↓', '负面'], pending: ['◈', '待触发'],
  progress: ['▥', '累计进度'], passive: ['◆', '被动'], sp: ['✦', 'SP']};
const resourceNames = {Sync: '同步', Fascination: '入迷', Cost: '音韵', GoldTop: '金币', ShieldTop: '护盾', MotivationTop: '激励'};

function button(label, click, style = '') {
  const node = document.createElement('button');
  node.type = 'button'; node.className = `modal-btn ${style}`;
  node.textContent = label; node.onclick = click;
  return node;
}

function showDetails(card, reason) {
  $('pveCardBlock')?.remove();
  showCardDetail(card, paintCard);
  if (card && reason) {
    const line = document.createElement('p');
    line.id = 'pveCardBlock'; line.setAttribute('role', 'status');
    line.textContent = reason; $('cardDetailMeta')?.before(line);
  }
}
const portraitUrl = card => card?.avatar_url || thumbnail(card) || cardBack;

function cardArt(card, original = false) {
  const img = document.createElement('img');
  if (original) { img.src = card.image_url; img.alt = card.name; }
  else paintCard(img, card);
  img.draggable = false;
  return img;
}

function cardNode(card, className, click, artOnly = false, original = false) {
  const node = document.createElement('div');
  node.className = className;
  if (click) {
    node.tabIndex = 0; node.onclick = click;
    node.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); click(event); } };
  }
  node.title = card?.name ?? '盖伏卡';
  if (card) node.append(cardArt(card, original));
  if (card && !artOnly) {
    const title = document.createElement('span'); title.className = 'hand-card-name'; title.textContent = card.name;
    node.append(title);
  }
  if (card) node.oncontextmenu = event => { event.preventDefault(); showDetails(card); };
  return node;
}

export function createView(port, book, _deck, submit, answer, wake, from = 0, viewer = 'a', history = []) {
  if (!history.length) askMode = 'all';
  const originals = [], initial = port.view();
  const otherSeat = viewer === 'a' ? 'b' : 'a';
  const hand = $('battleHand'), battle = $('battleScreen');
  for (const panel of ['p1', 'p2']) for (const [key, label] of Object.entries(resourceNames)) $(panel + key).dataset.resource = label;
  const dock = document.createElement('div');
  dock.className = 'pve-chain-dock';
  const effects = document.createElement('div');
  effects.className = 'pve-effect-rack';
  const tools = document.createElement('div'), detailPanel = document.createElement('aside');
  const heading = document.createElement('h3'), zones = document.createElement('div');
  tools.className = 'pve-detail-actions';
  detailPanel.className = 'pve-board-panel'; detailPanel.id = 'pveBoardPanel'; detailPanel.hidden = true;
  detailPanel.setAttribute('aria-labelledby', 'pveBoardPanelTitle'); heading.id = 'pveBoardPanelTitle';
  zones.className = 'pve-board-zones';
  const sections = [['效果', effects], ['双方牌区', zones], ['连锁记录', dock]];
  let section = null;
  function togglePanel(next) {
    section = section === next ? null : next;
    detailPanel.hidden = !section; heading.textContent = section ?? '';
    for (const [name, content] of sections) content.hidden = name !== section;
    for (const control of tools.children) control.setAttribute('aria-expanded', String(control.textContent === section));
  }
  for (const [name] of sections) {
    const control = button(name, () => togglePanel(name), 'pve-detail-action');
    control.setAttribute('aria-controls', detailPanel.id); control.setAttribute('aria-expanded', 'false');
    tools.append(control);
  }
  const closePanel = button('关闭', () => togglePanel(null), 'pve-detail-action');
  const top = document.createElement('header'); top.append(heading, closePanel);
  detailPanel.append(top, effects, zones, dock);
  $('duelHeader').querySelector('.duel-center').append(tools);
  battle.append(detailPanel);
  function moveTo(node, parent) {
    const position = document.createComment('原对局节点位置');
    node.before(position); parent.append(node);
    return () => position.replaceWith(node);
  }
  const publicHands = [viewer, otherSeat].map(seat => {
    const title = (seat === viewer ? '我方' : '对手') + '公开手牌';
    const control = button(title, () => zone(seat, 'revealedHand', title), 'pve-detail-action');
    control.hidden = true;
    const bottom = button('', () => showDetails(get(view.sides[seat].deckBottom)), 'pve-detail-action');
    bottom.hidden = true;
    zones.append(control, bottom);
    return () => {
      const bottomCard = get(view.sides[seat].deckBottom);
      bottom.hidden = !bottomCard;
      bottom.textContent = bottomCard ? (seat === viewer ? '我方' : '对手') + '公开牌底 · ' + bottomCard.name : '';
      const count = view.sides[seat].revealedHand?.length ?? 0;
      control.hidden = !count;
      control.textContent = title + '（' + count + ' 张）';
    };
  });
  const displaced = [moveTo(battle.querySelector('.opponent-area'), zones), moveTo(battle.querySelector('.center-area'), zones),
    moveTo($('diceAnimationArea'), battle), moveTo(battle.querySelector('.player-status-bar'), document.createDocumentFragment())];
  const emptyChain = document.createElement('p'); emptyChain.className = 'pve-chain-empty'; emptyChain.textContent = '当前没有连锁';
  dock.append(emptyChain);
  const mounts = ['chainBar', 'chainStackAnim', 'resolveTimeline', 'p1BuffBar', 'p2BuffBar'].map(id => {
    const node = $(id), parent = node.parentNode, next = node.nextSibling;
    if (!id.endsWith('BuffBar')) {
      dock.append(node);
      return () => parent.insertBefore(node, next);
    }
    const row = document.createElement('div'), name = document.createElement('strong'), detail = document.createElement('div');
    row.className = 'pve-effect-row'; name.textContent = id === 'p1BuffBar' ? '你的效果' : '对手效果';
    detail.className = 'pve-effect-detail'; detail.id = id + 'Detail'; detail.hidden = true;
    const old = [...node.childNodes], classes = node.className;
    row.append(name, node, detail); effects.append(row);
    return () => { node.replaceChildren(...old); node.className = classes; parent.insertBefore(node, next); };
  });
  const fx = createPlayback(book, initial, wake, from, port.panels(), viewer, history, showDetails);
  let cursor = from, current, selected = [], currentList, pending = new Set(), view = initial, actions = [];
  const idle = () => fx.idle() && port.events(cursor).cursor === cursor;
  const visibleRequest = () => fx.painted(port.barrier()) ? port.request() : null;
  const close = id => $(id).classList.remove('active');
  const open = id => $(id).classList.add('active');
  const bind = (node, click) => { if (node) { originals.push([node, node.onclick]); node.onclick = click; } };
  const bindContext = (id, handler) => {
    const node = $(id), original = node.oncontextmenu;
    restoreContext.push(() => { node.oncontextmenu = original; });
    node.oncontextmenu = event => { event.preventDefault(); handler(); };
  };
  const restoreContext = [];
  const bindId = (id, click) => bind($(id), click);
  const find = selector => document.querySelector(selector);
  const available = (kind, id) => actions.find(action => action.kind === kind && action.instanceId === id);
  const get = card => book.get(card?.definitionId);
  const ownSource = id => ['hand', 'faceDown', 'permanent', 'graveyard', 'inUse']
    .find(key => view.sides[viewer][key]?.some(card => card.id === id));
  const describeAction = action => actionNames[action.kind] ?? action.kind;
  const announce = message => presentToast(message, 'info');

  // 重连时当前询问可能已在上一连接提交过。恢复这一问只允许人工确认。
  let disposed = false, attempted = askMode !== 'all' && history.length ? port.request()?.id : undefined, waiting;
  const resumeId = history.length ? port.request()?.id : undefined;
  const askButton = $('chainAskBtn'), countButton = $('pendingAsks');
  const priorAsk = [askButton.textContent, askButton.title, countButton.textContent];
  const preferences = document.createElement('span');
  preferences.className = 'pve-preferences';
  function preference(label, items, value, apply) {
    const control = document.createElement('select');
    control.setAttribute('aria-label', label);
    for (const [id, text] of items) control.add(new Option(text, id));
    control.value = value;
    control.onchange = () => apply(control.value);
    preferences.append(control);
    return control;
  }
  const modePicker = preference('连锁询问', [['all','全部询问'],['smart','智能询问'],['pass','自动放弃']], askMode, setAsk);
  modePicker.title = '智能询问只跳过自己的普通自连锁。自动放弃只适用于可选响应。';
  preference('动画倍速', [1,1.5,2].map(n => [n,'演出 ' + n + '×']), fx.speed(), n => {
    fx.setSpeed(Number(n)); announce('对局动画 ' + n + ' 倍速');
  });
  askButton.after(preferences);
  function updateAsk() {
    modePicker.value = askMode;
    askButton.textContent = '🔗 连锁询问：' + ({all:'开', smart:'智能', pass:'关'})[askMode];
    askButton.title = '关闭后自动放弃可选响应，触发和适用等选择照常询问。刷新页面后恢复开启。';
    askButton.setAttribute('aria-pressed', String(askMode !== 'pass'));
    countButton.textContent = '⏳ 待处理 ' + (current && waiting !== current.id ? 1 : 0);
  }
  async function sendChoice(payload, automatic = false) {
    const request = visibleRequest(), id = request?.id;
    if (disposed || !id || id !== current?.id || pending.has(id) || id === waiting) return;
    pending.add(id);
    if (automatic) {
      attempted = waiting = id; close('timingModal'); updateAsk();
      announce(askMode === 'smart' ? '智能询问已跳过普通自连锁' : '询问已关闭，已放弃本次可选响应');
    }
    try {
      const result = await answer({requestId:id, ...payload});
      if (disposed || current?.id !== id || port.request()?.id !== id) return;
      if (result.kind === 'rejected') throw Error(rejectionText(result.reason));
      // 联机 sent 只表示交给房间。保留本座手动入口，以便房主拒绝时能继续回答。
      if (automatic && result.kind === 'sent') {
        waiting = undefined; updateAsk();
      }
    } catch (error) {
      if (disposed || current?.id !== id || port.request()?.id !== id) return;
      if (automatic) {
        waiting = undefined; askMode = 'all'; updateAsk(); open('timingModal');
      }
      note(error.message);
    } finally { pending.delete(id); }
  }
  function passIfNeeded() {
    if (!canPass(current) || current.id === attempted) return;
    const ctx = port.context();
    // 绑定某一链环的移动、伤害响应也走发动询问，不能当普通自连锁跳过。
    const ownLink = !current.purpose && ctx?.timing === 'activation' && fx.responseChain(ctx)?.seat === viewer
      && !current.options.some(option => ['walk', 'damage'].includes(option.response?.kind));
    if (askMode === 'pass' || askMode === 'smart' && current.id !== resumeId && ownLink) void sendChoice({kind:'pass'}, true);
  }
  function list(title, cards, activate, ordered = false) {
    put('cardListTitle', `${title}（${cards.length} 张）`);
    const content = $('cardListContent');
    content.replaceChildren();
    const grid = document.createElement('div');
    grid.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px';
    for (const [index, item] of cards.entries()) {
      const card = get(item), node = cardNode(card, 'card-list-item', () => showDetails(card));
      node.style.cssText = 'width:130px;padding:8px;cursor:pointer';
      node.querySelector('img')?.setAttribute('style', 'width:100%;display:block');
      if (!card) node.textContent = '未公开';
      if (ordered) {
        const order = document.createElement('span'); order.className = 'pve-deck-order';
        order.textContent = index === 0 ? '1 · 牌顶' : String(index + 1);
        node.dataset.deckOrder = String(index + 1); node.prepend(order);
      }
      const action = activate && !port.request() && available('useCard', item.id);
      if (action) {
        const trigger = button('发动 SP', event => { event.stopPropagation(); currentList = null; close('cardListModal'); submit(action); });
        trigger.dataset.sp = '1'; node.append(trigger);
      }
      grid.append(node);
    }
    content.append(grid); open('cardListModal');
  }
  function zone(seat, key, title) {
    if (key === 'deck') {
      currentList = () => list(title, port.ownDeck().map(definitionId => ({definitionId})), false, true);
    } else currentList = () => {
      list(title, key === 'publicGraveyard'
        ? [...view.sides[viewer][key], ...view.sides[otherSeat][key]] : view.sides[seat][key] ?? [], seat === viewer && key === 'graveyard');
      if (seat !== viewer || !['graveyard', 'removed'].includes(key)) return;
      $('cardListContent').prepend(button(key === 'graveyard' ? '移出区' : '墓地', () => {
        if (key === 'graveyard') zone(viewer, 'removed', '移出游戏区'); else zone(viewer, 'graveyard', '墓地');
      }));
    };
    currentList();
  }

  function useMenu(entity) {
    __cardPeekHide();
    const card = get(entity), legal = actions.filter(action => action.instanceId === entity.id);
    const request = port.request(), hand = view.sides[viewer].hand.some(item => item.id === entity.id);
    const reason = hand && cardBlockText(request || !idle() ? 'waiting' : port.cardBlocks?.()?.[entity.id]);
    if (!card || !legal.length || request) { showDetails(card, reason); return; }
    put('modalTitle', '使用卡牌'); put('modalCardName', card.name);
    put('modalCardEffect', card.effect ?? card.text ?? '');
    $('modalInputArea').replaceChildren();
    if (reason) {
      const line = document.createElement('p'); line.className = 'modal-label'; line.textContent = reason;
      $('modalInputArea').append(line);
    }
    $('cardModalContent').replaceChildren(paintCard(document.createElement('img'), card, true));
    $('cardModalContent').querySelector('img')?.setAttribute('style', 'max-width:180px;width:100%');
    const bar = find('#cardModal .modal-buttons');
    for (const node of bar.children) if (!node.dataset.localAction) node.hidden = true;
    bar.querySelectorAll('[data-local-action]').forEach(node => node.remove());
    const options = legal.map(action => button(action.free ? '免费发动' : describeAction(action), () => {
      close('cardModal'); submit(action);
    }, 'modal-btn-confirm'));
    options.push(button('取消', () => close('cardModal'), 'modal-btn-cancel'));
    for (const node of options) { node.dataset.localAction = '1'; bar.append(node); }
    open('cardModal');
  }

  function requestLabel(option) {
    if (current?.key === '同时触发:发动') return option.label;
    if (current && response(current)) {
      const skill = option.sourceId?.startsWith('system:') && responseSkills[option.sourceId.slice(7)];
      if (skill) return skill;
      const source = requestCard(option);
      const alternate = option.sourceId && current.options.some(other => other.sourceId === option.sourceId && other.free);
      if (source) return source.name + responseHint(option) + (option.free ? ' · 免费发动' : alternate ? ' · 普通发动' : '');
    }
    const card = book.get(option.definitionId) ?? (option.response?.kind === 'effect' ? requestCard(option) : undefined)
      ?? (current?.key === '命运之回声:破坏' ? get(view.sides[option.seat]?.permanent?.find(card => card.id === option.id)) : undefined);
    if (card) return card.name + responseHint(option);
    const target = option.targetSeat ?? (option.id === 'a' || option.id === 'b' ? option.id : null);
    if (target) return target === viewer ? '自己' : '对手';
    if (option.tileId !== undefined) return `${option.tileId} 号 · ${tiles[option.tileId].name}`;
    if (option.anchorId !== undefined) {
      const transfer = edges.filter(pair => pair.includes(option.anchorId)).length > 2;
      return `${transfer ? '经转乘站' : '前往站点'} ${option.anchorId}`;
    }
    return (current?.key === '升级:奖励' ? upgradeLabels[option.id] : undefined)
      ?? choiceText(current, option, current?.options?.indexOf(option));
  }
  function responseHint({response}) {
    if (!response) return '';
    if (response.kind === 'effect') return ` · 无效 C${response.order}`;
    return ` · C${response.order} ${response.seat === viewer ? '你的' : '对手的'}${response.kind === 'damage' ? '承伤' : '移动'}`;
  }
  function requestCard(option) {
    if (!option) return null;
    if (option.definitionId) return formCard(book, option.definitionId, view.sides[viewer].lyrOrigin);
    if (option.sourceId) {
      const zone = ownSource(option.sourceId);
      return get(view.sides[viewer][zone]?.find(card => card.id === option.sourceId));
    }
    return null;
  }
  let leaveMap;
  function requestView(request, ctx) {
    if (request?.id === current?.id) return;
    $('choiceButtons').querySelector('[data-lyr-private]')?.parentElement.remove();
    leaveMap?.();
    current = request; selected = []; updateAsk();
    fx.makeRoom(!!request);
    $('choiceModal').classList.toggle('pve-upgrade-prompt', request?.key === '升级:奖励');
    for (const id of ['timingModal', 'choiceModal', 'targetSelectModal']) close(id);
    $('choiceModal').classList.remove('pve-route-prompt');
    fx.map([], undefined);
    if (!request) return;
    currentList = null; close('cardListModal'); close('cardModal');
    const responseOffer = response(request), target = request.purpose === 'effect-target';
    const origin = choicePreview(request, book);
    const source = activationCard(request, book);
    const activation = source && request.options.length === 2 && ['yes','no'].every(id => request.options.some(o => o.id === id));
    const triggerOffer = request.key === '同时触发:发动', horizontal = responseOffer || triggerOffer || activation;
    const panel = responseOffer ? 'timingModal' : target ? 'targetSelectModal' : 'choiceModal';
    const content = $(responseOffer ? 'timingOptions' : target ? 'targetSelectOptions' : 'choiceButtons');
    const locationKey = request.key ?? '';
    const route = locationKey.startsWith('交通:剩余');
    const mapChoice = route || ['机场:目的格','霞:免费下车点','逃脱:目的格','拦路者:地图格','执勤证明:目的格','王车易位:格子','交互冲动:目的格','配电室:开关'].includes(locationKey);
    const locationTitle = {
      '地狱盒:SP分支': '来自地狱的盒子 · 选择要发动的效果',
      '地狱盒:判伤玩家': '来自地狱的盒子 · 选择承受判定伤害的玩家',
      '这不是逃跑:追加投掷阶段并回收': '这不是逃跑！· 是否回收此卡，并在' + (view.clock.seat === viewer ? '本回合' : '你的下个回合') + '追加一个投掷阶段？再次使用后回到牌组底部。',
      '水着枫:回收目标': '枫（水着） · 选择一张卡回到持有者手中',
      '本源:查看事件': '双鸦① · 是否将这张事件卡加入手牌？',
      '本源:牌组送墓': '双鸦② · 选择送墓的牌，随后洗切', '本源:归还牌顶': '双鸦② · 可归还一张移出区的牌',
      '本源:侦察手牌': '双鸦③ · 侦察手牌　可破坏卡面费用 ≥ ' + view.sides[viewer].handCount + ' 的一张牌',
      '往昔羽奈:放置位置': '憧憬的正义② · 将墓底牌正面放到哪里？', '机场:参与': '机场 · 500 金币换取下次自己主要阶段 1 的瞬移资格',
      'GAME:参与': 'GAME · 500 金币，猜中抽两张', 'GAME:硬币': 'GAME · 请选择正面或反面',
      '交通:上车': '公共交通 · 200 金币，投四面骰', '机场:目的格': '机场 · 选择目的格或放弃'};
    const declaredCopy = book.get(ctx?.copyDefinitionId);
    const title = responseOffer ? (declaredCopy ? '宣告复制《' + declaredCopy.name + '》 · ' : '') + describePrompt(request, ctx, book, viewer)
      : route ? `站点 ${view.sides[viewer].position.id} · ${locationKey.split(':')[1]} 步` : (locationTitle[locationKey] ?? requestText(request, book));
    const routes = ctx?.walkPreview;
    $('choiceModal').classList.toggle('pve-route-prompt', mapChoice || !!routes?.rows);
    put(responseOffer ? 'timingQuestion' : target ? 'targetSelectTitle' : 'choiceTitle', title);
    const pendingChain = responseOffer && fx.responseChain(ctx);
    const updateOrder = () => {
      const candidate = selected.length && ctx?.timing === 'activation' ? 'C' + (pendingChain.order + 1) + ' → ' : '';
      const branches = [...(ctx?.summary?.boxes ?? (ctx?.boxBranch ? [{branch:ctx.boxBranch}] : [])),
        ...(ctx?.summary?.branches ?? (ctx?.declaredBranch ? [{branch:ctx.declaredBranch}] : []))];
      const declared = {damage:'地狱盒② 判定伤害', rhythm:'地狱盒① 回复音韵', repeat:'极夜冠① 追加判伤',
        top:'极夜冠② 放回牌顶', recover:'残页① 回收携带卡', send:'残页② 送墓携带卡'};
      const box = branches.map(({order, branch}) => (order ? 'C' + order + ' ' : '') +
        declared[branch] + ' · ').join('');
      put('timingTitle', box + (pendingChain ? '响应 C' + pendingChain.order + ' · 预计结算 ' + candidate + pendingChain.sequence : '连锁询问'));
    };
    if (responseOffer) {
      updateOrder(); put('timingEffectName', ''); put('timingEffectDesc', '');
      $('timingEffectName').parentElement.hidden = true;
    }
    else if (target) { put('targetSelectCardName', ''); put('targetSelectDesc', ''); }
    else { put('choiceCardName', ''); put('choiceCardEffect', ''); }
    $('choiceCardName').parentElement.hidden = !!activation || !!routes || !!origin;
    const cancel = find('#targetSelectModal .modal-btn-cancel'); cancel.hidden = true;
    content.replaceChildren();
    content.style.flexDirection = 'column';
    if (request.purpose === 'dice-values') {
      const selects = request.dice.map((die, index) => {
        const label = document.createElement('label'), select = document.createElement('select');
        label.textContent = dieText(die, index);
        select.replaceChildren(...Array.from({length: die.faces}, (_, i) => new Option(String(i + 1), String(i + 1))));
        select.value = String(die.point); label.append(select); content.append(label);
        return {dieId: die.dieId, select};
      });
      content.append(button('确认点数', () => sendChoice({kind: 'dice-values', rollId: request.rollId, revision: request.revision,
        values: selects.map(({dieId, select}) => ({dieId, value: Number(select.value)}))}), 'modal-btn-confirm'));
      open(panel); return;
    }
    if (request.key?.startsWith('本源:') && request.inspected?.length) {
      const strip = document.createElement('div');
      strip.style.cssText = 'display:flex;gap:8px;justify-content:center;flex-wrap:wrap';
      for (const item of request.inspected) {
        const card = get(item);
        const preview = button(card.name + (item.cost == null ? '' : ' · 费用 ' + item.cost), () => showDetails(card), 'modal-btn-cancel');
        const image = cardArt(card);
        image.style.cssText = 'width:min(23vw,14vh);display:block;margin:0 auto 4px;border-radius:6px';
        preview.dataset.lyrPrivate = item.definitionId;
        preview.prepend(image); strip.append(preview);
      }
      content.append(strip);
    }
    if (origin) {
      const preview = button(origin.name + ' · 查看卡面', () => showDetails(origin), 'modal-btn-cancel');
      preview.classList.add('pve-choice-origin');
      const image = cardArt(origin);
      image.alt = ''; preview.prepend(image); content.append(preview);
    } else if (source && !activation) {
      // 同时选代价、分支或对象时，来源只作预览，不能取代真实选项。
      const preview = button(source.name, () => showDetails(source), 'modal-btn-cancel');
      const image = cardArt(source); image.style.cssText = 'width:40px;vertical-align:middle;margin-right:8px';
      preview.prepend(image); content.append(preview);
    }
    const direct = activation && ['结衣:无视一点防御', 'sword-follow', '琉璃水着:热忱携带', '四叶草发卡:入手SP', '四叶草发卡:入手伤害',
      '共鸣:付费回收', '认真:付费回收', '电子设备:付费回收', '圣音:墓地SP', '星奈:移动道具回收', '星奈:命中追加步',
      '雨清:首次抽牌回复', '露璐缇雅:同费攻击与音韵', '妖刀:破坏后追加伤害', '这不是逃跑:追加投掷阶段并回收','临门一脚:回手判定伤害'].includes(request.key);
    const confirm = button(direct ? '适用效果' : horizontal ? '发动效果' : '确认选择', () => {
      if (responseOffer) sendChoice({kind: 'select', candidateId: selected[0]});
      else if (target) sendChoice({kind: 'target', targetId: selected[0]});
      else sendChoice({kind: 'choose', choices: [...selected]});
    }, 'modal-btn-confirm');
    const group = document.createElement('div'), foot = document.createElement('div');
    group.style.cssText = horizontal ? 'overflow-x:auto;padding:4px'
      : 'max-height:45vh;overflow:auto;display:grid;gap:8px;padding:4px';
    foot.className = 'modal-buttons';
    if (horizontal) {
      group.className = 'pve-timing-candidates';
      foot.style.cssText = 'position:sticky;bottom:0;padding-top:5px;background:#171c31';
    }
    const limit = responseOffer || target ? 1 : request.max;
    const min = responseOffer || target ? 1 : request.min;
    const options = new Map();
    const preview = () => selected.length ? requestCard(request.options.find(item => item.id === selected[0]))
      : declaredCopy ?? formCard(book, ctx?.definitionId, view.sides[ctx?.seat]?.lyrOrigin);
    const inspect = responseOffer && button('查看卡面', () => showDetails(preview()));
    if (inspect) inspect.disabled = !preview();
    const optionText = option => activation && option.id === 'yes'
      ? source.name + (option.label && option.label !== '发动' ? ' · ' + option.label : '') : requestLabel(option);
    const count = document.createElement('span');
    count.className = 'pve-pick-count'; count.setAttribute('role','status');
    const clear = button('清空选择', () => selectOption(null), 'modal-btn-cancel');
    const updateCount = () => {
      clear.disabled = !selected.length;
      count.textContent = '已选 ' + selected.length + '/' + limit + ' · '
        + (selected.length === limit ? '已达上限，点选可撤销' : min === limit ? '需选满' : min ? '至少选 ' + min + ' 项' : '可以不选');
    };
    const hint = document.createElement('div');
    if (routes) {
      hint.className = 'pve-route-hint'; hint.setAttribute('role', 'status');
      hint.textContent = routes.notice ?? '点选后预览移动路线，确认后提交';
    }
    function showRoute(id) {
      const route = routes.rows?.find(row => row.id === id);
      if (!route || route.notice) {
        fx.map([], undefined);
        hint.textContent = route?.notice ?? routes.notice ?? (id ? '该选项不移动' : '点选后预览移动路线');
        return;
      }
      const colors = new Map(route.original.map(tile => [tile, 0x8093ad]));
      for (const tile of route.path) colors.set(tile, 0x52d9cc);
      colors.set(route.end, 0xffce60);
      fx.map(Array.from(colors, ([id,color]) => ({id,color})), undefined);
      const who = route.seat === viewer ? '你' : '对手';
      const movement = route.path.length ? (route.direction > 0 ? '前进 ' : '后退 ') + route.path.length + ' 格' : '原地不动';
      hint.textContent = [routes.notice, who + '预计' + movement, route.end + ' 号 ' + tiles[route.end].name,
        route.blocked && '路障截停', route.fixed && '距离固定', route.original.length !== route.path.length &&
        '原路线 ' + route.original.length + ' 格'].filter(Boolean).join(' · ');
      const path = document.createElement('div');
      path.className = 'pve-route-steps';
      for (const id of [route.start, ...route.path]) {
        const tile = document.createElement('span');
        tile.textContent = id; tile.title = tiles[id].name;
        if (path.childElementCount) path.append('›');
        path.append(tile);
      }
      hint.append(path);
    }
    let redrawMap;
    const selectOption = option => {
      if (!option) selected = [];
      else if (selected.includes(option.id)) selected = selected.filter(id => id !== option.id);
      else if (limit === 1) selected = [option.id];
      else if (selected.length < limit) selected = [...selected, option.id];
      else { announce('已达上限，请先撤销一项'); return; }
      if (limit > 1) updateCount();
      if (routes) showRoute(selected[0]);
      for (const [id, node] of options) {
        const index = selected.indexOf(id);
        node.style.outline = index < 0 ? '' : '2px solid #feca57';
        node.dataset.order = index < 0 ? '' : String(index + 1);
        node.setAttribute('aria-pressed', String(index >= 0));
      }
      put('localPveChosen', selected.map((id, index) => (index + 1) + '. ' + optionText(request.options.find(item => item.id === id))).join(' · '));
      if (option?.tileId !== undefined && selected.includes(option.id)) put('localPveChosen', `${requestLabel(option)} · 落点效果：${option.landing ?? tiles[option.tileId].name}`);
      confirm.disabled = selected.length < min;
      redrawMap?.();
      if (inspect) { inspect.disabled = !preview(); updateOrder(); }
    };
    const row = document.createElement('div');
    if (activation) row.style.textAlign = 'center';
    if (!horizontal) row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:center;gap:8px';
    for (const option of request.options) {
      if (triggerOffer && option.id === 'skip' || activation && option.id === 'no') continue;
      const card = activation ? source : requestCard(option);
      const label = card && !horizontal ? card.name + responseHint(option)
        : (option.id.startsWith('off:') ? '下车 · ' : '') + optionText(option);
      const entry = button(label, () => selectOption(option), 'modal-btn-cancel');
      if (['本源:归还牌顶', '命运之回声:破坏', '水着枫:回收目标','各抒己见·秘密选一张','紧急呼叫·选择学生会成员'].includes(request.key) && card && option.label) entry.textContent += ' · ' + option.label;
      if (request.key === '莉莉:选顶或底' && card) entry.textContent = '从底抽 · ' + card.name;
      if (activation) entry.style.setProperty('text-align', 'center', 'important');
      entry.dataset.option = option.id;
      if (card) {
        const img = cardArt(card); img.style.cssText = 'width:clamp(55px,12vh,88px);max-width:100%;display:block;margin:auto;border-radius:4px';
        entry.prepend(img);
        entry.oncontextmenu = event => { event.preventDefault(); showDetails(card); };
      }
      if (responseOffer) entry.append(Object.assign(document.createElement('small'), {className:'pve-timing-source',
        textContent:sourceNames[option.sourceZone ?? ownSource(option.sourceId) ?? 'character'] ?? '可响应效果'}));
      options.set(option.id, entry); row.append(entry);
    }
    group.append(row);
    const picked = document.createElement('div'); picked.id = 'localPveChosen'; picked.setAttribute('aria-live', 'polite');
    if (activation) {
      const decline = button(direct ? '不适用' : '不发动', () => sendChoice({kind: 'choose', choices: ['no']}), 'modal-btn-cancel');
      decline.dataset.option = 'no';
      foot.append(decline, button('查看卡面', () => showDetails(source)));
    }
    if (triggerOffer && request.options.some(option => option.id === 'skip')) {
      foot.append(button('不发动剩余效果', () => sendChoice({kind: 'choose', choices: ['skip']}), 'modal-btn-cancel'));
    }
    if (responseOffer) {
      foot.append(button('不发动', () => sendChoice({kind: 'pass'}), 'modal-btn-cancel'));
      foot.append(inspect);
    }
    confirm.disabled = min > 0;
    if (limit > 1) { updateCount(); foot.append(count, clear); }
    if (routes) content.append(hint);
    foot.append(confirm); content.append(group, picked, foot); open(panel);
    passIfNeeded();
    if (mapChoice) {
      const instructions={'王车易位:格子':'王车易位 · 交换两个格子的效果','拦路者:地图格':'拦路者 · 放置路障',
        '配电室:开关':'配电室 · 选择关闭的格子','逃脱:目的格':'逃脱 · 选择目的格','交互冲动:目的格':'交互冲动 · 选择目的格',
        '执勤证明:目的格':'执勤证明 · 选择目的格','霞:免费下车点':'霞 · 选择免费下车点','机场:目的格':'机场 · 选择目的格'};
      if(instructions[locationKey])put('choiceTitle',instructions[locationKey]);
      const modal = $('choiceModal'), board = $('map3dHost').closest('.map3d-wrap');
      const candidates = new Map(), extras = document.createElement('div');
      extras.className = 'pve-map-extras';
      for (const option of request.options) {
        const id = option.tileId ?? (/^\d+$/.test(option.id) ? Number(option.id) : null);
        const node = options.get(option.id);
        if (id === null || !tiles[id]) { if(node)extras.append(node); continue; }
        candidates.set(id, option);
        node.textContent = describe(id,option);
      }
      function describe(id,option) {
        let effect = id;
        const modifiers = view.clock.modifiers ?? [];
        for (const m of [...modifiers].reverse()) if (m.kind === 'tileSwap' && m.value.includes(effect))
          effect = m.value.find(n => n !== effect);
        const closed = modifiers.some(m=>m.kind==='tileClosed' && m.value===id);
        const landing = option.landing ?? (closed ? '落点已关闭' : tiles[effect].name);
        return id+' 号 · '+tiles[id].name+(landing===tiles[id].name?'':' → '+landing);
      }
      const stations = route ? [{id:view.sides[viewer].position.id,current:true},
        ...request.options.filter(o=>o.anchorId!==undefined).map(o=>({id:o.anchorId}))] : [];
      const tools = document.createElement('div');
      tools.className='pve-map-tools';
      const tip = document.createElement('span');
      const list = button('列表',()=>{
        group.hidden=!group.hidden;
        list.textContent=group.hidden?'列表':'收起列表';
        list.setAttribute('aria-expanded',String(!group.hidden));
        Map3D.resize();
      },'modal-btn-cancel');
      list.dataset.mapList=''; list.setAttribute('aria-expanded','false');
      group.className='pve-map-list'; group.hidden=true;
      if(candidates.size) tools.append(tip,list);
      else tip.textContent='选择下一站或停留';
      if(!candidates.size)tools.append(tip);
      if(extras.childElementCount)content.insertBefore(extras,group);
      content.prepend(tools);
      const original = document.createComment('选格结束后归还棋盘');
      board.before(original); modal.prepend(board);
      modal.classList.add('pve-map-choice');
      const initialTop = $('map3dViewBtn').textContent.includes('斜俯');
      const viewport = new ResizeObserver(()=>{if(original.isConnected&&Map3D.isReady())Map3D.resize()});
      viewport.observe(board);
      leaveMap = () => {
        viewport.disconnect(); original.replaceWith(board); modal.classList.remove('pve-map-choice');
        if(Map3D.isReady()) {
          if(initialTop!==$('map3dViewBtn').textContent.includes('斜俯')) Map3D.toggleView();
          Map3D.resize();
        }
        leaveMap=undefined;
      };
      if(Map3D.isReady()){
        Map3D.resize();
        if(!initialTop)Map3D.toggleView();
      }else if(candidates.size)list.click();
      function pick(id){
        if(disposed||current?.id!==request.id||visibleRequest()?.id!==request.id)return false;
        const option=candidates.get(id);
        if(!option){announce('此格不在可选范围内');return true}
        selectOption(option);return true;
      }
      redrawMap=()=>{
        const markers=[...stations],labels=[];
        const highlights=tiles.map(({id})=>{
          const option=candidates.get(id);
          if(!option)return {id,color:0x071122,opacity:0.63};
          const i=selected.indexOf(option.id);
          if(i<0){
            markers.push({id:'#'+id,tile:id});
            return {id,color:0xffbd35,opacity:0.12};
          }
          const mark=i===0?'①':'②';
          markers.push({id:mark,tile:id,current:i===1});
          labels[i]=mark+' '+describe(id,option);
          return {id,color:i===0?0x21ef96:0x39adff,opacity:0.46};
        });
        if(labels.length) picked.textContent=labels.join('　');
        if(candidates.size)tip.textContent=selected.length===limit?'点已选格可撤销':
          (limit===2?'请点选第 '+(selected.length+1)+' 格':'请点选金色格子');
        fx.map(highlights,pick,markers);
        for(const badge of board.querySelectorAll('.pve-route-marker')){
          const label=badge.textContent;
          if(label.startsWith('#'))badge.dataset.tile=label.slice(1);
        }
      };
      redrawMap();
    }
  }

  function slotNode(item, index, own) {
    if (!item) {
      const empty = document.createElement('div'); empty.className = 'permanent-slot empty';
      empty.textContent = `空位${index + 1}`; return empty;
    }
    const card = get(item), cover = item.zone === 'faceDown' && !item.revealed;
    const processing = item.zone === 'inUse', use = own && card && !processing && actions.some(action => action.instanceId === item.id);
    const openCard = !card ? null : use ? () => useMenu(item) : () => showDetails(card, item.used ? cardBlockText('used') : '');
    const node = cardNode(cover ? null : card, 'permanent-slot permanent-card', openCard, true);
    node.classList.toggle('face-down', cover);
    node.classList.toggle('face-up', !!item.revealed && item.zone === 'faceDown');
    node.classList.toggle('chain-c1', processing);
    node.classList.toggle('chain-c1-over', processing && index >= 3);
    node.classList.toggle('pve-slot-resolving', !!item.resolving);
    const mark = document.createElement('div'), name = document.createElement('div'), type = document.createElement('div');
    mark.className = 'pve-slot-index'; mark.textContent = index >= 3 ? '超出3格' : `第${index + 1}格`;
    name.className = 'slot-name'; name.textContent = cover ? '盖伏' : card?.name ?? '效果';
    const declaredCopy = book.get(item.copyDefinitionId);
    type.className = 'slot-type'; type.textContent = declaredCopy ? '复制《' + declaredCopy.name + '》' : processing ? (item.order ? `C${item.order} ${item.resolving ? '结算中' : '处理中'}` : '处理中')
      : cover ? own ? (use ? '可发动' : '可查看') : '对手·盖伏' : item.zone === 'faceDown' ? '正面' : '永续';
    node.querySelector('img')?.classList.add('slot-img');
    node.prepend(mark); node.append(name, type);
    if (card) {
      node.onmouseenter = () => __cardPeekShow(node, encodeURIComponent(card.name), paintCard);
      node.onmouseleave = __cardPeekHide;
      node.oncontextmenu = event => { event.preventDefault(); __cardPeekHide(); showDetails(card); };
    }
    return node;
  }
  const slotSignatures = new Map();
  const buffSignatures = new Map();
  const openEffects = new Map();
  const effectOrder = Object.keys(effectKinds);
  // 只处理本座已获准看到的面板行。攻防总值已含分量，不能再加一次。
  const componentOf = new Map([
    ['累计攻击', '攻击力'], ['累计防御', '防御'],
    ['攻击分量', '攻击力'], ['初始攻击', '攻击力'], ['低同步攻击', '攻击力'],
    ['攻击倍率', '攻击力'], ['本源 · 攻击力', '攻击力'], ['防御值', '防御']
  ]);
  const additive = new Set(['暴击率', '暴击伤害乘区', '判定伤害', '理智伤害', '自然回复音韵',
    '音韵值上限', '攻击分量', '防御值', '受伤回音韵', '最终伤害']);
  function groupEffects(buffs, origin) {
    const totals = new Set(buffs.filter(b => b.label === '攻击力' || b.label === '防御').map(b => b.label));
    const groups = new Map(), ordered = [];
    for (const item of buffs) {
      const {label, value, sourceId} = item;
      const cat = item.cat === 'passive' && label.endsWith(' SP') ? 'sp' : item.cat;
      const source = formCard(book, sourceId, origin)?.name;
      const row = {...item, cat, source};
      if (item.restricted?.length) row.detail = '受限卡牌 ' + item.restricted.map(id => book.get(id)?.name).filter(Boolean).join('、');
      if (item.progress || !['stat', 'debuff', 'pending'].includes(cat)) {
        ordered.push({...row, base: JSON.stringify([cat, label, sourceId])});
        continue;
      }
      const parent = componentOf.get(label);
      const total = totals.has(parent) ? parent : totals.has(label) ? label : null;
      const base = total ? JSON.stringify(['合计', total]) : JSON.stringify([cat, label, /^[-−]/.test(value)]);
      if (!groups.has(base)) {
        const group = {base, parts: []};
        groups.set(base, group);
        ordered.push(group);
      }
      const group = groups.get(base);
      if (total && label !== total) group.parts.push(row);
      else {
        if (!group.label) Object.assign(group, row);
        if (!total) group.parts.push(row);
      }
    }
    for (const group of groups.values()) {
      const {parts, label, cat} = group;
      if (totals.has(label) || parts.length === 1) continue;
      // 同名未必同单位。倍率、一次性消耗以及带条件的描述只显示条数。
      group.value = undefined;
      if (cat === 'pending' || !additive.has(label)) continue;
      const values = parts.map(p => /^([+-]\d+)(%?)$/.exec(p.value));
      if (values.every(v => v && v[2] === values[0][2])) {
        const sum = values.reduce((n, v) => n + Number(v[1]), 0);
        group.value = (sum > 0 ? '+' : '') + sum + values[0][2];
      }
    }
    return ordered.sort((a, b) => effectOrder.indexOf(a.cat) - effectOrder.indexOf(b.cat));
  }
  function effectBreakdown(detail, name, row) {
    name.textContent = [row.label, row.value, row.parts.length + ' 项明细'].filter(Boolean).join(' · ');
    const list = document.createElement('ul');
    list.className = 'pve-effect-sources';
    for (const part of row.parts) {
      const line = document.createElement('li'), source = document.createElement('b');
      const amount = document.createElement('span'), note = document.createElement('small');
      line.className = 'pve-effect-' + part.cat;
      source.textContent = part.source || (['升级累计','基础及永久加成'].includes(part.duration) ? part.duration : '来源未标注');
      amount.textContent = part.value ?? '';
      note.textContent = [part.label !== row.label && part.label, part.duration !== source.textContent && part.duration,
        part.detail].filter(Boolean).join(' · ');
      line.append(source, amount);
      if (note.textContent) line.append(note);
      list.append(line);
    }
    detail.replaceChildren(name, list);
  }
  function renderBuffs(panel, buffs, origin) {
    const signature = JSON.stringify(buffs), bar = $(panel + 'BuffBar');
    if (buffSignatures.get(panel) === signature) return;
    buffSignatures.set(panel, signature);
    const detail = bar.nextElementSibling;
    bar.classList.toggle('has', !!buffs.length);
    const focusKey = bar.contains(document.activeElement) ? document.activeElement.dataset.effectKey : null;
    const rows = new Map(), repetitions = new Map();
    function show(key) {
      const row = rows.get(key);
      for (const [id, item] of rows) item.chip.setAttribute('aria-expanded', String(id === key));
      detail.hidden = !row;
      if (!row) { openEffects.delete(panel); detail.replaceChildren(); return; }
      openEffects.set(panel, key);
      const name = document.createElement('strong'); name.textContent = row.label;
      if (row.grouped) { effectBreakdown(detail, name, row); return; }
      const fields = [row.value && `当前：${row.value}`, row.source && `来源：${row.source}`,
        row.duration && `有效期或消耗：${row.duration}`, row.text].filter(Boolean);
      const lines = fields.map(text => { const line = document.createElement('p'); line.textContent = text; return line; });
      detail.replaceChildren(name, ...lines);
    }
    bar.replaceChildren(...groupEffects(buffs, origin).map(({label, value, duration, source, cat, detail: text, progress, parts, base}) => {
      const chip = document.createElement('button'), title = document.createElement('span');
      const icon = document.createElement('span'), [glyph, kind] = effectKinds[cat] ?? effectKinds.stat;
      const grouped = parts?.length > 1 || parts?.length === 1 && parts[0].label !== label;
      const count = repetitions.get(base) ?? 0, key = `${base}/${count}`;
      repetitions.set(base, count + 1);
      chip.type = 'button'; chip.className = `buff-chip pve-effect-chip pve-effect-${cat}`;
      icon.className = 'pve-effect-icon'; icon.textContent = glyph; icon.setAttribute('aria-hidden', 'true');
      title.className = 'buff-name'; title.textContent = label; chip.append(icon, title);
      if (value !== undefined) {
        const number = document.createElement('span'); number.className = 'buff-val'; number.textContent = value; chip.append(number);
      }
      if (grouped) {
        const badge = document.createElement('span'); badge.className = 'pve-effect-count';
        badge.textContent = parts.length + ' 项'; chip.append(badge);
      }
      if (progress) {
        const gauge = document.createElement('span'), fill = document.createElement('i');
        gauge.className = 'buff-prog'; fill.style.width = `${Math.min(100, 100 * progress.value / progress.max)}%`;
        gauge.append(fill); chip.append(gauge);
      }
      chip.title = [kind, label, value].filter(part => part !== undefined && part !== '').join(' · ');
      const times = [...new Set((parts?.length ? parts : [{duration}]).map(p => p.duration).filter(Boolean))];
      const time = times.length > 1 ? '期限各异' : times[0];
      if (time && !['当前有效','当前持有','升级累计'].includes(time)) {
        const tag = document.createElement('small');
        tag.className = 'pve-duration';
        tag.textContent = time.length > 9 ? time.slice(0,8) + '…' : time;
        chip.append(tag); chip.title += ' · ' + times.join('、');
      }
      if (grouped) chip.title += ' · ' + parts.length + ' 项，查看来源';
      chip.setAttribute('aria-label', chip.title); chip.setAttribute('aria-controls', detail.id);
      chip.dataset.effectKey = key;
      rows.set(key, {chip, label, value, source, duration, text, grouped, parts});
      chip.onclick = () => show(openEffects.get(panel) === key ? null : key);
      return chip;
    }));
    show(openEffects.get(panel));
    rows.get(focusKey)?.chip.focus({preventScroll: true});
  }

  let handSignature;
  function paintHandCost(badge, item) {
    const fee = item.rhythmCost;
    const amount = String(fee?.paid ?? get(item).cost);
    const title = !fee ? '卡面费用' : fee.paid === fee.required ? '当前音韵费用'
      : `实付 ${fee.paid} 音韵，发动所需 ${fee.required} 音韵`;
    if (badge.textContent !== amount) badge.textContent = amount;
    if (badge.title !== title) badge.title = title;
  }
  function renderHand(cards) {
    const playable = new Set(actions.map(action => action.instanceId));
    const signature = JSON.stringify(cards.map(item => [item.id, item.definitionId, playable.has(item.id)]));
    if (handSignature === signature) {
      for (const [index, item] of cards.entries()) {
        const badge = hand.children[index]?.querySelector('.hand-card-cost');
        if (badge) paintHandCost(badge, item);
      }
      return;
    }
    if (hand.querySelector('.hand-card:hover')) __cardPeekHide();
    handSignature = signature;
    hand.replaceChildren(...cards.map(item => {
      const card = get(item), usable = playable.has(item.id);
      const node = cardNode(card, 'hand-card' + (usable ? ' playable' : ''), () => useMenu(item));
      node.querySelector('img')?.classList.add('hand-card-img');
      if (card?.image_url) {
        node.onpointerenter = event => { if (event.pointerType === 'mouse') __cardPeekShow(node, encodeURIComponent(card.name), paintCard); };
        node.onpointerleave = __cardPeekHide;
        node.oncontextmenu = event => { event.preventDefault(); __cardPeekHide(); showDetails(card); };
      }
      if (card?.cost !== undefined && card.cost !== '') {
        const cost = document.createElement('span');
        cost.className = 'hand-card-cost'; paintHandCost(cost, item); node.prepend(cost);
      }
      node.dataset.card = item.id; node.style.opacity = usable ? '1' : '0.55'; return node;
    }));
  }
  function side(panel, data, live) {
    const leader = formCard(book, data.leader, data.lyrOrigin);
    const image = $(panel + 'PortraitImg'), url = portraitUrl(leader);
    if (url && image.getAttribute('src') !== url) { image.src = url; image.style.display = ''; }
    put(panel + 'Name', leader?.name ?? (panel === 'p1' ? '你' : '对手'));
    put(panel + 'Attr', leader?.attribute ?? ''); put(panel + 'LvBadge', `Lv${data.level}`);
    $(panel + 'HpBar').style.width = `${Math.min(100, 100 * data.sync / data.syncMax)}%`;
    for (const [key, value] of Object.entries({Sync: data.sync, Fascination: data.fascination, Cost: data.rhythm.value,
      GoldTop: data.gold, ShieldTop: data.shield ?? 0, MotivationTop: data.inspiration})) {
      put(panel + key, value); flashStat(panel + key, value);
    }
    put(panel + 'Sync', `${data.sync}/${data.syncMax}`);
    put(panel + 'Cost', `${data.rhythm.value}/${data.rhythm.cap}`);
    put(panel + 'MotivationTop', data.levelCost === null ? '满级' : `${data.inspiration}/${data.levelCost}`);
    $(panel + 'ShieldWrap').style.display = '';
    renderBuffs(panel, data.buffs, data.lyrOrigin);
    const pile = $(panel + 'DeckTop');
    if (pile) {
      const card = get(live.deckTop), img = $(panel + 'DeckTopImg');
      pile.style.display = card ? '' : 'none';
      if (card && img.dataset.definition !== live.deckTop.id) {
        img.dataset.definition = live.deckTop.id; paintCard(img, card);
      }
    }
    const area = $(panel + 'PermanentSlots'), own = panel === 'p1';
    const signature = JSON.stringify([data.slots, own && actions.map(action => action.instanceId).filter(Boolean)]);
    if (slotSignatures.get(panel) !== signature) {
      __cardPeekHide(); slotSignatures.set(panel, signature);
      const shown = data.slots.filter((item, index) => index < 3 || item.zone === 'inUse');
      area.replaceChildren(...Array.from({length: Math.max(3, shown.length)}, (_, index) => slotNode(shown[index], index, own)));
    }
  }
  function controls() {
    const phase = view.clock.phase;
    const rolling = phase === 'roll' && !!view.clock.task;
    const index=view.clock.rollStage?.index??1;
    const pending=(view.clock.rollQueue??[]).filter(r=>r.seat===view.clock.seat).length;
    put('btnRoll', view.clock.kickRoll==='ready'?'额外投掷 · 2/2':view.clock.kickRoll==='granted'?'投掷骰子 · 1/2':'投掷骰子'+(pending||index>1?' ('+index+'/'+(index+pending)+')':''));
    put('btnEndTurn', pending?'进入追加投掷阶段':'结束回合');
    put('btnNextPhase', {prepare: '进入主要阶段 1', main1: '进入投掷阶段', main2: pending?'进入追加投掷阶段':'进入结束阶段'}[phase] ?? '进入下个阶段');
    for (const [id, kind] of Object.entries({btnNextPhase: 'advance', btnEndTurn: 'advance', btnRoll: 'roll',
      btnDrawByCost: 'draw', btnSacrifice: 'sacrifice'})) {
      const node = $(id);
      const show = kind === 'advance' ? (id === 'btnEndTurn' ? phase === 'end' : phase !== 'end' && (phase !== 'roll' || rolling)) : !!available(kind);
      node.style.display = show ? '' : 'none'; node.disabled = !available(kind);
    }
    const other = actions.filter(action => !action.instanceId && !['advance', 'roll', 'draw', 'sacrifice'].includes(action.kind));
    $('btnPassive').style.display = other.length ? '' : 'none';
    $('btnPassive').onclick = () => {
      if (other.length === 1 && !lyrLabels[other[0].kind]) submit(other[0]);
      else {
        $('choiceCardName').parentElement.hidden = false;
        put('choiceTitle', '角色技能'); put('choiceCardName', ''); put('choiceCardEffect', '');
        $('choiceButtons').replaceChildren(...other.map(action => button(describeAction(action), () => { close('choiceModal'); submit(action); })),
          button('取消', () => close('choiceModal')));
        open('choiceModal');
      }
    };
  }

  bindId('btnPassive', null);
  for (const [id, kind] of Object.entries({btnNextPhase: 'advance', btnEndTurn: 'advance', btnRoll: 'roll', btnDrawByCost: 'draw', btnSacrifice: 'sacrifice'})) {
    bindId(id, () => { const action = available(kind); if (action) submit(action); });
  }
  bindId('p1DeckZone', () => zone(viewer, 'deck', '我的牌组 · 牌顶到牌底'));
  bind(find('#battleScreen .grave-zone'), () => zone(viewer, 'graveyard', '墓地'));
  bind(find('#publicGraveCount')?.closest('button'), () => zone(viewer, 'publicGraveyard', '公共墓地'));
  bind(find('#p2GraveN')?.closest('button'), () => zone(otherSeat, 'graveyard', '对手墓地'));
  bind(find('#p2RemovedN')?.closest('button'), () => zone(otherSeat, 'removed', '对手移出区'));
  bind(find('#cardListModal .modal-close'), () => { currentList = null; close('cardListModal'); });
  bind(find('#cardModal .card-modal-close'), () => close('cardModal'));
  bindId('cardModal', event => { if (event.target === $('cardModal')) close('cardModal'); });
  bindId('minimapBox', () => $('minimapExpand').classList.toggle('active'));
  bindId('minimapExpand', () => close('minimapExpand'));
  bind(find('#minimapExpand .minimap-close'), () => $('minimapExpand').classList.remove('active'));
  bind(find('.map3d-topbar [onclick*="Minimap"]'), () => $('minimapExpand').classList.toggle('active'));
  for (const [id, seat] of [['p1', viewer], ['p2', otherSeat]]) {
    const captain = (index = 0) => {
      const team = view.sides[seat].team.map(definitionId => formCard(book, definitionId, view.sides[seat].lyrOrigin));
      showDetails(team[index]);
      for (const [i, member] of team.entries()) {
        const tab = button(member.name, () => captain(i), 'modal-btn-cancel');
        tab.disabled = i === index; $('cardDetailMeta').append(tab);
      }
    };
    bindId(id + 'Portrait', () => captain()); bindId(id + 'Name', () => captain());
  }
  updateAsk();
  bindId('chainAskBtn', () => setAsk(askMode === 'pass' ? 'all' : 'pass'));
  function setAsk(mode) {
    askMode = mode; updateAsk();
    announce({all:'已恢复全部询问', smart:'智能询问 · 仅跳过自己的普通自连锁', pass:'可选响应将自动放弃，触发和适用仍会询问'}[mode]);
    if (mode !== 'pass' && current && canPass(current) && current.id !== waiting && current.id === visibleRequest()?.id)
      open('timingModal');
    passIfNeeded();
  }
  bindId('pendingAsks', () => {
    const request = visibleRequest();
    if (request && request.id === current?.id && request.id !== waiting)
      open(response(request) ? 'timingModal' : request.purpose === 'effect-target' ? 'targetSelectModal' : 'choiceModal');
  });
  // 后台只留最后一条。并排时失焦窗口也要即时显示，切回时补足观看时间。
  let pendingEmote;
  function resumeEmote() {
    if (!pendingEmote || document.hidden) return;
    const {bubble, animation, index} = pendingEmote;
    if (!document.hasFocus() && animation.playState !== 'paused') return;
    pendingEmote = undefined;
    bubble.remove();
    if (!view.clock.result) showEmote(index, true);
  }
  document.addEventListener('visibilitychange', resumeEmote);
  window.addEventListener('focus', resumeEmote);
  function showEmote(index, remote = false) {
    const emote = Number.isInteger(index) && globalThis.cardData?.emojis?.[index];
    if (!emote || view.clock.result) return;
    const stage = $('emoteStage');
    const bubble = cardNode(emote, 'emote-bubble' + (remote ? ' emote-remote' : ''), null, false, true);
    bubble.dataset.sender = remote ? '对手' : '我';
    bubble.setAttribute('aria-label', bubble.dataset.sender + '：' + emote.name);
    while (stage.children.length >= 3) stage.firstElementChild.remove();
    stage.append(bubble);
    const animation = bubble.animate([{opacity: 0}, {opacity: 1, offset: 0.1}, {opacity: 1, offset: 0.8}, {opacity: 0}], 2200);
    animation.onfinish = () => bubble.remove();
    if (remote && (document.hidden || !document.hasFocus())) {
      if (pendingEmote?.animation.playState === 'paused') pendingEmote.bubble.remove();
      pendingEmote = {index, bubble, animation};
      if (document.hidden) animation.pause();
    }
  }
  bindId('emotePanel', () => close('emotePanel'));
  bind(find('#emotePanel .emote-close'), () => close('emotePanel'));
  bindId('btnEmote', () => {
    const panel = $('emotePanel');
    if (panel.classList.contains('active')) { close('emotePanel'); return; }
    $('emoteGrid').replaceChildren(...(globalThis.cardData?.emojis ?? []).map((emote, index) => cardNode(emote, 'emote-item', () => {
      const error = port.sendEmote?.(index);
      close('emotePanel');
      if (error) return announce(error);
      showEmote(index);
    }, false, true)));
    open('emotePanel');
  });
  bindId('sfxBtn', () => announce(__sfx.toggle() ? '音效已开启' : '音效已关闭'));
  bindId('bgmBtn', () => fx.toggleMusic());
  bindContext('sfxBtn', () => {
    const value = __sfx.volume();
    __sfx.setVolume(value >= 0.95 ? 0 : Math.min(1, value + 0.1));
    announce('音效音量 ' + Math.round(__sfx.volume() * 100) + '%');
  });
  bindContext('bgmBtn', () => announce('音乐音量 ' + fx.musicVolume() + '%'));
  bind(find('#battleLogPanel [onclick*="copyBattleLog"]'), () => navigator.clipboard.writeText(fx.copyLog()).then(() => announce('已复制战斗日志')));
  bind(find('#battleLogPanel [onclick*="clearBattleLog"]'), () => fx.clearLog());
  bind(find('#battleLogPanel [onclick*="__replayShowLast"]'), () => fx.previousTurn());

  return Object.freeze({
    openingResources() {
      const latest = port.view(), sides = [viewer, otherSeat].map(seat => latest.sides[seat]);
      const panels = [viewer, otherSeat].map(seat => port.panels()[seat]);
      const visibles = panels.flatMap(panel => panel.slots.filter((item,index) =>
        (index < 3 || item.zone === 'inUse') && (item.zone !== 'faceDown' || item.revealed)));
      const cards = [...sides[0].hand, ...visibles, ...sides.flatMap(side => [side.deckTop, side.deckBottom])].map(item => thumbnail(get(item))).filter(Boolean);
      const avatars = panels.map(panel => portraitUrl(formCard(book, panel.leader, panel.lyrOrigin)));
      for (const side of sides) for (const id of side.team) {
        const form = book.get(id)?.originForm;
        if (form) { avatars.push(portraitUrl(form)); cards.push(thumbnail(form), form.image_url); }
      }
      return {avatars:[...new Set(avatars)], cards:[...new Set(cards)]};
    },
    render(opening = false) {
      view = port.view();
      if (!opening) {
        const feed = port.events(cursor); cursor = feed.cursor;
        for (const event of feed.events) {
          if (event.type !== 'chainCommitted' || !event.copyDefinitionId) continue;
          const copy = book.get(event.copyDefinitionId);
          if (copy) announce('魔法蓝图 · 宣告复制《' + copy.name + '》');
        }
        if (feed.events.length) fx.push(feed.events);
        actions = idle() && !view.clock.result ? port.actions() : [];
      }
      const a = view.sides[viewer], b = view.sides[otherSeat], p = fx.panel(viewer);
      fx.status(view.clock, p);
      side('p1', p, a); side('p2', fx.panel(otherSeat), b);
      for (const [id, value] of Object.entries({deckCount: a.deckCount, p2DeckCount: b.deckCount, p2GraveN: b.graveyard.length,
        p2RemovedN: b.removed.length, handCount: a.handCount, graveCount: a.graveyard.length,
        p2ZoneCounts: `对手 手牌×${b.handCount} · 区域×${b.faceDownCount + (b.permanent?.length ?? 0)}`,
        publicGraveCount: a.publicGraveyard.length + b.publicGraveyard.length})) put(id, value);
      for (const refresh of publicHands) refresh();
      renderHand(a.hand);
      if (opening) return Promise.all(['p1','p2'].map(side => $(side + 'PortraitImg').decode()))
        .then(() => new Promise(resolve => requestAnimationFrame(resolve)), () => { throw Error('头像加载失败'); });
      if (currentList && $('cardListModal').classList.contains('active')) currentList();
      controls(); requestView(view.clock.result ? null : visibleRequest(), port.context());
    },
    idle, visibleRequest, emote:showEmote,
    finish() { leaveMap?.(); pendingEmote = undefined; fx.finish(); fx.review(); },
    dispose() {
      leaveMap?.(); disposed = true;
      [askButton.textContent, askButton.title, countButton.textContent] = priorAsk;
      preferences.remove();
      askButton.removeAttribute('aria-pressed');
      put('timingTitle','时点询问');
      fx.dispose();
      for (const restore of mounts.reverse()) restore();
      for (const restore of displaced.reverse()) restore();
      detailPanel.remove(); tools.remove();
      $('pveCardBlock')?.remove();
      $('choiceModal').classList.remove('pve-upgrade-prompt');
      __cardPeekHide();
      for (const [node, original] of originals.reverse()) node.onclick = original;
      for (const restore of restoreContext) restore();
      for (const id of ['cardModal', 'cardListModal', 'cardDetailModal', 'choiceModal', 'targetSelectModal', 'timingModal', 'emotePanel']) close(id);
      document.removeEventListener('visibilitychange', resumeEmote);
      window.removeEventListener('focus', resumeEmote);
      pendingEmote = undefined;
      $('emoteStage').replaceChildren();
      const bar = find('#cardModal .modal-buttons');
      for (const node of [...bar.children]) if (node.dataset.localAction) node.remove(); else node.hidden = false;
      $('timingEffectName').parentElement.hidden = false;
      $('choiceCardName').parentElement.hidden = false;
      find('#targetSelectModal .modal-btn-cancel').hidden = false;
    }
  });
}
