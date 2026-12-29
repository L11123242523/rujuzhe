import {frozen} from './player.js';
import {activePermanent} from './modifiers.js';
import {accept, changeField, chooseField, chooseOne, choosePlayer, defer, processingCard, fieldTargets, paidGraveRecovery, personalSearch, removedOptions, resource, rhythm, searchMove, searchToHand, breakReceipt, warrantTargets, chooseReceipt, chooseSacrifice, drawUpTo, selectableHand, hasTag, hasAttribute, sameAttribute, sameReceipt} from './effects.js';
import {takePublic} from './triggers.js';
import {playerSelection} from './cards-carried.js';
import {coinDamage, dealDamage, effectiveAttack} from './combat.js';
import {directionTo, goTo, moveBy} from './board.js';
import {tiles} from './board-data.js';
import {countRole, countSupportCharacters} from './cards-characters.js';
import {lensDeltas} from './chain-responses.js';

const main = ['main1', 'main2'], all = ['prepare', 'main1', 'roll', 'main2', 'end'];
const item = (id, name, cost, attribute, effect, extra = {}) => ({card: {id, name, cost, attribute,
  category: '道具/单次', phases: main, ownOnly: true, ...extra}, effect});
const movementModifier = (seat, kind, value, clock = 'next', replace = true) => ({
  type: 'modifierAdd', spec: {seat, kind, value, duration: {kind: clock}, replace}
});
const mapOptions = tiles.map(tile => ({id: String(tile.id), label: tile.name}));

export const saintSentEligible = ({reason, cardEffect}) =>
  cardEffect || ['sacrifice', 'drop', 'destroy', 'card-effect'].includes(reason);

function replacement(id, name, faces, penalty, recover) {
  return item(id, name, 1, '无序', {prepare: playerSelection(name + ':玩家'), run(ctx) {
    ctx.duelCommit([{type: 'modifierAdd', spec: {seat: ctx.selection.target, kind: 'diceReplacement', value: {faces, penalty, recover},
      duration: {kind: 'next'}, replace: true}}]);
  }}, {tag: '投掷'});
}

const personal = (view, seat, zones) => view.cards.filter(c => c.seat === seat && !c.public && zones.includes(c.zone));
const hand = (view, seat) => view.zones[seat].hand.map(id => view.cards.find(c => c.id === id));
const crownHand = (view, seat) => hand(view, seat).filter(card => !card.public && !card.use);
const crownRemoved = view => view.cards.filter(card => card.zone === 'removed' && !card.public && !card.use);
const crownSource = (view, damage, committed = false) => view.cards.find(c => c.id === damage.crown?.id && c.seat === damage.seat
  && activePermanent(view.duel, c) && c.stay.id === damage.crown.stayId && (committed || c.crownTurn !== view.duel.turn));

export function crownOptions(view, damage, committed = false) {
  if (!crownSource(view, damage, committed)) return [];
  return [...(crownHand(view, damage.seat).length ? ['repeat'] : []), ...(crownRemoved(view).length ? ['top'] : [])];
}

export async function crownFollow(ctx, damage, branch, committed = false) {
  const {seat} = damage, view = ctx.view(), source = crownSource(view, damage, committed);
  if (!source || !crownOptions(view, damage, committed).includes(branch)) return;
  const claim = committed ? [] : [{type: 'crownUse', seat, cardId: source.id, stayId: source.stay.id}];
  if (branch === 'repeat') {
    const candidates = crownHand(view, seat), removed = candidates[ctx.randomInt(candidates.length)];
    ctx.duelCommit([...claim, moveCard(removed, 'removed', 'crown-random')]);
    const original = view.rolls?.find(roll => roll.id === damage.rollId);
    const base = original ? original.dice.reduce((total, die) => total + die.point, 0) : damage.base;
    await dealDamage(ctx, {seat, target: damage.target, kind: 'judgment', base, definitionId: 'c000092', sourceId: source.id});
  } else {
    const pool = crownRemoved(view), options = removedOptions(pool, seat).map((choice, i) =>
      ({...choice, label: pool[i].seat.toUpperCase() + ' 座移出区'}));
    const id = await chooseOne(ctx, seat, '极夜冠:牌顶', options);
    const card = pool[options.findIndex(option => option.id === id)];
    if (card && crownSource(ctx.view(), damage, committed)) ctx.duelCommit([...claim, {...moveCard(card, 'deck', 'crown-top'), faceUpTop: true},
      movementModifier(seat, 'crownBonus', 1, 'next', false)]);
  }
}

const swordSource = (view, damage, claimed) => view.cards.find(c => c.id === damage.sword?.id && c.seat === damage.seat
  && activePermanent(view.duel, c) && c.stay.id === damage.sword.stayId && (c.stay.swordTurn === view.duel.turn) === claimed);

export function swordOptions(view, damage, printed, claimed = false) {
  if (!swordSource(view, damage, claimed)) return [];
  return [...(fieldTargets(view, printed, 'break').length ? ['break'] : []),
    ...(view.zones[damage.seat].deck.length ? ['draw'] : [])];
}

export async function swordFollow(ctx, damage, claimed = false) {
  const {seat} = damage, printed = id => ctx.printed(id), options = swordOptions(ctx.view(), damage, printed, claimed);
  if (!options.length) return;
  const branch = await chooseOne(ctx, seat, '妖刀:追加分支', options);
  const target = branch === 'break' ? await chooseField(ctx, seat, '妖刀:追加破坏', 'break') : null;
  const source = swordSource(ctx.view(), damage, claimed);
  if (!source || !swordOptions(ctx.view(), damage, printed, claimed).includes(branch) || branch === 'break' && !target) return;
  const claim = claimed ? null : {type: 'swordUse', cardId: source.id, stayId: source.stay.id};
  if (branch === 'draw') {
    await ctx.drawOperations([...(claim ? [claim] : []), {type: 'draw', seat, count: 1, cardEffect: true}, resource(seat, 'sync', -3)]);
  } else if (changeField(ctx, 'break', target, claim)) {
    await ctx.applyNow();
    ctx.duelCommit([resource(seat, 'sync', -3)]);
  }
}
const canDraw = (view, seat, count) => view.zones[seat].deck.length + view.zones[seat].graveyard.length >= count;
const bladeTargets = (view, printed) => fieldTargets(view, printed, 'break');
function bottomRecovery(view, seat, sourceId, printed) {
  const cards = hand(view, seat);
  if (!cards.some(card => card.id === sourceId) || !canDraw(view, seat, 2)) return 0;
  if (cards.length === 1) return 10;
  const color = printed('c000097').attribute;
  return cards.every(card => card.id === sourceId || !card.public && hasAttribute(printed(card.definitionId), color)) ? 6 : 0;
}
const drawable = view => view.duel.sides.filter(s => view.zones[s.seat].deck.length).map(s => s.seat);
const listed = (view, seat, printed) => personal(view, seat, ['deck', 'graveyard', 'removed'])
  .filter(c => !c.use && printed(c.definitionId)?.cost <= 2);
