import {frozen, requireRule} from './player.js';
import {accept, chooseOne, chooseReceipt, defer, publicCount, resource, selectableHand} from './effects.js';
import {activeModifiers, modifierTotal, activePermanent} from './modifiers.js';
import {characterLineup, defendingAttribute, frostLow, ordinaryYu} from './cards-characters.js';
import {domainActive} from './board.js';

const cycles = Object.freeze({'热忱': '无序', '无序': '理智', '理智': '热忱'});

export function isAdvantage(attack, defense) {
  if (attack === defense || defense === '神圣' || attack === '混沌') return false;
  return attack === '神圣' || defense === '混沌' || cycles[attack] === defense;
}

export function applyShield(amount, shield, outcome, ignore = 0) {
  requireRule(Number.isSafeInteger(amount) && amount >= 0 && Number.isSafeInteger(shield) && shield >= 0, '伤害或护盾数值无效');
  const hit = outcome === 'hit', blocked = hit ? Math.min(amount, Math.max(0, shield - ignore)) : 0;
  return frozen({hit, blocked, shield: shield - blocked, loss: hit ? amount - blocked : 0});
}

export function victory(sides) {
  const winners = sides.filter(side => side.fascination === 0 || sides.some(other => other !== side && other.sync === 0)).map(side => side.seat);
  return winners.length ? frozen({kind: winners.length === 1 ? 'win' : 'draw', winners}) : null;
}

export const sameDamageUse = (a, b) => a.entryId === b.entryId && a.seat === b.seat
  && a.definitionId === b.definitionId && a.sourceId === b.sourceId;
export const receivedDamageKey = damage => JSON.stringify([
  damage.entryId, damage.seat, damage.target, damage.definitionId, damage.sourceId
]);

export function effectiveAttack(view, seat) {
  const side = view.duel.sides.find(s => s.seat === seat);
  const attack = side.attack + modifierTotal(view, seat, 'attack') + 4 * Number(frostLow(side));
  return attack * (activeModifiers(view, seat, 'optimizeAttack')[0]?.value ?? 1) * (domainActive(view, seat) ? 1.5 : 1);
}

export async function coinDamage(ctx, seat, target, definitionId, attachedTo, source = {}) {
  const heads = ctx.randomInt(2) === 0;
  ctx.record({kind: 'damage-coin', seat, target, definitionId, face: heads ? 'heads' : 'tails',
    ...(attachedTo ? {attachedTo} : {})});
  if (heads) await dealDamage(ctx, {...source, seat, target, kind: 'judgment', base: 2, definitionId, ...(attachedTo ? {attachedTo} : {})});
}

const permanent = (view, seat, id) => view.cards.some(c => c.seat === seat && activePermanent(view.duel, c) && c.definitionId === id);

async function lethalDamage(ctx, {seat, target, kind, definitionId, attribute}, defender) {
  const damage = await ctx.resolveDamage({seat, target, kind, definitionId, attribute, base: defender.sync, amount: defender.sync,
    lethal: true, maximum: false, sourceId: ctx.sourceId, rollId: null,
    ...(ordinaryYu(ctx.view().duel.sides.find(s => s.seat === seat)) ? {yuAttributed: true} : {}),
    ...(activeModifiers(ctx.view(), target, 'damageImmune').length ? {immune: true} : {})});
  if (damage.hit) defer(ctx, {kind: 'damage-after', seat, damage});
  return damage;
}

async function shieldDamage(ctx, {seat, target, kind, definitionId, attribute}, defender) {
  const damage = await ctx.resolveDamage({seat, target, kind, definitionId, attribute, base: defender.shield, amount: defender.shield,
    shieldOnly: true, maximum: false, sourceId: ctx.sourceId, rollId: null,
    ...(activeModifiers(ctx.view(), target, 'damageImmune').length ? {immune: true} : {})});
  if (damage.hit) defer(ctx, {kind: 'damage-after', seat, damage});
  return damage;
}

