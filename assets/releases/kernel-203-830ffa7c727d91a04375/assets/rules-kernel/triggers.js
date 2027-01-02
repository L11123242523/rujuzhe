import {requireRule} from './player.js';
import {breakReceipt, canBreak, sameReceipt, accept, canUseProcessingSlot, changeField, chooseField, chooseOne, chooseReceipt, cardAttributes, defer, drawUpTo, resource, rhythm} from './effects.js';
import {activeModifiers, activePermanent} from './modifiers.js';
import {characterLineup, countRole, hasSpecial, isRationalMoveItem, leads, rioLuck, yuColors} from './cards-characters.js';
import {giftCards, receiveGift} from './cards-gift.js';
import {receiveOmikuji} from './cards-omikuji.js';
import {musicCards} from './cards-music.js';
import {airportOpportunity, resolveTile} from './tiles.js';
import {goTo, mainRoll, moveBy, resolveReturnToStart} from './board.js';
import {coinDamage, dealDamage, sameDamageUse} from './combat.js';
import {crownFollow, crownOptions, pageOptions, itemCards, saintSentEligible, swordFollow, swordOptions} from './cards-items.js';
import {carriedCards} from './cards-carried.js';
import {endTurn} from './turn.js';

const needed = [1, 2, 3, 4, 5, 7, 7, 7, 7];
const sideAt = (ctx, seat) => ctx.view().duel.sides.find(s => s.seat === seat);
const handCards = (view,seat) => view.cards.filter(c=>c.seat===seat && c.zone==='hand' && !c.use);
const kaedePool = (view,seat,printed) => view.cards.filter(c=>{
  if (c.zone!=='graveyard' || c.public || c.use) return false;
  const card=printed(c.definitionId);
  return card?.category?.startsWith('道具/') && ['移动','战术'].includes(card.tag);
});
const available = (ctx, seat) => ctx.view().zones[seat].deck.length > 0;
export const ruriMilestone = count => [3, 5, 12, 14].includes(count);
const draw = (seat, count = 1) => ({type: 'draw', seat, count, cardEffect: true});
const canDraw = (ctx, seat) => {
  const zone = ctx.view().zones[seat];
  return zone.deck.length > 0 || zone.graveyard.length > 0;
};
const movementUse = (step, fallback = itemCards[step.definitionId]?.card) => {
  const card = step.effectiveUse ?? fallback;
  return card?.tag === '移动' && card.category?.startsWith('道具/');
};

export function nextLevelCost(side) {
  return side.level >= 10 ? null : needed[side.level - 1];
}

export async function upgrade(ctx, seat) {
  let side = sideAt(ctx, seat);
  while (side.level < 10 && side.inspiration >= nextLevelCost(side)) {
    ctx.duelCommit([resource(seat, 'inspiration', -nextLevelCost(side), true), resource(seat, 'level', 1)]);
    const options = [['crit', 7], ['regeneration', 10], ['attack', 1], ['defense', 1], ['sync', 3], ['rhythm', 1]];
    const picked = await chooseOne(ctx, seat, '升级:奖励', options.map(([id, amount]) => ({id, amount})));
    const amount = options.find(([id]) => id === picked)[1];
    ctx.duelCommit([picked === 'rhythm' ? rhythm(seat, amount) : resource(seat, picked, amount)]);
    const opportunities = ctx.view().cards.filter(c => c.seat === seat && activePermanent(ctx.view().duel, c) && c.definitionId === 'c000091');
    for (const c of opportunities) defer(ctx, {kind: 'supplier-level', seat, sourceId: c.id, stayId: c.stay.id});
    if (opportunities.length) await ctx.applyNow();
    side = sideAt(ctx, seat);
  }
  const cap = side.level <= 5 ? 5 : 7;
  if (side.inspiration > cap) ctx.duelCommit([resource(seat, 'inspiration', cap - side.inspiration)]);
}

export async function takePublic(ctx, seat, pool, {forceHarmony = false} = {}) {
  const side = sideAt(ctx, seat);
  let filterGift = false;
  if (pool === 'gift' && leads(side, 'c000027') && !rioLuck(side) && !forceHarmony) {
    const {cards, duel} = ctx.view(), list = duel.pools.gift;
    const resonance = cards.some(c => c.seat === seat && activePermanent(duel, c) && c.definitionId === 'c000080');
    const eligible = (list.length ? list : Object.keys(giftCards)).filter(id => !resonance || id !== 'c000137');
    if (eligible.length >= 3) filterGift = await accept(ctx, seat, '水着里绪:随机剔除两张');
  }
  const obtained = ctx.duelCommit([{type: 'publicTake', pool, seat, ...(forceHarmony ? {forceHarmony} : {}),
    ...(filterGift ? {filterGift} : {})}])
    .find(event => event.type === 'publicObtained');
  if (!obtained) return;
  const {definitionId, bonus} = obtained;
  if (pool === 'gift') {
    await receiveGift(ctx, seat, definitionId);
    if (bonus) await receiveGift(ctx, seat, 'c000141');
  } else if (pool === 'omikuji') await receiveOmikuji(ctx, seat, definitionId);
  else if (pool === 'music') ctx.duelCommit([resource(seat, 'inspiration', musicCards[definitionId].inspiration)]);
  await upgrade(ctx, seat);
  return obtained;
}

async function pastGrave(ctx, seat) {
  if (!await accept(ctx, seat, '往昔羽奈:调整墓地')) return;
  const view = ctx.view(), order = view.zones[seat].graveyard.slice(), moves = [];
  for (let n = 0; n < 2; n++) {
    const pool = order.map(id => view.cards.find(c => c.id === id)).filter(c => !c.use && !moves.some(move => move.id === c.id));
    if (!pool.length) break;
    const picked = await chooseReceipt(ctx, seat, '往昔羽奈:选择第' + (n + 1) + '张', pool, true);
    if (!picked) break;
    const [indexText] = await ctx.requireChoice({seat, key: '往昔羽奈:插入位置',
      options: order.map((_, index) => ({id: String(index), label: '从墓地底数第 ' + (index + 1) + ' 张'}))});
    const index = Number(indexText);
    order.splice(order.indexOf(picked.id), 1);
    order.splice(index, 0, picked.id);
    moves.push({id: picked.id, graveEntries: picked.graveEntries, index});
  }
  ctx.duelCommit([{type: 'graveOrder', moves, seat}]);
  const current = ctx.view();
  const singles = current.zones[seat].graveyard.map(id => ctx.printed(current.cards.find(card => card.id === id).definitionId)?.category === '道具/单次');
  if (!singles.includes(true) || singles.some((single, index) => single && singles[index + 1])) return;
  const target = await chooseOne(ctx, seat, '往昔羽奈:理智伤害', [{id: 'skip', label: '不发动'},
    ...current.duel.sides.filter(s => s.seat !== seat).map(s => ({id: s.seat}))]);
  if (target !== 'skip') await dealDamage(ctx, {seat, target, kind: 'fixed', base: 3, attribute: '理智', definitionId: 'c000018'});
}

async function supplierLevel(ctx, {seat, sourceId, stayId}) {
  const view = ctx.view();
  if (!view.cards.some(c => c.id === sourceId && activePermanent(view.duel, c) && c.stay.id === stayId)) return;
  const pool = view.cards.filter(c => c.seat === seat && c.zone === 'removed' && !c.use && !c.public);
  const options = [{id: 'skip', label: '放弃'}, {id: 'attack', label: '队伍攻击力 +1'}, {id: 'damage', label: '四面骰判定伤害'}];
  if (pool.length && !sideAt(ctx, seat).supplierRecovered) options.push({id: 'recover', label: '回收一张移出牌（整局一次）'});
  const selected = await chooseOne(ctx, seat, '供给者:升级选项', options);
  if (selected === 'attack') ctx.duelCommit([resource(seat, 'attack', 1)]);
  if (selected === 'recover') {
    const target = await chooseReceipt(ctx, seat, '供给者:回收移出牌', pool);
    ctx.duelCommit([{type: 'supplierRecover', seat, sourceId, stayId, target}]);
  }
  if (selected === 'damage') {
    const target = await chooseOne(ctx, seat, '供给者:判伤对象', view.duel.sides.map(s => ({id: s.seat})));
    await dealDamage(ctx, {seat, target, kind: 'judgment', faces: 4, definitionId: 'c000091', sourceId});
  }
}

