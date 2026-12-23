import {frozen, requireRule, textId} from './player.js';

export const sourceEffectActive = (duel, card) => !!card && (!card.seal || card.seal.turn !== duel?.turn);
export const activePermanent = (duel, card) => card?.zone === 'permanent' && sourceEffectActive(duel, card);

export const isNegativeModifier = ({kind, value}) =>
  ['nextRequiredUp', 'nextPaidUp', 'disarm', 'drunk', 'damageVulnerability', 'damageReduction'].includes(kind)
  || ['defense', 'moveDelta'].includes(kind) && value < 0;

export function makeModifier(clock, id, spec) {
  const {seat, kind, value, duration, sourceId = null, replace = false} = spec;
  textId(kind, '修正种类');
  requireRule(Object.hasOwn(clock.actions, seat), '修正所属座位无效');
  let expires = null;
  if (duration.kind === 'phase') expires = {turn: clock.turn, phase: clock.phase};
  else if (duration.kind === 'turn') expires = clock.turn + 1;
  else if (duration.kind === 'action' || duration.kind === 'round') {
    requireRule(Number.isSafeInteger(duration.count) && duration.count > 0, '修正持续时长无效');
    expires = (duration.kind === 'action' ? clock.actions[seat] : clock.round) + duration.count;
  } else requireRule(['next', 'match', 'graveyard'].includes(duration.kind), '修正时钟无效');
  if (duration.kind === 'graveyard') textId(sourceId, '墓地修正来源');
  return frozen({id, seat, kind, value, clock: duration.kind, expires, sourceId, replace, ...(spec.lyrBoost ? {lyrBoost: true} : {})});
}

export function modifierActive(clock, modifier, cards) {
  const {seat, expires} = modifier;
  if (modifier.clock === 'phase') return clock.turn === expires.turn && clock.phase === expires.phase;
  if (modifier.clock === 'turn') return clock.turn < expires;
  if (modifier.clock === 'action') return clock.actions[seat] < expires;
  if (modifier.clock === 'round') return clock.round < expires;
  if (modifier.clock === 'graveyard') return cards.some(c => c.id === modifier.sourceId && c.zone === 'graveyard');
  return true;
}

export function activeModifiers({duel, cards}, seat, kind) {
  return duel.modifiers.filter(m => (seat === undefined || m.seat === seat) && (kind === undefined || m.kind === kind)
    && modifierActive(duel, m, cards));
}

export function rhythmRoom(duel, seat, value) {
  const credit = duel?.modifiers.find(modifier => modifier.seat === seat && modifier.kind === 'overclock'
    && modifierActive(duel, modifier, []))?.value ?? 0;
  return Math.max(0, value + credit);
}

// 领域持续数回合，按获得时的形态保存增幅，变身后沿用到期。
export const domainGain = (view, seat, value) => activeModifiers(view, seat, 'biyiDomain')[0]?.lyrBoost
  ? Math.round(value * 1.5) : value;
export const modifierTotal = (view, seat, kind) => activeModifiers(view, seat, kind).reduce((sum, m) => sum + m.value, 0);
