const seats = {a: '自己', b: '对手'};
const fortune = {c000159: '御神签·大吉', c000161: '御神签·吉'};
const gift = {c000139: 'Noise(≥11)', c000140: 'Noise(≤10)', c000141: '和声'};
const prompts = {
  '结衣:无视一点防御': '小野结衣 SP · 本次伤害无视目标 1 点防御？',
  '莉莉:选顶或底': '莉莉 · 选择抽牌位置',
  '雨清:开局七选五': '宁雨清 · 选择 5 张起始手牌',
  '光太郎:支付200金币': '木原光太郎 · 支付 200 金币，选择一项效果',
  '与子同行目标': '与子同行 · 选择判定伤害的目标',
  '羽奈:移动道具目标': '羽奈 · 选择移动道具追加伤害的目标',
  '里绪:判伤目标': '里绪 · 选择判定伤害的目标',
  '里绪:判伤费用': '里绪 · 选择支付的音韵和判定骰',
  '蓝杖:硬币对象': '蓝宝之杖 · 选择硬币判定的目标',
  '红杖:宣告音韵': '红宝之杖 · 宣告支付的音韵值',
  '水着里绪:神社2000金币': '里绪（水着）· 在神社支付 2000 金币抽签？',
  '临门一脚:回手判定伤害':'临门一脚！SP · 将墓地的这张卡返回手牌，对其他玩家造成 0～4 点随机判定伤害？',
  '冬马:声明属性': '现实间冬马 · 声明一种属性', '冬马:暗置卡': '选择一张未公开的手牌或盖卡',
  '冬马:同色持有者选择': '属性相同 · 放回牌组底或受到 4 点无序伤害',
  '冬马:非使用离区SP': '现实间冬马 SP · 是否对离区卡的持有者造成 2 点无序伤害？',
  '予:理智用卡回复': '予（水着） · 是否回复 2 音韵，再将一张手牌送墓？',
  '予:硬币目标': '硬币判定 · 指定一名玩家，正面造成 2 点判定伤害',
  '雨清:卡效入手': '雨清 · 是否发动，令一名玩家失去 2 同步？',
  '雨清:首次抽牌回复': '雨清 · 本回合首次抽牌，是否回复 1 音韵？',
  '琉璃水着:热忱道具': '琉璃（水着） · 是否抽一张牌，再让下次热忱伤害加 1？',
  '琉璃水着:送墓代价': '琉璃（水着） · 选择一张手牌作为发动费用',
  '与子同行:阶梯': '与子同行 · 是否回复 3 同步与 3 音韵？',
  '星奈:命中追加步': '戏水 SP · 本段命中，是否前进 1 格并回复 1 音韵？',
  '星奈:移动道具回收': '戏水 · 是否支付 4 同步回收？再次使用后回到牌组底部',
  'XHZD:结束回复': 'XHZD · 是否支付音韵并回复双倍同步？',
  '予:无序送墓': '无序 · 可送墓 0 至 4 张手牌，每张使下次音韵回复加 1',
  '冬马:强制使用': '属性不同 · 使用这张卡',
  'xhz-borrow': 'XHZD · 开局借用攻击卡', 'kaede-opening': '入间枫 · 选择两项开局效果',
  'xhz-end-payment': 'XHZD · 支付音韵回复同步', 'xhz-movement-die': 'XHZD · 选择移动骰',
  'end-discard': '回合结束 · 选择超出上限的手牌',
  'ruri-passive': '与子同行 · 是否指定玩家追加四面骰判定？', 'ruri-special': '小沙香琉璃 SP · 满点判定伤害后抽牌并回复音韵',
  'punch-drop': '人格修正拳！ · 随机弃牌并扣除音韵', 'sword-follow': '妖刀五月雨 · 是否适用追加效果？',
  '琉璃水着:热忱携带': '琉璃（水着） · 是否送墓一张手牌，造成 3 点热忱伤害并回复 2 同步？',
  '四叶草发卡:入手SP': '四叶草发卡 · 是否立即前进或后退 1 至 5 格？',
  '绿杖:区域送墓': '绿宝之杖·择 · 选择效果处理区的 1 张卡送入墓地',
  '狼牙:可选送墓后抽牌': '狼牙鹰爪 · 可送墓 1 张卡，再抽 1 张',
  '小小的正义伙伴:选择送墓的牌': '小小的正义伙伴 · 选择 1 张卡送入墓地',
  '乐曲:手牌或区域送墓': '永奏进行曲 · 选择 1 张手牌或效果处理区的卡送入墓地',
  '馈赠:送墓': '先哲之馈赠 · 选择至多 2 张卡送入墓地',
  '绿杖:分支': '绿宝之杖·择 · 选择发动效果', '礼盒:盲选手牌': '惊吓礼盒 · 盲选要破坏的手牌',
  '予:公开手牌': '入间予 · 是否将当前所有手牌公开至本回合结束？',
  '予:并列属性': '入间予 · 选择一种数量并列最多的属性', '予:手牌有效属性': '入间予 · 选择这张手牌计入的属性',
  '里绪万圣:献祭伤害': '里绪（万圣祭）① · 是否发动献祭伤害？',
  '里绪万圣:受伤玩家': '里绪（万圣祭）① · 选择承受 1 点热忱伤害的玩家',
  '里尔亚斯:送墓后抽牌': '世界解放者① · 选择 1 张手牌送墓，然后抽 1 张',
  '残页:SP分支': '典籍之残页 SP · 选择一项发动',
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
  '残页:SP分支': {recover: '回收墓地或移出区 1 张携带卡，失去 2 同步', send: '将手牌中的携带卡送墓并回复 3 音韵'},
  '同时触发:排序': {...prompts, 'sakura-recover': '宫樱子 SP · 回复 1 同步', 'kaede-follow': '枫(水着) · 追加伤害',
    'summer-damage': '琉璃(水着) SP · 回复 1 音韵', 'sena-sp': '星奈(水着) SP · 命中后追加移动',
    'crown-follow': '极夜君王之冕 · 追加效果'},
  '镇定药片:分支': {recover: '回复 2 点同步', lose: '失去 2 点同步，本次不耗音韵'},
  '绿杖:分支': {draw: '选择玩家抽 1 张，自己后退 2 格', area: '从己方效果区送墓 1 张，自己前进 3 格',
    exchange: '从墓地回收 1 张，再将 1 张手牌送墓。同色或同费可回复 1 音韵'},
  '手套:分支': {search: '从牌组检索，展示后洗切', points: '修改当前骰组', shuffle: '将对手墓地一张牌洗回'}
};