const directRecoveries = new Set(['c000061', 'c000057', 'c000110', 'c000067']);
const graveSource = (view, {seat, cardId, graveEntry}) => view.cards.find(c => c.id === cardId
  && c.seat === seat && c.zone === 'graveyard' && c.graveEntries === graveEntry && !c.use);
function sentOptions(view, step, printed) {
  const {duel, zones} = view, {seat, reason, definitionId} = step, side = duel.sides.find(s => s.seat === seat);
  const offers = [], add = (id, definitionId, key, mandatory = false, origin) => offers.push({id, definitionId, key,
    seat, turn: duel.turn, mandatory, ...(origin ? {origin} : {}), sent: step, unit: step.cardId + ':' + step.graveEntry});
  if (reason !== 'use-finish') {
    for (const owner of duel.sides) if (leads(owner, 'c000018') && owner.graveOrderTurn !== duel.turn && zones[owner.seat].graveyard.length) {
      offers.push({id: 'past-grave', definitionId: 'c000018', key: '往昔羽奈:调整墓地', seat: owner.seat,
        turn: duel.turn, mandatory: false, sent: step});
    }
  }
  if (reason === 'sacrifice' && step.from === 'hand' && leads(side, 'c000028') && side.rioStrikeTurn !== duel.turn) {
    add('rio-sacrifice', 'c000028', '里绪万圣:献祭伤害');
  }
  const overload = activeModifiers(view, seat, 'overload')[0];
  if (seat === duel.seat && reason === 'use-finish' && zones[seat].deck.length && overload) {
    add('overload-sent', overload.value.definitionId, '过载：用毕抽牌', true, {id: overload.sourceId});
  }
  const source = graveSource(view, step);
  if (step.cardEffect || ['effect', 'card-effect', 'drop', 'destroy'].includes(reason)) {
    if (definitionId === 'c000094' && source) add('thunder-sent', definitionId, '雷閃:送墓SP对象', false, {id: source.id});
    if (definitionId === 'c000102') add('box-sent', definitionId, '地狱盒:墓地SP');
    if (definitionId === 'c000132' && (step.cardEffect || reason !== 'effect') && Object.values(pageOptions(view, seat, printed)).some(pool => pool.length)) {
      add('card-sent', definitionId, '残页:墓地SP');
    }
  }
  return offers;
}

async function sent(ctx, step, ability, targetChoice, boxBranch) {
  const {seat, reason, definitionId} = step, view = ctx.view(), side = sideAt(ctx, seat);
  const includes = id => !ability || ability === id;
  if (!ability) {
    for (const offer of sentOptions(view, step, id => ctx.printed(id)).filter(o => o.id === 'past-grave')) {
      if (await accept(ctx, offer.seat, offer.key)) {
        ctx.duelCommit([{type: 'e3Start', ability: 'past-grave', seat: offer.seat}]);
        await pastGrave({...ctx, confirmedChoice: offer}, offer.seat);
      }
    }
  }
  if (includes('rio-sacrifice') && reason === 'sacrifice' && step.from === 'hand' && leads(side, 'c000028') && side.rioStrikeTurn !== view.duel.turn) {
    const target = targetChoice ?? await chooseOne(ctx, seat, '里绪万圣:献祭伤害', [{id: 'skip', label: '不发动'}, ...view.duel.sides.map(s => ({id: s.seat}))]);
    if (target !== 'skip') {
      ctx.duelCommit([{type: 'rioSacrificeClaim'}]);
      await dealDamage(ctx, {seat, target, kind: 'fixed', base: 1, attribute: '热忱', definitionId: 'c000028'});
    }
  }
  const overload = activeModifiers(view, seat, 'overload')[0];
  if (includes('overload-sent') && overload && view.duel.seat === seat && reason === 'use-finish' && available(ctx, seat)) {
    const remaining = overload.expires === null ? null : overload.expires - view.duel.actions[seat] - 1;
    const changes = [draw(seat)];
    if (remaining !== null) {
      changes.push({type: 'modifierRemove', id: overload.id});
      if (remaining > 0) changes.push({type: 'modifierAdd', spec: {seat, kind: 'overload', sourceId: overload.sourceId, value: overload.value,
        duration: {kind: 'action', count: remaining}}});
    }
    await ctx.drawOperations(changes);
  }
  const onSent = (itemCards[definitionId] ?? carriedCards[definitionId])?.effect.sent;
  if (includes('card-sent') && onSent) await onSent(ctx, step);
  if (!view.duel.modifiers.some(m=>m.kind==='yuGrey') && includes('sena-sent') && reason === 'use-finish' && movementUse(step) && sideAt(ctx, seat).team[0] === 'c000026') {
    const source = () => graveSource(ctx.view(), step);
    if (source() && sideAt(ctx, seat).sync > 4 && await accept(ctx, seat, '星奈:移动道具回收') && source() && sideAt(ctx, seat).sync > 4) {
      ctx.duelCommit([resource(seat, 'sync', -4, true), {type: 'move', seat, cardId: step.cardId, from: 'graveyard', to: 'hand',
        reason: 'self-recovery', cardEffect:true, graveEntry: step.graveEntry}]);
    }
  }
  if (step.pens?.length) for (const pen of step.pens.slice().sort((a, b) => Number(b.seat === view.duel.seat) - Number(a.seat === view.duel.seat))) {
    const current = ctx.view(), source = current.cards.find(c => c.id === pen.cardId && activePermanent(current.duel, c) && c.stay.id === pen.stayId);
    if (source && source.stay.penTurn !== current.duel.turn && available(ctx, pen.seat) && await accept(ctx, pen.seat, '钢笔:入墓SP')) {
      await ctx.drawOperations([{type: 'penDraw', ...pen}]);
    }
  }
  if (!includes('box-sent') || definitionId !== 'c000102' || !step.cardEffect && !['effect', 'card-effect', 'drop', 'destroy'].includes(reason)
    || !await accept(ctx, seat, '地狱盒:墓地SP')) return;
  const option = boxBranch ?? await chooseOne(ctx, seat, '地狱盒:SP分支', ['rhythm', 'damage']);
  if (option === 'rhythm') {
    const result = await ctx.rollFor(seat, {key: '地狱盒:回复', faces: 4});
    ctx.duelCommit([rhythm(seat, result.total)]);
  } else {
    const others = view.duel.sides.filter(s => s.seat !== seat).map(s => s.seat);
    const target = others.length === 1 ? others[0] : await chooseOne(ctx, seat, '地狱盒:判伤玩家', others);
    await dealDamage(ctx, {seat, target, kind: 'judgment', faces: 4, definitionId, sourceId: step.cardId});
  }
}

const otherSeat = (ctx, seat) => ctx.view().duel.sides.find(s => s.seat !== seat).seat;

async function lightSacrifice(ctx, {seat,branch,target}) {
  if (branch==='gold') ctx.duelCommit([resource(seat,'gold',1000)]);
  if (branch==='attack') ctx.duelCommit([resource(seat,'attack',1)]);
  if (branch==='damage') await dealDamage(ctx,{seat,target,kind:'fixed',base:2,attribute:'无序',definitionId:'c000003'});
}

async function playMelody(ctx, {seat, song}) {
  if (!leads(sideAt(ctx, seat), 'c000004')) return;
  if (song === 'alpha') await ctx.drawOperations([rhythm(seat, 4), ...(available(ctx, seat) ? [draw(seat)] : [])]);
  else if (song === 'beta') {
    const hand = ctx.view().cards.filter(c => c.seat === seat && c.zone === 'hand' && !c.public && !c.use);
    if (!hand.length) return;
    const cardId = await chooseOne(ctx, seat, '惠:乐曲β献祭', hand.map(c => ({id: c.id, definitionId: c.definitionId})));
    ctx.duelCommit([{type: 'sacrifice', seat, cardId, extra: 2}]);
  } else if (song === 'gamma') {
    ctx.duelCommit([resource(seat, 'sync', 6)]);
    await takePublic(ctx, seat, 'gift');
  } else {
    ctx.duelCommit([{type: 'modifierAdd', spec: {seat, kind: 'sacrificeAllowance', value: 1, duration: {kind: 'turn'}}}]);
    await dealDamage(ctx, {seat, target: otherSeat(ctx, seat), kind: 'fixed', base: 4, attribute: '理智', definitionId: 'c000004'});
  }
}

