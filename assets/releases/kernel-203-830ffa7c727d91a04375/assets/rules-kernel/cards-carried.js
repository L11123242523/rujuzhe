import {prepareMember,callMember,members,mobilize,targetLocked} from './cards-orders.js';
import {frozen} from './player.js';
import {accept, chooseReceipt, contestLocked, canBreak, changeField, chooseField, chooseOne, choosePlayer, defer, drawUpTo, hasAttribute, hasTag, paidGraveRecovery, personalSearch, previousCard, resource, rhythm, sandMatches, searchToHand, selectableHand} from './effects.js';
import {backwardEncounters, forwardRange, goTo, huntingTargets, knockback, moveBy, oppositeTile, sameBoardSide, tileDistance, walkRoute} from './board.js';
import {escapeDestinations} from './tiles.js';
import {breakDefense, dealDamage} from './combat.js';
import {countSupportCharacters} from './cards-characters.js';
import {resolvePunchDrop, takePublic} from './triggers.js';

const all = ['prepare', 'main1', 'roll', 'main2', 'end'], main = ['main1', 'main2'];
const side = (ctx, seat) => ctx.view().duel.sides.find(s => s.seat === seat);
const amount = (level, values) => values[level >= 10 ? 3 : level >= 7 ? 2 : level >= 4 ? 1 : 0];
const inRange = (view, seat, target, ignore = false) => {
  const a = view.duel.sides.find(s => s.seat === seat).position, b = view.duel.sides.find(s => s.seat === target)?.position;
  return target !== seat && a.kind === 'tile' && b?.kind === 'tile' && (ignore || tileDistance(a.id, b.id) <= 3);
};
const attackRange = (view, seat, target, steps, ignore) => forwardRange(view, seat, target, steps)
  || !!ignore && forwardRange(view, seat, target, 41);
const researchTarget = card => hasAttribute(card, '理智') && !hasTag(card, '侵略');
const studyTag = card => ['丰沛', '投掷', '侵略', '声乐'].some(tag => hasTag(card, tag));
const otherPlayers = (view, seat) => view.duel.sides.filter(s => s.seat !== seat).map(s => s.seat);
const waterTargets = (view, seat) => otherPlayers(view, seat).filter(target => sameBoardSide(view, seat, target));
const restTarget = (view, seat, target) => target !== seat && view.duel.sides.some(s => s.seat === target)
  && sameBoardSide(view, seat, target);
export const headPatBase = team => team.includes('c000002') ? 2 : 1;
const sameTile = (ctx, a, b) => {
  const first = side(ctx, a).position, second = side(ctx, b).position;
  return first.kind === 'tile' && second.kind === 'tile' && first.id === second.id;
};
const nextModifier = (seat, kind) => ({type: 'modifierAdd', spec: {seat, kind, value: 1, duration: {kind: 'next'}, replace: true}});

const pumpkinTargets = (view, seat, ignore = false) => view.duel.sides.filter(target => target.seat !== seat
  && (ignore ? target.position.kind === 'tile' : forwardRange(view, target.seat, seat, 4))).map(s => s.seat);
function pumpkinCanAttack(view, seat, _id, _printed, ignore) {
  if (ignore) return pumpkinTargets(view, seat, true).length > 0;
  if (pumpkinTargets(view, seat).length) return true;
  const route = walkRoute(view, seat, -3);
  if (!route?.path.length) return false;
  const projected = id => ({duel: {...view.duel, sides: view.duel.sides.map(s =>
    s.seat === seat ? {...s, position: {kind: 'tile', id}} : s)}});
  return pumpkinTargets(projected(route.path.at(-1).id), seat).length > 0
    || route.returnTile !== null && pumpkinTargets(projected(route.returnTile), seat).length > 0;
}

async function intimidate(ctx, damage) {
  if (!damage.hit) return;
  const {seat, target} = damage;
  const card = await chooseField(ctx, target, '南瓜:恫吓回手', 'return', target);
  if (card) {
    changeField(ctx, 'return', card);
    return;
  }
  await dealDamage(ctx, {seat, target, kind: 'fixed', base: 1, definitionId: 'c000052', attachedTo: damage.id});
  ctx.duelCommit([{type: 'rhythm', seat: target, delta: -2, forceLoss: true}]);
}

const permanent = card => card?.category === '道具/永续';

async function breakEncountered(ctx, movement) {
  const level = side(ctx, ctx.seat).level;
  const seats = new Set(movement.encounters.filter(e => level >= 7 || e.index === movement.index).map(e => e.seat));
  const choices = ctx.view().cards.filter(c => seats.has(c.seat) && canBreak(c, id => ctx.printed(id)));
  if (!choices.length) return;
  const options = choices.map((c, index) => ({id: 'slot-' + (index + 1), label: c.seat.toUpperCase() + ' 座 · '
    + ({hand: '手牌', faceDown: '盖伏', permanent: '永续', inUse: '处理中'})[c.zone],
    ...(['hand', 'faceDown'].includes(c.zone) && !c.public ? {} : {definitionId: c.definitionId})}));
  const picked = await chooseOne(ctx, ctx.seat, '风纪手段:破坏', [{id: 'skip', label: '不破坏'}, ...options]);
  const index = options.findIndex(o => o.id === picked);
  if (index >= 0) ctx.breakAlongWalk(movement.id, choices[index]);
}

export function playerSelection(key, predicate = () => true) {
  const targets = (view, seat, ignore) => view.duel.sides.filter(s =>
    !targetLocked(view,seat,s.seat) && predicate(s,seat,view,ignore));
  const prepare = async ctx => {
    const options = targets(ctx.view(),ctx.seat,ctx.ignoreAttackRange).map(s => ({id: s.seat}));
    if (!options.length) return false;
    const [target] = await ctx.prepareChoice({key, options});
    return {kind: 'ready', selection: {target}};
  };
  prepare.hasTarget = (view,seat,ignore) => targets(view,seat,ignore).length>0;
  return prepare;
}

function carried(id, characterId, kind, name, cost, phases, ownOnly, effect, extra = {}) {
  return {card: {id, characterId, kind, name, cost, attribute: '混沌', category: '携带', phases, ownOnly, fullTiming: phases === all, ...extra}, effect};
}

const watermelonPrices = (view, seat) => view.cards.filter(c => c.seat === seat && c.zone === 'hand' && !c.public && !c.use);

async function flyRing(ctx) {
  const {seat, sourceId: cardId} = ctx;
  const direction = await chooseOne(ctx, seat, '泳圈:方向', [{id: 'forward', label: '向前扔'}, {id: 'backward', label: '向后扔'}]);
  if (side(ctx, seat).position.kind !== 'tile') return;
  const [{id}] = ctx.duelCommit([{type: 'flightStart', cardId, direction: direction === 'forward' ? 1 : -1}]);
  for (let index = 0; ; index++) {
    const events = ctx.duelCommit([{type: 'flightStep', cardId, id, index}]);
    const hit = events.find(e => e.type === 'flightStepped').target;
    if (hit) await dealDamage(ctx, {seat, target: hit, kind: 'fixed', base: 2, attribute: '理智',
      definitionId: 'c000051', attached: () => breakDefense(ctx, hit, {kind: 'match'})});
    if (events.some(e => e.type === 'flightDestroyed')) return;
  }
}