const carried = (view, seat, zones, printed) => personal(view, seat, zones).filter(c => printed(c.definitionId)?.category === '携带');
// 绿杖不能靠自己解锁②。入链后再按结算时的效果处理区选牌。
const hasWandTarget = (view, seat, sourceId) => view.cards.some(c => c.seat === seat && c.id !== sourceId && processingCard(c));
const sendable = (ctx, view) => fieldTargets(view, id => ctx.printed(id), 'send', ctx.seat)
  .filter(card => card.zone !== 'hand' || selectableHand(view, ctx.seat).includes(card));
const wandBranches = (view, seat, sourceId) => [
  ...(drawable(view).length ? ['draw'] : []),
  ...(hasWandTarget(view, seat, sourceId) ? ['area'] : []),
  ...(personal(view, seat, ['graveyard']).length ? ['exchange'] : [])
];
const moveCard = (card, to, reason) => ({type: 'move', seat: card.seat, cardId: card.id, from: card.zone, to, reason});
const sendCard = (card, reason = 'card-effect') => moveCard(card, card.public ? 'publicGraveyard' : 'graveyard', reason);
const otherPlayer = ctx => ctx.view().duel.sides.filter(side => side.seat !== ctx.seat).map(side => side.seat);

async function pickCard(ctx, key, cards, blind = false) {
  if (!cards.length) return null;
  const pool = blind ? cards : cards.slice().sort((a, b) => a.zone.localeCompare(b.zone) || a.definitionId.localeCompare(b.definitionId));
  const options = pool.map((c, index) => ({id: 'slot-' + (index + 1),
    ...((typeof blind === 'function' ? blind(c) : blind) ? {} : {definitionId: c.definitionId, zone: c.zone})}));
  const picked = await chooseOne(ctx, ctx.seat, key, options);
  const source = pool[options.findIndex(o => o.id === picked)];
  return ctx.view().cards.find(c => c.id === source.id && c.seat === source.seat && c.zone === source.zone) ?? null;
}

async function runWand(ctx) {
  const {seat, selection: {branch}} = ctx, view = ctx.view();
  if (branch === 'draw') {
    const seats = drawable(view);
    if (!seats.length) return;
    const target = await chooseOne(ctx, seat, '绿杖:抽牌玩家', seats);
    if (!ctx.view().zones[target].deck.length) return;
    await ctx.drawOperations([{type: 'draw', seat: target, count: 1, cardEffect: true}]);
    await moveBy(ctx, seat, -2);
  } else if (branch === 'area') {
    const pool = sendable(ctx, view).filter(card => card.zone !== 'hand');
    const source = await pickCard(ctx, '绿杖:区域送墓', pool);
    if (!source || !changeField(ctx, 'send', breakReceipt(source))) return;
    await ctx.applyNow();
    await moveBy(ctx, seat, 3);
  } else {
    const returned = await pickCard(ctx, '绿杖:墓地回手', personal(view, seat, ['graveyard']));
    if (!returned) return;
    ctx.duelCommit([moveCard(returned, 'hand', 'effect')]);
    await ctx.applyNow();
    const sent = await pickCard(ctx, '绿杖:手牌送墓', hand(ctx.view(), seat));
    if (!sent) return;
    ctx.duelCommit([sendCard(sent)]);
    await ctx.applyNow();
    const a = ctx.printed(returned.definitionId), b = !sent.public && ctx.printed(sent.definitionId);
    if (a && b && (sameAttribute(a, b) || a.cost === b.cost) && await accept(ctx, seat, '绿杖:回复音韵')) ctx.recoverRhythm(1);
  }
}

export function pageOptions(view, seat, printed) {
  const pool = zones => carried(view, seat, zones, printed).filter(c => !c.use);
  return {recover: view.duel.modifiers.some(m => m.kind === 'yuGrey') ? [] : pool(['graveyard', 'removed']),
    send: pool(['hand'])};
}
async function pageSent(ctx, {seat, reason, cardEffect}, declared) {
  if (!cardEffect && !['card-effect', 'drop', 'destroy'].includes(reason)) return;
  const view = ctx.view(), printed = id => ctx.printed(id);
  const pools = pageOptions(view, seat, printed), options = Object.keys(pools).filter(k => pools[k].length);
  if (!options.length || !declared && !await accept(ctx, seat, '残页:墓地SP')) return;
  const branch = declared ?? await chooseOne(ctx, seat, '残页:SP分支', options);
  if (!options.includes(branch)) return;
  const source = await pickCard(ctx, '残页:携带牌', pools[branch]);
  if (!source) return;
  ctx.duelCommit(branch === 'recover' ? [moveCard(source, 'hand', 'effect'), resource(seat, 'sync', -2)]
    : [sendCard(source), rhythm(seat, 3)]);
}

const gloveDeck = (view, seat) => personalSearch(view, seat, () => true, ['deck']);
const gloveGrave = (view, seat) => view.cards.filter(c => c.seat !== seat && c.zone === 'graveyard' && !c.public && !c.use);
const gloveBranches = (view, seat, roll) => [
  ...(gloveDeck(view, seat).length ? [{id: 'search', label: '检索个人牌组'}] : []),
  ...(roll ? [{id: 'points', label: '修改掷骰结果'}] : []),
  ...(gloveGrave(view, seat).length ? [{id: 'return', label: '洗回对手墓地一张'}] : [])
];

const ownSide = (view, seat) => view.duel.sides.find(side => side.seat === seat);
const chooseDamagePlayer = (ctx, key) => choosePlayer(ctx, ctx.seat, key, ctx.view().duel.sides.map(side => side.seat));
const ravensTargets = (view, seat, printed) => personalSearch(view, seat,
  id => hasTag(printed(id), '侵略'), ['graveyard', 'removed']);
const artTargets = (view, seat, printed) => personalSearch(view, seat,
  id => hasAttribute(printed(id), '混沌'), ['deck']);
const artReturn = (view, seat, sourceId) => personalSearch(view, seat, () => true, ['removed'])
  .filter(card => card.id !== sourceId);
const phoneOptions = (view, seat) => [{id: 'attack', label: '永久增加 1 攻击'}, ...(selectableHand(view, seat).length
  ? [{id: 'damage', label: '送一张手牌入墓，然后造成理智伤害'}] : [])];

