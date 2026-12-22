import {frozen, requireRule} from './player.js';
import {chooseOne, resource, rhythm} from './effects.js';
import {moveBy} from './board.js';

export const omikujiCards = frozen({
  c000159: {inspiration: 6, minimum: 14, decrease: 2, reward: 3},
  c000160: {inspiration: 6, minimum: 17, decrease: 2, failSync: 8, failRhythm: 2},
  c000161: {inspiration: 4, choice: true, decrease: 1, reward: 2},
  c000162: {inspiration: 4, minimum: 14, decrease: 1, failSync: 5, failRhythm: 1},
  c000163: {inspiration: 3, maximumMove: 6, reward: 3},
  c000164: {inspiration: 5, maximumMove: 8, reward: 5},
  c000165: {inspiration: 7, minimum: 12, decrease: 2, reward: 6}
});

export const fortunePass = (branch, total) => branch === 'low' ? total <= 10 : total > 10;

export async function receiveOmikuji(ctx, seat, id) {
  requireRule(Object.hasOwn(omikujiCards, id), '未知御神签');
  const card = omikujiCards[id];
  ctx.duelCommit([resource(seat, 'inspiration', card.inspiration)]);
  if (card.maximumMove) {
    const branch = await chooseOne(ctx, seat, id + ':收益', ['rhythm', 'move']);
    if (branch === 'rhythm') ctx.duelCommit([rhythm(seat, card.reward)]);
    else {
      const steps = await chooseOne(ctx, seat, id + ':距离', Array.from({length: card.maximumMove - 2}, (_, i) => String(i + 3)));
      await moveBy(ctx, seat, Number(steps));
    }
    return;
  }
  const branch = card.choice ? await chooseOne(ctx, seat, id + ':难度', ['high', 'low']) : null;
  const roll = await ctx.rollFor(seat, {key: id + ':校准', faces: 20});
  const success = card.choice ? fortunePass(branch, roll.total) : roll.total >= card.minimum;
  if (success) ctx.duelCommit([resource(seat, 'fascination', -card.decrease), ...(card.reward ? [rhythm(seat, card.reward)] : [])]);
  else if (card.failSync) ctx.duelCommit([resource(seat, 'sync', -card.failSync),
    rhythm(seat, -Math.min(card.failRhythm, ctx.view().rhythm[seat].value))]);
}
