import {frozen, requireRule} from './player.js';

export const giftCards = frozen({
  c000137: {name: '200$', inspiration: 1, coins: 200},
  c000138: {name: '500$', inspiration: 2, coins: 500},
  c000139: {name: 'Noise', inspiration: 2, minimum: 11, decrease: 1},
  c000140: {name: 'Noise', inspiration: 2, maximum: 10, decrease: 1},
  c000141: {name: '和声', inspiration: 3, minimum: 14, decrease: 2},
  c000142: {name: '1000$', inspiration: 4, coins: 1000}
});

// 池的选择独立于卡面处理。进入本函数表示该卡已实际取得。
export async function receiveGift(ctx, seat, definitionId) {
  const gift = giftCards[definitionId]; requireRule(Object.hasOwn(giftCards, definitionId), '未知馈赠定义');
  const gain = [{type: 'duelResource', seat, field: 'inspiration', delta: gift.inspiration}];
  if (gift.coins) gain.push({type: 'duelResource', seat, field: 'gold', delta: gift.coins});
  ctx.duelCommit(gain);
  if (gift.coins) return;
  const result = await ctx.rollFor(seat, {key: definitionId + ':校准', faces: 20});
  const success = gift.minimum === undefined ? result.total <= gift.maximum : result.total >= gift.minimum;
  if (success) ctx.duelCommit([{type: 'duelResource', seat, field: 'fascination', delta: -gift.decrease}]);
}
