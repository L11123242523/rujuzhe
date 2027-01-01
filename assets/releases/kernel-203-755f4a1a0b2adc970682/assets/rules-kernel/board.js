import {requireRule, frozen} from './player.js';
import {tiles, anchors, edges} from './board-data.js';
import {activeModifiers} from './modifiers.js';
import {accept, chooseOne, defer, resource, rhythm} from './effects.js';
import {startReward, resolveTile} from './tiles.js';
import {hasSpecial, leads} from './cards-characters.js';
import {xhzFaces} from './judgments.js';

function tileId(id) {
  requireRule(Number.isInteger(id) && id >= 0 && id < tiles.length, '地图格编号无效');
  return id;
}

export function ringPath(from, steps) {
  tileId(from); requireRule(Number.isSafeInteger(steps), '环路位移必须是整数');
  const count = tiles.length, direction = Math.sign(steps);
  return frozen(Array.from({length: Math.abs(steps)}, (_, index) => (from + direction * (index + 1) % count + count) % count));
}

export function tileDistance(from, to) {
  const delta = Math.abs(tileId(to) - tileId(from));
  return Math.min(delta, tiles.length - delta);
}

export function forwardRange(view, seat, target, distance) {
  const a = view.duel.sides.find(side => side.seat === seat)?.position;
  const b = view.duel.sides.find(side => side.seat === target)?.position;
  return a?.kind === 'tile' && b?.kind === 'tile' && (b.id - a.id + tiles.length) % tiles.length <= distance;
}

const boardSides = [[0, 13], [13, 21], [21, 34], [34, 42]];
const opposite = new Map(Array.from({length: 21}, (_, id) => [id, id < 14 ? 34 - id : 55 - id])
  .flatMap(([a, b]) => [[a, b], [b, a]]));
export const oppositeTile = position => position?.kind === 'tile' ? opposite.get(position.id) ?? null : null;

export function sameBoardSide(view, seat, target) {
  const [a, b] = [seat, target].map(id => view.duel.sides.find(side => side.seat === id)?.position);
  if (a?.kind !== 'tile' || b?.kind !== 'tile') return false;
  return sameTileSide(a.id, b.id);
}

export function sameTileSide(a, b) {
  const belongs = (id, start, end) => id >= start && id <= end || id === 0 && end === tiles.length;
  return boardSides.some(([start, end]) => belongs(a, start, end) && belongs(b, start, end));
}

export const huntingTargets = (view, seat) => view.duel.sides
  .filter(side => side.seat !== seat && sameBoardSide(view, seat, side.seat));

export function nextFlightTile(tile, direction) {
  return ringPath(tile, direction)[0];
}

export function flightContact(sides, flight, tile) {
  return sides.find(side => side.seat !== flight.seat && side.position.kind === 'tile'
    && side.position.id === tile && !flight.hits.includes(side.seat))?.seat ?? null;
}

export function domainActive(view, seat) {
  // 双人对局中，施术者是领域内唯一的友方玩家单位。
  return forwardRange(view, seat, seat, 4) && activeModifiers(view, seat, 'biyiDomain').length > 0;
}

export function directionTo(from, to) {
  const forward = (tileId(to) - tileId(from) + tiles.length) % tiles.length;
  return forward * 2 <= tiles.length ? 1 : -1;
}

export function anchorNeighbors(id) {
  requireRule(anchors.some(anchor => anchor.id === id), '交通锚点编号无效');
  return frozen(edges.filter(edge => edge.includes(id)).map(([a, b]) => a === id ? b : a));
}

export function anchorDistance(from, to) {
  requireRule(anchors.some(anchor => anchor.id === to), '交通目标锚点编号无效');
  const queue = [[from, 0]], seen = new Set([from]);
  for (const [id, distance] of queue) {
    const neighbors = anchorNeighbors(id);
    if (id === to) return distance;
    for (const next of neighbors) if (!seen.has(next)) {
      seen.add(next); queue.push([next, distance + 1]);
    }
  }
  return null;
}

export function validPosition(position) {
  if (position?.kind === 'tile') return Number.isInteger(position.id) && position.id >= 0 && position.id < tiles.length;
  return position?.kind === 'anchor' && anchors.some(anchor => anchor.id === position.id);
}

