import {tiles, boardingAnchors, exitTiles, stationNeighbors} from './board-data.js';
import {activeModifiers} from './modifiers.js';
import {requireRule} from './player.js';
import {accept, chooseOne, defer, resource, rhythm} from './effects.js';
import {anchorDistance, anchorNeighbors, goTo, sameTileSide, transportExit, travelStep} from './board.js';
import {takePublic, upgrade} from './triggers.js';
import {hasSpecial, rioLuck} from './cards-characters.js';

function tileIdentity(view, id) {
  requireRule(Number.isInteger(id) && tiles[id], '地图格编号无效');
  const modifiers = activeModifiers(view);
  if (modifiers.some(m => m.kind === 'tileClosed' && m.value === id)) return null;
  let effectId = id;
  for (const mod of modifiers.slice().reverse()) if (mod.kind === 'tileSwap') {
    const [left, right] = mod.value;
    if (effectId === left) effectId = right;
    else if (effectId === right) effectId = left;
  }
  return effectId;
}

export function tileEffect(view, id) {
  const effect = tileIdentity(view, id);
  return effect === null ? null : tiles[effect].type;
}

const stationType = type => type === 'bus' || type === 'subway';
const interaction = type => stationType(type) || ['item', 'power', 'shrine', 'game', 'airport'].includes(type);

export function escapeDestinations(view) {
  const position = view.duel.sides.find(s => s.seat === view.duel.seat).position;
  const neighbors = stationNeighbors(tiles.filter(t => stationType(tileEffect(view, t.id))).map(t => t.id));
  return tiles.filter(t => {
    const type = tileEffect(view, t.id);
    return type !== null && (neighbors.includes(t.id)
      || position.kind === 'tile' && sameTileSide(position.id, t.id) && interaction(type));
  });
}

export function startReward(ctx, step, arrived) {
  if (step.kind !== 'tile' || tileEffect(ctx.view(), step.id) !== 'start') return;
  const times = arrived ? 2 : 1;
  ctx.duelCommit([{type: 'duelResource', seat: step.seat, field: 'gold', delta: 400 * times},
    {type: 'rhythm', seat: step.seat, delta: times}]);
}

const sideAt = (ctx, seat) => ctx.view().duel.sides.find(s => s.seat === seat);
const marker = (seat, field, value) => ({type: 'sideSet', seat, field, value});

export async function prepareLocation(ctx, seat) {
  const side = sideAt(ctx, seat);
  if (side.position.kind !== 'anchor') return;
  await travelStep(ctx, seat, {kind: 'tile', id: side.boardingTile}, 'transport-return');
  ctx.duelCommit([marker(seat, 'boardingTile', null)]);
}

export async function airportOpportunity(ctx, seat) {
  const side = sideAt(ctx, seat);
  if (side.airportAction !== ctx.view().duel.actions[seat]) return;
  const options = tiles.filter(t => t.id !== side.position.id).map(t => ({id: String(t.id), label: t.name, tileId: t.id,
    landing: tileIdentity(ctx.view(), t.id) === null ? '落点已关闭' : tiles[tileIdentity(ctx.view(), t.id)].name}));
  const id = await chooseOne(ctx, seat, '机场:目的格', [{id: 'skip'}, ...options]);
  ctx.duelCommit([marker(seat, 'airportAction', null)]);
  if (id !== 'skip') await goTo(ctx, seat, Number(id), true);
}

async function ride(ctx, seat, station, effect) {
  const view = ctx.view(), side = sideAt(ctx, seat), action = view.duel.actions[seat];
  if (side.rideAction === action) return;
  const mapped = boardingAnchors[station];
  // 交换的站点效果仍沿其原站点接入布局，物理上车格保持独立。
  const anchor = mapped ?? boardingAnchors[effect];
  requireRule(anchor, '交通站缺少锚点映射');
  if (hasSpecial(side.team, 'c000014')) {
    const exits = [...new Set(Object.entries(exitTiles).flatMap(([id, list]) =>
      anchorDistance(anchor, Number(id)) === null ? [] : list))].filter(id => id !== station);
    if (exits.length) {
      const picked = await chooseOne(ctx, seat, '霞:免费下车点', [{id: 'skip', label: '放弃免费乘车'},
        ...exits.map(id => ({id: String(id), label: id + ' 号 · ' + tiles[id].name}))]);
      if (picked !== 'skip') {
        ctx.duelCommit([marker(seat, 'rideAction', action)]);
        ctx.record({kind: 'free-transport', seat, station, exit: Number(picked)});
        await transportExit(ctx, seat, Number(picked));
        return;
      }
    }
  }
  const balance = sideAt(ctx, seat).gold;
  if (balance < 200) {
    ctx.record({kind: 'landing-offer', seat, activity: tiles[effect].type, price: 200, balance, available: false});
    return;
  }
  if (!await accept(ctx, seat, '交通:上车')) return;
  ctx.duelCommit([resource(seat, 'gold', -200, true), marker(seat, 'boardingTile', station), marker(seat, 'rideAction', action)]);
  await travelStep(ctx, seat, {kind: 'anchor', id: anchor}, 'transport-board');
  const roll = await ctx.rollFor(seat, {key: '交通四面骰', kind: 'transport', faces: 4});
  let current = anchor;
  for (let steps = roll.total; ; steps--) {
    const exits = exitTiles[current].filter(id => id !== station).map(id => {
      const effective = tileIdentity(ctx.view(), id);
      return {id: 'off:' + id, tileId: id, landing: effective === null ? '落点已关闭' : tiles[effective].name};
    });
    const next = steps ? anchorNeighbors(current).map(id => ({id: 'edge:' + id, anchorId: id})) : [];
    const picked = await chooseOne(ctx, seat, '交通:剩余' + steps, [{id: 'stay'}, ...exits, ...next]);
    if (picked === 'stay') return;
    const [mode, value] = picked.split(':'), id = Number(value);
    if (mode === 'off') {
      await goTo(ctx, seat, id, true); return;
    }
    current = id; await travelStep(ctx, seat, {kind: 'anchor', id}, 'transport-edge');
  }
}