async function sandcastle(ctx) {
  const {seat, sourceId: cardId} = ctx;
  await moveBy(ctx, seat, 1);
  let count = 0;
  for (;;) {
    const top = ctx.duelCommit([{type: 'sandReveal', cardId}]).find(e => e.type === 'sandRevealed');
    const cards = top ? watermelonPrices(ctx.view(), seat).filter(c => sandMatches(ctx.printed(top.definitionId),
      ctx.printed(c.definitionId))) : [];
    if (!cards.length) break;
    const matchId = await chooseOne(ctx, seat, '沙堡:配对', cards.map(c => ({id: c.id, definitionId: c.definitionId})));
    ctx.duelCommit([{type: 'sandPair', cardId, matchId}]);
    count++;
  }
  ctx.duelCommit([{type: 'sandFinish', cardId}]);
  if (count >= 1) ctx.duelCommit([resource(seat, 'sync', 3)]);
  if (count >= 2) ctx.duelCommit([rhythm(seat, 6)]);
  if (count >= 3) {
    const target = await chooseOne(ctx, seat, '沙堡:共同抽牌', otherPlayers(ctx.view(), seat));
    await drawUpTo(ctx, seat, 1);
    await drawUpTo(ctx, target, 1);
  }
  if (count >= 4) await drawUpTo(ctx, seat, 6 - ctx.view().cards.filter(c => c.seat === seat
    && c.zone === 'hand' && !c.public).length);
  if (count >= 5) {
    const kinds = count >= 7 ? ['sandRhythm', 'sandDamage'] : ['sandRhythm'];
    ctx.duelCommit(kinds.map(kind => ({type: 'modifierAdd', spec: {seat, kind, value: 1, duration: {kind: 'match'}}})));
  }
}

const scoreTarget = (view, seat, ignore) => otherPlayers(view, seat).find(target => inRange(view, seat, target, ignore));
const support = (seat, kind, value, count, replace = true) => ({
  type: 'modifierAdd', spec: {seat, kind, value, duration: {kind: 'action', count}, replace}
});
const chaosDamage = (ctx, target, base, definitionId) =>
  dealDamage(ctx, {seat: ctx.seat, target, kind: 'fixed', base, attribute: '混沌', definitionId});

function sweepDistance(view, seat, target) {
  const a = view.duel.sides.find(s => s.seat === seat).position;
  const b = view.duel.sides.find(s => s.seat === target)?.position;
  return a.kind === 'tile' && b?.kind === 'tile' ? tileDistance(a.id, b.id) : Infinity;
}

function heatDamage(ctx, target, base, definitionId) {
  return dealDamage(ctx, {seat: ctx.seat, target, base, kind: 'fixed', definitionId, attribute: '热忱'});
}

const showTargets = (view, seat, printed) => otherPlayers(view, seat)
  .filter(target => view.cards.some(c => c.seat === target && canBreak(c, printed) && c.zone !== 'hand'));

const chessTargets = (view, seat, sourceId) => selectableHand(view, seat).some(c => c.id !== sourceId)
  ? waterTargets(view, seat).filter(target => selectableHand(view, target).length) : [];