export const isCountedWalk = movement => ['walk', 'knockback'].includes(movement.mode);
export const walkedBackward = movement => movement.mode === 'walk' && movement.from.kind === 'tile'
  && movement.path[0]?.id === ringPath(movement.from.id, -1)[0];

// 位置逐步提交。落点触发及其后续动作完成前，当前移动仍归本窗口任务。
export async function traverse(ctx, seat, path, mode, {pass, arrive}, {intentId, modifiers = [], roadblock, trackEncounters, cheer = false} = {}) {
  requireRule(path.length > 0 && path.every(validPosition), '移动路径无效');
  const {id} = ctx.duelCommit([...(intentId ? [{type: 'walkDone', id: intentId, distance:path.length, modifiers, cheer}] : []),
    {type: 'movementBegin', seat, path, mode, modifiers, ...(trackEncounters ? {trackEncounters: true} : {})}])
    .find(event => event.type === 'movementStarted');
  const passed = [];
  for (let index = 0; index < path.length; index++) {
    const move = ctx.view().duel.movements.find(m => m.id === id);
    if (move.state !== 'running') return move;
    const position = path[index], last = index === path.length - 1;
    ctx.duelCommit([{type: 'movementStep', id, position, index, ...(last && roadblock ? {roadblock: roadblock.id} : {})}]);
    if (ctx.view().duel.queue.some(s => s.kind === 'ruler-threshold')) await ctx.applyNow();
    const step = frozen({...position, seat, movementId: id, mode});
    if (last) {
      if (!leads(ctx.view().duel.sides.find(s => s.seat === seat), 'c000009')) for (const crossed of passed) await pass(ctx, crossed);
      await arrive(ctx, step);
    } else passed.push(step);
  }
  const move = ctx.view().duel.movements.find(m => m.id === id);
  if (move.state !== 'running') return move;
  const result = ctx.duelCommit([{type: 'movementFinish', id}])[0];
  const leaps = activeModifiers(ctx.view(), seat, 'lilyLeap');
  for (const leap of leaps) defer(ctx, {kind: 'lily-return', seat, modifierId: leap.id});
  return result;
}

export function walk(ctx, seat, steps, hooks, planned) {
  const position = ctx.view().duel.sides.find(side => side.seat === seat)?.position;
  requireRule(position?.kind === 'tile', '环路位移须由地图格出发');
  const path = ringPath(position.id, steps).map(id => ({kind: 'tile', id}));
  return path.length ? traverse(ctx, seat, path, 'walk', hooks, planned) : null;
}

const quiet = () => {};
const noLanding = Object.freeze({pass: quiet, arrive: quiet});

export function knockback(ctx, seat, distance) {
  const position = ctx.view().duel.sides.find(side => side.seat === seat)?.position;
  if (position?.kind !== 'tile') return null;
  const path = ringPath(position.id, -distance).map(id => ({kind: 'tile', id}));
  return traverse(ctx, seat, path, 'knockback', {pass: (ctx, step) => startReward(ctx, step, false), arrive: quiet});
}

export function resolveReturnToStart(ctx, {seat}) {
  // 颠倒骰子的定点返回交付起点奖励，格子交换不改变这笔奖励。
  ctx.record({kind: 'landing', seat, tileId: 0, effect: 'start'});
  ctx.duelCommit([resource(seat, 'gold', 800), rhythm(seat, 2)]);
}

function hooks(immediate, rollTotal = null) {
  return {pass: (ctx, step) => startReward(ctx, step, false), arrive: (ctx, step) => {
    const visit = {...step, rollTotal};
    return immediate ? resolveTile(ctx, visit) : defer(ctx, {...visit, kind: 'landing'});
  }};
}

const movementModifiers = (view, seat) => activeModifiers(view, seat).filter(m => ['moveDelta', 'doubleMove', 'moveFixed'].includes(m.kind));
const initialWalkDistance = (raw, doubled) => raw + (doubled ? Math.min(6, raw) : 0);

