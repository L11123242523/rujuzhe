import {frozen} from './player.js';

export const card = frozen({id: 'c000118', name: '遥控骰子', cost: 2, attribute: '理智', tag: '投掷', category: '道具/单次',
  image: 'assets/images/ui2/img_hVKZnAy85U.webp?v=9', trigger: 'judgment-response',
  text: '只是一个小花招,但却能骗过所有人,改变骰子点数！\n•修改一次投掷动作中的所有点数。这张卡在其他玩家回合也能从手卡发动。', sp: null});

export const effect = Object.freeze({async run(ctx) {
  if (!ctx.rollTargetValid()) return;
  const values = await ctx.requireDiceValues();
  ctx.modifyRollPoints(values);
}});