export async function dealDamage(ctx, spec) {
  const {seat, target, kind, definitionId} = spec;
  let {attribute = '混沌'} = spec;
  let view = ctx.view();
  const attacker = view.duel.sides.find(s => s.seat === seat), defender = view.duel.sides.find(s => s.seat === target);
  requireRule(attacker && defender && ['fixed', 'ordinary', 'judgment'].includes(kind), '伤害来源、对象或类别无效');
  if (spec.lethal) return lethalDamage(ctx, {...spec, attribute}, defender);
  if (spec.shieldOnly) return shieldDamage(ctx, {...spec, attribute}, defender);
  const roll = kind === 'judgment' && spec.faces !== undefined
    ? await ctx.rollFor(seat, {key: definitionId + ':判定伤害', kind: 'judgment-damage', faces: spec.faces}) : null;
  view = ctx.view();
  const a = view.duel.sides.find(s => s.seat === seat), b = view.duel.sides.find(s => s.seat === target);
  const {leader, specials} = characterLineup(a.team, a), has = id => specials.some(c => c.id === id);
  if (leader.id === 'c000022') attribute = '理智';
  const base = (roll ? roll.total - roll.penalty : spec.base) + (spec.baseBonus ?? 0) + modifierTotal(view, seat, 'damageBase');
  requireRule(Number.isSafeInteger(base), '伤害基础值无效');
  const domain = domainActive(view, seat);
  const attack = effectiveAttack(view, seat);
  const rawDefense = b.defense + modifierTotal(view, target, 'defense');
  const identity = has('c000005') || has('c000023') || leader.id === 'c000025'
    ? ctx.damageCardIdentity(seat, spec.sourceId ?? ctx.sourceId) : null;
  const usedCard = !!identity?.usedId && identity.usedId === definitionId && !spec.attachedTo;
  const aggressiveUse = usedCard && identity.aggressiveItem;
  const heatSpecial = has('c000005') && identity?.attribute === '热忱';
  const ignoreHeat = heatSpecial && rawDefense>(spec.ignoreDefense??0) && await accept(ctx,seat,'结衣:无视一点防御');
  const defense = rawDefense - Math.min(Math.max(0, rawDefense), (spec.ignoreDefense ?? 0) + Number(ignoreHeat));
  const afterDefense = Math.max(0, base + Math.floor(attack / 2) - defense);
  const crit = a.crit + modifierTotal(view, seat, 'weaknessRate');
  const critical = kind !== 'judgment' && crit > 0 && ctx.randomInt(100) < crit;
  const origin = ctx.damageOrigin(seat, spec.sourceId ?? ctx.sourceId);
  const advantage = kind !== 'judgment' && !origin?.borrowed && isAdvantage(attribute, defendingAttribute(b.team, b));
  const additions = [];
  const printedCost = ctx.damageCardCost(seat, definitionId);
  const halloween = leader.id === 'c000019' && printedCost !== null && printedCost <= 3;
  if (advantage) additions.push({kind: 'advantage', value: (1 + Number(has('c000020'))) * (domain && attribute === '热忱' ? 2 : 1)
    + Number(halloween)});
  if (halloween) additions.push({kind: 'halloween', value: 1});
  if (kind === 'judgment') additions.push({kind: 'judgmentBonus', value: modifierTotal(view, seat, 'judgmentBonus')});
  if (kind === 'judgment' && ordinaryYu(a)) additions.push({kind: 'yu-judgment', value: 1});
  if (kind === 'judgment' && has('c000008')) additions.push({kind: 'rio-judgment', value: 1});
  if (kind === 'judgment' && domain) additions.push({kind: 'biyiDomain', value: 1});
  if (kind === 'judgment' && permanent(view, seat, 'c000079')) {
    additions.push({kind: 'pen', value: 1});
  }
  if (defense < 0) for (const c of view.cards.filter(c => c.definitionId === 'c000044' && c.zone === 'graveyard')) additions.push({kind: c.id, value: 1});
  if (aggressiveUse && has('c000023')) additions.push({kind: 'yuna-special', value: 1});
  if (activeModifiers(view,seat,'yuBlue').length && (kind==='judgment'||seat!==target))
    additions.push({kind:'yu-blue',value:kind==='judgment'?1:-3});
  if (attribute === '理智' && has('c000025')) additions.push({kind: 'kaede-special', value: 1});
  if (attribute === '理智' && permanent(view, seat, 'c000077')) additions.push({kind: 'badge', value: 1});
  if (spec.finalBonus) additions.push({kind: 'source', value: spec.finalBonus});
  if (critical && has('c000006')) additions.push({kind: 'aoi-critical', value: 1});
  const pill = selectableHand(view, seat).find(c => c.definitionId === 'c000119');
  if (pill && await accept(ctx, seat, '镇定药片:增伤SP')) {
    ctx.duelCommit([{type: 'move', seat, cardId: pill.id, from: 'hand', to: 'graveyard', reason: 'damage-cost'}]);
    additions.push({kind: pill.id, value: 2});
  }
  const multiplier = activeModifiers(view, seat, 'finalMultiplier').reduce((product, item) => product * item.value, 1)
    * (1 + modifierTotal(view, seat, 'feedingLayer') / 4 + (spec.redLayers ?? 0) / 5);
  const criticalFactor = critical ? 1.5 + (modifierTotal(view, seat, 'overclockCrit') + modifierTotal(view, seat, 'weaknessDamage')) / 100 : 1;
  const adjusted = afterDefense * criticalFactor + additions.reduce((sum, item) => sum + item.value, 0);
  const greedBonus = b.greedMarks ?? 0;
  const sand = modifierTotal(view, seat, 'sandDamage');
  if (sand) additions.push({kind: 'sandDamage', value: sand});
  const original = Math.max(0, Math.floor(adjusted * multiplier)) + greedBonus + sand;
  const next = original > 0 ? activeModifiers(view, seat).filter(m =>
    m.kind === 'crownBonus' && kind === 'judgment' || m.kind === 'ruriSummerBonus' && attribute === '热忱') : [];
  let amount = original + next.reduce((total, m) => total + m.value, 0);
  for (const mod of next) additions.push({kind: mod.kind, value: mod.value});
  const wolf = Number(permanent(view, seat, 'c000089')) + Number(permanent(view, target, 'c000089'));
  if (wolf) { additions.push({kind: 'wolfDamage', value: wolf}); amount += wolf; }
  const attackSource = ctx.attackSource(seat, definitionId);
  if (leader.id === 'c000005') {
    const count = (player, zones) => zones.reduce((sum, zone) => sum + view.zones[player][zone].length, 0);
    const area = player => view.cards.filter(c => c.seat === player && (['faceDown', 'permanent'].includes(c.zone)
      || c.zone === 'inUse')).length;
    const bonus = Number(count(target, ['hand']) < count(seat, ['hand'])) + Number(area(target) < area(seat))
      + Number(count(target, ['removed']) > count(seat, ['removed']))
      + Number(count(target, ['graveyard', 'publicGraveyard']) < count(seat, ['graveyard', 'publicGraveyard']));
    if (bonus) { additions.push({kind: 'yui-areas', value: bonus}); amount += bonus; }
  }
  if (heatSpecial) { additions.push({kind: 'yui-special', value: 1}); amount++; }
  if (has('c000018') && a.yunaDamageTurn !== view.duel.turn) {
    const count = publicCount(ctx.view(), seat);
    if (count) { additions.push({kind: 'yunaPastPublic', value: count}); amount += count; }
  }
  if (attackSource && origin && leader.id === 'c000017') {
    additions.push({kind: 'xhz-attack', value: 1});
    amount++;
  }
  if (attackSource && origin?.mask) {
    additions.push({kind: 'mask-entry', value: 1});
    amount += 1;
  }
  if (attackSource && permanent(ctx.view(), seat, 'c000083')) {
    additions.push({kind: 'mask', value: 1});
    amount += 1;
  }
  const spendableRing = () => {
    const current = ctx.view();
    if (seat === target || amount < 1 || current.duel.sides.find(s => s.seat === seat).sync < 3) return null;
    return current.cards.find(c => c.seat === seat && activePermanent(current.duel, c)
      && c.definitionId === 'c000085' && c.stay.ringTurn !== current.duel.turn);
  };
  const ring = spendableRing();
  if (ring && await accept(ctx, seat, '红泪戒:支付2同步增伤') && spendableRing()?.stay.id === ring.stay.id) {
    ctx.duelCommit([{type: 'ringBoost', cardId: ring.id, stayId: ring.stay.id}]);
    additions.push({kind: 'red-ring', value: 1});
    amount += 1;
  }
  const gold = Math.floor(ctx.view().duel.sides.find(s => s.seat === seat).gold / 500);
  if (attackSource && amount > 0 && gold > 0 && permanent(ctx.view(), seat, 'c000083')) {
    const extra = Number(await chooseOne(ctx, seat, '面具:本段支付金币',
      Array.from({length: gold + 1}, (_, n) => ({id: String(n), label: String(n * 500) + ' 金币'}))));
    if (extra && permanent(ctx.view(), seat, 'c000083')) {
      ctx.duelCommit([resource(seat, 'gold', -500 * extra, true)]);
      additions.push({kind: 'mask-gold', value: extra});
      amount += extra;
    }
  }
  const beforeToken = ctx.view();
  const token = amount > 0 && a.tokenTurn !== beforeToken.duel.turn && beforeToken.cards.find(c => c.seat === seat && activePermanent(beforeToken.duel, c) && c.definitionId === 'c000093');
  if (token) {
    const chosen = await chooseReceipt(ctx, seat, '令牌:本段弃牌增伤', selectableHand(beforeToken, seat), true);
    if (chosen) {
      ctx.duelCommit([{type: 'tokenPay', seat, sourceId: token.id, stayId: token.stay.id, target: chosen}]);
      additions.push({kind: 'necromanticToken', value: 1});
      amount += 1;
    }
  }
  const maximum = !!roll && roll.total === roll.dice.reduce((total, die) => total + die.faces, 0);
  const damage = {seat, target, kind, base, attack, defense, afterDefense, critical, advantage, additions, multiplier, amount,
    maximum, definitionId, sourceId: spec.sourceId ?? ctx.sourceId ?? null, rollId: roll?.rollId ?? null,
    ...(greedBonus ? {greedBonus} : {}), ...(attackSource ? {attackSource: true} : {}),
    ...(activeModifiers(ctx.view(), target, 'damageImmune').length ? {immune: true} : {}),
    ...(ordinaryYu(a) && Object.hasOwn(spec, 'attribute') ? {yuAttributed: true} : {}),
    ...(attribute !== '混沌' && (definitionId === 'c000094' || definitionId === 'c000103' || definitionId === 'c000082'
      || ['c000077', 'c000045', 'c000031', 'c000018', 'c000028'].includes(definitionId)
      || view.duel.sides.some(s => s.team.includes('c000011') || s.team.includes('c000022'))) ? {attribute} : {}),
    ...(spec.attachedTo ? {attachedTo: spec.attachedTo} : {}),
    ...(spec.damageGroup ? {damageGroup: spec.damageGroup} : {}),
    ...(leader.id === 'c000025' && usedCard && identity.attribute === '理智' ? {kaedeCard: true} : {}),
    ...(next.length ? {consumeDamageBonuses: next.map(m => m.id)} : {})};
  const committed = await ctx.resolveDamage(damage);
  if (committed.sword) await ctx.applyNow();
  if (spec.attached && !committed.attachmentsCancelled) await spec.attached(ctx, committed);
  if (committed.hit) defer(ctx, {kind: 'damage-after', seat, damage: committed});
  if (committed.actual>0 && ctx.view().duel.status==='playing') {
    if (attribute==='热忱' && has('c000011') && a.summerDamageTurn!==view.duel.turn)
      ctx.duelCommit([{type:'summerTurn',seat,field:'summerDamageTurn'}, {type:'rhythm',seat,delta:1}]);
    const yuna=aggressiveUse && leader.id==='c000023' && a.yunaHitTurn!==view.duel.turn;
    if (yuna) ctx.duelCommit([{type:'summerTurn',seat,field:'yunaHitTurn'}]);
    if ((damage.kaedeCard || yuna) && !committed.attachmentsCancelled)
      await dealDamage(ctx,{seat,target,kind:'fixed',base:1,attribute:'理智',definitionId:yuna?'c000023':'c000025',attachedTo:committed.id});
  }
  return committed;
}

export function breakDefense(ctx, target, duration) {
  ctx.duelCommit([{type: 'modifierAdd', spec: {seat: target, kind: 'defense', value: -1, duration}}]);
}