export function walkRoute(current, seat, steps, declaredDistance) {
  const side = current.duel.sides.find(s => s.seat === seat);
  if (side?.position.kind !== 'tile' || steps === 0) return null;
  const pending = movementModifiers(current, seat);
  const delta = pending.filter(m => m.kind === 'moveDelta').reduce((n, m) => n + m.value, 0);
  const fixed = pending.some(m => m.kind === 'moveFixed');
  const base = declaredDistance ?? initialWalkDistance(Math.abs(steps), pending.some(m => m.kind === 'doubleMove'));
  const distance = fixed ? 1 : Math.max(0, base + delta);
  if (!distance) return {pending, path: []};
  const turned = activeModifiers(current, seat, 'moveDirection')[0], direction = turned?.value.direction ?? Math.sign(steps);
  const self = turned?.value.owner === seat;
  if (turned) pending.push(turned);
  const route = ringPath(side.position.id, direction * distance);
  const blocks = activeModifiers(current, undefined, 'roadblock');
  const index = route.findIndex(id => id !== route.at(-1) && blocks.some(m => m.value === id));
  const roadblock = index < 0 ? null : blocks.find(m => m.value === route[index]);
  const path = (roadblock ? route.slice(0, index + 1) : route).map(id => ({kind: 'tile', id}));
  return {pending, path, roadblock, direction, self, returnTile: self && direction < 0 ? 0 : null};
}

// 沿用实走算法。只返回公开格号和距离，不把修正来源、内部响应或牌序带给界面。
export function previewWalk(view, seat, steps, {distance, delta = 0, direction, double = false} = {}) {
  if (!Number.isInteger(steps) || !steps) return null;
  const original = walkRoute(view, seat, steps, distance);
  if (!original) return null;
  const base = distance ?? initialWalkDistance(Math.abs(steps), original.pending.some(m => m.kind === 'doubleMove'));
  const start = view.duel.sides.find(side => side.seat === seat).position.id;
  const next = direction ? {...view, duel: {...view.duel, modifiers: view.duel.modifiers.filter(m =>
    m.seat !== seat || m.kind !== 'moveDirection')}} : view;
  const route = walkRoute(next, seat, direction ?? steps, Math.max(0, base + (double ? Math.min(6, base) : delta)));
  const ids = route.path.map(p => p.id);
  return {seat, start, original: original.path.map(p => p.id), path: ids,
    end: ids.at(-1) ?? start, direction: route.direction ?? Math.sign(steps), blocked: !!route.roadblock,
    fixed: route.pending.some(m => m.kind === 'moveFixed')};
}

export async function moveBy(ctx, seat, steps, {immediate = false, rollTotal = null, interruptible = true, trackEncounters, reportDirection = false} = {}) {
  const position = ctx.view().duel.sides.find(s => s.seat === seat)?.position;
  if (position?.kind !== 'tile' || steps === 0) return null;
  if(pendingOrderJump(ctx.view(),seat))return jump(ctx,seat);
  const doubled = movementModifiers(ctx.view(), seat).find(m => m.kind === 'doubleMove');
  const intentId = ctx.planWalk(seat, initialWalkDistance(Math.abs(steps), doubled));
  const finish = () => ctx.duelCommit([{type: 'walkDone', id: intentId}]);
  if (await ctx.interruptWalk(intentId, 'appeared', [], interruptible, steps)) { finish(); return null; }
  const before = movementModifiers(ctx.view(), seat).filter(m => m.kind !== 'moveFixed').map(m => m.id);
  if (await ctx.interruptWalk(intentId, 'starting', before, interruptible, steps)) { finish(); return null; }
  const current = ctx.view(), planned = ctx.walkPlan(intentId);
  const drinkOwner = planned.drinkOwner ?? doubled?.value.owner;
  const fixed = movementModifiers(current, seat).some(m => m.kind === 'moveFixed');
  const cheer = !drinkOwner && !fixed && activeModifiers(current, seat, 'cheerMove')[0];
  const baseRoute = walkRoute(current, seat, steps, planned.distance);
  const useCheer = cheer && baseRoute?.path.length && await accept(ctx, seat, '鼓舞:本段位移加倍');
  const route = useCheer ? walkRoute(ctx.view(), seat, steps, planned.distance * 2) : baseRoute;
  if (!route) { finish(); return null; }
  const {pending, path, roadblock, direction, self, returnTile} = route;
  if (!path.length) {
    if (pending.length) ctx.duelCommit(pending.map(m => ({type: 'modifierRemove', id: m.id})));
    finish(); return null;
  }
  if (returnTile !== null && await accept(ctx, seat, '颠倒骰子:取消后退')) {
    ctx.duelCommit([{type: 'walkDone', id: intentId}, ...pending.filter(m => m.kind !== 'moveFixed')
      .map(m => ({type: 'modifierRemove', id: m.id}))]);
    await traverse(ctx, seat, [{kind: 'tile', id: returnTile}], 'teleport', {pass: quiet,
      arrive: immediate ? resolveReturnToStart : (ctx, step) => defer(ctx, {...step, kind: 'return-start'})});
    return null;
  }
  if (useCheer) ctx.duelCommit([{type: 'modifierRemove', id: cheer.id}]);
  const clovers = new Set(activeModifiers(current, seat, 'cloverNext').map(m => m.id));
  const result = await traverse(ctx, seat, path, 'walk', hooks(immediate, rollTotal),
    {intentId, roadblock, modifiers: pending.map(m => m.id), trackEncounters, cheer:!!useCheer});
  if (result?.state !== 'completed') return result;
  for (const clover of activeModifiers(ctx.view(), seat, 'cloverNext').filter(m => clovers.has(m.id))) {
    ctx.duelCommit([{type: 'modifierRemove', id: clover.id}]);
    defer(ctx, {kind: 'walk-follow', seat, steps: 3, key: '四叶草发卡:追加移动'});
  }
  if (self && direction > 0) defer(ctx, {kind: 'walk-follow', seat, steps: path.length});
  if (roadblock) defer(ctx, {kind: 'walk-follow', seat: roadblock.seat, steps: 3, key: '拦路者:阻路SP'});
  if (drinkOwner && path.length > 7) defer(ctx, {kind: 'drink-after', seat: drinkOwner, distance: path.length});
  return reportDirection ? frozen({...result, direction}) : result;
}

