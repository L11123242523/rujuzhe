import {frozen, requireRule} from './player.js';

export const characterDefinitions = frozen({
  c000169: {id:'c000169', name:'近藤华音', sync:4, attribute:'无序', roles:['近卫','发令员'], memberSpecial:true, conflicts:true},
  c000170: {id:'c000170', name:'小早川玲奈', sync:4, attribute:'混沌', roles:['近卫','发令员'], memberSpecial:true, conflicts:true},
  c000171: {id:'c000171', name:'柏木伊吕波', sync:5, attribute:'混沌', roles:['猎手','发令员','破甲手'], memberSpecial:true, conflicts:true},
  c000001: {id: 'c000001', name: '现实间冬马', sync: 5, attribute: '无序', roles: ['猎手', '增益者', '调度者'], memberSpecial: false},
  c000009: {id: 'c000009', name: '莉莉·缇雅菲洛', sync: 6, attribute: '无序', roles: ['术士', '位移手'], memberSpecial: false},
  c000002: {id: 'c000002', name: '入间枫', sync: 6, attribute: '混沌', roles: ['术士', '增幅者', '位移手'], memberSpecial: true, conflicts: true},
  c000007: {id: 'c000007', name: '里尔亚斯·斯塔芙莉娅斯特', sync: 4, attribute: '混沌', roles: ['猎手', '增益者'], memberSpecial: true, conflicts: true},
  c000017: {id: 'c000017', name: 'XHZD', sync: 6, attribute: '无序', roles: ['近卫', '调度者'], memberSpecial: true, conflicts: true},
  c000003: {id: 'c000003', name: '木原光太郎', sync: 5, attribute: '无序', roles: ['猎手', '增益者', '调度者'], memberSpecial: true, conflicts: true, opening: 5},
  c000004: {id: 'c000004', name: '松山惠', sync: 6, attribute: '理智', roles: ['术士', '调度者', '增益者'], memberSpecial: false},
  c000005: {id: 'c000005', name: '小野结衣', sync: 5, attribute: '热忱', roles: ['近卫', '突破手', '破坏者'], memberSpecial: true, conflicts: true},
  c000006: {id: 'c000006', name: '小野葵', sync: 4, attribute: '无序', roles: ['近卫', '圣女', '增幅者'], memberSpecial: true, conflicts: true},
  c000008: {id: 'c000008', name: '现实间里绪', sync: 6, attribute: '热忱', roles: ['近卫', '位移手'], memberSpecial: true, conflicts: true},
  c000010: {id: 'c000010', name: '小沙香琉璃', sync: 5, attribute: '混沌', roles: ['猎手', '圣女', '增益者'], memberSpecial: true, conflicts: true},
  c000011: {id: 'c000011', name: '琉璃（水着）', sync: 4, attribute: '热忱', roles: ['猎手', '增益者', '增幅者'], memberSpecial: true, conflicts: true},
  c000012: {id: 'c000012', name: '露璐缇雅·爱德华', sync: 5, attribute: '理智', roles: ['术士', '破坏者'], memberSpecial: false},
  c000013: {id: 'c000013', name: '霜烬', sync: 5, attribute: '热忱', roles: ['近卫', '掩护者'], memberSpecial: true, conflicts: true},
  c000014: {id: 'c000014', name: '小仓霞', sync: 5, attribute: '热忱', roles: ['近卫', '调度者'], memberSpecial: true, conflicts: true},
  c000015: {id: 'c000015', name: '椎名小春', sync: 5, attribute: '热忱', roles: ['近卫', '位移手'], memberSpecial: true, conflicts: true},
  c000016: {id: 'c000016', name: '小野伊织', sync: 6, attribute: '理智', roles: ['术士', '圣女', '调度者'], memberSpecial: true, conflicts: true},
  c000018: {id: 'c000018', name: '羽奈（往昔）', sync: 5, attribute: '理智', roles: ['近卫', '调度者'], memberSpecial: true, conflicts: true},
  c000028: {id: 'c000028', name: '里绪（万圣祭）', sync: 4, attribute: '热忱', roles: ['近卫', '调遣者', '增益者'], memberSpecial: true, conflicts: true},
  c000019: {id: 'c000019', name: '琉璃（万圣祭）', sync: 5, attribute: '混沌', roles: ['猎手', '破坏者', '调度者'], memberSpecial: true, conflicts: true},
  c000020: {id: 'c000020', name: '宫樱子', sync: 5, attribute: '混沌', roles: ['术士', '破甲手', '圣女'], memberSpecial: true, conflicts: true},
  c000021: {id: 'c000021', name: '入间予', sync: 4, attribute: '无序', roles: ['近卫', '位移手', '破甲手'], memberSpecial: false},
  c000022: {id: 'c000022', name: '予（水着）', sync: 4, attribute: '理智', roles: ['近卫', '位移手', '增益者'], memberSpecial: true, conflicts: true},
  c000023: {id: 'c000023', name: '雨宫羽奈', sync: 5, attribute: '理智', roles: ['近卫', '调度者', '突破手'], memberSpecial: true, conflicts: true},
  c000024: {id: 'c000024', name: '宁雨清', sync: 4, attribute: '理智', roles: ['术士', '调度者', '增益者'], memberSpecial: true, conflicts: true, opening: 7},
  c000025: {id: 'c000025', name: '枫（水着）', sync: 4, attribute: '理智', roles: ['术士', '增益者', '增幅者'], memberSpecial: true, conflicts: true},
  c000026: {id: 'c000026', name: '星奈（水着）', sync: 5, attribute: '理智', roles: ['猎手', '位移手', '突破手'], memberSpecial: true, conflicts: true},
  c000027: {id: 'c000027', name: '里绪（水着）', sync: 5, attribute: '热忱', roles: ['近卫', '调度者', '增益者'], memberSpecial: true, conflicts: true}
});

