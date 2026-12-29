import {frozen, requireRule} from './player.js';
import {chooseOne, resource} from './effects.js';
import {moveBy} from './board.js';
import {takePublic} from './triggers.js';

const scores = ['序幕', '渐起', '回响', '高涨', '尾声', '谢幕'];
export const musicCards = frozen(Object.fromEntries(scores.map((name, i) =>
  ['c000' + (143 + i), {name: '乐谱碎片·' + name, inspiration: i + 2, index: i}])));

export async function useMusic(ctx, id) {
  requireRule(Object.hasOwn(musicCards, id), '未知乐谱');
  const {seat} = ctx, {index} = musicCards[id];
  const branch = await chooseOne(ctx, seat, id + ':乐谱', ['core', 'gift', index === 0 || index === 5 ? 'overload' : 'move']);
  if (branch === 'core') ctx.duelCommit([resource(seat, 'core', 1)]);
  else if (branch === 'gift') await takePublic(ctx, seat, 'gift');
  else if (branch === 'overload') ctx.duelCommit([{type: 'modifierAdd',
    spec: {seat, kind: 'overload', sourceId: ctx.sourceId, value: {definitionId: id}, replace: true,
      duration: index === 5 ? {kind: 'match'} : {kind: 'action', count: 3}}}]);
  else {
    const direction = await chooseOne(ctx, seat, id + ':方向', ['forward', 'backward']);
    await moveBy(ctx, seat, (index + 1) * (direction === 'forward' ? 1 : -1));
  }
}
