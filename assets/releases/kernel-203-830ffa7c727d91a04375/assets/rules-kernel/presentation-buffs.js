import {liberator, characterDefinitions, characterLineup, frostLow, initialAttack, initiativeCost, leads, yuNaturalRhythm} from './cards-characters.js';
import {activeModifiers, activePermanent, modifierTotal} from './modifiers.js';
import {domainActive} from './board.js';
import {effectiveAttack} from './combat.js';
import {explicitlyPublic, phoneCredits, publicCount} from './effects.js';
import {sacrificeAllowance} from './turn.js';

const abilities = {
  c000169: '有卡因效果加入手卡或送墓后，可回 1 音韵，每条连锁一次',
  c000170: '有卡非因使用离区时，可回 3 同步，每回合一次',
  c000171: '用卡未消耗音韵的场合，可使其他玩家防御 −1',
  c000001: '有玩家因非使用离区可选发 2 无序伤害；自己实扣后回音韵，手墓无序牌同数可重置',
  c000002: '开局三选二；队长的敏锐洞察按公开结果取馈赠',
  c000003: '首次献祭后可支付 200 金币，三选一',
  c000004: '按实际用卡所需费序列触发乐曲',
  c000005: '热忱牌伤害 +1，可忽略 1 防御',
  c000006: '起手 +1、暴击伤害 +1，初始牌组 12 张卡各自首次使用所需费 -1',
  c000007: '献祭配额 +1，献祭后下一技能所需费 -1',
  c000008: '判定伤害 +1',
  c000009: '队长免疫经过效果，可取回墓地底单次牌',
  c000010: '最大判定伤害实扣，可抽 1 并回 2 音韵',
  c000011: '初始攻击增加，首段热忱伤害回 1 音韵',
  c000012: '破坏者按两名计',
  c000013: '起手 +1，自然回复音韵 +1',
  c000014: '公共交通的免费下车资格按实际站点生效',
  c000015: '累计位移 6／12／18／30 格各可抽一张',
  c000016: '到达神社可回 3 音韵并抽馈赠',
  c000017: '每名玩家回合结束时每付 1 音韵最多回复 2 同步',
  c000018: '每回合全队首段一般伤害按当前公开牌数加伤，完全抵挡也消耗',
  c000019: '非使用离区可选抽牌，每回合一次',
  c000020: '克制伤害 +1，单段实扣大于 3 后回 1 同步',
  c000021: '判定伤害 +1，每名无序成员自然回复 +1',
  c000022: '使用理智移动道具后可指定玩家投币',
  c000023: '侵略道具伤害 +1',
  c000024: '卡效入手所需费 -1',
  c000025: '自然回复音韵 +50%，理智伤害 +1',
  c000026: '多段命中后合成一段追加移动，按完成步数回音韵',
  c000027: '本局首次投掷后可发动，回复等同点数的音韵，放弃不再询问',
  c000028: '本回合首次献祭可将牌组顶送墓'
};
const leaderRules = {
  c000169: '双方主要阶段 1 可送墓牌底来取得发令卡，随后须将一张手卡或区域内的卡放回牌底，否则失去 6 同步并禁用无序',
  c000170: '自己主要阶段 1 或 2 可移出墓地一张卡，堆墓一张非移动混沌卡并移出一张发令卡，之后可回 3 音韵并回收一张移出卡',
  c000171: '① 实付与卡面费用不同后可送墓手卡，将发令卡正面置顶，再可失去 3 同步抽一张。② 同步变化后可抽一张。两者每回合共用一次',
  c000005: '按双方公开可计区域的数量差加伤',
  c000007: '世界解放者 · 自己主要阶段 1 换牌，满四层可消耗全部自我之源，每层加 1 攻，抽一张后切换本源',
  c000008: '移动满 7 格依档选发，适用里绪骰组',
  c000010: '与子同行累计发动 3／5／12／14 次可回复',
  c000011: '热忱携带卡可送墓手牌追伤，热忱道具可抽卡并增伤',
  c000013: '低同步时攻击及自然回复增加，免疫按同步阈值',
  c000016: '适用投掷可选合计 2，实抽二可选补抽',
  c000017: '开局可借攻击牌，合格攻击伤害 +1',
  c000018: '每个回合①②各一次。①非使用送墓时调整墓地，满足条件可造成3点理智伤害。②墓底牌正面置顶或置底。',
  c000019: '印刷费不大于 3 的牌伤害 +1，合格克制再 +1，双方主要阶段 1 可付 3 同步回收永续或盖卡',
  c000020: '跨同步阈值获得免费发动次数，上限 2',
  c000021: '准备结束依四色规则处理',
  c000022: '造成的伤害均为理智属性',
  c000023: '侵略道具首次伤害附带一段，移动道具后可指定追伤',
  c000024: '首次抽卡可回 1 音韵，卡效入手后可发动，处理时选一人失去 2 同步',
  c000025: '每回合首次累计实际移动满 8 格触发',
  c000027: '首次好运筛选服从必和声优先级',
  c000028: '可强制献祭，合格手牌献祭有首段伤害，整局可换位一次'
};