const canPunchDrop = (view, damage) => damage.definitionId === 'c000038' && damage.hit && damage.actual >= 4
  && view.cards.some(card => card.seat === damage.target && card.zone === 'hand' && !card.public);

export async function resolvePunchDrop(ctx, damage) {
  if (canPunchDrop(ctx.view(), damage) && await accept(ctx, damage.seat, 'punch-drop')) {
    await damageTrigger(ctx, {ability: 'punch-drop', damage});
  }
}

function damageOffers(view, damage, printed, inlineDrop = false) {
  const {seat, kind, maximum, actual} = damage;
  const side = view.duel.sides.find(s => s.seat === seat), {leader, specials} = characterLineup(side.team);
  const offers = [];
  if (!inlineDrop && actual > 3 && specials.some(c => c.id === 'c000020')) offers.push({id: 'sakura-recover', seat, mandatory: true});
  if (actual > 0 && kind === 'judgment' && damage.definitionId!=='c000010') {
    for (const s of view.duel.sides) if (leads(s,'c000010') && s.ruriRound!==view.duel.round)
      offers.push({id:'ruri-passive',seat:s.seat,mandatory:false});
  }
  if (actual > 0 && kind === 'judgment' && maximum && specials.some(c => c.id === 'c000010')) offers.push({id: 'ruri-special', seat, mandatory: false});
  if (crownOptions(view, damage).length) offers.push({id: 'crown-follow', seat, mandatory: false});
  if (!inlineDrop && swordOptions(view, damage, printed).length) offers.push({id: 'sword-follow', seat, mandatory: false});
  if (!inlineDrop && canPunchDrop(view, damage)) {
    offers.push({id: 'punch-drop', seat, mandatory: false});
  }
  return offers;
}

export function triggerGroups(seat, offers) {
  return [true, false].flatMap(mandatory => [true, false].map(turnSide => offers.filter(o => o.mandatory === mandatory && (o.seat === seat) === turnSide)));
}

const damageSources = {'sakura-recover': 'c000020', 'kaede-follow': 'c000025', 'ruri-passive': 'c000010',
  'ruri-special': 'c000010', 'summer-damage': 'c000011', 'crown-follow': 'c000092', 'sword-follow': 'c000086',
  'punch-drop': 'c000038'};
const triggerNames = {'kick-return':'临门一脚！SP · 回手并造成随机判定伤害', 'yu-rhythm': '予（水着）· 回复 2 音韵并送墓', 'yu-coin': '予（水着）SP · 硬币判定伤害',
  'yuna-move-damage': '雨宫羽奈 · 移动道具后造成伤害', 'summer-draw': '琉璃（水着）· 抽牌与增伤',
  'summer-use-damage': '琉璃（水着）· 热忱伤害与回复', toma: '现实间冬马 SP', halloween: '琉璃（万圣祭）SP', 'sakura-recover': '宫樱子 SP',
  'kaede-follow': '枫（水着）追加伤害', 'ruri-passive': '小沙香琉璃被动', 'ruri-special': '小沙香琉璃 SP',
  'summer-damage': '琉璃（水着）SP', 'crown-follow': '极夜君王之冕', 'sword-follow': '妖刀五月雨',
  'punch-drop': '人格修正拳！', 'rain-enter': '雨清：卡效入手',
  'iori-draw': '伊织：实抽二补抽', 'pen-sent': '漆黑钢笔 SP', 'concert-threshold': '永奏进行曲'};

export const aoiPool=(view,seat,printed)=>view.cards.filter(c=>c.seat===seat && c.zone==='graveyard' && !c.use && !c.public
  && printed(c.definitionId)?.category==='道具/单次' && cardAttributes(printed(c.definitionId)).includes('无序'));

import {canDeliver,councilTrigger} from './cards-orders.js';
export function triggerEligible(view, offer, printed) {
  const {duel, zones} = view, {id, seat, turn, damage} = offer, side = duel.sides.find(s => s.seat === seat);
  if (duel.status !== 'playing' || duel.turn !== turn || !side) return false;
  if (duel.modifiers?.some(m=>m.kind==='yuGrey') && ['aoi-recover','spring-draw','kaede-eight','halloween','kick-return','research-return','justice-removed',
    'pen-sent','overload-sent','summer-draw','iori-draw'].includes(id)) return false;
  if (id==='aoi-recover') return leads(side,'c000006') && side.aoiUsed?.[offer.roller]!==duel.round && offer.round===duel.round
    && aoiPool(view,offer.roller,printed).length>0;
  if (id==='spring-draw') return hasSpecial(side.team,'c000015') && zones[seat].deck.length+zones[seat].graveyard.length>0;
  if (id==='rio-sacrifice-sp') return hasSpecial(side.team,'c000028') && side.rioFirstSacrifice===turn && zones[seat].deck.length>0;
  if (id==='light-sacrifice') return hasSpecial(side.team,'c000003') && side.gold>=200;
  if (id==='origin-attack') return side.lyrOrigin && side.originAttackTurn!==turn;
  if (id==='rio-threshold') return leads(side,'c000008') && view.rhythm[seat].value>=(offer.paid??1);
  if (id==='rio-first-roll') return hasSpecial(side.team,'c000027');
  if (id==='kasumi-three') return leads(side,'c000014');
  if (id==='sena-walk') return leads(side,'c000026');
  if (id==='kaede-insight') return leads(side,'c000002');
  if (id==='kaede-eight') return kaedePool(view,seat,printed).some(c=>!offer.object || sameReceipt(c,offer.object));
  if (id==='yui-exile') return leads(side,'c000005') && view.cards.some(c=>c.seat===offer.target && canBreak(c));
  if (id==='xhz-pay') return hasSpecial(side.team,'c000017') && side.sync<side.syncMax && view.rhythm[seat].value>=(offer.paid??1);
  if (id==='yu-prepare') return ordinaryReady(view,seat);
  if (id === 'toma') return leads(side, 'c000001') && side.tomaSpTurn !== turn && offer.serial > (side.tomaCutoff ?? 0);
  if(id==='rena-leave')return hasSpecial(side.team,'c000170')&&side.renaTurn!==turn;
  if(id==='kanon-after')return hasSpecial(side.team,'c000169')&&side.kanonChain!==offer.chain;
  if(id==='mobilize')return side.sync<side.syncMax&&side.mobilizeTurn!==turn&&!duel.modifiers.some(m=>m.kind==='yuGrey')
    &&view.cards.some(c=>c.id===offer.origin.id&&c.zone==='graveyard'&&!c.use&&c.graveEntries===offer.graveEntry);
  if(id==='iroha-sync')return leads(side,'c000171')&&side.irohaTurn!==turn&&!duel.modifiers.some(m=>m.kind==='yuGrey')
    &&zones[seat].deck.length+zones[seat].graveyard.length>0;
  if(id==='iroha-fee')return leads(side,'c000171')&&side.irohaTurn!==turn&&handCards(view,seat).some(canDeliver);
  if(id==='iroha-free')return hasSpecial(side.team,'c000171');
  if (id === 'halloween') return hasSpecial(side.team, 'c000019') && side.halloweenDrawTurn !== turn && zones[seat].deck.length > 0;
  if (id === 'yu-rhythm') return leads(side, 'c000022');
  if (id === 'yu-coin') return hasSpecial(side.team, 'c000022');
  if (id === 'yuna-move-damage') return leads(side, 'c000023') && side.yunaMoveTurn!==turn;
  if (id === 'summer-draw') return leads(side, 'c000011') && side.summerDrawTurn !== turn;
  if (id === 'summer-use-damage') return leads(side, 'c000011') && side.summerCarryTurn!==turn && handCards(view,seat).some(c=>!offer.payment||c.id===offer.payment);
  if (id === 'rain-enter') return leads(side, 'c000024');
  if (id === 'clover-enter') return true;
  if (id === 'research-return' || id === 'kick-return') return view.cards.some(c => c.id === offer.origin.id && c.seat === seat
    && c.zone === 'graveyard' && c.graveEntries === offer.graveEntry && !c.use);
  if (id === 'justice-removed') return zones[seat].deck.length + zones[seat].graveyard.length > 0;
  if (offer.sent) return sentOptions(view, offer.sent, printed).some(item => item.id === id && item.seat === seat);
  if (id === 'iori-draw') return leads(side, 'c000016') && (zones[seat].deck.length > 0 || zones[seat].graveyard.length > 0);
  if (id === 'pen-sent' || id === 'concert-threshold') {
    const card = view.cards.find(c => c.id === offer.cardId);
    if (!card || !activePermanent(duel, card) || card.stay.id !== offer.stayId || id === 'concert-threshold' && card.use) return false;
    return id === 'pen-sent' ? card.stay.penTurn !== turn && zones[seat].deck.length > 0
      : duel.seat === seat && card.stay.concertTurn === turn && card.stay.concertCount >= 3 * offer.threshold
        && (card.stay.concertUsed ?? 0) < offer.threshold;
  }
  return !!damage && damageOffers(view, damage, printed).some(candidate => candidate.id === id && candidate.seat === seat);
}