export const hasSpecial = (team, id) => characterLineup(team).specials.some(character => character.id === id);

export const kaedeOpening = frozen([
  {id: 'rhythm-draw', label: '回复 2 音韵并抽 1 张'},
  {id: 'core', label: '获得 1 引导核心'},
  {id: 'sacrifice', label: '本局每回合献祭次数 +1'}
]);

export function openingChoices(duel, carried) {
  return [duel.firstSeat, ...duel.sides.map(s => s.seat).filter(seat => seat !== duel.firstSeat)].flatMap(seat => {
    const side = duel.sides.find(s => s.seat === seat);
    return [
      ...(leads(side, 'c000017') ? [{seat, key: 'xhz-borrow', min: 1, max: 1,
        options: [{id: 'skip', label: '不借牌'}, ...Object.values(carried)
          .filter(({card}) => card.kind === 'attack' && card.characterId !== 'c000017')
          .map(({card}) => ({id: card.id, definitionId: card.id}))]}] : []),
      ...(hasSpecial(side.team, 'c000002') ? [{seat, key: 'kaede-opening', min: 2, max: 2, options: kaedeOpening}] : [])
    ];
  });
}

export const ordinaryYu = side => side?.team[0] === 'c000021';
export const leads = (side, id) => side?.team[0] === id;
export const rioLuck = side => leads(side, 'c000027') && !side.rioLuck;
export const initiativeCost = (side, turn) => side.initiativeUse?.turn === turn ? Math.min(3, side.initiativeUse.count + 1) : 1;
export const yuColors = frozen(['无序', '热忱', '理智', '混沌']);
export const yuNaturalRhythm = side => ordinaryYu(side)
  ? side.team.filter(id => characterDefinitions[id].attribute === '无序').length : 0;

export const frostOpening = team => Number(hasSpecial(team, 'c000013'));
export const openingBonus = team => frostOpening(team) + Number(hasSpecial(team, 'c000006'));
export const frostLow = side => side.team[0] === 'c000013' && side.sync <= 14;
export const frostImmune = (side, source) => side.team[0] === 'c000013' && side.sync >= 26 && source !== side.seat;

export const isRationalMoveItem = card => card?.attribute === '理智' && card.tag === '移动'
  && card.category?.startsWith('道具/');

export const yuConvertible = card => card?.category?.startsWith('道具/') && card.attribute !== '无序'
  && ['战术', '移动'].includes(card.tag) && !isRationalMoveItem(card);

export const initialAttack = team => hasSpecial(team, 'c000011')
  ? 1 + Number(team.every(id => characterDefinitions[id].attribute === '热忱')) : 0;

export function nextMelody(previous, required) {
  const values = [...previous, required], [a, b, c] = values;
  if (values.length < 3) return {values};
  const song = a < b && b < c ? 'alpha' : a > b && b > c ? 'beta' : a === b && b === c ? 'delta'
    : a === 3 && b === 2 && c === 5 ? 'gamma' : null;
  return {song, values: song ? [c] : [b, c]};
}

export const lyrKinds = ['lyrExchange', 'lyrAwaken', 'lyrEvent', 'lyrReturn', 'lyrInspect'];
export const liberator = side => side?.team[0] === 'c000007' && !side.lyrOrigin;
export const lyrCharacter = frozen({...characterDefinitions.c000007, name: '里尔亚斯（本源）',
  roles: ['猎手', '神祇'], attribute: '神圣'});
export const liveCharacter = (id, side) => id === 'c000007' && side?.lyrOrigin ? lyrCharacter : characterDefinitions[id];

export const countSupportCharacters = (team, side) => team.filter(id =>
  liveCharacter(id, side).roles.some(role => role === '增益者' || role === '增幅者')).length;
export const countRole = (team, role) => team.reduce((count, id) => count + (characterDefinitions[id].roles.includes(role)
  ? role === '破坏者' && id === 'c000012' ? 2 : 1 : 0), 0);

export function characterLineup(team, side) {
  const [leader, ...members] = team.map(id => liveCharacter(id, side));
  requireRule(leader && members.length === 2 && members.every(Boolean), '角色编组无效');
  let occupied = false;
  const specials = [leader];
  for (const member of members) if (member.memberSpecial && (!member.conflicts || !occupied)) {
    specials.push(member);
    if (member.conflicts) occupied = true;
  }
  return frozen({leader, members, specials});
}

export const crossedThresholds = (before, after) => [20, 15, 10, 5].filter(n => before > n && after <= n).length;

export function defendingAttribute(team, side) {
  const {leader, members} = characterLineup(team, side), attributes = [leader, ...members].map(c => c.attribute);
  return attributes.find(attribute => attributes.filter(value => value === attribute).length > 1) ?? leader.attribute;
}