const signed = value => `${value > 0 ? '+' : ''}${value}`;
const percent = value => `${signed(value)}%`;
const end = {next: '待消耗', match: '本局', turn: '本回合', phase: '本阶段', graveyard: '在墓地时'};
const timeLeft = (duel, {clock, expires, seat}) => end[clock] ?? (clock === 'round'
  ? `剩 ${expires - duel.round} 轮` : `剩 ${expires - duel.actions[seat]} 次行动`);

// 仅给具有实际生产或消费路径的修正登记展示；值可能是整组骰面或分来源载荷。
const modifiers = {
  orderCap: ['音韵值上限', 'c000176', signed],
  defense: ['防御值', null, signed], attack: ['攻击分量', null, signed], optimizeAttack: ['攻击倍率', 'c000035', v => `×${v}`],
  weaknessRate: ['暴击率', 'c000054', percent], weaknessDamage: ['暴击伤害乘区', 'c000054', percent],
  overclockCrit: ['暴击伤害乘区', 'c000060', percent], overclock: ['超频', 'c000060', v => `限合格用卡透支 ${v} 音韵`],
  overload: ['过载', 'c000004', () => '因用牌进入墓地时抽 1'],
  useDiscount: ['下次费用', 'c000064', v => `${signed(-v)}／1 次（实付）`],
  lyrSkill: ['下次技能所需费', 'c000007', v => signed(-v)],
  nextRequiredUp: ['下次所需费用', 'c000046', signed],
  damageRhythm: ['受伤回音韵', null, signed], disarm: ['缴械', 'c000037', () => '限制侵略'],
  drunk: ['醉酒', 'c000034', () => '下一次非交通骰总点数减半向下取整'],
  cheerDice: ['控骰', 'c000055', v => `整组额度 ${signed(v)}`],
  cheerMove: ['鼓舞·位移×2', 'c000055', () => '可选用'],
  moveFixed: ['下次固定移动', 'c000125', v => `${v} 格`], moveDelta: ['下次位移', null, v => `${signed(v)} 格`],
  moveDirection: ['下次位移方向', 'c000098', v => v.direction < 0 ? '逆向' : '顺向'],
  doubleMove: ['下次位移×2', null, () => '待用'], cloverNext: ['移动后追加前进', 'c000100', () => '3 格'],
  diceReplacement: ['下次投掷', null, v => `${v.faces.join('＋')} 面${v.penalty ? ` · 判定伤害扣减 ${v.penalty}` : ''}${v.recover ? ` · 回 ${v.recover} 音韵` : ''}`],
  shardNext: ['造伤先扣同步', 'c000117', v => `${v} 点`], drinkCoin: ['下次造伤附带', 'c000071', () => '硬币判定'],
  ruriSummerBonus: ['下次热忱伤害', 'c000011', signed], crownBonus: ['下次判定伤害', 'c000092', signed],
  feedingLayer: ['投喂·最终伤害', 'c000053', v => '+' + Math.round(v * 25) + '%／层'],
  leisureHeal: ['持续回复', 'c000029', v => `${v.amount} 同步／回合`],
  judgmentBonus: ['判定伤害', 'c000010', signed], sandDamage: ['最终伤害', 'c000075', signed],
  sandRhythm: ['自然回复音韵', 'c000075', signed],
  finalMultiplier: ['最终伤害倍率', null, v => `×${v}`], attackPierce: ['合格攻击忽略护盾', null, signed],
  escapeNext: ['下次投掷调整合计', null, () => '可选 −1／0／+1'],
  lilyLeap: ['位移后可返回', null, v => `${v} 号格`], roadblock: ['路障', null, v => `${v} 号格`],
  yuRed: ['热忱 · 额外投掷', 'c000021', () => '可追加两次'], yuBlue: ['理智 · 单次道具', 'c000021', () => '抽一送一'],
  yuGrey: ['无序 · 双方', 'c000021', () => '禁止入手'], yuChaos: ['混沌 · 限制', 'c000021', () => '禁止使用混沌卡'],
  yunaMove: ['移动馈赠', 'c000023', () => '本回合已触发']
};
function maySeeSource(view, viewer, card) {
  return card && (card.seat === viewer || ['graveyard','publicGraveyard','inUse'].includes(card.zone)
    || explicitlyPublic(view, card));
}