const triggerOrigin = ({id, seat, definitionId, damage}) => id === 'crown-follow' ? damage.crown : id === 'sword-follow' ? damage.sword
  : {id: id === 'punch-drop' ? damage.sourceId ?? definitionId : `${seat}:${definitionId}`};
const triggerKey = offer => JSON.stringify([offer.seat, offer.id, offer.origin?.id, offer.origin?.stayId, offer.unit, offer.fromFact]);
export async function chooseTriggerOrder(ctx, offers, real, turnSeat = ctx.view().duel.seat) {
  const choices = [];
  for (const group of triggerGroups(turnSeat, offers)) {
    if (!group.length) continue;
    const {seat, mandatory} = group[0], chosen = mandatory ? group : [];
    if (!mandatory) for (const item of group) {
      if (item.publicTiming && !triggerEligible(ctx.view(), item, id => ctx.printed(id))) continue;
      if (item.id === 'thunder-sent') {
        const target = await chooseOne(ctx, seat, item.key, [{id: 'skip', label: '不发动'}, ...ctx.view().duel.sides.map(s => ({id: s.seat}))]);
        if (target !== 'skip') chosen.push({...item, target});
      } else if (await accept(ctx, seat, item.key ?? item.id)) chosen.push(item);
    }
    const options = chosen.map((o, i) => real ? {id: 'trigger-' + (i + 1), label: triggerNames[o.id] ?? o.key} : {id: o.id});
    if (chosen.length > 1) {
      const ids = await ctx.requireChoice({key: '同时触发:排序', seat, options, min: chosen.length, max: chosen.length});
      choices.push(...ids.map(id => chosen[options.findIndex(o => o.id === id)]));
    } else choices.push(...chosen);
  }
  return choices;
}

function eligibleTriggerOffers(ctx, offers) {
  const view = ctx.view();
  const seen = new Set();
  return offers.filter(o => {
    // 同轮询问中，万圣琉璃 SP 每座每回合只有一次无目标抽牌资格。保留原始离区事实供时点判定。
    const key = ['halloween','rena-leave','kanon-after','iroha-sync','iroha-fee'].includes(o.id) ? JSON.stringify([o.seat, o.id, o.turn]) : triggerKey(o);
    if (seen.has(key) || !triggerEligible(view, o, id => ctx.printed(id))) return false;
    seen.add(key);
    return true;
  });
}

async function declareRole(ctx,item) {
  const {seat,id}=item,view=ctx.view(),players=view.duel.sides.map(s=>s.seat),other=players.filter(s=>s!==seat);
  const pick=(key,options)=>chooseOne(ctx,seat,key,[{id:'skip',label:'取消发动'},...options]);
  if(id==='iroha-fee'){
    const payment=await pick('伊吕波①·送墓手卡作为代价',handCards(view,seat).filter(canDeliver).map(c=>({id:c.id,definitionId:c.definitionId})));
    return payment==='skip'?null:{...item,payment};
  }
  if (id==='summer-use-damage') {
    const payment=await pick('琉璃水着:送墓代价',handCards(view,seat).map(c=>({id:c.id,definitionId:c.definitionId})));
    return payment==='skip'?null:{...item,payment};
  }
  if (id==='crown-follow' || id==='card-sent' && item.definitionId==='c000132') {
    const crown = id==='crown-follow';
    const choices = crown ? crownOptions(view,item.damage)
      : Object.entries(pageOptions(view,seat,n=>ctx.printed(n))).filter(([,pool])=>pool.length).map(([k])=>k);
    if (!choices.length) return null;
    const declaredBranch = await pick(crown ? '极夜冠:分支' : '残页:SP分支',choices.map(id=>({id})));
    return declaredBranch === 'skip' ? null : {...item,declaredBranch};
  }
  if (id==='box-sent') {
    const boxBranch = await chooseOne(ctx, seat, '地狱盒:SP分支', [
      {id:'rhythm',label:'① 四面骰回复音韵'}, {id:'damage',label:'② 四面骰判定伤害'}, {id:'skip',label:'取消发动'}]);
    return boxBranch === 'skip' ? null : {...item, boxBranch};
  }
  if (id==='kaede-eight') {
    const cards=kaedePool(view,seat,x=>ctx.printed(x));
    const choice=await pick('水着枫:回收目标',cards.map(c=>({id:c.id,definitionId:c.definitionId,
      label:c.seat===seat?'自己墓地':'对手墓地'})));
    return choice==='skip'?null:{...item,object:breakReceipt(cards.find(c=>c.id===choice))};
  }
  if (id==='light-sacrifice') {
    const branch=await pick('光太郎:支付200金币',[{id:'gold',label:'获得1000金币'},{id:'attack',label:'攻击力+1'},{id:'damage',label:'造成2点无序伤害'}]);
    return branch==='skip'?null:{...item,branch,target:other[0]};
  }
  if (id==='xhz-pay') {
    const paid=await pick('xhz-end-payment',Array.from({length:view.rhythm[seat].value},(_,i)=>({id:String(i+1),label:'支付'+(i+1)+'音韵，回复'+(i+1)*2+'同步'})));
    return paid==='skip'?null:{...item,paid:Number(paid)};
  }
  if (['yu-coin','ruri-passive','yuna-move-damage','rio-threshold'].includes(id)) {
    const own=['yu-coin','ruri-passive'].includes(id);
    const label={'yu-coin':'予:硬币','ruri-passive':'与子同行','yuna-move-damage':'羽奈:移动道具','rio-threshold':'里绪:判伤'}[id];
    const target=await pick(label+'目标',(own?players:other).map(s=>({id:s,label:s===seat?'自己':'对手'})));
    if (target==='skip') return null;
    if (id!=='rio-threshold') return {...item,target};
    const pay=await pick('里绪:判伤费用',[{id:'1',label:'支付1 · 四面骰'},...(view.rhythm[seat].value>=2?[{id:'2',label:'支付2 · 六面骰'}]:[])]);
    return pay==='skip'?null:{...item,target,paid:Number(pay)};
  }
  return item;
}

export async function commitTriggerGroups(context, offers, turnSeat, commit) {
  // 首次列单前固定本轮合法来源，提交代价后只能淘汰失格项。
  const pool = eligibleTriggerOffers(context(), offers);
  for (const group of triggerGroups(turnSeat, pool)) {
    if (!group.length) continue;
    const initial = eligibleTriggerOffers(context(), group);
    let remaining = initial;
    const picking = initial.length > 1;
    while (remaining.length) {
      const ctx = context();
      remaining = eligibleTriggerOffers(ctx, remaining);
      if (!remaining.length) break;
      const {seat, mandatory} = remaining[0];
      const options = remaining.map((item, index) => ({id: 'trigger-' + (index + 1),
        ...(item.definitionId ? {definitionId: item.definitionId} : {}), label: item.id === 'toma'
          ? '现实间冬马 SP · 对' + (item.target === seat ? '自己' : '对手') + '造成伤害' : triggerNames[item.id] ?? item.key ?? item.id}));
      // 编号只用本座可选项的发生次序，选走一项后其余编号保持不变。
      remaining.forEach((item, index) => {
        const same = initial.filter(other => other.id === item.id && other.definitionId === item.definitionId);
        if (same.length > 1) options[index].label += ' · 第' + (same.indexOf(item) + 1) + '次';
      });
      if (picking && !mandatory) options.push({id: 'skip', label: '不发动剩余效果'});
      const selected = picking ? await chooseOne(ctx, seat, '同时触发:发动', options) : options[0].id;
      if (selected === 'skip') break;
      const [item] = remaining.splice(options.findIndex(option => option.id === selected), 1);
      const declarations = !picking || ['thunder-sent','rio-threshold','light-sacrifice','xhz-pay','kaede-eight'].includes(item.id);
      const [confirmed] = declarations ? await chooseTriggerOrder(ctx, [item], false, turnSeat) : [item];
      if (confirmed) {
        const declared = await declareRole(ctx,confirmed);
        if (declared) await commit(declared);
      }
    }
  }
}

