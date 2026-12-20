import {frozen, requireRule} from './player.js';
import {chooseOne, accept, removedOptions, resource, rhythm} from './effects.js';
import {moveBy, goTo, jump, tileDistance} from './board.js';
import {tiles} from './board-data.js';
import {tileEffect} from './tiles.js';
import {frostImmune} from './cards-characters.js';

const rio = ['c000008', 'c000027', 'c000028'];
const has = (side, id) => side.team.includes(id);
const sidesOf = ctx => ctx.view().duel.sides;
const self = ctx => sidesOf(ctx).find(side => side.seat === ctx.seat);
const tileIds = tiles.map(tile => ({id: String(tile.id), label: tile.name}));
const dice = count => Array.from({length: count}, (_, i) => ({dieId: 'die-' + (i + 1), faces: 6}));
export const restlessLoss = points => points.filter(n => n >= 6).length;

async function impulse(ctx) {
  const seat = ctx.seat, side = self(ctx), kaede = has(side, 'c000002');
  let ids = tiles.filter(tile => ['item', 'bus', 'subway', 'power', 'shrine', 'game', 'airport'].includes(tileEffect(ctx.view(), tile.id))).map(t => t.id);
  if (!kaede) {
    if (side.position.kind !== 'tile') ids = [];
    else {
      const closest = Math.min(...ids.map(id => tileDistance(side.position.id, id)));
      ids = ids.filter(id => tileDistance(side.position.id, id) === closest);
    }
  }
  if (ids.length) {
    const id = ids.length === 1 ? ids[0] : Number(await chooseOne(ctx, seat, '交互冲动:目的格', ids.map(n => tileIds[n])));
    await goTo(ctx, seat, id, true);
  }
  const others = sidesOf(ctx), donor = kaede && (others.find(s => s.seat !== seat && has(s, 'c000021')) ?? others.find(s => has(s, 'c000021')));
  if (donor) {
    const gold = Math.min(2000, donor.gold);
    if (donor.seat !== seat && gold) ctx.duelCommit([resource(donor.seat, 'gold', -gold, true), resource(seat, 'gold', gold)]);
  } else ctx.duelCommit([resource(seat, 'gold', kaede ? 1000 : 500)]);
}

async function improvise(ctx) {
  const {seat} = ctx;
  let count = 2;
  if (has(self(ctx), 'c000004')) {
    ctx.duelCommit([rhythm(seat, 3)]);
    count = Number(await chooseOne(ctx, seat, '即兴演出:骰数', ['2', '3']));
  }
  const roll = await ctx.rollFor(seat, {key: '即兴演出', dice: dice(count)});
  if (!await accept(ctx, seat, '即兴演出:结果' + roll.total)) return;
  if (roll.total < 8) ctx.duelCommit([rhythm(seat, 3)]);
  else if (roll.total > 8) ctx.duelCommit([resource(seat, 'fascination', -1)]);
  else {
    const target = await chooseOne(ctx, seat, '即兴演出:玩家', sidesOf(ctx).map(s => s.seat));
    ctx.duelCommit([resource(target, 'fascination', 1)]);
  }
}

async function echo(ctx) {
  const {seat} = ctx, field = ctx.view().cards.filter(card => ['permanent', 'faceDown'].includes(card.zone));
  if (!field.length) return;
  const targets = new Map(field.map((card, index) => [card.zone === 'faceDown' ? 'covered-' + (index + 1) : card.id, card]));
  const picked = await chooseOne(ctx, seat, '命运之回声:破坏', [...targets].map(([id, card]) => ({id, seat: card.seat,
    ...(card.zone === 'faceDown' ? {label: card.seat.toUpperCase() + ' 座盖伏 ' + id.slice(8)} : {})})));
  const target = targets.get(picked), id = target.id;
  ctx.duelCommit([{type: 'move', seat: target.seat, cardId: id, from: target.zone, to: 'graveyard', reason: 'destroy', holdRefill: true},
    {type: 'move', seat: target.seat, cardId: id, from: 'graveyard', to: 'removed', reason: 'effect'}]);
  const pool = ctx.view().cards.filter(c => c.zone === 'removed' && !c.use);
  if (pool.length && has(self(ctx), 'c000012') && await accept(ctx, seat, '命运之回声:回收')) {
    const options = removedOptions(pool, seat);
    const chosen = await chooseOne(ctx, seat, '命运之回声:移出区', options);
    const card = pool[options.findIndex(option => option.id === chosen)];
    ctx.duelCommit([{type: 'move', seat: card.seat, toSeat: seat, cardId: card.id, from: 'removed', to: 'hand', reason: 'effect'}]);
  }
}

