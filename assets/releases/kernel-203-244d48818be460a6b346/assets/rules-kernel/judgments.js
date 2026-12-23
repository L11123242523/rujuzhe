import {requireRule, frozen} from './player.js';
import {validateRecord} from './effects.js';
import {modifierTotal, activePermanent} from './modifiers.js';

// 只校验／转换纯数据；可变结果属于BattleState，任务完成权属于窗口。
export function judgmentSpec(input, duel = false) {
  validateRecord(input);
  requireRule(input && !Array.isArray(input) && Object.keys(input).every(k => ['key', 'kind', 'dice', 'faces', 'successAtLeast'].includes(k)), '判定规格无效');
  const kind = input.kind ?? 'ordinary';
  requireRule(kind === 'ordinary' || duel && ['judgment-damage', 'movement-roll', 'transport'].includes(kind), '未支持此骰子类别');
  requireRule(typeof input.key === 'string' && input.key.length > 0, '判定步骤名无效');
  requireRule(!(input.dice && input.faces !== undefined), '骰组规格不能混用');
  const dice = input.dice ?? [{dieId: 'die-1', faces: input.faces}];
  requireRule(Array.isArray(dice) && dice.length > 0 && Object.getPrototypeOf(dice) === Array.prototype, '骰组必须非空');
  const ids = new Set();
  for (const die of dice) {
    requireRule(die && !Array.isArray(die) && Object.keys(die).every(k => ['dieId', 'faces'].includes(k)) && typeof die.dieId === 'string'
      && die.dieId.length > 0 && !ids.has(die.dieId), '骰子身份无效或重复');
    requireRule(Number.isInteger(die.faces) && die.faces > 0 && die.faces <= 0x100000000, '骰子面数无效'); ids.add(die.dieId);
  }
  requireRule(input.successAtLeast === undefined || kind === 'ordinary' && dice.length === 1 && Number.isInteger(input.successAtLeast)
    && input.successAtLeast > 0 && input.successAtLeast <= dice[0].faces, '普通判定阈值无效');
  return frozen({key: input.key, kind, dice, ...(input.successAtLeast === undefined ? {} : {successAtLeast: input.successAtLeast})});
}

export const replacementApplies = (spec, modifier) => !!modifier
  && ['ordinary', 'movement-roll', 'judgment-damage'].includes(spec.kind);

export function replacementSpec(spec, modifier) {
  if (!replacementApplies(spec, modifier)) return spec;
  const {faces, penalty, recover} = modifier.value;
  const dice = faces.map((n, i) => ({dieId: 'die-' + (i + 1), faces: n}));
  return frozen({...spec, dice, replacement: {id: modifier.id, penalty, recover}});
}

export const rioCanReplace = spec => spec.kind !== 'judgment-damage' && spec.key !== '赌徒游戏';
export const rioDiceSpec = spec => frozen({...spec, dice: [1, 2].map(n => ({dieId: 'die-' + n, faces: 6}))});
export const diceTotal = roll => roll.resultTotal ?? roll.dice.reduce((sum, die) => sum + die.point, 0);

export function diceValues(dice, values, controlBudget) {
  validateRecord(values);
  requireRule(Array.isArray(values) && Object.getPrototypeOf(values) === Array.prototype && values.length === dice.length, '必须提交完整骰组');
  const byId = new Map();
  for (const value of values) {
    requireRule(value && !Array.isArray(value) && Object.keys(value).every(k => ['dieId', 'value'].includes(k)) && !byId.has(value.dieId), '骰子答案身份无效');
    const die = dice.find(d => d.dieId === value.dieId);
    requireRule(die && Number.isInteger(value.value) && value.value >= 1 && value.value <= die.faces, '点数越界或非整数');
    byId.set(value.dieId, value.value);
  }
  if (controlBudget !== undefined) requireRule(dice.reduce((sum, die) =>
    sum + Math.abs(byId.get(die.dieId) - die.point), 0) <= controlBudget, '超出整组控骰额度');
  return frozen(dice.map(d => ({dieId: d.dieId, value: byId.get(d.dieId)})));
}

export const opposingPoint = die => die.faces + 1 - die.point;

export function opposingValues(roll, ids) {
  requireRule(Array.isArray(ids) && new Set(ids).size === ids.length && ids.every(id => roll.dice.some(d => d.dieId === id)),
    '对立面选择的骰子身份无效');
  return roll.dice.map(die => ({dieId: die.dieId, value: ids.includes(die.dieId) ? opposingPoint(die) : die.point}));
}

export const badgeControl = (roll, cards, duel) => roll.originTile >= 0 && roll.originTile <= 13
  && ['ordinary', 'movement-roll', 'judgment-damage'].includes(roll.spec.kind)
  ? cards.filter(c => c.seat === roll.identity.seat && activePermanent(duel, c) && c.definitionId === 'c000077').length : 0;

export function controlBudget(roll, view) {
  if (!view.duel || !['ordinary', 'movement-roll', 'judgment-damage'].includes(roll.spec.kind)) return 0;
  return badgeControl(roll, view.cards, view.duel) + modifierTotal(view, roll.identity.seat, 'cheerDice');
}

export const xhzFaces = frozen([4, 6, 8]);

export const rerollable = roll => roll?.state === 'responding' && ['ordinary', 'judgment-damage'].includes(roll.spec.kind);
export const judgmentChainId = roll => roll.id + ':responses' + (roll.attempt ? '-' + roll.attempt : '');

export function finalJudgment(roll, duel = false, drunk = false, escapeDelta) {
  const die = roll.dice[0], minimum = roll.spec.successAtLeast;
  const points = diceTotal(roll) + (escapeDelta ?? 0);
  const total = drunk ? Math.floor(points / 2) : points;
  return frozen({...roll.identity, rollId: roll.id, key: roll.spec.key, dice: roll.dice,
    ...(duel ? {domain: roll.spec.kind, total, penalty: roll.spec.replacement?.penalty ?? 0} : {}),
    ...(roll.dice.length === 1 ? {faces: die.faces, face: duel ? total : die.point} : {}),
    ...(roll.attempt ? {attempt: roll.attempt, revision: roll.revision} : {}),
    ...(escapeDelta === undefined ? {} : {escapeDelta}),
    success: minimum === undefined ? null : duel ? total >= minimum : die.point >= minimum});
}