function scheduleTriggers(ctx, step, offers) {
  const {fact, seat} = step;
  const eligible = eligibleTriggerOffers(ctx, offers), turnSeat = ctx.view().duel.seat;
  if (eligible.length) ctx.duelCommit([{type: 'duelEnqueue', front: true,
    step: {kind: 'trigger-batch', seat, fact, turnSeat, offers: eligible}}]);
}

function damageBatchOffers(ctx, segments, real) {
  const view = ctx.view();
  const hits = segments.filter(d => d.hit);
  const unique = new Map();
  for (const damage of hits) for (const item of damageOffers(view, damage, id => ctx.printed(id), real)) {
    const offer = {...item, damage, definitionId: damageSources[item.id], turn: view.duel.turn};
    const key = real ? triggerKey({...offer, origin: triggerOrigin(offer)}) : offer.id;
    if (!unique.has(key)) unique.set(key, offer);
  }
  return [...unique.values()];
}

async function applySena(ctx, segments) {
  const hits = segments.filter(d => d.hit);
  if (segments.length < 2 || !hits.length) return;
  const {seat} = hits[0];
  if (!hasSpecial(sideAt(ctx, seat).team, 'c000026')) return;
  let steps = 0;
  for (const hit of hits) if (await accept(ctx, seat, '星奈:命中追加步')) steps++;
  if (!steps) return;
  const result = await moveBy(ctx, seat, steps);
  if (result?.state === 'completed') ctx.duelCommit([rhythm(seat, result.index)]);
}

export async function collectPublicTriggers(ctx, step) {
  const offers = [...step.offers];
  for (const member of step.members) if (member.sentFact) {
    const fact = member.sentFact;
    offers.push(...sentOptions(ctx.view(), fact, id => ctx.printed(id)));
  }
  if (step.timing === 'after-damage') {
    const segments = ctx.view().duel.damages.filter(d => sameDamageUse(d, step.members[0]));
    const first = segments.find(d => d.actual > 0);
    if (step.members.some(d => d.id === first?.id)) {
      await applySena(ctx, segments);
      offers.push(...damageBatchOffers(ctx, segments, true).map(o => ({...o, origin: triggerOrigin(o)})));
    }
  }
  return eligibleTriggerOffers(ctx, offers.map(o => ({...o, publicTiming: true})));
}

async function scheduleDamage(ctx, step, real) {
  const segments = ctx.view().duel.damages.filter(d => sameDamageUse(d, step.damage));
  if (real && segments.some(d => d.actual > 0) || segments.find(d => d.hit)?.id !== step.damage.id) return;
  await applySena(ctx, segments);
  const offers = damageBatchOffers(ctx, segments, real);
  if (real) return scheduleTriggers(ctx, {...step, fact: step.damage.id}, offers.map(o => ({...o, origin: triggerOrigin(o)})));
  const order = [];
  for (const offer of await chooseTriggerOrder(ctx, offers, false)) {
    if (offer.id !== 'ruri-passive') { order.push(offer); continue; }
    const declared = await declareRole(ctx, offer);
    if (!declared) continue;
    ctx.duelCommit([{type:'ruriClaim',seat:offer.seat}]);
    order.push(declared);
  }
  if (order.length) ctx.duelCommit([{type: 'duelEnqueue', front: true, step: {kind: 'batch', seat: step.seat,
    steps: order.map(o => ({kind: 'damage-trigger', seat: o.seat, ability: o.id, damage: o.damage, ...(o.target ? {target:o.target} : {}), ...(o.steps ? {steps: o.steps} : {})}))}}]);
}

async function damageTrigger(ctx, step) {
  const {seat, ability, damage} = step;
  if (ability === 'sakura-recover') ctx.duelCommit([resource(seat, 'sync', 1)]);
  else if (ability === 'crown-follow') {
    const options = crownOptions(ctx.view(), damage, step.committed);
    const final = ctx.view().rolls?.find(roll => roll.id === damage.rollId)?.escapeFinal;
    const replay = final === undefined ? damage : {...damage, rollId: null, base: final};
    if (options.length) await crownFollow(ctx, replay, step.declaredBranch ?? await chooseOne(ctx, seat, '极夜冠:分支', options), step.committed);
  }
  else if (ability === 'sword-follow') await swordFollow(ctx, damage, step.committed);
  else if (ability === 'ruri-special') await ctx.drawOperations([...(available(ctx, seat) ? [draw(seat)] : []), rhythm(seat, 2)]);
  else if (ability === 'ruri-passive') {
    const target=step.target;
    const result=await dealDamage(ctx,{seat,target,kind:'judgment',faces:4,definitionId:'c000010'});
    if (ctx.view().duel.status!=='playing') return;
    const amount=result.actual;
    if (amount>0 && amount<=sideAt(ctx,target).sync%10 && amount>=ctx.view().zones[seat].hand.length)
      ctx.duelCommit([{type:'ruriClaim',seat,reset:true}]);
    else ctx.duelCommit([resource(seat,'sync',-2),rhythm(seat,1)]);
    if (ctx.view().duel.status==='playing' && ruriMilestone(sideAt(ctx,seat).ruriCount) && await accept(ctx,seat,'与子同行:阶梯'))
      ctx.duelCommit([resource(seat,'sync',3),rhythm(seat,3)]);
  } else if (ability === 'punch-drop') {
    const {target} = damage, view = ctx.view(), hand = view.cards.filter(c => c.seat === target && c.zone === 'hand' && !c.public);
    if (!hand.length) return;
    const {id} = hand[ctx.randomInt(hand.length)];
    // 打落的送墓和失去音韵同时发生，不能让后者冲掉前者的选发时点。
    const roleBatch = 'drop:' + id;
    ctx.duelCommit([{type: 'move', cardId: id, seat: target, from: 'hand', to: 'graveyard', reason: 'drop', roleBatch},
      {...rhythm(target, -Math.min(2, view.rhythm[target].value)), roleBatch}]);
  }
}

async function useAfter(ctx, step) {
  const side = sideAt(ctx, step.seat), view = ctx.view();
  if (!movementUse(step) || side.team[0] !== 'c000023' || activeModifiers(view, step.seat, 'yunaMove').length) return;
  if (!await accept(ctx, step.seat, '羽奈:移动道具后')) return;
  return yunaMoveDamage(ctx, step.seat);
}

async function yunaMoveDamage(ctx, seat, committed = false) {
  if (!committed) {
    if (activeModifiers(ctx.view(), seat, 'yunaMove').length) return;
    ctx.duelCommit([{type: 'modifierAdd', spec: {seat, kind: 'yunaMove', value: true, duration: {kind: 'action', count: 1}}}]);
  }
  await dealDamage(ctx, {seat, target: otherSeat(ctx, seat), kind: 'fixed', base: 1, attribute: '理智', definitionId: 'c000023'});
}

async function yuUseAfter(ctx, {seat, effectiveUse}) {
  const {team} = sideAt(ctx, seat);
  const options = [];
  if (team[0] === 'c000022' && effectiveUse.attribute === '理智' && await accept(ctx, seat, '予:理智用卡回复')) {
    options.push({id: 'yu-rhythm', label: '予：回复 1 音韵'});
  }
  if (hasSpecial(team, 'c000022') && isRationalMoveItem(effectiveUse) && await accept(ctx, seat, '予:移动道具硬币')) {
    options.push({id: 'yu-coin', label: '予：移动道具硬币'});
  }
  if (team[0] === 'c000023' && movementUse({effectiveUse}) && !activeModifiers(ctx.view(), seat, 'yunaMove').length
    && await accept(ctx, seat, '羽奈:移动道具后')) options.push({id: 'yuna-move-damage', label: '羽奈：移动道具后'});
  if (!options.length) return;
  const ids = options.length === 1 ? [options[0].id] :
    await ctx.requireChoice({seat, key: '同时触发:排序', options, min: options.length, max: options.length});
  ctx.duelCommit([{type: 'duelEnqueue', front: true, step: {kind: 'batch', seat, steps: ids.map(kind => ({kind, seat}))}}]);
}