const leapTarget = (view, seat) => oppositeTile(view.duel.sides.find(s => s.seat === seat)?.position);
export const carriedCards = frozen({
  c000172: carried('c000172', 'c000169','attack','学生会长的动员',2,['main2'],true,{
    prepare:playerSelection('学生会长的动员·指定其他玩家',(s,seat)=>s.seat!==seat),run:mobilize
  },{attribute:'无序',tag:'丰沛',available:(v,seat)=>v.duel.sides.some(s=>s.seat!==seat&&!targetLocked(v,seat,s.seat))}),
  c000173: carried('c000173', 'c000169','skill','学生会紧急呼叫！',2,['main2'],true,{prepare:prepareMember,run:callMember},
    {attribute:'无序',tag:'丰沛',available:v=>members(v).length>0}),
  c000168: carried('c000168', 'c000017', 'attack', '临门一脚！', 2, ['roll'], true, {run(ctx) {
    ctx.duelCommit([{type:'kickGrant',seat:ctx.seat}]);
  }}, {attribute:'无序',tag:'投掷',fullTiming:true,image:'assets/images/ui2/card_atk_xhzd.webp?v=20261230',
    available:(view,seat)=>view.duel.phase==='roll' && view.duel.seat===seat
      && view.duel.sides.find(s=>s.seat===seat).kickTurn!==view.duel.turn}),
  c000166: carried('c000166', 'c000018', 'attack', '小小的正义伙伴', 3, all, false, {async run(ctx) {
    if (!ctx.cancelDamage()) return;
    const {seat, sourceId} = ctx, view = ctx.view();
    const pool = view.cards.filter(c => c.seat === seat && !contestLocked(view.duel, c.id)
      && (c.zone === 'hand' && !c.use || ['inUse', 'permanent', 'faceDown'].includes(c.zone)))
      .sort((a, b) => Number(a.id === sourceId) - Number(b.id === sourceId));
    const target = await chooseReceipt(ctx, seat, '小小的正义伙伴:选择送墓的牌', pool);
    if (target) ctx.duelCommit([{type: 'justiceSend', seat, sourceId, target}]);
  }}, {attribute: '理智', tag: '掩护', trigger: 'damage-response', protectAny: true, costAtLevel: level => level >= 4 ? 1 : level >= 2 ? 2 : 3,
    image: 'assets/images/ui2/card_chisana_seigi.webp?v=1'}),
  c000029: carried('c000029', 'c000001', 'attack', '闲暇时光', 4, main, false, {
    prepare(ctx) {
      return {kind: 'ready', selection: {boost: side(ctx, ctx.seat).sync < 3}};
    },
    async run(ctx) {
      const {seat, selection: {boost}} = ctx;
      ctx.duelCommit([resource(seat, 'sync', boost ? 6 : 4),
        support(seat, 'leisureHeal', {amount: boost ? 3 : 2, turn: ctx.view().duel.turn}, 3, false)]);
      await drawUpTo(ctx, seat, 1);
    }
  }, {attribute: '无序', tag: '疗愈', image: 'assets/images/ui2/img_iUyI2lzUe6.webp?v=12'}),
  c000037: carried('c000037', 'c000009', 'attack', '安静些', 3, main, true, {
    prepare: playerSelection('安静些:全图其他玩家', (target, seat) => target.seat !== seat),
    async run(ctx) {
      const {seat, selection: {target}} = ctx;
      await dealDamage(ctx, {seat, target, kind: 'fixed', base: 2, attribute: '无序', definitionId: 'c000037',
        attached: async () => {
          const pool = selectableHand(ctx.view(), target).filter(card => ctx.printed(card.definitionId)?.kind === 'attack');
          if (!pool.length) return;
          const selected = await chooseOne(ctx, seat, '安静些:私选攻击手牌',
            pool.map((card, index) => ({id: 'attack-' + index, definitionId: card.definitionId})));
          const card = pool[Number(selected.slice(7))];
          if (!selectableHand(ctx.view(), target).some(c => c === card || c.id === card.id && c.zoneVisit === card.zoneVisit)) return;
          ctx.duelCommit([{type: 'move', cardId: card.id, seat: target, from: 'hand', to: 'graveyard',
            reason: 'card-effect', cardEffect: true}, {type: 'modifierAdd', spec: {seat: target, kind: 'disarm',
            value: true, duration: {kind: 'round', count: 1}, replace: true}}]);
        }});
    }
  }, {attribute: '无序', tag: '侵略', image: 'assets/images/ui2/img_yDHF6JTmH5.webp?v=10'}),
  c000054: carried('c000054', 'c000001', 'skill', '弱点分析', 3, all, false, {
    prepare: playerSelection('弱点分析:玩家'), run(ctx) {
      const {target} = ctx.selection;
      ctx.duelCommit([support(target, 'weaknessRate', 25, 1, false), support(target, 'weaknessDamage', 50, 1, false)]);
    }
  }, {attribute: '无序', tag: '增益', image: 'assets/images/ui2/img_OU0nirkKeu.webp?v=10'}),
  c000062: carried('c000062', 'c000009', 'skill', '狡黠之跃', 3, all, false, {
    prepare(ctx) {
      const target = leapTarget(ctx.view(), ctx.seat);
      if (target === null) return {kind: 'invalid'};
      return {kind: 'ready', selection: {origin: side(ctx, ctx.seat).position.id, target}};
    },
    async run(ctx) {
      const {seat, selection: {origin, target}} = ctx;
      if (leapTarget(ctx.view(), seat) !== target) return;
      if (side(ctx, seat).level >= 4) ctx.duelCommit([{type: 'modifierAdd', spec: {seat, kind: 'lilyLeap',
        value: origin, duration: {kind: 'turn'}}}]);
      await goTo(ctx, seat, target);
    }
  }, {attribute: '无序', tag: '移动', level7Cost: 2, image: 'assets/images/ui2/img_VUvv4VTU9X.webp?v=10',
    available: (view, seat) => leapTarget(view, seat) !== null,
    recheck: (view, seat, _id, selection) => leapTarget(view, seat) === selection?.target}),
  c000031: carried('c000031', 'c000003', 'attack', '对弈', 2, main, true, {
    prepare(ctx) {
      return playerSelection('对弈:同边对手', (target, seat, view) => chessTargets(view, seat, ctx.sourceId).includes(target.seat))(ctx);
    },
    async run(ctx) {
      const {seat, selection: {target}} = ctx;
      if (!chessTargets(ctx.view(), seat, ctx.sourceId).includes(target)) return;
      const reveal = await ctx.revealContest(target);
      if (!reveal) return;
      const {winner, cards} = reveal;
      if (winner) await dealDamage(ctx, {seat: winner, target: winner === seat ? target : seat,
        kind: 'fixed', base: 3, attribute: cards.find(card => card.seat === winner).attribute, definitionId: 'c000031'});
      ctx.duelCommit([{type: 'contestSend', sourceId: ctx.sourceId}]);
    }
  }, {attribute: '无序', tag: '侵略', image: 'assets/images/ui2/img_2b1PUt19RN.webp?v=12',
    available: (view, seat, sourceId) => chessTargets(view, seat, sourceId).some(s=>!targetLocked(view,seat,s)),
    recheck: (view, seat, sourceId, selection) => chessTargets(view, seat, sourceId).includes(selection?.target)}),
  c000033: carried('c000033', 'c000005', 'attack', '横扫之刃', 3, main, true, {
    async run(ctx) {
      const {seat} = ctx, [target] = otherPlayers(ctx.view(), seat);
      const distance = sweepDistance(ctx.view(), seat, target);
      if (distance <= 3 || ctx.ignoreAttackRange && Number.isFinite(distance)) {
        await ctx.designatePlayers([target]);
        await heatDamage(ctx, target, Math.max(1, 4 - distance), 'c000033');
      }
      const current = ctx.view(), rear = sweepDistance(current, seat, target);
      if (rear > 0 && forwardRange(current, target, seat, 2)) await heatDamage(ctx, target, 4 - rear, 'c000033');
    }
  }, {attribute: '热忱', tag: '侵略', image: 'assets/images/ui2/img_TCWVHjtq0i.webp?v=12',
    available: (view, seat, _id, _printed, ignore) => otherPlayers(view, seat).some(target => {
      const distance = sweepDistance(view, seat, target);
      return distance <= 3 || ignore && Number.isFinite(distance);
    })}),
  c000040: carried('c000040', 'c000012', 'attack', '谢幕', 2, main, true, {
    async run(ctx) {
      const {seat} = ctx, move = await moveBy(ctx, seat, -4, {reportDirection: true, trackEncounters: true});
      ctx.duelCommit([{type: 'dispel', seat}]);
      for (const {target, faces} of backwardEncounters(move)) if (await accept(ctx, seat, '谢幕:碰触判伤')) {
        await dealDamage(ctx, {seat, target, kind: 'judgment', faces, definitionId: 'c000040', attribute: '理智'});
      }
    }
  }, {attribute: '理智', tag: '移动', dispel: true, image: 'assets/images/ui2/img_P9z9TVKULK.webp?v=9'}),
  c000058: carried('c000058', 'c000005', 'skill', '祓禊', 3, all, true, {
    prepare: playerSelection('祓禊:其他玩家', (target, seat) => target.seat !== seat),
    async run(ctx) {
      const {seat, selection: {target}} = ctx;
      if (!otherPlayers(ctx.view(), seat).includes(target)) return;
      await heatDamage(ctx, target, 1, 'c000058');
      await searchToHand(ctx, '祓禊:回收侵略', card => hasTag(card, '侵略'), false, {zones: ['graveyard']});
    }
  }, {attribute: '热忱', tag: '侵略', image: 'assets/images/ui2/img_SjMpZy96gh.webp?v=10'}),
  c000065: carried('c000065', 'c000012', 'skill', '拿手好戏', 4, all, true, {
    prepare(ctx) {
      return playerSelection('拿手好戏:其他玩家', (s, seat, view) =>
        showTargets(view, seat, id => ctx.printed(id)).includes(s.seat))(ctx);
    },
    async run(ctx) {
      const {seat, selection: {target}} = ctx;
      const selected = await chooseField(ctx, seat, '拿手好戏:破坏区域牌', 'break', target);
      if (!selected) return;
      const card = ctx.view().cards.find(c => c.id === selected.id);
      const attribute = ctx.printed(card.definitionId)?.attribute;
      const canEncore = side(ctx, seat).level >= 4 && ['无序', '热忱', '理智', '混沌'].includes(attribute);
      const events = ctx.duelCommit([{type: 'fieldChange', mode: 'break', target: selected,
        ...(canEncore && attribute === '无序' ? {holdShow: ctx.sourceId} : {})}]);
      await ctx.applyNow();
      if (!events.some(e => e.type === 'cardMoved' && e.cardId === selected.id) || !canEncore
        || !await accept(ctx, seat, '拿手好戏:追加' + attribute)) return;
      if (attribute === '无序') ctx.duelCommit([{type: 'showEncore', cardId: ctx.sourceId}]);
      if (attribute === '热忱') await heatDamage(ctx, target, 3, 'c000065');
      if (attribute === '理智') ctx.duelCommit([rhythm(seat, 3)]);
      if (attribute === '混沌') ctx.duelCommit([resource(seat, 'sync', 3)]);
    }
  }, {attribute: '理智', tag: '破坏', image: 'assets/images/ui2/img_vfIGnYFOBC.webp?v=10',
    available: (view, seat, _id, printed) => showTargets(view, seat, printed).some(s=>!targetLocked(view,seat,s)),
    recheck: (view, seat, _id, selection, printed) => showTargets(view, seat, printed).includes(selection?.target)}),
  c000030: carried('c000030', 'c000002', 'attack', '得分！', 3, main, true, {async run(ctx) {
    const {seat} = ctx, target = scoreTarget(ctx.view(), seat, ctx.ignoreAttackRange);
    ctx.duelCommit([support(seat, 'defense', 2, 2, false)]);
    if (!target) return;
    await ctx.designatePlayers([target]);
    await chaosDamage(ctx, target, 1, 'c000030');
    const cards = ctx.view().cards.filter(c => c.seat === target && c.zone === 'hand' && !c.public && !c.use
      && hasAttribute(ctx.printed(c.definitionId), '混沌'));
    const cardId = cards.length ? await chooseOne(ctx, target, '得分:献祭混沌手牌', [{id: 'skip', label: '接受第二段伤害'},
      ...cards.map(c => ({id: c.id, definitionId: c.definitionId}))]) : 'skip';
    if (cardId !== 'skip') ctx.duelCommit([{type: 'sacrifice', seat: target, cardId, scoreSource: ctx.sourceId}]);
    else await chaosDamage(ctx, target, 2, 'c000030');
  }}, {attribute: '混沌', tag: '侵略', image: 'assets/images/ui2/img_lYL7RgQUOC.webp?v=13',
    availableReason: 'range', available: (view, seat, _id, _printed, ignore) => !!scoreTarget(view, seat, ignore)}),
  c000035: {...carried('c000035', 'c000007', 'attack', '最佳化', 3, main, true, {run(ctx) {
    ctx.duelCommit([{type: 'modifierAdd', spec: {seat: ctx.seat, kind: 'optimizeAttack',
      value: 2, duration: {kind: 'phase'}, replace: true}}]);
  }}, {attribute: '混沌', tag: '增益', additionalTags: ['侵略'], syncCost: 4, image: 'assets/images/ui2/card_a_lieriyasi.webp?v=20261226'}),
  graveEffect: {async run(ctx) {
    const {seat} = ctx;
    ctx.duelCommit([resource(seat, 'attack', 1)]);
    const target = await chooseOne(ctx, seat, '最佳化SP:伤害对象',
      [{id: 'skip', label: '放弃伤害'}, ...ctx.view().duel.sides.map(s => ({id: s.seat}))]);
    if (target !== 'skip') await chaosDamage(ctx, target, 1, 'c000035');
  }}},
  c000055: carried('c000055', 'c000002', 'skill', '鼓舞', 3, all, false, {
    prepare: playerSelection('鼓舞:玩家'),
    run(ctx) {
      const {target} = ctx.selection;
      ctx.duelCommit([support(target, 'cheerDice', 1, 1), support(target, 'cheerMove', 1, 1)]);
    }
  }, {attribute: '混沌', tag: '增益', image: 'assets/images/ui2/img_mUgBpdwDZR.webp?v=10'}),
  c000060: carried('c000060', 'c000007', 'skill', '超频', 3, all, false, {
    prepare: playerSelection('超频:玩家'),
    run(ctx) {
      const {target} = ctx.selection, upgraded = side(ctx, ctx.seat).level >= 7;
      ctx.duelCommit([resource(target, 'sync', upgraded ? -3 : -1),
        support(target, 'overclock', upgraded ? 7 : 5, 2), support(target, 'overclockCrit', 50, 2, false)]);
    }
  }, {attribute: '混沌', tag: '增益', image: 'assets/images/ui2/img_MSmVvAVVOv.webp?v=20261226'}),
  c000049: carried('c000049', 'c000027', 'attack', '狩猎之少女', 2, main, true, {
    async run(ctx) {
      const {seat} = ctx, targets = huntingTargets(ctx.view(), seat);
      if (!targets.length) return;
      const target = await choosePlayer(ctx, seat, '狩猎:同边玩家', targets.map(s => s.seat));
      const from = side(ctx, seat).position.id, to = side(ctx, target).position.id;
      if (from === to || !huntingTargets(ctx.view(), seat).some(s => s.seat === target)) return;
      const moved = await goTo(ctx, seat, to);
      if (moved?.state === 'completed' && moved.mode === 'teleport' && tileDistance(from, to) > 6
        && await accept(ctx, seat, '狩猎:抽馈赠')) await takePublic(ctx, seat, 'gift');
    }
  }, {attribute: '热忱', tag: '移动', available: (view, seat) => huntingTargets(view, seat).length > 0}),
  c000051: carried('c000051', 'c000025', 'attack', '夏日泳圈攻击！', 3, main, true, {run: flyRing},
    {attribute: '理智', tag: '破甲', available: (view, seat) => view.duel.sides.find(s => s.seat === seat).position.kind === 'tile'}),
  c000074: {...carried('c000074', 'c000025', 'skill', '一刀两断！打西瓜！', 3, all, false, {
    prepare: playerSelection('西瓜:其他玩家', (s, seat) => s.seat !== seat),
    async run(ctx) {
      const {seat, selection: {target}} = ctx;
      await dealDamage(ctx, {seat, target, kind: 'fixed', base: 2, attribute: '理智', definitionId: 'c000074',
        attached: () => breakDefense(ctx, target, {kind: 'action', count: 1})});
    }
  }, {attribute: '理智', tag: '侵略', levelCosts: [3, 2, 2, 2]}), graveEffect: {
    available: (view, seat) => watermelonPrices(view, seat).length > 0,
    recheck: (view, seat, _id, selection) => watermelonPrices(view, seat).some(c => c.id === selection?.price),
    async prepare(ctx) {
      const prices = watermelonPrices(ctx.view(), ctx.seat);
      if (!prices.length) return false;
      const [price] = await ctx.prepareChoice({key: '西瓜:墓地回手代价',
        options: [{id: 'skip', label: '放弃发动'}, ...prices.map(c => ({id: c.id, definitionId: c.definitionId}))]});
      return price === 'skip' ? {kind: 'cancel'} : {kind: 'ready', selection: {price}};
    },
    run(ctx) { ctx.duelCommit([{type: 'watermelonRecover', cardId: ctx.sourceId}]); }
  }},
  c000075: carried('c000075', 'c000027', 'skill', '小试身手！堆沙堡', 3, all, true, {run: sandcastle},
    {attribute: '热忱', tag: '丰沛', level7Cost: 1}),
  c000036: carried('c000036', 'c000008', 'attack', '钢筋铁肘', 3, main, true, {
    async run(ctx) {
      const {seat} = ctx, walked = await moveBy(ctx, seat, 5);
      if (walked?.state !== 'completed') return;
      const targets = otherPlayers(ctx.view(), seat).filter(target => inRange(ctx.view(), seat, target, ctx.ignoreAttackRange));
      if (!targets.length) return;
      const target = await choosePlayer(ctx, seat, '铁肘:移动后攻击对象', [{id: 'skip', label: '放弃攻击'}, ...targets.map(id => ({id}))]);
      if (targets.includes(target) && inRange(ctx.view(), seat, target, ctx.ignoreAttackRange)) {
        await dealDamage(ctx, {seat, target, kind: 'fixed', base: amount(side(ctx, seat).level, [3, 3, 4, 5]),
          attribute: '热忱', definitionId: 'c000036'});
      }
    }
  }, {attribute: '热忱', tag: '侵略', image: 'assets/images/ui2/img_uVrQLrUbyb.webp?v=12',
    available: (view, seat) => view.duel.sides.find(s => s.seat === seat).position.kind === 'tile'}),
  c000041: carried('c000041', 'c000014', 'attack', '该结束了！', 5, main, true, {
    prepare: playerSelection('该结束了:同边对象', (s, seat, view) => restTarget(view, seat, s.seat)),
    async run(ctx) {
      const {seat, selection: {target}} = ctx;
      if (restTarget(ctx.view(), seat, target)) await dealDamage(ctx, {seat, target, kind: 'fixed', base: 5,
        shieldOnly: side(ctx, target).shield > 0, attribute: '热忱', definitionId: 'c000041'});
    }
  }, {attribute: '热忱', tag: '侵略', image: 'assets/images/ui2/img_rVfi2yisPj.webp?v=20261226',
    available: (view, seat) => waterTargets(view, seat).length > 0,
    recheck: (view, seat, _id, selection) => restTarget(view, seat, selection?.target)}),
  c000042: carried('c000042', 'c000015', 'attack', '案件还原', 3, main, true, {
    prepare(ctx) {
      const view = ctx.view(), caseReceipt = view.duel.useReceipts?.seats[ctx.seat];
      if (!previousCard(view, ctx.seat, caseReceipt)) return false;
      return {kind: 'ready', selection: {caseReceipt}};
    },
    async run(ctx) {
      const {seat} = ctx, recovered = ctx.duelCommit([{type: 'caseRecover', cardId: ctx.sourceId}])
        .find(e => e.type === 'caseRecovered');
      await ctx.applyNow();
      if (!recovered || !hasTag(ctx.printed(recovered.definitionId), '侵略')) return;
      const target = await choosePlayer(ctx, seat, '案件还原:追加伤害对象', [{id: 'skip', label: '放弃追加伤害'},
        ...otherPlayers(ctx.view(), seat).map(id => ({id}))]);
      if (target !== 'skip') await dealDamage(ctx, {seat, target, kind: 'fixed', base: 2, attribute: '热忱', definitionId: 'c000042'});
    }
  }, {attribute: '热忱', tag: '丰沛', image: 'assets/images/ui2/img_RhBCWqW0x2.webp?v=13',
    available: (view, seat) => !!previousCard(view, seat),
    recheck: (view, seat, _id, {caseReceipt}) => view.duel.useReceipts?.seats[seat]?.useId === caseReceipt?.useId
      && !!previousCard(view, seat, caseReceipt)}),
  c000061: carried('c000061', 'c000008', 'skill', '认真起来了！', 2, all, true, {async run(ctx) {
    await moveBy(ctx, ctx.seat, 3);
  }, sent: (ctx, step) => paidGraveRecovery(ctx, step, 1, '认真:付费回收')},
  {attribute: '热忱', tag: '移动', image: 'assets/images/ui2/img_rJAMoFKD8h.webp?v=11'}),
  c000066: carried('c000066', 'c000014', 'skill', '逃脱', 3, all, false, {async run(ctx) {
    const {seat} = ctx, destinations = escapeDestinations(ctx.view());
    if (!destinations.length) return;
    const picked = await chooseOne(ctx, seat, '逃脱:目的格', destinations.map(t => ({id: String(t.id), label: t.id + ' 号 · ' + t.name})));
    if (!escapeDestinations(ctx.view()).some(t => t.id === Number(picked))) return;
    const move = await goTo(ctx, seat, Number(picked));
    if (move?.state === 'completed' && side(ctx, seat).level >= 4) ctx.duelCommit([nextModifier(seat, 'escapeNext')]);
  }}, {attribute: '热忱', tag: '移动', levelCosts: [3, 2, 2, 2], image: 'assets/images/ui2/img_rUvawLYCzy.webp?v=20261226',
    available: view => escapeDestinations(view).length > 0}),
  c000067: carried('c000067', 'c000015', 'skill', '这不是逃跑！', 2, all, true, {async run(ctx) {
    await moveBy(ctx, ctx.seat, -3);
  }, async sent(ctx, {seat, cardId, graveEntry}) {
    const valid = () => {
      const v = ctx.view();
      return !v.duel.modifiers.some(m => m.kind === 'yuGrey') && v.cards.some(c => c.id === cardId
        && c.seat === seat && c.zone === 'graveyard' && !c.use && c.graveEntries === graveEntry);
    };
    if (!valid() || !await accept(ctx, seat, '这不是逃跑:追加投掷阶段并回收') || !valid()) return;
    ctx.duelCommit([{type: 'move', seat, cardId, from: 'graveyard', to: 'hand', reason: 'self-recovery', cardEffect: true, graveEntry},
      {type: 'duelEnqueue', step: {kind: 'roll-phase', seat, source: 'c000067'}}]);
  }}, {attribute: '热忱', tag: '移动', level7Cost: 1, image: 'assets/images/ui2/img_SmAkxElXYP.webp?v=20261229'}),
  c000045: carried('c000045', 'c000021', 'attack', '秘技！摸头杀', 2, main, true, {
    prepare: playerSelection('摸头杀:同边玩家', (s, seat, view) => restTarget(view, seat, s.seat)),
    async run(ctx) {
      const {seat, selection: {target}} = ctx;
      if (!restTarget(ctx.view(), seat, target)) return;
      await dealDamage(ctx, {seat, target, kind: 'fixed', base: headPatBase(side(ctx, target).team),
        attribute: '无序', definitionId: 'c000045', async attached(_ctx, damage) {
          if (restTarget(ctx.view(), seat, target)) await dealDamage(ctx, {
            seat, target, kind: 'judgment', faces: 4, definitionId: 'c000045', attachedTo: damage.id
          });
        }});
    }
  }, {attribute: '无序', tag: '侵略', image: 'assets/images/ui2/img_5EzxBXInfH.webp?v=12',
    available: (view, seat) => waterTargets(view, seat).length > 0,
    recheck: (view, seat, _id, selection) => restTarget(view, seat, selection?.target)}),
  c000070: carried('c000070', 'c000021', 'skill', '剖析', 2, all, true, {
    async prepare(ctx) {
      const [direction] = await ctx.prepareChoice({key: '剖析:方向', options: [
        {id: 'forward', label: '前进'}, {id: 'backward', label: '后退'}
      ]});
      const maximum = ctx.extraPaymentLimit(Number.MAX_SAFE_INTEGER);
      const [extra] = maximum ? await ctx.prepareChoice({key: '剖析:加付',
        options: Array.from({length: maximum + 1}, (_, n) => ({id: String(n)}))}) : ['0'];
      return {kind: 'ready', selection: {direction, extra: Number(extra)}};
    },
    async run(ctx) {
      const {seat, selection: {direction, extra}} = ctx;
      await moveBy(ctx, seat, (direction === 'forward' ? 1 : -1) * (1 + extra));
    }
  }, {attribute: '无序', tag: '移动', levelCosts: [2, 1, 1, 1], extraPayment: Number.MAX_SAFE_INTEGER,
    image: 'assets/images/ui2/img_bqofyINGAU.webp?v=10',
    available: (view, seat) => view.duel.seat === seat && view.duel.sides.find(s => s.seat === seat).position.kind === 'tile'}),
  c000034: carried('c000034', 'c000006', 'attack', '休息时间！', 2, main, true, {
    prepare: playerSelection('休息时间:同边玩家', (s, seat, view) => restTarget(view, seat, s.seat)),
    async run(ctx) {
      const {seat, selection: {target}} = ctx;
      if (!restTarget(ctx.view(), seat, target)) return;
      ctx.duelCommit([resource(target, 'sync', -2), nextModifier(target, 'drunk')]);
      if (side(ctx, target).team.includes('c000021')) for (const player of [seat, target]) {
        if (await accept(ctx, player, '休息时间:获得核心')) ctx.duelCommit([resource(player, 'core', 1)]);
      }
    }
  }, {attribute: '无序', tag: '投掷', image: 'assets/images/ui2/img_8j1QiILJvu.webp?v=20261226',
    available: (view, seat) => view.duel.sides.some(s => restTarget(view, seat, s.seat)),
    recheck: (view, seat, _id, selection) => restTarget(view, seat, selection?.target)}),
  c000043: carried('c000043', 'c000016', 'attack', '祛祟', 1, main, true, {
    async prepare(ctx) {
      const seats = ctx.view().duel.sides.map(s => s.seat);
      const [clear] = await ctx.prepareChoice({key: '祛祟:驱散玩家', options: seats.map(id => ({id}))});
      const [target] = await ctx.prepareChoice({key: '祛祟:失去同步玩家', options: seats.filter(id => id !== ctx.seat).map(id => ({id}))});
      return {kind: 'ready', selection: {clear, target}};
    },
    run(ctx) {
      const {clear, target} = ctx.selection;
      ctx.duelCommit([{type: 'dispel', seat: clear}, resource(target, 'sync', -1)]);
    }
  }, {attribute: '理智', tag: '驱散', dispel: true, available:(v,seat)=>v.duel.sides.some(s=>s.seat!==seat&&!targetLocked(v,seat,s.seat)), image: 'assets/images/ui2/img_CEYwyNKafJ.webp?v=20261226'}),
  c000059: carried('c000059', 'c000006', 'skill', '打起精神来！', 3, all, false, {
    prepare: playerSelection('打起精神来:追加投掷玩家'),
    async run(ctx) {
      const {seat, selection: {target}} = ctx, {level} = side(ctx, seat);
      defer(ctx, {kind: 'roll-phase', seat: target, source: 'c000059'});
      // 等级追加和本环共用结算资格，额外投掷仍在原链结束后进行。
      if (level >= 4) await drawUpTo(ctx, seat, 1);
      if (level >= 7) await drawUpTo(ctx, target, 1);
    }
  }, {attribute: '无序', tag: '投掷', levelCosts: [3, 2, 2, 2], image: 'assets/images/ui2/img_DESkelBkoU.webp?v=20261226'}),
  c000068: carried('c000068', 'c000016', 'skill', '掌握', 3, all, true, {
    prepare: playerSelection('掌握:抽牌玩家'),
    async run(ctx) {
      const {target} = ctx.selection, {deck, graveyard} = ctx.view().zones[target];
      const count = Math.min(2, deck.length + graveyard.length);
      if (!count) return;
      const events = await ctx.drawOperations([{type: 'draw', seat: target, count, cardEffect: true}]);
      const draw = {cardIds: events.filter(e => e.type === 'cardsDrawn').flatMap(e => e.cardIds)};
      const cards = ctx.view().cards.filter(c => c.seat === target && c.zone === 'hand' && !c.use);
      if (!draw?.cardIds.length || !cards.length) return;
      const picked = await chooseOne(ctx, target, '掌握:必选送墓', cards.map(c => ({id: c.id, definitionId: c.definitionId})));
      const card = cards.find(c => c.id === picked);
      ctx.duelCommit([{type: 'move', seat: target, cardId: card.id, from: 'hand',
        to: card.public ? 'publicGraveyard' : 'graveyard', reason: 'card-effect'}]);
    }
  }, {attribute: '理智', tag: '丰沛', level7Cost: 2, image: 'assets/images/ui2/img_dD5sVjOACw.webp?v=20261226'}),
  c000052: carried('c000052', 'c000019', 'attack', '邪恶南瓜攻击！', 3, main, true, {async run(ctx) {
    const {seat} = ctx;
    if (side(ctx, seat).position.kind === 'tile' && await accept(ctx, seat, '南瓜:先后退3格')) await moveBy(ctx, seat, -3);
    const targets = pumpkinTargets(ctx.view(), seat, ctx.ignoreAttackRange);
    if (!targets.length) return;
    const target = await choosePlayer(ctx, seat, '南瓜:身后目标', targets);
    const victim = side(ctx, target);
    if (pumpkinTargets(ctx.view(), seat, ctx.ignoreAttackRange).includes(target)) await dealDamage(ctx, {seat, target, kind: 'ordinary',
      base: Math.floor((victim.syncMax - victim.sync) * 15 / 100) + 1, definitionId: 'c000052', attached: intimidate});
  }}, {tag: '侵略', available: pumpkinCanAttack, image: 'assets/images/ui2/img_pumpkinAtk1.webp?v=11'}),
  c000053: {...carried('c000053', 'c000019', 'skill', '小恶魔的投喂', 2, all, false, {
    prepare: playerSelection('投喂:玩家'),
    run(ctx) {
      const seat = ctx.selection.target;
      ctx.duelCommit([resource(seat, 'sync', 2), {type: 'modifierAdd',
        spec: {seat, kind: 'feedingLayer', value: 1, duration: {kind: 'action', count: 3}}}]);
    }
  }, {tag: '疗愈', image: 'assets/images/ui2/img_sk_liuli_halloween.webp?v=4'}), graveEffect: {
    available: (view, seat, printed) => personalSearch(view, seat, id => permanent(printed(id)), ['deck']).length > 0,
    async run(ctx) {
      if (await searchToHand(ctx, '投喂:牌组永续', permanent, false, {zones: ['deck']})) {
        ctx.duelCommit([resource(ctx.seat, 'sync', -2)]);
      }
    }
  }},
  c000046: carried('c000046', 'c000022', 'attack', '水枪攻击！', 2, main, true, {
    async prepare(ctx) {
      const limit = ctx.extraPaymentLimit(3);
      const [extra] = await ctx.prepareChoice({key: '水枪:额外支付', options: [...Array.from({length: limit + 1}, (_, n) =>
        ({id: String(n), label: '额外支付 ' + n})), {id: 'skip', label: '放弃发动'}]});
      return extra === 'skip' ? {kind: 'cancel'} : {kind: 'ready', selection: {extra: Number(extra)}};
    },
    async run(ctx) {
      const {seat} = ctx;
      for (const target of waterTargets(ctx.view(), seat)) if (sameBoardSide(ctx.view(), seat, target)) {
        const damage = await dealDamage(ctx, {seat, target, kind: 'fixed', base: 2, baseBonus: ctx.selection.extra,
          attribute: '理智', definitionId: 'c000046'});
        if (damage.actual > 0) ctx.duelCommit([nextModifier(target, 'nextRequiredUp')]);
      }
    }}, {attribute: '理智', tag: '侵略', extraPayment: 3, image: 'assets/images/ui2/img_d3Z599tJ4l.webp?v=11',
    available: (view, seat) => waterTargets(view, seat).length > 0}),
  c000047: carried('c000047', 'c000023', 'attack', '正义风纪委员飞踢', 3, main, true, {
    async run(ctx) {
      const {seat} = ctx;
      const direction = await chooseOne(ctx, seat, '飞踢:方向', [{id: 'forward', label: '前进'}, {id: 'backward', label: '后退'}]);
      const steps = Number(await chooseOne(ctx, seat, '飞踢:格数', ['3', '4', '5', '6']));
      const movement = await moveBy(ctx, seat, direction === 'forward' ? steps : -steps);
      if (movement?.state !== 'completed') return;
      const targets = otherPlayers(ctx.view(), seat).filter(target => sameTile(ctx, seat, target));
      if (!targets.length) return;
      const target = await choosePlayer(ctx, seat, '飞踢:同格对象', [{id: 'skip', label: '不攻击'}, ...targets]);
      if (!targets.includes(target) || !sameTile(ctx, seat, target)) return;
      await dealDamage(ctx, {seat, target, kind: 'fixed', base: 2, attribute: '理智', definitionId: 'c000047',
        async attached() { if (sameTile(ctx, seat, target)) await knockback(ctx, target, 4); }});
    }}, {attribute: '理智', tag: '移动', image: 'assets/images/ui2/img_6u1ljvBnvy.webp?v=12'}),
  c000071: carried('c000071', 'c000022', 'skill', '夏日畅饮时间！', 3, all, false, {
    async run(ctx) {
      const {seat} = ctx;
      await searchToHand(ctx, '畅饮:个人牌组', card => card?.category?.startsWith('道具/') && card.attribute !== '无序'
        && ['战术', '移动'].includes(card.tag), false, {seat, zones: ['deck']});
      ctx.duelCommit([nextModifier(seat, 'drinkCoin')]);
    }}, {attribute: '理智', tag: '增益', level7Cost: 2, asMovementItem: true, image: 'assets/images/ui2/img_8xf7XNWneb.webp?v=9'}),
  c000072: carried('c000072', 'c000023', 'skill', '风纪委员的手段', 4, all, true, {
    async run(ctx) {
      const movement = await moveBy(ctx, ctx.seat, 3, {trackEncounters: true});
      if (movement?.state === 'completed') await breakEncountered(ctx, movement);
    }}, {attribute: '理智', tag: '移动', levelCosts: [4, 3, 3, 3], image: 'assets/images/ui2/img_9dEk7BbeP3.webp?v=10'}),
  c000039: carried('c000039', 'c000011', 'attack', '夏日海滩踢击', 3, main, true, {async run(ctx) {
    const {seat, ignoreAttackRange} = ctx, targets = ctx.view().duel.sides.filter(s => s.seat !== seat
      && attackRange(ctx.view(), seat, s.seat, 6, ignoreAttackRange));
    let actual = 0;
    for (const {seat: target} of targets) if (attackRange(ctx.view(), seat, target, 6, ignoreAttackRange)) {
      const damage = await dealDamage(ctx, {seat, target, kind: 'judgment', faces: 4, definitionId: 'c000039'});
      actual += damage.actual;
    }
    if (await accept(ctx, seat, '海滩踢击:前进3')) await moveBy(ctx, seat, 3);
    if (actual >= 4 && await accept(ctx, seat, '海滩踢击:回复音韵')) ctx.recoverRhythm(2);
  }}, {attribute: '热忱', tag: '移动', image: 'assets/images/ui2/img_9FUfMuUIbJ.webp?v=11',
    availableReason: 'range', available: (view, seat, _id, _printed, ignore) => view.duel.sides.some(s => s.seat !== seat && attackRange(view, seat, s.seat, 6, ignore))}),
  c000050: carried('c000050', 'c000026', 'attack', '清凉时间！', 3, main, true, {async run(ctx) {
    const {seat} = ctx, travel = await moveBy(ctx, seat, 3, {immediate: true});
    if (travel?.state !== 'completed') return;
    const targets = ctx.view().duel.sides.filter(s => attackRange(ctx.view(), seat, s.seat, 2, ctx.ignoreAttackRange));
    for (const {seat: target} of targets) for (const kind of ['judgment', 'fixed']) {
      if (!attackRange(ctx.view(), seat, target, 2, ctx.ignoreAttackRange)) break;
      await dealDamage(ctx, {seat, target, kind, base: 1, ignoreDefense: 2, attribute: kind === 'judgment' ? '混沌' : '理智', definitionId: 'c000050'});
    }
  }}, {attribute: '理智', tag: '侵略', image: 'assets/images/ui2/img_9YPerM1CwR.webp?v=11'}),
  c000063: carried('c000063', 'c000011', 'skill', '比翼恋理', 5, all, false, {run(ctx) {
    ctx.duelCommit([{type: 'modifierAdd', spec: {seat: ctx.seat, kind: 'biyiDomain', value: true, duration: {kind: 'action', count: 3}, replace: true}}]);
  }}, {attribute: '热忱', tag: '领域', levelCosts: [5, 4, 3, 2], image: 'assets/images/ui2/card_biyi_lianli.webp?v=12'}),
  c000076: carried('c000076', 'c000026', 'skill', '水枪攻击！爱之连携', 2, all, false, {
    prepare: playerSelection('水枪连携:玩家', (s, seat) => s.seat !== seat), async run(ctx) {
      const {seat, selection: {target}} = ctx;
      const extra = ctx.view().cards.filter(c => c.seat === seat && c.zone === 'graveyard' && !c.public
        && hasAttribute(ctx.printed(c.definitionId), '理智')).length;
      for (let i = 0; i <= Math.min(5, extra); i++) await dealDamage(ctx, {seat, target, kind: 'fixed', base: 1, attribute: '理智',
        definitionId: 'c000076', damageGroup: '水枪连携'});
    }
  }, {attribute: '理智', tag: '侵略', image: 'assets/images/ui2/card_sk_xingnai_shuizhuo.webp?v=9'}),
  c000038: carried('c000038', 'c000010', 'attack', '人格修正拳！', 3, main, true, {async run(ctx) {
    const other = ctx.view().duel.sides.find(s => s.seat !== ctx.seat).seat;
    if (side(ctx, ctx.seat).position.kind === 'tile' && await accept(ctx, ctx.seat, '人格修正拳:前进3')) await moveBy(ctx, ctx.seat, 3);
    const a = side(ctx, ctx.seat).position, b = side(ctx, other).position;
    if (a.kind !== 'tile' || b.kind !== 'tile' || !ctx.ignoreAttackRange && tileDistance(a.id, b.id) > 4) return;
    await ctx.designatePlayers([other]);
    const damage = await dealDamage(ctx, {seat: ctx.seat, target: other, kind: 'judgment', faces: 4, definitionId: 'c000038'});
    if (ctx.localTimings) await resolvePunchDrop(ctx, damage);
  }}, {tag: '侵略'}),
  c000044: carried('c000044', 'c000020', 'attack', '杂鱼！杂鱼！', 2, main, true, {async run(ctx) {
    const target = ctx.view().duel.sides.find(s => s.seat !== ctx.seat).seat;
    await ctx.designatePlayers([target]);
    ctx.duelCommit([{type: 'modifierAdd', spec: {seat: target, kind: 'defense', value: -1, duration: {kind: 'turn'}}}]);
  }}, {tag: '侵略'}),
  c000064: carried('c000064', 'c000010', 'skill', '好孩子的奖励', 2, all, false, {prepare: playerSelection('好孩子:玩家'), run(ctx) {
    const {seat, selection: {target}} = ctx;
    ctx.duelCommit([resource(target, 'sync', amount(side(ctx, seat).level, [3, 4, 6, 8])),
      ...[...new Set([seat, target])].map(player => ({type: 'modifierAdd', spec: {seat: player, kind: 'useDiscount', value: 1,
        duration: {kind: 'next'}, replace: true}}))]);
  }}, {tag: '疗愈'}),
  c000069: carried('c000069', 'c000020', 'skill', '交给我就好了', 2, all, true, {prepare: playerSelection('交给我:玩家'), async run(ctx) {
    const {seat, selection: {target}} = ctx;
    await moveBy(ctx, target, 2, {immediate: true});
    ctx.duelCommit([resource(target, 'sync', amount(side(ctx, seat).level, [2, 3, 4, 6]))]);
  }}, {tag: '疗愈'}),
  c000056: carried('c000056', 'c000003', 'skill', '集中', 2, all, true, {prepare: playerSelection('集中:玩家'), run(ctx) {
    const {target} = ctx.selection;
    ctx.duelCommit([resource(target, 'attack', 1), resource(target, 'gold', 500)]);
  }}, {attribute: '无序', tag: '增益', level7Cost: 1, image: 'assets/images/ui2/img_qhKTTGtFmB.webp?v=11'}),
  c000167: carried('c000167', 'c000018', 'skill', '研习', 3, ['main1'], true, {async run(ctx) {
    const {seat, sourceId} = ctx;
    const grave = ctx.view().cards.filter(c => c.seat === seat && c.zone === 'graveyard' && !c.public
      && (!c.use || c.id === sourceId));
    const target = await chooseReceipt(ctx, seat, '研习：选择一张墓地卡移出游戏', grave);
    if (!target) return;
    ctx.duelCommit([{type: 'researchExile', seat, sourceId, target}]);
    await searchToHand(ctx, '研习：选择理智属性的非侵略卡', researchTarget, false, {zones: ['deck']});
  }}, {attribute: '理智', tag: '丰沛', sendSource: true, levelCosts: [3, 2, 1, 1], minimumRequiredFee: 1,
    image: 'assets/images/ui2/card_sk_yunai_wangxi.webp?v=1',
    available: (view, seat, _source, printed) => personalSearch(view, seat, id => researchTarget(printed(id)), ['deck']).length > 0}),
  c000073: carried('c000073', 'c000024', 'skill', '查阅', 4, all, true, {async run(ctx) {
    await searchToHand(ctx, '查阅:检索', studyTag, true);
  }}, {attribute: '理智', tag: '丰沛', level7Cost: 3, image: 'assets/images/ui2/img_PDuiTSUGUV.webp?v=10',
    available: (view, seat, _source, printed) => personalSearch(view, seat, id => studyTag(printed(id))).length > 0}),
  c000048: carried('c000048', 'c000024', 'attack', '你呀你呀', 2, main, true, {prepare: playerSelection('你呀你呀:玩家'), run(ctx) {
    const {target} = ctx.selection, count = countSupportCharacters(side(ctx, target).team, side(ctx, target));
    ctx.duelCommit([resource(target, 'defense', count >= 2 ? 2 : 1),
      {type: 'modifierAdd', spec: {seat: target, kind: 'attackPierce', value: 3, duration: {kind: 'next'}, replace: true}}]);
  }}, {attribute: '理智', tag: '增益', image: 'assets/images/ui2/img_e6yk5jnQa0.webp?v=12'}),
  c000032: carried('c000032', 'c000004', 'attack', '放轻松些', 1, main, true, {
    prepare: playerSelection('放轻松些:玩家', (s, seat, view, ignore) => inRange(view, seat, s.seat, ignore)),
    async run(ctx) {
      const {seat, selection: {target}} = ctx, level = side(ctx, seat).level;
      if (!inRange(ctx.view(), seat, target, ctx.ignoreAttackRange)) return;
      await dealDamage(ctx, {seat, target, kind: 'fixed', base: amount(level, [2, 2, 3, 4]), attribute: '理智', definitionId: 'c000032'});
      ctx.recoverRhythm(amount(level, [1, 2, 2, 3]));
    }
  }, {attribute: '理智', tag: '侵略', image: 'assets/images/ui2/card_fang_qingsongxie.webp?v=20261226hui',
    availableReason: 'range', available: (view, seat, _id, _printed, ignore) => view.duel.sides.some(s => inRange(view, seat, s.seat, ignore)),
    recheck: (view, seat, _id, selection, _printed, ignore) => inRange(view, seat, selection?.target, ignore)}),
  c000057: carried('c000057', 'c000004', 'skill', '共鸣', 4, all, true, {prepare: playerSelection('共鸣:玩家'), async run(ctx) {
    await takePublic(ctx, ctx.selection.target, 'gift');
  }, sent: (ctx, step) => paidGraveRecovery(ctx, step, 2, '共鸣:付费回收')},
  {attribute: '理智', tag: '丰沛', level7Cost: 3, image: 'assets/images/ui2/img_81V0l2An2A.webp?v=20261226hui'})
});