export const itemCards = frozen({
  c000089: {...item('c000089', '狼牙鹰爪', 7, '热忱', {async run(ctx) {
    const {seat} = ctx;
    const recovered = await searchToHand(ctx, '狼牙:回收侵略', card => hasTag(card, '侵略'), false, {zones: ['graveyard']});
    if (!recovered) return;
    const pool = sendable(ctx, ctx.view());
    const target = await chooseReceipt(ctx, seat, '狼牙:可选送墓后抽牌', pool, true);
    if (target && changeField(ctx, 'send', target)) { await ctx.applyNow(); await drawUpTo(ctx, seat, 1); }
  }}, {category: '道具/永续', tag: '侵略', active: 'wolf', image: 'assets/images/ui2/card_langya_yingzhua.webp?v=9'}),
  permanentEffect: {}},
  c000106: item('c000106', '魔法蓝图', 2, '无序', {}, {tag: '战术', image: 'assets/images/ui2/img_oPYSlc1pF5.webp?v=8'}),
  c000078: {...item('c000078', 'Huginn&Muninn', 7, '混沌', {run(ctx) {
    ctx.duelCommit([resource(ctx.seat, 'attack', 3)]);
  }}, {category: '道具/永续', tag: '战术', active: 'ravens', image: 'assets/images/ui2/img_d6WbOr2gL9.webp?v=11'}),
  permanentEffect: {
    available: (view, seat, _id, printed) => view.rhythm[seat].value >= 3 && ravensTargets(view, seat, printed).length > 0,
    async run(ctx) {
      if (await searchToHand(ctx, '双鸦:回收侵略', card => hasTag(card, '侵略'), false, {zones: ['graveyard', 'removed']})) {
        const bonus = Math.floor(effectiveAttack(ctx.view(), ctx.seat) / 2);
        if (bonus) ctx.duelCommit([resource(ctx.seat, 'attack', bonus)]);
      }
    }
  }},
  c000084: {...item('c000084', '智能手机', 4, '理智', {run(ctx) {
    ctx.duelCommit([resource(ctx.seat, 'gold', 2000)]);
  }}, {category: '道具/永续', tag: '丰沛', active: 'phone', image: 'assets/images/ui2/img_1oUPlAbKu4.webp?v=8'}),
  permanentEffect: {
    available: (view, seat) => ownSide(view, seat).gold >= 700,
    async prepare(ctx) {
      const [branch] = await ctx.prepareChoice({key: '手机:等价交换', options: [...phoneOptions(ctx.view(), ctx.seat),
        {id: 'skip', label: '放弃发动'}]});
      return branch === 'skip' ? {kind: 'cancel'} : {kind: 'ready', selection: {branch}};
    },
    recheck: (view, seat, _id, choice) => phoneOptions(view, seat).some(option => option.id === choice?.branch),
    async run(ctx) {
      const {seat, selection: {branch}} = ctx;
      if (branch === 'attack') { ctx.duelCommit([resource(seat, 'attack', 1)]); return; }
      const receipt = await chooseReceipt(ctx, seat, '手机:手牌送墓', selectableHand(ctx.view(), seat));
      if (!receipt || !changeField(ctx, 'send', receipt)) return;
    await ctx.applyNow();
      const target = await chooseDamagePlayer(ctx, '手机:理智伤害对象');
      await dealDamage(ctx, {seat, target, kind: 'fixed', base: 3, attribute: '理智', definitionId: 'c000084'});
    }
  }},
  c000088: {...item('c000088', '永奏进行曲', 6, '无序', {async run(ctx) {
    const {seat} = ctx;
    await drawUpTo(ctx, seat, 2);
    const cards = sendable(ctx, ctx.view());
    const receipt = await chooseReceipt(ctx, seat, '乐曲:手牌或区域送墓', cards);
    if (receipt) changeField(ctx, 'send', receipt);
  }}, {category: '道具/永续', tag: '声乐', active: 'concert', image: 'assets/images/ui2/img_LPcsEHSUna.webp?v=14'}),
  permanentEffect: {
    async prepare(ctx) {
      const [choice] = await ctx.prepareChoice({key: '乐曲:每三张选发',
        options: [{id: 'yes', label: '发动'}, {id: 'no', label: '放弃发动'}]});
      return choice === 'yes' ? {kind: 'ready'} : {kind: 'cancel'};
    },
    async run(ctx) {
      const {seat} = ctx, target = await chooseDamagePlayer(ctx, '乐曲:无序伤害对象');
      await dealDamage(ctx, {seat, target, kind: 'fixed', base: 3, attribute: '无序', definitionId: 'c000088'});
    }
  },
  graveEffect: {syncCost: 4, run: ctx => drawUpTo(ctx, ctx.seat, 1)}},
  c000122: item('c000122', '再来一次招待券', 2, '热忱', {async run(ctx) {
    const {seat} = ctx, count = countSupportCharacters(ownSide(ctx.view(), seat).team, ownSide(ctx.view(), seat)) === 3 ? 2 : 1;
    for (let i = 0; i < count && ctx.view().duel.status === 'playing'; i++) await takePublic(ctx, seat, 'gift');
  }}, {tag: '声乐', image: 'assets/images/ui2/img_1CBBfStonz.webp?v=9'}),
  c000131: {...item('c000131', '镌刻的艺术', 0, '混沌', {async run(ctx) {
    await searchToHand(ctx, '艺术:检索混沌', card => hasAttribute(card, '混沌'), false, {zones: ['deck']});
  }}, {tag: '战术', alternateAttributes: ['无序'], syncCost: 7, fixedRhythm: 0, image: 'assets/images/ui2/img_VK0GAj3BqV.webp?v=12',
    available: (view, seat, _sourceId, printed) => artTargets(view, seat, printed).length > 0}),
  graveEffect: {available: (view, seat, _printed, sourceId) => artReturn(view, seat, sourceId).length > 0,
    async run(ctx) {
      const {seat, sourceId} = ctx, cards = artReturn(ctx.view(), seat, sourceId);
      const receipt = await chooseReceipt(ctx, seat, '艺术:墓地SP选移出牌', cards);
      if (!receipt) return;
      const card = cards.find(c => c.id === receipt.id);
      const branch = hasAttribute(ctx.printed(card.definitionId), '混沌')
        ? await chooseOne(ctx, seat, '艺术:混沌牌去向', [{id: 'graveyard', label: '放回墓地'}, {id: 'hand', label: '加入手牌'}])
        : 'graveyard';
      const current = artReturn(ctx.view(), seat, sourceId).find(c => c.id === receipt.id);
      if (current && Object.entries(breakReceipt(current)).every(([key, value]) => receipt[key] === value)) {
        ctx.duelCommit([{...moveCard(current, branch, 'card-effect'), cardEffect: true}]);
      }
    }
  }},
  c000077: item('c000077', '风纪委员臂章', 4, '理智', {async run(ctx) {
    const target = await choosePlayer(ctx, ctx.seat, '臂章:入场伤害对象', otherPlayer(ctx));
    await dealDamage(ctx, {seat: ctx.seat, target, kind: 'fixed', base: 3, attribute: '理智',
      definitionId: 'c000077', itemAggression: true});
  }}, {category: '道具/永续', tag: '侵略', image: 'assets/images/ui2/img_WRw1FlKIMG.webp?v=10'}),
  c000116: item('c000116', '搜查令', 3, '理智', {async run(ctx) {
    const {seat} = ctx, eligible = warrantTargets(ctx.view(), seat);
    if (!eligible.length) return;
    const [target] = otherPlayer(ctx);
    await ctx.designatePlayers([target]);
    const view = ctx.view(), pool = warrantTargets(view, seat);
    if (!pool.length) return;
    const options = pool.map((card, i) => ({id: 'slot-' + (i + 1), definitionId: card.definitionId}));
    const inspected = hand(view, target).filter(card => card.public).map(card => ({definitionId: card.definitionId}));
    const [answer] = await ctx.requireChoice({key: '搜查令:私查手牌', options, inspected});
    const selected = pool[options.findIndex(option => option.id === answer)];
    const applied = ctx.duelCommit([{type: 'temporaryExile', kind: 'warrant', target: breakReceipt(selected), sourceId: ctx.sourceId}]);
    if (applied.some(e => e.type === 'cardMoved' && e.cardId === selected.id)) {
      const base = ctx.view().zones[target].removed.length + 1;
      await dealDamage(ctx, {seat, target, kind: 'fixed', base, definitionId: 'c000116', attribute: '理智', itemAggression: true});
    }
  }}, {tag: '侵略', cover: 'full', image: 'assets/images/ui2/img_sxdAPzKsvO.webp?v=9',
    available: (view, seat) => warrantTargets(view, seat).length > 0}),
  c000115: item('c000115', '特制手套', 3, '理智', {
    async prepare(ctx) {
      const options = gloveBranches(ctx.view(), ctx.seat, ctx.canBindRoll());
      if (!options.length) return false;
      const [branch] = await ctx.prepareChoice({key: '手套:分支', options});
      return {kind: 'ready', selection: {branch}};
    },
    async run(ctx) {
      const {seat, selection: {branch}} = ctx;
      if (branch === 'search') {
        await searchToHand(ctx, '手套:私下检索', () => true, false, {zones: ['deck']});
        return;
      }
      if (branch === 'points') {
        if (ctx.rollTargetValid()) ctx.modifyRollPoints(await ctx.requireDiceValues());
        return;
      }
      const pool = gloveGrave(ctx.view(), seat);
      if (!pool.length) return;
      const id = await chooseOne(ctx, seat, '手套:对手墓地洗回', pool.map(card =>
        ({id: card.id, definitionId: card.definitionId, zone: card.zone})));
      const card = pool.find(c => c.id === id);
      ctx.duelCommit([{type: 'shuffleGraveCard', seat: card.seat, cardId: id, graveEntry: card.graveEntries}]);
    }
  }, {tag: '战术', cover: 'full', rollBranches: gloveBranches, image: 'assets/images/ui2/img_IqtKa1PoPL.webp?v=8'}),
  c000117: item('c000117', '结晶碎弧', 7, '理智', {
    async prepare(ctx) {
      const ordinary = ctx.view().duel.sides.find(side => side.seat === ctx.seat).position.kind === 'tile';
      const [branch] = await ctx.prepareChoice({key: '碎弧:分支', options: [
        ...(ordinary ? [{id: 'move', label: '前进并判定'}] : []), {id: 'damage', label: '下次伤害前扣同步'}
      ]});
      return {kind: 'ready', selection: {branch}};
    },
    async run(ctx) {
      const {seat, selection: {branch}} = ctx;
      if (branch === 'damage') ctx.duelCommit([movementModifier(seat, 'shardNext', 5)]);
      else {
        const walked = await moveBy(ctx, seat, 4, {reportDirection: true});
        if (walked?.state === 'completed' && walked.direction === 1) {
          const value = await ctx.rollFor(seat, {key: '碎弧:前进判定', kind: 'ordinary', faces: 6, successAtLeast: 5});
          if (value.success) ctx.duelCommit([resource(seat, 'fascination', -2)]);
        }
      }
    }
  }, {tag: '战术', image: 'assets/images/ui2/img_BDREHzsWvA.webp?v=8',
    recheck: (view, seat, _id, selection) => selection?.branch === 'damage'
      || selection?.branch === 'move' && view.duel.sides.find(side => side.seat === seat).position.kind === 'tile'}),
  c000096: {...item('c000096', 'Twice', 2, '热忱', {
    prepare: playerSelection('Twice:追加投掷玩家'),
    run(ctx) { defer(ctx, {kind: 'extra-roll', seat: ctx.selection.target, source: ctx.entryId}); }
  }, {tag: '战术', cover: 'full', reroll: true, image: 'assets/images/ui2/img_QvvGQo3W4L.webp?v=9'}),
  rerollEffect: {run(ctx) { ctx.reroll(); }}},
  c000082: {...item('c000082', '蓝宝之杖·命', 4, '理智', {async run(ctx) {
    const target = await choosePlayer(ctx, ctx.seat, '蓝杖:入场对象', otherPlayer(ctx));
    await dealDamage(ctx, {seat: ctx.seat, target, kind: 'judgment', faces: 6, attribute: '理智',
      definitionId: 'c000082', itemAggression: true});
  }}, {category: '道具/永续', tag: '侵略', active: 'coin', image: 'assets/images/ui2/img_aGVPDZCwUr.webp?v=10'}),
  permanentEffect: {async prepare(ctx) {
    const [target] = await ctx.prepareChoice({key: '蓝杖:硬币对象', options: [{id: 'skip'}, ...ctx.view().duel.sides.map(s => ({id: s.seat}))]});
    return target === 'skip' ? {kind: 'cancel'} : {kind: 'ready', selection: {target}};
  }, async run(ctx) {
    await coinDamage(ctx, ctx.seat, ctx.selection.target, 'c000082', null, {attribute: '理智', itemAggression: true});
  }}},
  c000083: item('c000083', '善意面具', 5, '无序', {async run(ctx) {
    const options = ctx.maskOffers();
    if (!options.length) return;
    const selected = await chooseOne(ctx, ctx.seat, '面具:免费攻击', [{id: 'skip'}, ...options]);
    if (selected !== 'skip') ctx.grantMaskAttack(selected);
  }}, {category: '道具/永续', tag: '侵略', image: 'assets/images/ui2/img_m6djAaFjGZ.webp?v=8'}),
  c000094: {...item('c000094', '雷閃', 9, '神圣', {prepare: playerSelection('雷閃:入场对象'), async run(ctx) {
    await dealDamage(ctx, {seat: ctx.seat, target: ctx.selection.target, kind: 'fixed', base: 3, attribute: '神圣', definitionId: 'c000094', itemAggression: true});
  }}, {category: '道具/永续', tag: '侵略', active: 'thunder', effectCover: 'own-main', image: 'assets/images/ui2/card_leishan.webp?v=5'}),
  permanentEffect: {prepare: playerSelection('雷閃:在场效果对象'), async run(ctx) {
    const {seat} = ctx, view = ctx.view(), cardId = view.zones[seat].deck[0];
    if (!cardId || view.cards.find(c => c.id === cardId)?.use) return;
    const events = ctx.duelCommit([{type: 'move', seat, cardId, from: 'deck', to: 'graveyard', reason: 'card-effect', cardEffect: true}]);
    if (events.some(e => e.type === 'cardMoved' && e.cardId === cardId && e.to === 'graveyard')) {
      await ctx.applyNow();
      await dealDamage(ctx, {seat, target: ctx.selection.target, kind: 'fixed', base: 2, attribute: '神圣', definitionId: 'c000094', itemAggression: true});
    }
  }}},
  c000103: item('c000103', '红宝之杖·运', 1, '热忱', {async prepare(ctx) {
    const [fee] = await ctx.prepareChoice({key: '红杖:宣告音韵', options: [{id: 'skip'}, ...ctx.declarations().map(n => ({id: String(n)}))]});
    if (fee === 'skip') return {kind: 'cancel'};
    return {kind: 'ready', selection: {declared: Number(fee)}};
  }, async run(ctx) {
    const [target] = otherPlayer(ctx), use = ctx.view().cards.find(c => c.id === ctx.sourceId).use;
    await ctx.designatePlayers([target]);
    await dealDamage(ctx, {seat: ctx.seat, target, kind: 'ordinary', base: use.declared, attribute: '热忱',
      definitionId: 'c000103', redLayers: use.free ? 0 : use.redLayers, lethal: !use.free && use.redLayers === 5, itemAggression: true});
  }}, {tag: '侵略', variableCost: 10, image: 'assets/images/ui2/img_O8SSYi9PkE.webp?v=9'}),
  c000135: item('c000135', '无首刺虫', 1, '无序', {run(ctx) { ctx.reduceDamage(); }},
    {tag: '反制', trigger: 'damage-response', ownOnly: false, sendSource: true, reduceDamage: true, image: 'assets/images/ui2/card_wushou_cichong.webp?v=4'}),
  c000092: item('c000092', '极夜君王之冕', 5, '混沌', {async run(ctx) {
    const {seat} = ctx;
    const target = await choosePlayer(ctx, seat, '极夜冠:玩家', ctx.view().duel.sides.map(side => side.seat));
    await dealDamage(ctx, {seat, target, kind: 'judgment', faces: 4, definitionId: 'c000092'});
  }}, {category: '道具/永续', tag: '丰沛', image: 'assets/images/ui2/card_jiye.webp?v=11'}),
  c000090: item('c000090', '巧匠之手', 5, '混沌', {async run(ctx) {
    const {seat, sourceId} = ctx;
    if (await chooseSacrifice(ctx, seat, '巧匠:入场献祭', {sourceId}) && (ctx.view().zones[seat].deck.length || ctx.view().zones[seat].graveyard.length)
      && await accept(ctx, seat, '巧匠:献祭后抽牌')) await drawUpTo(ctx, seat, 1);
  }}, {category: '道具/永续', tag: '战术', image: 'assets/images/ui2/img_iYccn3axZ6.webp?v=9'}),
  c000091: item('c000091', '核心的供给者', 4, '混沌', {run(ctx) {
    ctx.duelCommit([resource(ctx.seat, 'core', 1)]);
  }}, {category: '道具/永续', tag: '丰沛', image: 'assets/images/ui2/img_iTclHZs9kb.webp?v=11'}),
  c000093: item('c000093', '死灵令牌', 6, '混沌', {async run(ctx) {
    const {seat, sourceId} = ctx;
    await drawUpTo(ctx, seat, 1);
    const view = ctx.view(), source = view.cards.find(card => card.id === sourceId);
    const target = await chooseReceipt(ctx, seat, '令牌:公开手牌', selectableHand(view, seat));
    if (target) ctx.duelCommit([{type: 'revealHand', seat, sourceId, stayId: source.stay.id, target}]);
  }}, {category: '道具/永续', tag: '增益', image: 'assets/images/ui2/card_siling_lingpai.webp?v=6'}),
  c000079: item('c000079', '钢笔', 7, '理智', {async run(ctx) {
    const {seat} = ctx;
    if (!await searchToHand(ctx, '钢笔:检索', card => ['attack', 'skill'].includes(card?.kind))) return;
    if (!await accept(ctx, seat, '钢笔:送墓抽牌')) return;
    const source = await pickCard(ctx, '钢笔:手牌送墓', hand(ctx.view(), seat));
    if (!source) return;
    ctx.duelCommit([sendCard(source)]);
    await ctx.applyNow();
    if (canDraw(ctx.view(), seat, 1)) await ctx.draw();
  }}, {category: '道具/永续', tag: '战术', image: 'assets/images/ui2/img_v3L1fg9il2.webp?v=13'}),
  c000080: item('c000080', '共鸣者', 5, '热忱', {async run(ctx) {
    await takePublic(ctx, ctx.seat, 'gift');
  }}, {category: '道具/永续', tag: '声乐', image: 'assets/images/ui2/img_JFnk4AwmUZ.webp?v=9'}),
  c000081: item('c000081', '黑色卡片', 6, '无序', {async run(ctx) {
    const {seat} = ctx;
    const card = await pickCard(ctx, '黑色卡片:检索', personal(ctx.view(), seat, ['deck'])
      .filter(c => !c.use && ['道具/单次', '道具/永续'].includes(ctx.printed(c.definitionId)?.category)));
    if (card) {
      const gold = ctx.requiredFee(card.id, true) * 500;
      ctx.duelCommit([searchMove(moveCard(card, 'hand', 'effect'))]);
      await ctx.applyNow();
      ctx.duelCommit([resource(seat, 'gold', gold)]);
    }
  }}, {category: '道具/永续', tag: '丰沛', image: 'assets/images/ui2/img_uDJ22RFVA7.webp?v=10'}),
  c000085: item('c000085', '血之佑戒·红泪拉克莎', 8, '热忱', {run: ctx => ctx.recoverRhythm(3)},
    {category: '道具/永续', tag: '丰沛', image: 'assets/images/ui2/card_xuejie.webp?v=10'}),
  c000086: item('c000086', '妖刀五月雨', 5, '混沌', {async run(ctx) {
    const {seat} = ctx;
    const card = await chooseField(ctx, seat, '妖刀:入场破坏', 'break');
    if (!card || !changeField(ctx, 'break', card)) return;
    await ctx.applyNow();
    if (!await accept(ctx, seat, '妖刀:破坏后追加伤害')) return;
    const target = await choosePlayer(ctx, seat, '妖刀:追加伤害目标', otherPlayer(ctx));
    await dealDamage(ctx, {seat, target, kind: 'fixed', base: 5, definitionId: 'c000086'});
    ctx.duelCommit([resource(seat, 'sync', -3)]);
  }}, {category: '道具/永续', tag: '战术', image: 'assets/images/ui2/img_dCb0XRv5vc.webp?v=8'}),
  c000087: {...item('c000087', '设计师的直尺', 6, '理智', {async run(ctx) {
    await moveBy(ctx, ctx.seat, 4);
  }}, {category: '道具/永续', tag: '移动', image: 'assets/images/ui2/img_R5ZTbMb8Vi.webp?v=10'}), permanentEffect: {
    async prepare(ctx) {
      const amount = ctx.view().rhythm[ctx.seat].value;
      const options = Array.from({length: amount}, (_, i) => ({id: String(i + 1)}));
      const [paid] = await ctx.prepareChoice({key: '直尺:支付音韵', options});
      return {kind: 'ready', selection: {amount: Number(paid)}};
    },
    async run(ctx) { await moveBy(ctx, ctx.seat, ctx.selection.amount); }
  }},
  c000095: replacement('c000095', '20面骰', [20], 8, 0),
  c000097: item('c000097', '底牌', 4, '理智', {prepare(ctx) {
    const recovery = bottomRecovery(ctx.view(), ctx.seat, ctx.sourceId, id => ctx.printed(id));
    return recovery ? {kind: 'ready', selection: {recovery}} : false;
  }, async run(ctx) {
    const {seat, selection} = ctx;
    if (!canDraw(ctx.view(), seat, 2)) return;
    await ctx.draw(2);
    ctx.recoverRhythm(selection.recovery);
    ctx.duelCommit([{type: 'recycleDeck', seat}]);
  }}, {tag: '丰沛', destroySource: true, image: 'assets/images/ui2/img_IgHm5zNViX.webp?v=9',
    available: (...args) => bottomRecovery(...args) > 0,
    recheck: (view, seat, id, selection, printed) => selection?.recovery === bottomRecovery(view, seat, id, printed)}),
  c000098: item('c000098', '颠倒骰子', 2, '热忱', {async run(ctx) {
    const {seat} = ctx;
    const target = ctx.boundDirection ? ctx.responseSeat : await choosePlayer(ctx, seat, '颠倒骰子:玩家', ctx.view().duel.sides.map(side => side.seat));
    const direction = ctx.boundDirection ?? await chooseOne(ctx, seat, '颠倒骰子:方向', [{id: 'forward', label: '前进'}, {id: 'backward', label: '后退'}]);
    ctx.duelCommit([movementModifier(target, 'moveDirection', {direction: direction === 'forward' ? 1 : -1, owner: seat})]);
  }}, {cover: 'full', moveWindow: true, tag: '战术', image: 'assets/images/ui2/img_j1iLJkDcgD.webp?v=8'}),
  c000099: item('c000099', '怪怪幽灵吊坠', 1, '热忱', {run(ctx) {
    if (ctx.cancelDamage()) ctx.recoverRhythm(1);
  }}, {trigger: 'damage-response', ownOnly: false, escalating: true, tag: '战术', image: 'assets/images/ui2/img_A9zAXt2zav.webp?v=8'}),
  c000100: item('c000100', '四叶草发卡', 2, '热忱', {run(ctx) {
    ctx.duelCommit([movementModifier(ctx.seat, 'cloverNext', true, 'next', false)]);
  }}, {tag: '战术', image: 'assets/images/ui2/img_vGIf8rucmy.webp?v=8'}),
  c000101: item('c000101', '侦探放大镜', 1, '理智', {async run(ctx) {
    if (ctx.walkQuantity() === null) return;
    const team = ctx.view().duel.sides.find(side => side.seat === ctx.seat).team;
    const picked = await chooseOne(ctx, ctx.seat, '侦探放大镜:位移', lensDeltas(team));
    ctx.editWalk(Number(picked));
  }}, {trigger: 'walk-adjust', cover: 'walk-adjust', walkQuantity: true, tag: '移动', image: 'assets/images/ui2/img_MSJ42tn2pr.webp?v=8'}),
  c000102: item('c000102', '来自地狱的盒子', 3, '无序', {async run(ctx) {
    const {seat} = ctx, cards = ctx.view().cards.filter(c => c.seat === seat && c.zone === 'graveyard');
    if (cards.length < 2) return;
    const ids = await ctx.requireChoice({key: '地狱盒:墓地两张', options: cards.map(c => ({id: c.id, definitionId: c.definitionId})), min: 2, max: 2});
    ctx.duelCommit(ids.map(cardId => ({type: 'move', seat, cardId, from: 'graveyard', to: 'hand', reason: 'effect'})));
  }}, {requiredGrave: 2, tag: '丰沛'}),
  c000104: item('c000104', '幸运护符', 2, '热忱', {async run(ctx) {
    if (ctx.cancelDamage()) await moveBy(ctx, ctx.seat, 2);
  }}, {trigger: 'damage-response', cover: 'damage', escalating: true, tag: '战术', cancelsAttachments: true,
    image: 'assets/images/ui2/img_ybMFzHObZj.webp?v=8'}),
  c000105: item('c000105', '经文', 2, '热忱', {run(ctx) {
    const {seat} = ctx, side = ctx.view().duel.sides.find(s => s.seat === seat);
    ctx.duelCommit([resource(seat, 'sync', 1 + countRole(side.team, '圣女')), resource(seat, 'shield', 2)]);
  }}, {cover: 'full', tag: '疗愈', image: 'assets/images/ui2/img_VFLLB04nAP.webp?v=11'}),
  c000107: item('c000107', '惊吓礼盒', 4, '无序', {
    prepare: playerSelection('礼盒:玩家', (s, seat, view) => s.seat !== seat && view.zones[s.seat].hand.length > 0),
    async run(ctx) {
      const {seat, selection: {target}} = ctx;
      const source = await pickCard(ctx, '礼盒:盲选手牌', hand(ctx.view(), target), true);
      if (!source) return;
      ctx.duelCommit([sendCard(source, 'destroy')]);
      await ctx.applyNow();
      ctx.duelCommit([resource(target, 'sync', -2)]);
      const base = ctx.view().zones[target].removed.length;
      if (base && await accept(ctx, seat, '礼盒:追加伤害')) {
        await dealDamage(ctx, {seat, target, kind: 'fixed', base, attribute: '无序', definitionId: 'c000107', itemAggression: true});
      }
    }
  }, {tag: '侵略', image: 'assets/images/ui2/img_qAx9XRp4iw.webp?v=8',
    available: (view, seat) => view.duel.sides.some(s => s.seat !== seat && view.zones[s.seat].hand.length),
    recheck: (view, seat, _source, selection) => selection?.target !== seat && !!view.zones[selection?.target]?.hand.length}),
  c000108: item('c000108', '神乐铃', 1, '热忱', {async run(ctx) {
    const {seat} = ctx, view = ctx.view(), target = view.duel.sides.find(s => s.seat !== seat).seat;
    const source = view.cards.find(c => c.id === ctx.sourceId);
    await ctx.designatePlayers([target]);
    await dealDamage(ctx, {seat: ctx.seat, target, kind: 'fixed', base: 1, attribute: '热忱', definitionId: 'c000108',
      finalBonus: Math.min(9, source.use.graveEntriesAtStart), itemAggression: true});
  }}, {snapshotGrave: true, tag: '侵略'}),
  c000109: item('c000109', '绿宝之杖·择', 3, '无序', {async prepare(ctx) {
    const options = wandBranches(ctx.view(), ctx.seat, ctx.sourceId).map(id => ({id}));
    if (!options.length) return false;
    const [branch] = await ctx.prepareChoice({key: '绿杖:分支', options});
    return {kind: 'ready', selection: {branch}};
  }, run: runWand}, {cover: 'full', tag: '战术', image: 'assets/images/ui2/img_YH4uedK3SX.webp?v=9',
    available: (...args) => wandBranches(...args).length > 0,
    recheck: (view, seat, sourceId, selection) => wandBranches(view, seat, sourceId).includes(selection?.branch)}),
  c000110: item('c000110', '破损电子设备', 2, '混沌', {async run(ctx) {
    const {seat} = ctx;
    const target = await choosePlayer(ctx, seat, '电子设备:玩家', otherPlayer(ctx));
    ctx.duelCommit([resource(seat, 'sync', -1)]);
    if (ctx.checkpoint()) return;
    await dealDamage(ctx, {seat, target, kind: 'judgment', faces: 4, attribute: '混沌', definitionId: 'c000110', itemAggression: true});
  }, sent: (ctx, step) => paidGraveRecovery(ctx, step, 1, '电子设备:付费回收')}, {tag: '侵略', image: 'assets/images/ui2/img_5oo6fhAIO6.webp?v=11'}),
  c000111: item('c000111', '魔法清点名单', 2, '无序', {async run(ctx) {
    const card = await pickCard(ctx, '清点名单:检索', listed(ctx.view(), ctx.seat, id => ctx.printed(id)));
    if (card) ctx.duelCommit([searchMove(moveCard(card, 'hand', 'effect'))]);
  }}, {cover: 'full', tag: '战术', image: 'assets/images/ui2/img_HQjja6r4wF.webp?v=9',
    available: (view, seat, _sourceId, printed) => listed(view, seat, printed).length > 0}),
  c000112: item('c000112', '某女士爱用球棒', 4, '无序', {async run(ctx) {
    const {seat} = ctx, sides = ctx.view().duel.sides;
    const target = await choosePlayer(ctx, seat, '球棒:玩家', sides.filter(side => side.seat !== seat).map(side => side.seat));
    const finalBonus = countRole(sides.find(side => side.seat === seat).team, '突破手');
    const damage = await dealDamage(ctx, {seat, target, kind: 'judgment', faces: 6, definitionId: 'c000112', finalBonus, itemAggression: true});
    await moveBy(ctx, seat, damage.actual);
  }}, {tag: '侵略', image: 'assets/images/ui2/img_KiBcNRVHYZ.webp?v=9'}),
  c000113: item('c000113', '制裁之刃', 5, '无序', {async run(ctx) {
    const {seat} = ctx, view = ctx.view();
    const pool = bladeTargets(view, id => ctx.printed(id));
    if (!pool.length) return;
    const owners = view.duel.sides.filter(side => pool.some(card => card.seat === side.seat)).map(side => side.seat);
    const target = await choosePlayer(ctx, seat, '制裁之刃:玩家', owners);
    const card = await pickCard(ctx, '制裁之刃:区域', pool.filter(card => card.seat === target),
      card => card.seat !== seat && card.zone === 'faceDown');
    if (!card || !ctx.view().cards.some(current => sameReceipt(current, breakReceipt(card)))) return;
    ctx.breakAndExile(card.id);
    const base = 5 + ctx.view().zones[target].removed.length;
    await dealDamage(ctx, {seat, target, kind: 'fixed', base, attribute: '无序', definitionId: 'c000113', itemAggression: true});
  }}, {cover: 'full', tag: '侵略', destroySource: true, image: 'assets/images/ui2/img_o0uUfCC7h2.webp?v=8',
    available: (view, _seat, sourceId, printed) => view.cards.some(c => c.id === sourceId && c.zone === 'hand')
      || bladeTargets(view, printed).length > 0}),
  c000114: item('c000114', '鸣奏之“圣音”', 1, '热忱', {
    run(ctx) { ctx.duelCommit([resource(ctx.seat, 'sync', 2)]); },
    async sent(ctx, step) {
      if (saintSentEligible(step) && await accept(ctx, step.seat, '圣音:墓地SP')) {
        ctx.duelCommit([rhythm(step.seat, 2)]);
      }
    }
  }, {cover: 'full', tag: '声乐', image: 'assets/images/ui2/img_nxCZJc5gDO.webp?v=9'}),
  c000119: item('c000119', '镇定药片', 2, '理智', {async prepare(ctx) {
    const [branch] = await ctx.prepareChoice({key: '镇定药片:分支', options: [{id: 'recover'}, {id: 'lose'}]});
    return {kind: 'ready', selection: {branch}};
  }, run(ctx) {
    ctx.duelCommit([resource(ctx.seat, 'sync', ctx.selection.branch === 'recover' ? 2 : -2)]);
  }}, {phases: all, ownOnly: false, fullTiming: true, tag: '疗愈', waive: selection => selection?.branch === 'lose'}),
  c000121: item('c000121', '能量饮料', 3, '热忱', {run(ctx) {
    if (ctx.responseSeat !== null) {
      const distance = ctx.walkQuantity();
      if (distance !== null) ctx.editWalk(Math.min(6, distance), true);
    } else ctx.duelCommit([movementModifier(ctx.seat, 'doubleMove', {owner: ctx.seat})]);
  }}, {cover: 'movement', walkQuantity: true, tag: '移动'}),
  c000123: item('c000123', '猎手爪链', 3, '混沌', {async run(ctx) {
    if (!ctx.stopWalk()) return;
    const {seat, responseSeat: target} = ctx, {duel} = ctx.view();
    const own = duel.sides.find(s => s.seat === seat), other = duel.sides.find(s => s.seat === target);
    if (own.position.kind === 'tile' && other.position.kind === 'tile') {
      await moveBy(ctx, seat, 3 * directionTo(own.position.id, other.position.id), {interruptible: false});
    }
    const hunters = countRole(own.team, '猎手');
    if (hunters) await dealDamage(ctx, {seat, target, kind: 'fixed', base: hunters + 1, attribute: '混沌', definitionId: 'c000123'});
  }}, {cover: 'interrupt', trigger: 'movement-interrupt', tag: '移动', image: 'assets/images/ui2/img_MNhUyBOigo.webp?v=8'}),
  c000124: {...item('c000124', '柔软枕头', 2, '热忱', {async run(ctx) {
    ctx.duelCommit([resource(ctx.seat, 'sync', 3)]);
    await moveBy(ctx, ctx.seat, 3);
  }}, {tag: '移动', image: 'assets/images/ui2/img_UAmTOmSfVB.webp?v=9'}), graveEffect: {
    available: (view, seat) => view.duel.sides.find(s => s.seat === seat).position.kind === 'tile',
    async run(ctx) {
    const picked = await chooseOne(ctx, ctx.seat, '柔软枕头:墓地位移', ['3', '4', '5', '6']);
    await moveBy(ctx, ctx.seat, Number(picked));
  }}},
  c000125: item('c000125', '执勤证明', 3, '混沌', {async run(ctx) {
    if (!ctx.stopWalk()) return;
    const {seat} = ctx;
    const id = await chooseOne(ctx, seat, '执勤证明:目的格', tiles.map(tile => ({id: String(tile.id), label: tile.name})));
    await goTo(ctx, seat, Number(id));
    ctx.duelCommit([{type: 'modifierAdd', spec: {seat, kind: 'moveFixed', value: 1, duration: {kind: 'next'}, replace: true}}]);
  }}, {trigger: 'movement-interrupt', ownMove: true, tag: '移动', discount: team => countRole(team, '位移手'),
    image: 'assets/images/ui2/img_xnIcNjn6LF.webp?v=9'}),
  c000126: replacement('c000126', '碰碰冰茶', [6, 6], 4, 2),
  c000127: item('c000127', '拦路者', 1, '无序', {async prepare(ctx) {
    const [tile] = await ctx.prepareChoice({key: '拦路者:地图格', options: mapOptions});
    return {kind: 'ready', selection: {tile: Number(tile)}};
  }, run(ctx) {
    ctx.duelCommit([movementModifier(ctx.seat, 'roadblock', ctx.selection.tile, 'match', false)]);
  }}, {cover: 'full', moveWindow: true, tag: '移动', image: 'assets/images/ui2/img_0ke1FyYmtn.webp?v=10',
    recheck: (_view, _seat, _id, selection) => tiles.some(tile => tile.id === selection?.tile)}),
  c000128: item('c000128', '崩塌之乌托邦', 1, '混沌', {run: ctx => { ctx.applyCounter(); }},
    {tag: '反制', counter: 'utopia', sendSource: true, ownOnly: false, image: 'assets/images/ui2/img_rkxp2U3sUX.webp?v=10'}),
  c000136: item('c000136', '永眠之棺', 2, '混沌', {run: ctx => { ctx.applyCounter(); }},
    {tag: '反制', counter: 'coffin', fullTiming: true, ownOnly: false, image: 'assets/images/ui2/card_yongmian_zhiguan.webp?v=5'}),
  c000129: {...item('c000129', '先哲之“馈赠”', 1, '热忱', {async run(ctx) {
    const {seat} = ctx;
    if (!canDraw(ctx.view(), seat, 1)) return;
    await ctx.draw();
    const pool = sendable(ctx, ctx.view());
    const options = pool.map(card => ({id: card.id, definitionId: card.definitionId, zone: card.zone}));
    const ids = await ctx.requireChoice({key: '馈赠:送墓', options, min: 0, max: Math.min(2, options.length)});
    if (ids.length) ctx.duelCommit(ids.map(id => {
      const card = pool.find(card => card.id === id);
      return {type: 'fieldChange', mode: 'send', target: breakReceipt(card)};
    }));
  }}, {tag: '侵略', available: (view, seat) => canDraw(view, seat, 1), image: 'assets/images/ui2/img_Wk4wr3SIRr.webp?v=11'}),
  graveEffect: {async run(ctx) {
    const {seat} = ctx, target = await chooseOne(ctx, seat, '馈赠:墓地对象', otherPlayer(ctx));
    await dealDamage(ctx, {seat, target, kind: 'fixed', base: 2, attribute: '热忱', definitionId: 'c000129'});
  }}},
  c000130: item('c000130', '贪欲者的烙印', 2, '混沌', {async run(ctx) {
    const {seat} = ctx;
    await dealDamage(ctx, {seat, target: seat, kind: 'fixed', base: 5, attribute: '混沌', definitionId: 'c000130'});
    if (canDraw(ctx.view(), seat, 1)) await ctx.draw();
  }}, {tag: '丰沛', image: 'assets/images/ui2/card_tanyu_v2.webp?v=10'}),
  c000132: item('c000132', '典籍之残页', 1, '无序', {async run(ctx) {
    const card = await pickCard(ctx, '残页:牌组携带', carried(ctx.view(), ctx.seat, ['deck'], id => ctx.printed(id)));
    if (card) ctx.duelCommit([searchMove(moveCard(card, 'hand', 'effect'))]);
  }, sent: pageSent}, {tag: '丰沛', image: 'assets/images/ui2/card_dianji_canye.webp?v=5',
    available: (view, seat, _sourceId, printed) => carried(view, seat, ['deck'], printed).length > 0}),
  c000133: item('c000133', '荷鲁斯之眼', 2, '无序', {run(ctx) {
    ctx.duelCommit([movementModifier(ctx.seat, 'damageRhythm', 1, 'turn', false)]);
  }}, {tag: '反制', fullTiming: true, watchDamage: true, sendSource: true, image: 'assets/images/ui2/card_helusi_zhiyan.webp?v=4'}),
  c000134: {...item('c000134', '金刚镯', 2, '理智', {async run(ctx) {
    const {seat} = ctx;
    await dealDamage(ctx, {seat, target: seat, kind: 'judgment', faces: 6, definitionId: 'c000134'});
    ctx.duelCommit([resource(seat, 'attack', 1)]);
  }}, {tag: '增益', image: 'assets/images/ui2/card_jingangzhuo.webp?v=4'}), damageEffect: {
    eligible: ({seat, target}, attacks) => seat !== target && attacks[seat] < attacks[target],
    run(ctx) { ctx.cancelDamage(); }
  }}
});