async function cloverEntered(ctx, {seat, turnSeat}) {
  if (!await accept(ctx, seat, '四叶草发卡:入手SP')) return;
  const direction = await chooseOne(ctx, seat, '四叶草发卡:方向', [{id: 'forward', label: '前进'}, {id: 'backward', label: '后退'}]);
  const count = await chooseOne(ctx, seat, '四叶草发卡:步数', ['1', '2', '3', '4', '5']);
  const moved = await moveBy(ctx, seat, Number(count) * (direction === 'forward' ? 1 : -1));
  if (seat === turnSeat || moved?.state !== 'completed' || !await accept(ctx, seat, '四叶草发卡:入手伤害')) return;
  const target = await chooseOne(ctx, seat, '四叶草发卡:伤害对象', ctx.view().duel.sides.filter(side => side.seat !== seat).map(side => side.seat));
  await dealDamage(ctx, {seat, target, kind: 'fixed', base: 3, attribute: '热忱', definitionId: 'c000100'});
}

const halloweenEligible = (ctx, side) => hasSpecial(side.team, 'c000019')
  && side.halloweenDrawTurn !== ctx.view().duel.turn && available(ctx, side.seat);

async function halloweenLeave(ctx) {
  const view = ctx.view(), steps = [];
  const offers = view.duel.sides.filter(side => halloweenEligible(ctx, side)).map(({seat}) => ({seat, mandatory: false}));
  for (const group of triggerGroups(view.duel.seat, offers)) for (const {seat} of group) {
    if (await accept(ctx, seat, '万圣琉璃:非使用离区抽牌')) steps.push({kind: 'halloween-draw', seat});
  }
  if (steps.length) ctx.duelCommit([{type: 'duelEnqueue', front: true, step: {kind: 'batch', seat: view.duel.seat, steps}}]);
}

async function recoverForAoi(ctx, step) {
  const {seat, turn, round} = step, current = ctx.view().duel;
  if (current.turn !== turn || current.round !== round) return;
  const candidates = () => current.modifiers.some(m=>m.kind==='yuGrey')?[]:aoiPool(ctx.view(),seat,id=>ctx.printed(id));
  const holders = [];
  const sides = current.sides.slice().sort((a, b) => Number(b.seat === current.seat) - Number(a.seat === current.seat));
  if(step.holder) holders.push(step.holder);
  else for (const holder of sides) {
    if (holder.team[0] !== 'c000006' || holder.aoiUsed?.[seat] === round || !candidates().length) continue;
    if (await accept(ctx, holder.seat, '葵:福音雅颂')) {
      ctx.duelCommit([{type: 'aoiClaim', seat, holder: holder.seat, turn, round}]);
      holders.push(holder.seat);
    }
  }
  for (const holder of holders.reverse()) {
    const pool = candidates();
    if (!pool.length) continue;
    const id = await chooseOne(ctx, seat, '葵:墓地单次回收', [{id: 'skip'}, ...pool.map(c => ({id: c.id, definitionId: c.definitionId}))]);
    const picked = pool.find(c => c.id === id), actual = candidates().find(c => c.id === picked?.id && c.graveEntries === picked.graveEntries);
    if (actual) {
      ctx.duelCommit([{type: 'move', seat, cardId: id, from: 'graveyard', to: 'hand', reason: 'self-recovery',
        cardEffect: true, graveEntry: actual.graveEntries}]);
      await ctx.applyNow();
      ctx.duelCommit(seat === holder ? [rhythm(seat, 4)] : [rhythm(holder, 2), rhythm(seat, 2)]);
    }
  }
}

export const ordinaryReady=(view,seat)=>leads(view.duel.sides.find(s=>s.seat===seat),'c000021')
  && view.cards.some(c=>c.seat===seat && c.zone==='hand' && !c.public);
export async function yuPreparation(ctx, seat, committed=false) {
  const hands = ctx.view().cards.filter(c => c.seat === seat && c.zone === 'hand' && !c.public)
    .map(card => cardAttributes(ctx.printed(card.definitionId)));
  if (!hands.some(colors => colors.some(color => yuColors.includes(color))) || !committed && !await accept(ctx, seat, '予:公开手牌')) return;
  ctx.duelCommit([{type: 'yuReveal'}]);
  const chosen = [];
  for (const colors of hands) chosen.push(colors.length > 1 ? await chooseOne(ctx, seat, '予:手牌有效属性', colors) : colors[0]);
  const counts = yuColors.map(color => chosen.filter(actual => actual === color).length);
  const most = Math.max(...counts);
  const colors = yuColors.filter((_, index) => counts[index] === most);
  const color = colors.length === 1 ? colors[0] : await chooseOne(ctx, seat, '予:并列属性', colors);
  const kind={'无序':'yuGrey','热忱':'yuRed','理智':'yuBlue','混沌':'yuChaos'}[color];
  if (color==='无序') {
    await drawUpTo(ctx,seat,3);
    const cards=handCards(ctx.view(),seat);
    if (cards.length) {
      const ids=await ctx.requireChoice({seat,key:'予:无序送墓',min:0,max:Math.min(cards.length,4),
        options:cards.map(c=>({id:c.id,definitionId:c.definitionId}))});
      if (ids.length) {
        const result=ctx.duelCommit(ids.map(cardId=>({type:'move',seat,from:'hand',to:'graveyard',cardId,reason:'card-effect',cardEffect:true})));
        const count=result.filter(e=>e.type==='cardMoved' && e.to==='graveyard').length;
        if (count) ctx.duelCommit([{type:'sideSet',seat,field:'yuRecovery',value:count}]);
      }
    }
  }
  ctx.duelCommit([{type:'modifierAdd',spec:{seat,kind,value:1,duration:{kind:'turn'},replace:true}}]);
  if (color==='混沌') ctx.duelCommit([rhythm(seat,6)]);
}

