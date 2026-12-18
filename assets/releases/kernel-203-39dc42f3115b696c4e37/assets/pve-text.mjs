const seats = {a: '自己', b: '对手'};
const fortune = {c000159: '御神签·大吉', c000161: '御神签·吉'};
const gift = {c000139: 'Noise(≥11)', c000140: 'Noise(≤10)', c000141: '和声'};
const prompts = {
  '冬马:声明属性': '现实间冬马 · 声明一种属性', '冬马:暗置卡': '选择一张未公开的手牌或盖卡',
  '冬马:同色持有者选择': '属性相同 · 放回牌组底或受到 4 点无序伤害',
  '冬马:非使用离区SP': '现实间冬马 SP · 是否对离区卡的持有者造成 2 点无序伤害？',
  '冬马:强制使用': '属性不同 · 使用这张卡',
  'xhz-borrow': 'XHZD · 开局借用攻击卡', 'kaede-opening': '入间枫 · 选择两项开局效果',
  'xhz-end-payment': 'XHZD · 支付音韵回复同步', 'xhz-movement-die': 'XHZD · 选择移动骰',
  'end-discard': '回合结束 · 选择超出上限的手牌',
  'ruri-passive': '小沙香琉璃 · 判定伤害后回复音韵', 'ruri-special': '小沙香琉璃 SP · 满点判定伤害后抽牌并回复音韵',
  'punch-drop': '人格修正拳！ · 随机弃牌并扣除音韵', 'sword-follow': '妖刀五月雨 · 选择是否发动追加效果',
  '绿杖:分支': '绿宝之杖·择 · 选择发动效果', '礼盒:盲选手牌': '惊吓礼盒 · 盲选要破坏的手牌',
  '予:公开手牌': '入间予 · 是否将当前所有手牌公开至本回合结束？',
  '予:并列属性': '入间予 · 选择一种数量并列最多的属性', '予:手牌有效属性': '入间予 · 选择这张手牌计入的属性',
  '极夜冠:玩家': '极夜君王之冕 · 选择承受四面骰判定伤害的玩家',
  'crown-follow': '极夜君王之冕 · 是否发动追加效果？',
  '极夜冠:分支': '极夜君王之冕 · 选择追加效果', '极夜冠:牌顶': '极夜君王之冕 · 选择要放回牌顶的牌'
};
const words = {skip: '放弃', stay: '留站', yes: '确认', no: '放弃', heads: '正面', tails: '反面',
  top: '牌组顶', bottom: '牌组底', forward: '前进', backward: '后退', search: '检索', points: '修改点数',
  draw: '抽牌', damage: '造成伤害', heal: '回复同步', keep: '保留', recover: '回收', lose: '失去同步',
  hand: '手牌', deck: '牌组', graveyard: '墓地', removed: '移出区', area: '效果处理区',
  core: '获得 1 个引导核心', gift: '获得 1 张馈赠', move: '移动', rhythm: '回复音韵',
  high: '大于 10', low: '小于等于 10', overload: '获得过载', free: '免费发动', both: '两项都选'};
const branches = {
  '易物:支付': {coins: '支付 500 金币并抽 1 张'}, '配电室:开关': {reopen: '恢复已关闭的格子'},
  '闲庭信步:分支': {jump: '跳跃'}, '妖刀:追加分支': {break: '破坏场上 1 张牌'},
  '极夜冠:分支': {repeat: '移出随机一张己方手牌，再造成等值判定伤害',
    top: '将移出牌正面放回持有者牌顶，下次判定伤害＋1'},
  '残页:SP分支': {send: '将手牌中的携带卡送墓并回复 3 音韵'},
  '同时触发:排序': {...prompts, 'sakura-recover': '宫樱子 SP · 回复 1 同步', 'kaede-follow': '枫(水着) · 追加伤害',
    'summer-damage': '琉璃(水着) SP · 回复 1 音韵', 'sena-sp': '星奈(水着) SP · 命中后追加移动',
    'crown-follow': '极夜君王之冕 · 追加效果'},
  '镇定药片:分支': {recover: '回复 2 点同步', lose: '失去 2 点同步，本次不耗音韵'},
  '绿杖:分支': {draw: '选择玩家抽 1 张，自己后退 2 格', area: '从己方效果区送墓 1 张，自己前进 3 格',
    exchange: '从墓地回收 1 张，再将 1 张手牌送墓。同色或同费可回复 1 音韵'},
  '手套:分支': {search: '私下检索牌组', points: '修改当前骰组', shuffle: '将对手墓地一张牌洗回'}
};

export function choiceText(request, option, index = 0) {
  const id = option.id, key = request?.key ?? '';
  if (key === '冬马:暗置卡' && !option.definitionId) {
    const number = request.options.slice(0, index + 1).filter(o => o.label === option.label).length;
    return '对手的第 ' + number + ' 张' + (option.label.endsWith('手牌') ? '隐藏手牌' : '盖卡');
  }
  if (key === '极夜冠:牌顶' && id.startsWith('removed-slot-')) return `对手移出区的隐藏牌 · 选项 ${index + 1}`;
  if (key === '配电室:开关' && option.label !== undefined && /^\d+$/.test(id)) return `${id} 号 · ${option.label}`;
  if (option.label !== undefined) return option.label;
  if (key === '礼盒:盲选手牌') return `对手的第 ${index + 1} 张隐藏手牌`;
  if (key.endsWith(':乐谱')) {
    const verse = Number(key.slice(4, 7)) - 142;
    if (id === 'move' && verse >= 1 && verse <= 6) return `选择方向并移动 ${verse} 格`;
    if (id === 'overload') return verse === 6 ? '获得本局过载' : '获得持续 3 次行动的过载';
  }
  return branches[key]?.[id] ?? seats[id] ?? words[id] ?? (/^-?\d+$|^[\p{Script=Han}，！。·／\s]+$/u.test(id) ? id : `选项 ${index + 1}`);
}

export function rollText(label, book, fallback = '骰子') {
  if (!label) return fallback;
  const match = /^(c\d{6})(?::(.*))?$/.exec(label);
  if (!match) return label;
  const [, id, action] = match;
  const name = book.get(id)?.name ?? gift[id] ?? fortune[id];
  return [name, action].filter(Boolean).join(' · ') || fallback;
}

export function requestText(request, book) {
  if (request.key === '同时触发:发动') {
    const candidates = request.options.filter(option => option.id !== 'skip').length;
    if (candidates > 1) return '同时触发 · 选择先发动的效果';
    return request.options.some(option => option.id === 'skip') ? '是否发动剩余效果？' : '确认发动剩余的必发效果';
  }
  return prompts[request.key] ?? rollText(request.key, book, '选择效果');
}
export const dieText = ({faces, point}, index) => `第 ${index + 1} 枚 · ${faces} 面骰 · 当前 ${point} 点`;
export const rejectionText = reason => ({'stale-request': '当前询问已结束', 'wrong-seat': '当前由另一方选择',
  'presentation-request': '请等待当前询问显示', 'presentation-busy': '请等待当前演出完成'})[reason] ?? '当前答复不可用';
export const cardBlockText = reason => ({rhythm: '音韵不足', sync: '同步值不足', gold: '金币不足',
  range: '没有在发动距离内的目标', timing: '当前时点不可发动', waiting: '请等待当前操作或结算完成',
  'free-use': '当前无法免费发动', condition: '当前未满足发动条件'})[reason] ?? '';