// 独立的发动确认只有选择键，没有连锁候选。按准确来源取图，避免借用上一环的卡。
// 这些询问只展示来源。选择代价、分支或目标不会生成新的发动机会。
const previewSources = {
  'kaede-opening': 'c000002', 'xhz-borrow': 'c000017', '雨清:开局七选五': 'c000024', '莉莉:选顶或底': 'c000009',
  '玲奈·回复3音韵并回收移出卡': 'c000170', '伊吕波①·失去3同步值抽一张': 'c000171',
  '极夜冠:分支': 'c000092', '残页:SP分支': 'c000132', '地狱盒:SP分支': 'c000102',
  '光太郎:支付200金币': 'c000003', 'xhz-end-payment': 'c000017',
  '予:硬币目标': 'c000022', '与子同行目标': 'c000010', '羽奈:移动道具目标': 'c000023',
  '里绪:判伤目标': 'c000008', '里绪:判伤费用': 'c000008',
  '琉璃水着:送墓代价': 'c000011', '伊吕波①·送墓手卡作为代价': 'c000171',
  '蓝杖:硬币对象': 'c000082', '红杖:宣告音韵': 'c000103'
};
export function choicePreview(request, book) {
  if (request?.purpose === 'effect-choice' && Object.hasOwn(previewSources, request.key))
    return book.get(previewSources[request.key]);
}
const activationSources = {
  '结衣:无视一点防御': 'c000005',
  '华音 SP · 回复1音韵': 'c000169', '玲奈 SP · 回复3同步': 'c000170',
  '伊吕波① · 送墓手卡放置发令卡': 'c000171', '伊吕波② · 同步值变化抽卡': 'c000171',
  '伊吕波 SP · 降低1防御': 'c000171', '学生会长的动员 · 回复1同步回收': 'c000172',
  '葵:墓地单次回收': 'c000006',
  '水着枫:满八格回收': 'c000025', '水着枫:追加前进': 'c000025',
  '最佳化SP:伤害对象': 'c000035', '铁肘:移动后攻击对象': 'c000036', '案件还原:追加伤害对象': 'c000042',
  '飞踢:同格对象': 'c000047', '风纪手段:破坏': 'c000072', '面具:免费攻击': 'c000083',
  '供给者:升级选项': 'c000091', '绿杖:分支': 'c000109', '手套:分支': 'c000115',
  '碎弧:分支': 'c000117', '镇定药片:分支': 'c000119',
  '冬马:非使用离区SP': 'c000001', '敏锐洞察:取馈赠': 'c000002', '敏锐洞察:抽牌并展示': 'c000002',
  '光太郎:首次献祭': 'c000003', '松山惠 SP · 选择一张手牌公开': 'c000004',
  '小野一刀流:发动': 'c000005', '本源:携带卡加攻': 'c000007', '琉璃水着:热忱道具': 'c000011',
  '霞:实抽三张回复': 'c000014', '小春:消耗先机回复': 'c000015', 'XHZD:结束回复': 'c000017',
  '雨清:首次抽牌回复': 'c000024',
  '葵:福音雅颂': 'c000006', '里尔亚斯:送墓后抽牌': 'c000007',
  'ruri-passive': 'c000010', 'ruri-special': 'c000010', '与子同行:阶梯': 'c000010',
  '琉璃水着:热忱携带': 'c000011', '露璐缇雅:同费攻击与音韵': 'c000012',
  '伊织:实抽二补抽': 'c000016', '伊织:神社馈赠': 'c000016',
  '往昔羽奈:调整墓地': 'c000018', '往昔羽奈:理智伤害': 'c000018', '万圣琉璃:非使用离区抽牌': 'c000019',
  '予:公开手牌': 'c000021', '予:额外投掷两次': 'c000021',
  '予:道具视为理智移动': 'c000022', '予:此段转理智': 'c000022', '予:理智用卡回复': 'c000022', '予:移动道具硬币': 'c000022',
  '羽奈:侵略追加段': 'c000023', '羽奈:移动道具后': 'c000023', '雨清:卡效入手': 'c000024',
  '星奈:移动道具回收': 'c000026', '星奈:命中追加步': 'c000026', '戏水:位移伤害': 'c000026',
  '水着里绪:首投回复': 'c000027', '水着里绪:随机剔除两张': 'c000027',
  '里绪万圣:献祭伤害': 'c000028', '里绪万圣:首次献祭送牌顶': 'c000028',
  '休息时间:获得核心': 'c000034', 'punch-drop': 'c000038', '人格修正拳:墓地SP': 'c000038', '人格修正拳:前进3': 'c000038',
  '海滩踢击:前进3': 'c000039', '海滩踢击:回复音韵': 'c000039', '谢幕:碰触判伤': 'c000040',
  '水枪:额外支付': 'c000046', '狩猎:抽馈赠': 'c000049', '南瓜:先后退3格': 'c000052',
  '鼓舞:本段位移加倍': 'c000055', '共鸣:付费回收': 'c000057', '认真:付费回收': 'c000061',
  '狡黠之跃:本段后返回': 'c000062', '这不是逃跑:追加投掷阶段并回收': 'c000067', '西瓜:墓地回手代价': 'c000074',
  '钢笔:送墓抽牌': 'c000079', '钢笔:入墓SP': 'c000079', '手机:等价交换': 'c000084',
  '红泪戒:支付2同步增伤': 'c000085', 'sword-follow': 'c000086', '妖刀:破坏后追加伤害': 'c000086',
  '乐曲:每三张选发': 'c000088', '巧匠:献祭后抽牌': 'c000090', 'crown-follow': 'c000092', '雷閃:送墓SP对象': 'c000094',
  '颠倒骰子:取消后退': 'c000098', '四叶草发卡:入手SP': 'c000100', '四叶草发卡:入手伤害': 'c000100',
  '四叶草发卡:追加移动': 'c000100', '地狱盒:墓地SP': 'c000102', '礼盒:追加伤害': 'c000107',
  '绿杖:回复音韵': 'c000109', '电子设备:付费回收': 'c000110', '圣音:墓地SP': 'c000114',
  '镇定药片:增伤SP': 'c000119', '能量饮料:移动SP': 'c000121', '拦路者:阻路SP': 'c000127',
  '艺术:使用属性': 'c000131', '残页:墓地SP': 'c000132', '命运之回声:回收': 'c000151',
  '王车易位:发动': 'c000155', '小小的正义伙伴:移出游戏抽2张': 'c000166', '研习：从墓地加入手卡': 'c000167', '临门一脚:回手判定伤害': 'c000168'
};
export const lyrLabels = {
  lyrExchange: '世界解放者① · 送墓换牌', lyrAwaken: '世界解放者② · 切换本源',
  lyrEvent: '双鸦① · 查看事件', lyrReturn: '双鸦② · 送墓与归还', lyrInspect: '双鸦③ · 侦察手牌'
};
export const responseSkills = {...lyrLabels,
  recoverPermanent: '琉璃（万圣祭）② · 自己主要阶段 1 空闲时支付 6 同步，处理时回收己方 1 张永续或盖卡，每回合一次',
  graveTop: '羽奈（往昔）② · 墓底牌正面放回牌顶或牌底',
  kanon: '近藤华音 · 学生会长的从容',
  rioForce: '里绪（万圣祭）② · 强制献祭'
};
export function formCard(book, id, origin) {
  const card = book.get(id);
  return origin && card?.originForm ? card.originForm : card;
}
export const linkCard = (book, event) => formCard(book, event.definitionId,
  ['lyrEvent','lyrReturn','lyrInspect'].includes(event.lyrSkill));