export function backwardEncounters(move) {
  if (move?.state !== 'completed' || move.direction !== -1) return [];
  const other = new Map();
  for (const contact of move.encounters) if (!other.has(contact.seat) || contact.index === move.index) {
    other.set(contact.seat, contact.index === move.index ? 6 : 4);
  }
  return [...other].map(([target, faces]) => ({target, faces}));
}

export function goTo(ctx, seat, id, immediate = false, skipTiles = false) {
  const side = ctx.view().duel.sides.find(s => s.seat === seat);
  tileId(id);
  if(pendingOrderJump(ctx.view(),seat))return jump(ctx,seat);
  if (side.boardingTile !== null) ctx.duelCommit([{type: 'sideSet', seat, field: 'boardingTile', value: null}]);
  // 锚点下车和其他离锚动作沿交通归属，只有普通环路上的瞬移消耗固定一步。
  const pending = side.position.kind === 'tile' ? movementModifiers(ctx.view(), seat) : [];
  const visits = skipTiles ? noLanding : hooks(immediate);
  if (pending.some(m => m.kind === 'moveFixed')) return walk(ctx, seat, 1, visits, {modifiers: pending.map(m => m.id)});
  return traverse(ctx, seat, [{kind: 'tile', id}], 'teleport', visits);
}

export function pendingOrderJump(view,seat){
  const s=view.duel.sides.find(s=>s.seat===seat);
  return s?.position.kind==='tile' && s.orderJump===view.duel.turn;
}
export function jump(ctx, seat) {
  if(pendingOrderJump(ctx.view(),seat))ctx.duelCommit([{type:'councilMark',seat,field:'orderJump',value:null}]);
  const {position} = ctx.view().duel.sides.find(s => s.seat === seat);
  return position.kind === 'tile' ? traverse(ctx, seat, [position], 'jump', hooks(false)) : null;
}

export function travelStep(ctx, seat, position, mode) {
  return traverse(ctx, seat, [position], mode, noLanding);
}

export function transportExit(ctx, seat, id) {
  return traverse(ctx, seat, [{kind: 'tile', id: tileId(id)}], 'transport-exit', hooks(true));
}

export async function mainRoll(ctx, seat) {
  const view = ctx.view(), side = view.duel.sides.find(side => side.seat === seat);
  const chooseFaces = leads(side, 'c000017') && !activeModifiers(view, seat, 'diceReplacement').length;
  const faces = chooseFaces ? Number(await chooseOne(ctx, seat, 'xhz-movement-die',
    xhzFaces.map(n => ({id: String(n), label: n + ' 面骰'})))) : 6;
  const roll = await ctx.rollFor(seat, {key: '移动投掷', kind: 'movement-roll', faces});
  return moveBy(ctx, seat, roll.total, {immediate: true, rollTotal: roll.total});
}
