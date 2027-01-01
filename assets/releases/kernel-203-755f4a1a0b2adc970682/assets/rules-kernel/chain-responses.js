import {walkRoute,pendingOrderJump} from './board.js';
import {applyShield, effectiveAttack} from './combat.js';
import {activeModifiers} from './modifiers.js';
import {countRole, lyrKinds} from './cards-characters.js';

const actorSkills = new Set(['kanon','rena','recoverPermanent', 'edwardBreak', 'graveTop', 'rioForce', 'rioSwap', 'artisan', 'supplier',
  'huiReveal', 'tomaDeclare', 'purge', ...lyrKinds, 'lilyRecover']);
const preparedDamage = new Set(['c000032', 'c000037', 'c000041', 'c000045', 'c000058', 'c000074', 'c000076', 'c000082', 'c000094']);
const opponentDamage = new Set(['c000033', 'c000039', 'c000046', 'c000103', 'c000108']);
const ownWalk = new Map([['c000036', 5], ['c000040', -4], ['c000050', 3], ['c000061', 3], ['c000067', -3], ['c000072', 3],
  ['c000075', 1], ['c000124', 3]]);
const damageCards = new Set(['c000099', 'c000104', 'c000133', 'c000134', 'c000135', 'c000166']);
const walkCards = new Set(['c000098', 'c000101', 'c000121', 'c000123', 'c000125', 'c000127']);

export const isActorSkill = sourceId => actorSkills.has(sourceId.slice('system:'.length));
export const wholeDamage = id => ['c000099', 'c000104'].includes(id);

export function declaredAction(view, use, selection) {
  const template = selection?.variant?.receipt;
  // 复制身份尚未公开时，响应不读取模板。墓地模板在组链前已经公开。
  if (template && template.zone !== 'graveyard') return;
  const id = selection?.variant?.definitionId ?? use.definitionId, {seat} = use;
  const foe = view.duel.sides.find(side => side.seat !== seat)?.seat;
  // 唯一对手已确定。蓝杖在场的硬币仍绑定玩家选择，馈赠只有墓地效果造成伤害。
  const fixedOpponent = use.zone === 'graveyard' ? id === 'c000129'
    : id === 'c000112' || use.zone !== 'permanent' && (id === 'c000077' || id === 'c000082');
  if (fixedOpponent && view.duel.sides.length === 2 && foe) return {kind: 'damage', definitionId: id, seat, target: foe};
  if (use.zone === 'graveyard' && id !== 'c000124') return;
  let steps = ownWalk.get(id), target = seat;
  if(id==='c000172' && selection?.target && !pendingOrderJump(view,selection.target) && view.duel.sides.some(s=>s.seat===selection.target&&s.position.kind==='tile'))
    return {kind:'walk',definitionId:id,seat,target:selection.target,steps:null};
  if (id === 'c000069') { steps = 2; target = selection?.target; }
  if (id === 'c000070') steps = (1 + selection.extra) * (selection.direction === 'forward' ? 1 : -1);
  // 只声明组链时已经选定的位移。绿杖换牌分支没有移动。
  if (id === 'c000109' && selection?.branch === 'draw') steps = -2;
  if (id === 'c000109' && selection?.branch === 'area') steps = 3;
  if (id === 'c000117' && selection?.branch === 'move') steps = 4;
  if (id === 'c000087') steps = use.zone === 'permanent' ? selection?.amount : 4;
  // 雷閃在场效果要先成功送墓牌顶，组链时还没有可响应的伤害。
  if (id === 'c000094' && use.zone === 'permanent') return;
  if (id === 'c000047' || id === 'c000124' && use.zone === 'graveyard') {
    if (!pendingOrderJump(view,seat) && view.duel.sides.some(s => s.seat === seat && s.position.kind === 'tile')) return {kind: 'walk', definitionId: id, seat, target, steps: null};
    return;
  }
  if (steps) {
    if (!pendingOrderJump(view,target) && walkRoute(view, target, steps)?.path.length) return {kind: 'walk', definitionId: id, seat, target, steps};
    return;
  }
  target = preparedDamage.has(id) ? selection?.target : opponentDamage.has(id) ? foe
    : ['c000130', 'c000134'].includes(id) ? seat : undefined;
  if (target) return {kind: 'damage', definitionId: id, seat, target};
}

export function acceptsAction(view, source, action) {
  const card = source.definitionId, own = view.duel.seat === source.seat, covered = source.zone === 'faceDown';
  if (action.kind === 'walk') {
    if (!walkCards.has(card) || action.steps !== null && !walkRoute(view, action.target, action.steps)?.path.length) return false;
    if (card === 'c000121') return covered || (own && source.zone === 'hand');
    if (['c000098', 'c000127'].includes(card)) return covered;
    if (card === 'c000125') return own && source.seat === action.target && source.zone === 'hand';
    return own || covered;
  }
  if (!damageCards.has(card) || !['c000135', 'c000166'].includes(card) && action.target !== source.seat) return false;
  if (card === 'c000134') {
    return source.zone === 'graveyard' && action.target !== action.seat
      && effectiveAttack(view, action.seat) < effectiveAttack(view, action.target);
  }
  if (card === 'c000104') return own || covered;
  return source.zone === 'hand';
}

export function damageResponseEligible(view, segment, response) {
  const {spec} = segment, {definitionId: id} = response;
  if (segment.counter || spec.immune || (segment.reduction?.amount ?? spec.amount) <= 0) return false;
  if (id === 'c000135') return !segment.reduction;
  if (id !== 'c000038' && id !== 'c000134') return true;
  const shield = view.duel.sides.find(side => side.seat === spec.target).shield;
  const loss = segment.reduction
    ? segment.reduction.amount - Math.max(0, shield - (segment.pierce?.value ?? 0)) : segment.preview;
  return !spec.shieldOnly && loss > 0 && (id !== 'c000134' || spec.seat !== spec.target
    && effectiveAttack(view, spec.seat) < effectiveAttack(view, spec.target));
}

export function punchDamageSource(duel, cards, segment) {
  const {spec} = segment;
  if (segment.counter || spec.immune || spec.shieldOnly) return;
  const {shield, sync} = duel.sides.find(side => side.seat === spec.target);
  const pierce = duel.modifiers.find(modifier => modifier.id === segment.pierce?.id);
  const {loss} = applyShield(segment.reduction?.amount ?? spec.amount, shield, 'hit', pierce?.value);
  if (Math.min(sync, loss) <= 0) return;
  return Array.from(cards).find(card => card.definitionId === 'c000038' && card.seat === spec.target
    && card.zone === 'graveyard' && !card.use);
}

export const lensDeltas = team => countRole(team, '位移手') ? ['+2', '-2', '+4', '-4'] : ['+2', '-2'];

export function walkDelta(response, walk, view, team) {
  if (walk.revision !== 0 || activeModifiers(view, walk.seat, 'moveFixed').length) return 0;
  if (response.definitionId === 'c000121') return Math.min(6, walk.distance);
  return lensDeltas(team).map(Number).includes(response.value) ? response.value : 0;
}