export function activationCard(request, book) {
  if (request?.purpose !== 'effect-choice') return;
  const key = request.key;
  const id = /^拿手好戏:追加(无序|热忱|理智|混沌)$/.test(key) ? 'c000065'
    : /^即兴演出:结果\d+$/.test(key) ? 'c000150'
    : /^小春:位移(6|12|18|30)格抽牌$/.test(key) ? 'c000015'
    : /^里绪:第\d+档$/.test(key) ? 'c000008' : activationSources[key];
  if (id) return formCard(book, id, key === '本源:携带卡加攻');
}

export function choiceText(request, option, index = 0) {
  const id = option.id, key = request?.key ?? '';
  if (key === '玲奈·回复3音韵并回收移出卡') return id === 'yes' ? '回复 3 音韵并回收' : '跳过';
  if (key === '伊吕波①·失去3同步值抽一张') return id === 'yes' ? '失去 3 同步并抽 1 张' : '跳过';
  if (key === '红杖:宣告音韵' && /^\d+$/.test(id)) return '支付 ' + id + ' 音韵';
  if(key==='华音发令·声明属性')return id;
  if(key==='学生会长的动员·前进格数')return '前进 '+id+' 格';
  if (key === '侦探放大镜:位移' && /^[+-][24]$/.test(id)) return '位移 ' + id + ' 格';
  if (key.startsWith('本源:') && option.label) return option.label;
  if (/^\d+$/.test(id)) {
    if (key === '剖析:加付') return '加付 ' + id + ' 音韵 · 移动 ' + (1 + Number(id)) + ' 格';
    if (key === '直尺:支付音韵') return '支付 ' + id + ' 音韵 · 前进 ' + id + ' 格';
    if (['飞踢:格数','柔软枕头:墓地位移'].includes(key)) return '移动 ' + id + ' 格';
  }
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
  return branches[key]?.[id] ?? seats[id] ?? words[id] ?? (/^[+-]?\d+$|^[\p{Script=Han}，！。·／\s]+$/u.test(id) ? id : `选项 ${index + 1}`);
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
  if(request.pairSeat)return '各抒己见 · 秘密选一张，双方确认后同时揭晓';
  if(/^(华音|学生会长的动员|紧急呼叫|玲奈|伊吕波)/.test(request.key))return request.key;
  if (request.key === '同时触发:发动') {
    const candidates = request.options.filter(option => option.id !== 'skip').length;
    if (candidates > 1) return '同时触发 · 选择先发动的效果';
    return request.options.some(option => option.id === 'skip') ? '是否发动剩余效果？' : '确认发动剩余的必发效果';
  }
  if (prompts[request.key]) return prompts[request.key];
  const source = activationCard(request, book);
  if (source && request.key.includes(':')) return source.name + ' · ' + request.key.slice(request.key.indexOf(':') + 1);
  return rollText(request.key, book, '选择效果');
}
export const dieText = ({faces, point}, index) => `第 ${index + 1} 枚 · ${faces} 面骰 · 当前 ${point} 点`;
export const rejectionText = reason => ({'stale-request': '当前询问已结束', 'wrong-seat': '当前由另一方选择',
  'presentation-request': '请等待当前询问显示', 'presentation-busy': '请等待当前演出完成'})[reason] ?? '当前答复不可用';
export const cardBlockText = reason => ({rhythm: '音韵不足', sync: '同步值不足', gold: '金币不足',
  'target-lock': '发令限制下没有合法目标', sealed: '卡牌效果已被封印', slots: '效果处理区已满', target: '当前没有合法的反制对象',
  response: '需在对应的响应时点发动', used: '本回合的发动次数已用完', disarm: '缴械期间无法使用侵略卡',
  deck: '牌组剩余卡牌不足', grave: '墓地卡牌数量不足',
  range: '没有在发动距离内的目标', timing: '当前时点不可发动', waiting: '请等待当前操作或结算完成',
  'free-use': '当前无法免费发动', condition: '当前未满足发动条件'})[reason] ?? '';