async function exchange(ctx, seat) {
  const view = ctx.view(), side = sideAt(ctx, seat);
  if (!view.zones[seat].deck.length) return;
  const options = [{id: 'skip'}];
  if (side.gold >= 500) options.push({id: 'coins'});
  for (const c of view.cards) if (c.seat === seat && c.zone === 'hand' && !c.public) options.push({id: c.id, definitionId: c.definitionId});
  if (options.length === 1) return;
  const picked = await chooseOne(ctx, seat, '易物:支付', options);
  if (picked === 'skip') return;
  const cost = picked === 'coins' ? resource(seat, 'gold', -500, true)
    : {type: 'move', cardId: picked, seat, from: 'hand', to: 'graveyard', reason: 'exchange'};
  await ctx.drawOperations([cost, {type: 'draw', seat, count: 1}]);
}

async function power(ctx, seat) {
  const current = activeModifiers(ctx.view(), seat, 'tileClosed')[0];
  const options = [{id: 'skip'}, ...(current ? [{id: 'reopen'}] : []),
    ...tiles.filter(t => !t.corner && t.id !== current?.value).map(t => ({id: String(t.id), label: t.name}))];
  const choice = await chooseOne(ctx, seat, '配电室:开关', options);
  if (choice === 'skip') return;
  const operation = choice === 'reopen' ? {type: 'modifierRemove', id: current.id}
    : {type: 'modifierAdd', spec: {seat, kind: 'tileClosed', value: Number(choice), replace: true, duration: {kind: 'match'}}};
  ctx.duelCommit([operation]);
}

async function game(ctx, seat) {
  if (!await participate(ctx, seat, 'GAME')) return;
  ctx.duelCommit([resource(seat, 'gold', -500, true)]);
  const guess = await chooseOne(ctx, seat, 'GAME:硬币', ['heads', 'tails']);
  const heads = ctx.randomInt(2) === 0;
  ctx.record({kind: 'coin', seat, face: heads ? 'heads' : 'tails', guess});
  const count = Math.min(2, ctx.view().zones[seat].deck.length);
  const events = heads === (guess === 'heads') && count ? await ctx.drawOperations([{type: 'draw', seat, count}]) : [];
  const drawn = events.filter(event => event.type === 'cardsDrawn' && event.seat === seat)
    .reduce((sum, event) => sum + event.cardIds.length, 0);
  ctx.record({kind: 'game-result', seat, guess, face: heads ? 'heads' : 'tails', count: drawn});
}

async function participate(ctx, seat, activity) {
  const balance = sideAt(ctx, seat).gold;
  if (balance < 500) {
    ctx.record({kind: 'landing-offer', seat, activity, price: 500, balance, available: false});
    return false;
  }
  return accept(ctx, seat, `${activity}:参与`);
}

export async function resolveTile(ctx, step) {
  const {seat, id, rollTotal} = step, view = ctx.view(), effect = tileIdentity(view, id);
  ctx.record({kind: 'landing', seat, tileId: id, effect: effect === null ? null : tiles[effect].type,
    ...(step.movementId && view.duel.sides.some(s => s.seat === seat && s.team[0] === 'c000008')
      ? {movementId: step.movementId} : {})});
  if (effect === null) return;
  switch (tiles[effect].type) {
    case 'start': startReward(ctx, step, true); return;
    case 'gift': await takePublic(ctx, seat, 'gift'); return;
    case 'card': await takePublic(ctx, seat, 'event'); return;
    case 'read': await takePublic(ctx, seat, 'event'); await takePublic(ctx, seat, 'event'); return;
    case 'story': await takePublic(ctx, seat, 'music'); return;
    case 'inspire': ctx.duelCommit([rhythm(seat, 3), resource(seat, 'inspiration', 1)]); await upgrade(ctx, seat); return;
    case 'item': await exchange(ctx, seat); return;
    case 'bus': case 'subway': await ride(ctx, seat, id, effect); return;
    case 'power': await power(ctx, seat); return;
    case 'game': await game(ctx, seat); return;
    case 'shrine':
      if (sideAt(ctx, seat).gold >= 2000 && (!rioLuck(sideAt(ctx, seat))
        || await chooseOne(ctx, seat, '水着里绪:神社2000金币', [
          {id: 'yes', label: '支付 2000 金币抽签'}, {id: 'no', label: '放弃抽签'}]) === 'yes')) {
        ctx.duelCommit([resource(seat, 'gold', -2000, true)]); await takePublic(ctx, seat, 'omikuji');
      }
      if (hasSpecial(sideAt(ctx, seat).team, 'c000016') && await accept(ctx, seat, '伊织:神社馈赠')) {
        ctx.duelCommit([rhythm(seat, 3)]); await takePublic(ctx, seat, 'gift');
      }
      return;
    case 'airport':
      if (await participate(ctx, seat, '机场')) {
        const action = ctx.view().duel.actions[seat] + 1;
        ctx.duelCommit([resource(seat, 'gold', -500, true), marker(seat, 'airportAction', action)]);
      }
      return;
    case 'again':
      if (Number.isInteger(rollTotal) && rollTotal % 2 === 1) defer(ctx, {kind: 'roll-phase', seat, source: 'again'});
      return;
    default: throw new Error('未知标准地图落点');
  }
}
