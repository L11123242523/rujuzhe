import {frozen} from './player.js';

// 按当前音叉实图及交接第16节重写；不读取旧卡效。
export const card = frozen({id: 'c000120', name: '音叉', attribute: '无序', category: '道具/单次', tag: '丰沛',
  image: 'assets/images/ui2/img_FqchbTcRFp.webp?v=10', cost: 2, requiredDeck: 2, phases: ['main1', 'main2'],
  text: '敲击音叉可以立即执行效果，之后进行校准。\n•自己的回合才能发动，立即抽2张卡。然后进行一次判定（使用一枚20面骰，点数不小于10则成功）判定成功还能再回复1点音韵值。', sp: null});

export const effect = Object.freeze({async run(ctx) {
  const drawing = ctx.draw(2);
  if (drawing) await drawing;
  const result = await ctx.judge({key: '音叉校准', faces: 20, successAtLeast: 10});
  if (result.success) ctx.recoverRhythm(1);
}});