export async function runTrigger(ctx, offer) {
  const {seat,id}=offer;
  if(['kanon-after','rena-leave','mobilize','iroha-sync','iroha-fee','iroha-free'].includes(id))return councilTrigger(ctx,offer);
  if (id==='aoi-recover') return recoverForAoi(ctx,{...offer,seat:offer.roller,holder:seat});
  if (id==='spring-draw') return drawUpTo(ctx,seat,1);
  if (id==='kasumi-three') return ctx.duelCommit([rhythm(seat,4)]);
  if (id==='rio-first-roll') return ctx.duelCommit([rhythm(seat,offer.total)]);
  if (id==='rio-sacrifice-sp') return runDeferred(ctx,{kind:id, seat, committed:true},true);
  if (id==='light-sacrifice') return lightSacrifice(ctx,offer);
  if (id==='origin-attack') return ctx.duelCommit([resource(seat,'attack',1)]);
  if (id==='xhz-pay') return ctx.duelCommit([resource(seat,'sync',offer.paid*2)]);
  if (id==='yu-prepare') return yuPreparation(ctx,seat,true);
  if (id==='kaede-eight') {
    const card=kaedePool(ctx.view(),seat,n=>ctx.printed(n)).find(c=>sameReceipt(c,offer.object));
    if (card) ctx.duelCommit([{type:'move',seat:card.seat,cardId:card.id,from:'graveyard',to:'hand',reason:'card-effect',graveEntry:card.graveEntries}]);
    return;
  }
  if (id==='yui-exile') {
    const pool=ctx.view().cards.filter(c=>c.seat===offer.target && canBreak(c));
    if (pool.length) {
      const target=await chooseReceipt(ctx,seat,'小野一刀流:移出',pool,false);
      if (target) ctx.duelCommit([{type:'temporaryExile',kind:'yui',target}]);
    }
    return;
  }
  if (id==='rio-threshold') { await dealDamage(ctx,{seat,target:offer.target,kind:'judgment',faces:offer.paid===1?4:6,definitionId:'c000008'}); return; }
  if (id==='kaede-insight' || id==='sena-walk') return runDeferred(ctx,{...offer,kind:id,committed:true},true);
  if (id==='yu-coin') return coinDamage(ctx,seat,offer.target,'c000022');
  if (id==='yu-rhythm') {
    ctx.duelCommit([rhythm(seat,2)]);
    const hand=handCards(ctx.view(),seat);
    if (hand.length) {
      const cardId=await chooseOne(ctx,seat,'予:回复后送墓',hand.map(c=>({id:c.id,definitionId:c.definitionId})));
      ctx.duelCommit([{type:'move',seat,cardId,from:'hand',to:'graveyard',reason:'card-effect',cardEffect:true}]);
    }
    return;
  }
  if (['summer-draw', 'summer-use-damage'].includes(offer.id))
    return runDeferred(ctx, {kind: offer.id, seat: offer.seat, committed: true}, true);
  if (offer.id === 'yuna-move-damage') { await dealDamage(ctx,{seat,target:offer.target,kind:'fixed',base:1,attribute:'理智',definitionId:'c000023'}); return; }
  if (id==='kick-return') {
    const others=ctx.view().duel.sides.filter(s=>s.seat!==seat).map(s=>s.seat);
    const target=others.length===1 ? others[0] : await chooseOne(ctx,seat,'临门一脚:伤害玩家',others);
    const base=ctx.randomInt(5);
    ctx.record({kind:'kick-result',seat,target,base});
    await dealDamage(ctx,{seat,target,kind:'judgment',base,attribute:'无序',definitionId:'c000168'});
    return;
  }
  if (offer.id === 'research-return') {
    if (triggerEligible(ctx.view(), offer)) ctx.duelCommit([{type: 'move', seat: offer.seat, cardId: offer.origin.id,
      from: 'graveyard', to: 'hand', graveEntry: offer.graveEntry, reason: 'card-effect'}]);
    return;
  }
  if (offer.id === 'justice-removed') return drawUpTo(ctx, offer.seat, 2);
  if (offer.id === 'past-grave') {
    const side = sideAt(ctx, offer.seat);
    if (side.graveOrderTurn === offer.turn && ctx.view().zones[offer.seat].graveyard.length) {
      return pastGrave({...ctx, confirmedChoice: offer}, offer.seat);
    }
    return;
  }
  if (id === 'rio-sacrifice') {
    const target = await chooseOne(ctx, seat, '里绪万圣:受伤玩家', ctx.view().duel.sides.map(s => s.seat));
    await dealDamage(ctx, {seat, target, kind:'fixed', base:1, attribute:'热忱', definitionId:'c000028'});
    return;
  }
  if (id === 'card-sent' && offer.definitionId === 'c000132')
    return itemCards.c000132.effect.sent(ctx, offer.sent, offer.declaredBranch);
  if (offer.id === 'thunder-sent') {
    const {seat, target, sent} = offer;
    await dealDamage(ctx, {seat, target, kind: 'fixed', base: 3, attribute: '神圣', definitionId: 'c000094', itemAggression: true});
    const view = ctx.view(), source = graveSource(view, sent);
    if (source && view.duel.status === 'playing' && canUseProcessingSlot(view.cards, source, true)) {
      ctx.duelCommit([{type: 'move', cardId: source.id, seat, from: 'graveyard', to: 'faceDown', reason: 'set', graveEntry: sent.graveEntry}]);
    }
    return;
  }
  if (offer.sent || offer.id === 'clover-enter') {
    if (!triggerEligible(ctx.view(), offer, id => ctx.printed(id))) return;
    const confirmed = {...ctx, confirmedChoice: {seat: offer.seat, key: offer.key}};
    return offer.sent ? sent(confirmed, offer.sent, offer.id, offer.target, offer.boxBranch) : cloverEntered(confirmed, offer);
  }
  if (offer.id === 'toma') return tomaLeave(ctx, offer);
  if (offer.id === 'halloween') return available(ctx, offer.seat) ? ctx.drawOperations([draw(offer.seat)]) : undefined;
  if (id==='rain-enter') {
    const target=await chooseOne(ctx,seat,'雨清:选择失去同步的玩家',ctx.view().duel.sides.map(s=>({id:s.seat,label:s.seat===seat?'自己':'对手'})));
    return ctx.duelCommit([resource(target,'sync',-2)]);
  }
  if (offer.id === 'iori-draw') {
    if (canDraw(ctx, offer.seat)) await ctx.drawOperations([draw(offer.seat), rhythm(offer.seat, 1)]);
    return;
  }
  if (offer.id === 'pen-sent') {
    const {seat, cardId, stayId} = offer;
    const view = ctx.view(), card = view.cards.find(c => c.id === cardId);
    if (card && activePermanent(view.duel, card) && card.stay.id === stayId && card.stay.penTurn === offer.turn
      && available(ctx, seat)) await ctx.drawOperations([draw(seat)]);
    return;
  }
  return damageTrigger(ctx, {...offer, ability: offer.id, committed: true});
}

async function tomaLeave(ctx, {seat, target}) {
  const result = await dealDamage(ctx, {seat, target, kind: 'fixed', base: 2, attribute: '无序', definitionId: 'c000001'});
  if (seat === target && result.actual) ctx.recoverRhythm(1);
  const view = ctx.view();
  const count = zone => view.cards.filter(c => c.seat === seat && c.zone === zone
    && cardAttributes(ctx.printed(c.definitionId)).includes('无序')).length;
  if (view.duel.status === 'playing' && count('graveyard') === count('hand')) {
    ctx.duelCommit([{type: 'tomaReset', seat, turn: view.duel.turn}]);
  }
}

// 适用借用当前任务的决策通道，不创建候选、链环或新的自由响应窗口。
export function immediateStep(step) {
  return ['direct-sakura', 'direct-sent', 'direct-sena', 'rain-first', 'direct-sword', 'edward-match', 'clover-enter', 'supplier-level', 'ruler-threshold'].includes(step.kind);
}