export function projectBuffs(view, viewer, side, provenance = () => null) {
  const {duel, cards} = view, {seat, team} = side, out = [];
  // 面板定向也可传没有角色目录的最小宿主。
  if (team?.length !== 3 || !team.every(id => characterDefinitions[id])) return out;
  const {leader, specials} = characterLineup(team, side);
  const has = id => specials.some(c => c.id === id);
  const active = activeModifiers(view, seat);
  const permanent = id => cards.filter(c => c.seat === seat && c.definitionId === id && activePermanent(duel, c));
  const add = (label, value, duration, sourceId, cat = 'stat', detail, progress) => out.push({
    label, ...(value === undefined ? {} : {value}), duration, ...(sourceId ? {sourceId} : {}), cat,
    ...(detail ? {detail} : {}), ...(progress ? {progress} : {})
  });
  const stat = (label, value, sourceId, suffix = signed, duration = '当前有效') => {
    if (value || label === '攻击力' || label === '防御') add(label, suffix(value), duration, sourceId, value < 0 ? 'debuff' : 'stat');
  };
  const counter = (label, count, cap, duration, sourceId, detail) => add(label, `${count}/${cap}`, duration, sourceId,
    'progress', detail, {value: count, max: cap});
  const used = (label, marker, sourceId, time = '本回合', value = duel.turn) =>
    add(label, marker === value ? '已使用' : '可用次数 1', time, sourceId, 'pending', '实际发动以当前规则询问与合法动作为准');

  add(leader.name + '·被动', undefined, '当前队长', leader.id, 'passive', leader.id === 'c000007' && side.lyrOrigin
    ? 'Huginn&Muninn · 每回合选一项，每轮每项一次' : leaderRules[leader.id] ?? abilities[leader.id]);
  if (team.includes('c000007')) {
    const types = side.lyrTypes ?? [];
    if (side.lyrOrigin) {
      add('本源 · 攻击力', signed(side.lyrAttack), '本局 · 已计入攻击合计', 'c000007');
      if (leader.id === 'c000007') {
        used('双鸦 · 选项共用', side.lyrOptionTurn, leader.id);
        for (const [key, name] of [['lyrEvent','① 事件'],['lyrReturn','② 归还'],['lyrInspect','③ 侦察']])
          used('本源' + name, side.lyrRounds?.[key], leader.id, '本轮', duel.round);
      }
    } else {
      counter('自我之源', types.length, 4, '本局', 'c000007', '已收集属性　' + (types.join('、') || '暂无'));
      if (liberator(side)) {
        used('世界解放者① · 自己主要阶段 1 换牌', side.lyrExchangeTurn, leader.id);
        if (types.length >= 4) used('世界解放者② · 变身', side.lyrAwakenTurn, leader.id);
      }
    }
  }
  for (const {id, name} of specials) {
    if (id === leader.id && !leaderRules[id] && abilities[id]) continue;
    if (abilities[id]) add(`${name} SP`, undefined, '编组有效', id, 'passive', id==='c000007' && side.lyrOrigin ? '每回合使用携带卡后可永久加 1 攻' : abilities[id]);
  }
  if (has('c000012') || team.includes('c000012')) add('破坏者计数', '按 2 名', '当前编组', 'c000012');
  if (!['setup', 'opening'].includes(duel.status)) {
    if (has('c000002')) add('入间枫开局三选二', '已结算', '本局', 'c000002', 'passive');
    if (leads(side, 'c000017')) add('开局借入攻击牌', '开局已处理', '本局', 'c000017', 'passive');
  }

  if (leader.id === 'c000169') used('学生会长的从容', side.kanonRound, leader.id, '本轮', duel.round);
  if (leader.id === 'c000171') used('伊吕波①②共用', side.irohaTurn, leader.id);
  if (has('c000170')) used('玲奈 SP · 离区回复', side.renaTurn, 'c000170');
  if (side.neutralBan >= duel.turn) add('禁用无序卡', undefined, side.neutralBan === duel.turn ? '本回合' : '至下个玩家回合结束', 'c000169', 'debuff');
  if (side.orderJump === duel.turn && side.position.kind === 'tile') add('原地跳跃', '待处理', '本回合', 'c000173', 'pending');
  if (side.orderLock?.round === duel.round) {
    add('发令检索卡禁用', undefined, '本轮', 'c000174', 'debuff');
    if (viewer === seat) out.at(-1).restricted = cards.filter(c => c.seat === seat &&
      side.orderLock.ids.includes(c.id) && ['hand','faceDown'].includes(c.zone)).map(c => c.definitionId);
  }
  if (side.sacrificeBonus != null) add('献祭额外回复音韵', '+1',
    duel.actions[seat] === side.sacrificeBonus ? '本回合' : '至受益方下个回合结束', 'c000174');
  if (side.nameLock?.turn === duel.turn) {
    add('回收卡同名禁用', undefined, '本回合', 'c000175', 'debuff');
    if (viewer === seat) out.at(-1).restricted = [side.nameLock.id];
  }
  if (side.cannotTarget?.turn === duel.turn) add('用卡不能指定发令者', side.cannotTarget.target === viewer ? '你' : '对手', '本回合', 'c000175', 'debuff');
  if (side.orderPrepare) add('发令补给', '多抽 1 张、额外回 4 音韵', '下个准备阶段', 'c000176', 'pending');
  for (const [id, turn] of Object.entries(side.orderUsed ?? {})) {
    if (turn === duel.turn) used('发令卡同名次数', turn, id);
  }

  const attack = effectiveAttack(view, seat);
  const domain = domainActive(view, seat);
  stat('攻击力', attack, null, signed, '累计属性及当前修正');
  stat('防御', (side.defense ?? 0) + modifierTotal(view, seat, 'defense'), null, signed, '当前合计');
  const accumulated = (side.attack ?? 0) - (initialAttack(team) || 0) - (side.lyrAttack || 0);
  if (accumulated) add('累计攻击', signed(accumulated), '基础及永久加成');
  if (side.defense) add('累计防御', signed(side.defense), '基础及永久加成');
  if (initialAttack(team)) add('初始攻击', signed(initialAttack(team)), '已计入累计攻击', 'c000011');
  if (frostLow(side)) add('低同步攻击', '+4', '同步不高于 14 · 已计入攻击合计', 'c000013');
  stat('暴击率', side.crit, null, percent, '升级累计');
  stat('自然回复音韵', side.regeneration, null, percent, '升级累计');
  if (has('c000025')) { stat('自然回复音韵', 50, 'c000025', percent); stat('理智伤害', 1, 'c000025'); }
  if (has('c000013')) stat('自然回复音韵', 1, 'c000013');
  if (frostLow(side)) stat('自然回复音韵', 4, 'c000013');
  stat('自然回复音韵', yuNaturalRhythm(side), 'c000021');
  if (leads(side, 'c000021')) stat('判定伤害', 1, 'c000021');
  if (has('c000008')) stat('判定伤害', 1, 'c000008');
  if (has('c000020')) stat('克制伤害', 1, 'c000020');
  if (has('c000006')) stat('暴击伤害', 1, 'c000006');
  if (leads(side,'c000022')) add('伤害属性', '理智', '所有伤害', 'c000022');
  if (duel.modifiers.some(m=>m.seat===seat && m.kind==='yuBlue')) {
    stat('判定伤害', 1, 'c000021');
    add('对其他玩家的属性伤害', '−3', '本回合', 'c000021');
  }
  if (side.yuRecovery) add('下次回复音韵', signed(side.yuRecovery), '实际回复时消耗', 'c000021','pending');
  if (side.yuSkipDraw) add('下次抽卡', '跳过', '一次抽卡事件', 'c000021','pending');
  if (has('c000015')) {
    const steps=side.springWalk?.turn===duel.turn?side.springWalk.steps:0;
    counter('小春 SP · 位移',steps,[6,12,18,30].find(n=>n>steps)??30,'本回合','c000015');
  }
  if (leads(side,'c000023')) {
    used('羽奈 · 侵略道具追伤',side.yunaHitTurn,'c000023');
    used('羽奈 · 移动道具追伤',side.yunaMoveTurn,'c000023');
  }
  if (has('c000023')) add('侵略道具伤害', signed(1), '限合格伤段', 'c000023');
  if (has('c000005')) add('热忱牌伤害', signed(1) + '／可忽略 1 防御', '限合格伤段', 'c000005');
  if (leads(side, 'c000019')) add('低印刷费牌伤害', '+1／合格克制另 +1', '限印刷费≤3', 'c000019');
  if (leads(side, 'c000017')) add('攻击牌伤害', '+1', '限合格攻击', 'c000017');
  if (has('c000018')) {
    used('往昔羽奈 SP · 首段伤害', side.yunaDamageTurn, 'c000018');
    if (side.yunaDamageTurn !== duel.turn) stat('公开牌加伤', publicCount(view, seat), 'c000018');
    else add('当前公开牌数', String(publicCount(view, seat)), '本回合加伤已消耗', 'c000018');
  }

  if (permanent('c000079').length) stat('判定伤害', 1, 'c000079', signed, '正面在场');
  if (permanent('c000094').length) used('雷閃·牌顶送墓', permanent('c000094')[0].activeTurn, 'c000094');
  if (permanent('c000093').length) used('死灵令牌·弃牌增伤', side.tokenTurn, 'c000093');
  if (permanent('c000077').length) {
    stat('理智伤害', 1, 'c000077', signed, '正面在场');
    add('臂章控骰额度', signed(permanent('c000077').length), '0–13 号格的合格投掷', 'c000077');
  }
  const wolves = Number(permanent('c000089').length > 0) + Number(cards.some(c => c.seat !== seat
    && c.definitionId === 'c000089' && activePermanent(duel, c)));
  stat('最终伤害', 1 * wolves, 'c000089', signed, '狼牙正面在场');
  for (const card of permanent('c000085')) {
    add('血之佑戒', '自然回复 +' + 2 + ' · 上限 +2', '正面在场', card.definitionId);
    used('红泪戒增伤', card.stay?.ringTurn, card.definitionId);
  }
  for (const card of permanent('c000084')) add('智能手机', `剩 ${phoneCredits(card.stay ?? {}, duel.turn)} 次`, '本回合 · 正面在场', card.definitionId, 'pending');
  if (permanent('c000078').length) {
    add('双鸦回收', side.ravensUsed ? '已使用' : '剩 1 次', '本局', 'c000078', 'pending');
    add('侵略费用', '−1', '正面在场', 'c000078');
  }
  for (const card of permanent('c000088')) {
    const count = card.stay?.concertTurn === duel.turn ? card.stay.concertCount ?? 0 : 0;
    if (duel.seat === seat) counter('永奏进行曲·入墓', count % 3, 3, '本回合', card.definitionId,
      `已计 ${count} 张个人入墓，已处理 ${card.stay?.concertTurn === duel.turn ? card.stay.concertUsed ?? 0 : 0} 档`);
  }
  for (const card of permanent('c000087')) counter('直尺累计', card.stay?.moveTurn === duel.turn ? card.stay.steps ?? 0 : 0, 6, '本回合 · 正面在场', card.definitionId);
  if (active.some(m => m.kind === 'biyiDomain')) {
    const m = active.find(m => m.kind === 'biyiDomain');
    add('比翼恋理·领域', domain ? '当前受益' : '当前不适用', timeLeft(duel, m), 'c000063', 'stat',
      '攻击 ×1.5、热忱克制项倍增、判定 +1、自然回复 +1；合格首次音韵抽牌减费');
  }

  const allowance = sacrificeAllowance(duel, seat, cards);
  add('献祭次数', `剩 ${Math.max(0, allowance - (side.sacrificed ?? 0))}/${allowance}`, '本回合');
  if (side.core) add('引导核心', `×${side.core}`, '当前持有');
  if (side.greedMarks) counter('贪欲烙印', side.greedMarks, 7, '当前持有', 'c000130', '获得音韵和受到最终伤害都按标记加值');
  if (leads(side, 'c000020')) add('免费使用', `剩 ${side.freeUses ?? 0}/2`, '成功免费用卡消费', 'c000020', 'pending');
  if (leads(side, 'c000008') || leads(side, 'c000015')) {
    const rio = leads(side, 'c000008'), value = side.walkTally?.turn === duel.turn ? side.walkTally.steps : 0;
    counter(rio ? '里绪累计' : '小春累计', value, rio ? 7 : 4, '本回合', leader.id);
    if (!rio) add('先机', `${side.initiative ?? 0}/6`, '当前持有', leader.id, 'pending', `下次追加掷骰需 ${initiativeCost(side, duel.turn)} 先机`);
  }
  if (leads(side, 'c000025')) counter('水着枫累计', side.kaedeWalk?.turn === duel.turn ? side.kaedeWalk.steps : 0, 8, '本回合', leader.id);
  if (leads(side, 'c000010')) {
    const count = side.ruriCount ?? 0, next = [3, 5, 12, 14].find(n => n > count) ?? 14;
    counter('琉璃·与子同行', count, next, '本局', leader.id, '累计发动次数，无效也计入');
  }
  if (has('c000017')) used('XHZD·结束付款', side.xhzPaymentTurn, 'c000017');
  if (leads(side, 'c000018')) {
    used('憧憬的正义① · 调整墓地', side.graveOrderTurn, leader.id);
    used('憧憬的正义② · 墓底回组', side.graveTopTurn, leader.id);
  }
  if (leads(side, 'c000028')) {
    used('万圣里绪·强制献祭', side.rioForceRound, leader.id, '本轮', duel.round);
    used('万圣里绪·换位', !!side.rioSwapUsed, leader.id, '本局', true);
    used('万圣里绪·首段伤害', side.rioStrikeTurn, leader.id);
  }
  if (has('c000028')) used('万圣里绪·首次献祭', side.rioFirstSacrifice, 'c000028');
  if (has('c000019')) used('万圣琉璃·离区抽牌', side.halloweenDrawTurn, 'c000019');
  if (leads(side, 'c000009')) used('莉莉·墓地底回收', side.lilyTurn, leader.id);
  if (has('c000011')) used('水着琉璃·热忱回音韵', side.summerDamageTurn, 'c000011');
  if (has('c000027')) {
    used('水着里绪·首投', !!side.rioFirstRoll, 'c000027', '本局', true);
  }
  if (leads(side,'c000004') && side.melody?.length) add('乐曲所需费序列', side.melody.join(' → '), '跨用牌累计至三张', leader.id, 'progress');

  for (const m of active) {
    const spec = modifiers[m.kind];
    if (!spec) continue;
    const card = m.sourceId && cards.find(c => c.id === m.sourceId);
    if (m.sourceId && !maySeeSource(view, viewer, card)) continue;
    const [label, known, format] = spec, origin = provenance(viewer, m.id);
    const negative = ['disarm', 'drunk', 'nextRequiredUp'].includes(m.kind) || typeof m.value === 'number' && m.value < 0;
    const sourceId = card?.definitionId ?? origin ?? known;
    add(label, format(m.value), timeLeft(duel, m), sourceId, negative ? 'debuff' : m.clock === 'next' ? 'pending' : 'stat');
  }
  for (const card of cards.filter(c => c.seat === seat && maySeeSource(view, viewer, c))) {
    if (viewer === seat && card.zone === 'hand' && has('c000024') && card.effectHand) {
      add('本次在手所需费', '-1', '本次手牌停留', card.definitionId, 'pending');
    }
    if (viewer === seat && card.zone === 'hand' && card.studySeat === seat && team.includes('c000024')) {
      add('查阅·实付', '-1', '本次手牌停留', card.definitionId, 'pending');
    }
    if (viewer === seat && card.zone === 'hand' && card.aoiOpening && !card.aoiUsed) {
      add('初始牌组首次所需费', '-1', '此牌本局首次使用', card.definitionId, 'pending');
    }
    if (viewer === seat && card.zone === 'hand' && card.cheerUses && card.definitionId === 'c000055') {
      add('鼓舞累计实付', signed(-card.cheerUses), '下次使用按当前费用公式', card.definitionId, 'pending');
    }
    if (card.definitionId === 'c000108' && card.zone === 'graveyard') {
      counter('神乐铃·入墓次数', Math.min(9, card.graveEntries ?? 0), 9, '本卡使用时取快照', card.definitionId);
    }
  }
  return out;
}