export async function roundTable(ctx) {
  const before = ctx.view().duel, seats = before.sides.filter(s => s.fascination > 0).map(s => s.seat);
  if (seats.length) ctx.duelCommit(seats.map(seat => resource(seat, 'fascination', -1)));
  if (ctx.checkpoint()) return;
  const order = [before.seat, ...before.sides.filter(s => s.seat !== before.seat).map(s => s.seat)];
  for (const seat of order) if (seats.includes(seat)) await goTo(ctx, seat, 25, true);
}

function wind(ctx) {
  const seats = sidesOf(ctx).filter(s => !s.team.some(id => [...rio, 'c000003'].includes(id)) && !frostImmune(s, ctx.seat)).map(s => s.seat);
  ctx.duelCommit([{type: 'movementHalt', seats}, ...seats.map(seat => ({type: 'modifierAdd',
    spec: {seat, kind: 'moveDelta', value: -2, duration: {kind: 'next'}}}))]);
}

async function solo(ctx) {
  const {seat} = ctx;
  if (has(self(ctx), 'c000004')) ctx.duelCommit([resource(seat, 'fascination', -1)]);
  const {total} = await ctx.rollFor(seat, {key: '独奏', faces: 20});
  const unit = total % 10;
  const operations = [];
  if (total % 2 === 0) operations.push(rhythm(seat, 2));
  if (unit > 0 && unit % 4 === 0) operations.push(resource(seat, 'fascination', -1));
  if (total > 0 && total % 4 === 0) operations.push(rhythm(seat, 2));
  if (total >= 16) operations.push(resource(seat, 'fascination', -1));
  if (operations.length) ctx.duelCommit(operations);
}

async function swap(ctx) {
  const {seat} = ctx;
  if (!await accept(ctx, seat, '王车易位:发动')) return;
  const pair = await ctx.requireChoice({key: '王车易位:格子', options: tileIds, min: 2, max: 2});
  ctx.duelCommit([{type: 'modifierAdd', spec: {seat, kind: 'tileSwap', value: pair.map(Number), duration: {kind: 'round', count: 2}}}]);
}

async function gamble(ctx) {
  const {seat} = ctx;
  const count = has(self(ctx), 'c000003') ? Number(await chooseOne(ctx, seat, '赌徒游戏:骰数', ['3', '4'])) : 3;
  const {dice: result} = await ctx.rollFor(seat, {key: '赌徒游戏', dice: dice(count)});
  const same = Math.max(...result.map(d => result.filter(other => other.point === d.point).length));
  if (same >= 2) ctx.duelCommit([resource(seat, 'gold', same >= 3 ? 3000 : 2000)]);
  else await moveBy(ctx, seat, -1);
}

async function restless(ctx) {
  const {seat} = ctx, points = [];
  for (const faces of [12, 8, 6]) {
    const {total} = await ctx.rollFor(seat, {key: '躁动之心:' + faces, faces});
    points.push(total);
    if (has(self(ctx), 'c000021')) ctx.duelCommit([rhythm(seat, 1)]);
  }
  const loss = restlessLoss(points);
  if (loss) ctx.duelCommit([resource(seat, 'fascination', -loss)]);
}

async function stroll(ctx) {
  const {seat} = ctx;
  const options = [{id: 'move'}, {id: 'jump'}];
  const steps = await ctx.requireChoice({key: '闲庭信步:分支', options, min: 1, max: self(ctx).team.some(id => rio.includes(id)) ? 2 : 1});
  for (const step of steps) {
    if (step === 'jump') await jump(ctx, seat);
    else {
      const direction = await chooseOne(ctx, seat, '闲庭信步:方向', ['forward', 'backward']);
      await moveBy(ctx, seat, direction === 'forward' ? 1 : -1);
      ctx.duelCommit([rhythm(seat, 2)]);
    }
  }
}

const definitions = [
  ['交互冲动', impulse], ['即兴演出', improvise], ['命运之回声', echo], ['圆桌会议', roundTable],
  ['大风', wind], ['独奏', solo], ['王车易位', swap], ['赌徒游戏', gamble], ['躁动之心', restless], ['闲庭信步', stroll]
];
export const eventCards = frozen(Object.fromEntries(definitions.map(([name, run], i) => ['c000' + (149 + i), {name, run}])));

export function useEvent(ctx, id) {
  requireRule(Object.hasOwn(eventCards, id), '未知事件');
  return eventCards[id].run(ctx);
}