export async function runDeferred(ctx, step, real = false) {
  switch (step.kind) {
    case 'trigger-fact': return scheduleTriggers(ctx, step, step.offers);
    case 'toma-leave': {
      const {seat, target} = step;
      const view = ctx.view(), turn = view.duel.turn;
      if (triggerEligible(view, {id: 'toma', seat, turn, serial: step.serial}) && await accept(ctx, seat, '冬马:非使用离区SP')) {
        ctx.duelCommit([{type: 'tomaClaim', seat, turn, serial: step.serial}]);
        return tomaLeave(ctx, {seat, target});
      }
      return;
    }
    case 'lily-return': {
      const {seat, modifierId} = step;
      const leap = activeModifiers(ctx.view(), seat, 'lilyLeap').find(m => m.id === modifierId);
      if (!leap || !await accept(ctx, seat, '狡黠之跃:本段后返回')) return;
      ctx.duelCommit([{type: 'modifierRemove', id: leap.id}]);
      return goTo(ctx, seat, leap.value, false, true);
    }
    case 'edward-match': {
      const {seat, useId} = step;
      {
        const bonus = ctx.duelCommit([{type: 'edwardBonus', useId}]).find(e => e.type === 'edwardBonus');
        if (bonus.count % 4 === 0) {
          const hand = ctx.view().cards.filter(c => c.zone === 'hand' && !c.use);
          const picked = await chooseReceipt(ctx, seat, '露璐缇雅:第四次破坏手牌', hand, true);
          if (picked) ctx.duelCommit([{type: 'breakHand', target: picked}]);
        }
      }
      return;
    }
    case 'landing': return resolveTile(ctx, {...step, kind: 'tile'});
    case 'return-start': return resolveReturnToStart(ctx, step);
    case 'airport': return airportOpportunity(ctx, step.seat);
    case 'extra-roll': {
      const {turn, seat: owner, phase} = ctx.view().duel, {seat, source} = step;
      requireRule(step.turn === undefined || step.turn === turn, '追加投掷回合归属失效');
      if (source) ctx.record({kind: 'extra-roll-started', seat, owner, turn, phase, source});
      await mainRoll(ctx, seat);
      if (source) ctx.record({kind: 'extra-roll-finished', seat, owner, turn, phase, source});
      return;
    }
    case 'aoi-roll': return recoverForAoi(ctx, step);
    case 'rain-first':
      if (await accept(ctx, step.seat, '雨清:首次抽牌回复')) ctx.duelCommit([rhythm(step.seat,1)]);
      return;
    case 'kaede-insight': {
      const {seat, attribute, useId} = step;
      if (!leads(sideAt(ctx, seat), 'c000002') || !step.committed && !await accept(ctx, seat, '敏锐洞察:取馈赠')) return;
      if (await takePublic(ctx, seat, 'gift') && canDraw(ctx, seat) && await accept(ctx, seat, '敏锐洞察:抽牌并展示')) {
        ctx.duelCommit([{type: 'kaedeDraw', seat, attribute, useId}]);
      }
      return;
    }
    case 'kaede-eight': {
      const {seat} = step, qualified = id => {
        const def = ctx.printed(id);
        return def?.category?.startsWith('道具/') && ['移动', '战术'].includes(def.tag);
      };
      const cards = ctx.view().cards.filter(c => c.seat === seat && c.zone === 'graveyard' && !c.public && !c.use
        && qualified(c.definitionId));
      if (!cards.length) return;
      const picked = await chooseOne(ctx, seat, '水着枫:满八格回收', [{id: 'skip', label: '放弃回收'},
        ...cards.map(c => ({id: c.id, definitionId: c.definitionId}))]);
      if (picked !== 'skip' && ctx.view().cards.some(c => c.id === picked && c.seat === seat && c.zone === 'graveyard' && !c.use)) {
        ctx.duelCommit([{type: 'move', seat, cardId: picked, from: 'graveyard', to: 'hand', reason: 'card-effect'}]);
      }
      return;
    }
    case 'rio-threshold': {
      const {seat, movementId, ordinal} = step, value = ctx.view().rhythm[seat].value;
      const targets = ctx.view().duel.sides.filter(s => s.seat !== seat).map(s => ({id: s.seat, label: s.seat.toUpperCase() + ' 座'}));
      if (value < 1 || !targets.length) return;
      const options = [{id: 'skip', label: '放弃本档'}, {id: '1', label: '支付 1 · 四面骰判伤'}];
      if (value >= 2) options.push({id: '2', label: '支付 2 · 六面骰判伤'});
      const picked = await chooseOne(ctx, seat, '里绪:第' + ordinal + '档', options);
      ctx.record({kind: 'rio-threshold', seat, movementId, ordinal, choice: picked});
      if (picked === 'skip') return;
      const target = await chooseOne(ctx, seat, '里绪:判伤对象', targets);
      if (ctx.view().rhythm[seat].value < Number(picked)) return;
      ctx.duelCommit([{...rhythm(seat, -Number(picked)), cost: true}]);
      await dealDamage(ctx, {seat, target, kind: 'judgment', faces: picked === '1' ? 4 : 6, definitionId: 'c000008'});
      return;
    }
    case 'yu-extra':
      if (await accept(ctx, step.seat, '予:额外投掷两次')) for (let i = 0; i < 2; i++) {
        defer(ctx, {kind: 'extra-roll', seat: step.seat, source: ctx.entryId, turn: ctx.view().duel.turn});
      }
      return;
    case 'yu-blue': {
      const {seat} = step;
      if (canDraw(ctx, seat)) await ctx.drawOperations([draw(seat)]);
      const card = await chooseField(ctx, seat, '予:理智送墓', 'send', seat);
      if (card) changeField(ctx, 'send', card);
      return;
    }
    case 'iori-draw':
      if (canDraw(ctx, step.seat) && await accept(ctx, step.seat, '伊织:实抽二补抽') && canDraw(ctx, step.seat)) {
        await ctx.drawOperations([draw(step.seat), rhythm(step.seat, 1)]);
      }
      return;
    case 'sent': return sent(ctx, step);
    case 'light-sacrifice': return lightSacrifice(ctx, step);
    case 'direct-sena': return sent(ctx,step,'sena-sent');
    case 'direct-sent':
      if ((directRecoveries.has(step.definitionId) || saintSentEligible(step)) && graveSource(ctx.view(), step))
        await sent(ctx, step, 'card-sent');
      return;
    case 'direct-sakura': return ctx.duelCommit([resource(step.seat, 'sync', 1)]);
    case 'direct-sword':
      if (swordOptions(ctx.view(), step.damage, id => ctx.printed(id)).length && await accept(ctx, step.seat, 'sword-follow'))
        await swordFollow(ctx, step.damage);
      return;
    
    case 'supplier-level': return supplierLevel(ctx, step);
    case 'rio-sacrifice-sp': {
      const {seat} = step, view = ctx.view(), cardId = view.zones[seat].deck[0];
      if (cardId && hasSpecial(sideAt(ctx, seat).team, 'c000028') && (step.committed || await accept(ctx, seat, '里绪万圣:首次献祭送牌顶'))) {
        ctx.duelCommit([{type: 'move', seat, cardId, from: 'deck', to: 'graveyard', reason: 'card-effect'}]);
      }
      return;
    }
    case 'melody': return playMelody(ctx, step);
    case 'rain-enter':
      if (await accept(ctx, step.seat, '雨清:卡效入手')) ctx.duelCommit([resource(otherSeat(ctx, step.seat), 'sync', -1)]);
      return;
    case 'damage-after': return scheduleDamage(ctx, step, real);
    case 'halloween-leave': return halloweenLeave(ctx);
    case 'halloween-draw':
      if (halloweenEligible(ctx, sideAt(ctx, step.seat))) await ctx.drawOperations([{type: 'halloweenDraw', seat: step.seat}]);
      return;
    case 'turn-end': return endTurn(ctx, step.seat);
    case 'summer-use': {
      if (!leads(sideAt(ctx,step.seat),'c000011')) return;
      const {seat, attribute} = step, first = sideAt(ctx, seat).summerDrawTurn !== ctx.view().duel.turn;
      const steps = [];
      if (first) steps.push({kind: 'summer-draw', seat});
      if (attribute === '热忱' && await accept(ctx, seat, '琉璃水着:热忱携带')) steps.push({kind: 'summer-use-damage', seat});
      if (steps.length) ctx.duelCommit([{type: 'duelEnqueue', front: true, step: {kind: 'batch', seat, steps}}]);
      return;
    }
    case 'summer-draw': {
      const {seat} = step;
      const claim = step.committed ? [] : [{type: 'summerTurn', seat, field: 'summerDrawTurn'}];
      await ctx.drawOperations([...claim, ...(available(ctx, seat) ? [draw(seat)] : []),
        {type: 'modifierAdd', spec: {seat, kind: 'ruriSummerBonus', value: 1, duration: {kind: 'next'}, replace: true}}]);
      return;
    }
    case 'summer-use-damage': {
      const {seat} = step;
      await dealDamage(ctx, {seat, target: otherSeat(ctx, seat), kind: 'fixed', base: 3, attribute: '热忱', definitionId: 'c000011'});
      ctx.duelCommit([resource(seat, 'sync', 2)]);
      return;
    }
    case 'sena-walk': {
      const {seat} = step;
      if (step.committed || await accept(ctx, seat, '戏水:位移伤害')) for (let i = 0; i < 2; i++) {
        await dealDamage(ctx, {seat, target: otherSeat(ctx, seat), kind: 'fixed', base: 1, attribute: '理智', definitionId: 'c000026'});
      }
      return;
    }
    case 'damage-trigger': return damageTrigger(ctx, step);
    case 'use-after': return useAfter(ctx, step);
    case 'yu-use': return yuUseAfter(ctx, step);
    case 'yu-rhythm': ctx.duelCommit([rhythm(step.seat, 1)]); return;
    case 'yu-coin': return coinDamage(ctx, step.seat, otherSeat(ctx, step.seat), 'c000022');
    case 'yuna-move-damage': return yunaMoveDamage(ctx, step.seat);
    case 'drink-coin': return coinDamage(ctx, step.seat, step.target, 'c000071', step.damageId);
    case 'clover-enter': return cloverEntered(ctx, step);
    case 'ruler-threshold': {
      const {seat, cardId, stayId} = step, view = ctx.view();
      const source = view.cards.find(card => card.id === cardId && card.seat === seat && activePermanent(view.duel, card) && card.stay.id === stayId);
      if (!source) return;
      const target = await chooseOne(ctx, seat, '直尺:阈值对象', view.duel.sides.filter(side => side.seat !== seat).map(side => side.seat));
      const base = countRole(sideAt(ctx, seat).team, '位移手') >= 2 ? 3 : 2;
      await dealDamage(ctx, {seat, target, kind: 'fixed', base, attribute: '理智', definitionId: source.definitionId, sourceId: cardId});
      return;
    }
    case 'walk-follow':
      if (!step.key || await accept(ctx, step.seat, step.key)) await moveBy(ctx, step.seat, step.steps);
      return;
    case 'drink-after':
      if (await accept(ctx, step.seat, '能量饮料:移动SP')) {
        const target = ctx.view().duel.sides.find(s => s.seat !== step.seat).seat;
        await dealDamage(ctx, {seat: step.seat, target, kind: 'fixed', base: step.distance > 14 ? 5 : 3, attribute: '热忱', definitionId: 'c000121'});
      }
      return;
    default: requireRule(false, '未知派生步骤：' + step.kind);
  }
}
