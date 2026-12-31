import {requireRule, frozen} from './player.js';
import {cardAttributes, validateRecord} from './effects.js';
import {characterDefinitions, characterLineup, initialAttack} from './cards-characters.js';
import {itemCards} from './cards-items.js';
import {carriedCards} from './cards-carried.js';
import {card as tuningFork} from './card-c000120.js';
import {card as remoteDice} from './card-c000118.js';

export const duelTeam = Object.freeze(['c000010', 'c000020', 'c000023']);
export const duelDeck = Object.freeze(['c000038', 'c000044', 'c000064', 'c000069', 'c000095', 'c000102',
  'c000108', 'c000118', 'c000119', 'c000120', 'c000121', 'c000126']);
export const handLimitExempt = id => /^c0001(?:4[3-9]|5[0-8])$/.test(id);

export const approvedOpening = Object.freeze({random: true});

const legalTeam = team => Array.isArray(team) && team.length === 3 && new Set(team).size === 3
  && team.every(id => Object.hasOwn(characterDefinitions, id));
const items = new Map([tuningFork, remoteDice, ...Object.values(itemCards).map(({card}) => card)].map(card => [card.id, card]));

function legalDeck(deck, team) {
  if (!Array.isArray(deck) || deck.length !== 12 || new Set(deck).size !== 12) return false;
  const carried = deck.filter(id => Object.hasOwn(carriedCards, id));
  if (carried.length !== 4 || !carried.every(id => team.includes(carriedCards[id].card.characterId))) return false;
  const selected = deck.filter(id => !carried.includes(id)).map(id => items.get(id));
  if (selected.some(card => !card) || selected.filter(card => card.category === '道具/永续').length > 2) return false;
  const attributes = team.map(id => characterDefinitions[id].attribute), quota = new Map([['无序', 2]]);
  let flexible = 0;
  for (const attribute of attributes) {
    if (attribute === '混沌') flexible += 2;
    else quota.set(attribute, (quota.get(attribute) ?? 0) + 2);
  }
  const holy = selected.filter(card => card.attribute === '神圣').length;
  if (holy) {
    if (holy > 1 || new Set(attributes).size !== 1) return false;
    const attribute = attributes[0];
    if (attribute === '混沌') flexible--;
    else quota.set(attribute, quota.get(attribute) - 1);
  }
  // 先给单属性道具占名额。当前只有镌刻的艺术可在两种名额间选择。
  const ordered = selected.filter(card => !card.alternateAttributes).concat(selected.filter(card => card.alternateAttributes));
  for (const card of ordered) {
    if (card.attribute === '神圣') continue;
    const attribute = cardAttributes(card).find(color => quota.get(color) > 0);
    if (attribute) quota.set(attribute, quota.get(attribute) - 1);
    else flexible--;
  }
  return flexible >= 0;
}

export function assertMatchedDeck(cards) {
  const team=cards.slice(0,3);
  requireRule(legalTeam(team) && legalDeck(cards.slice(3),team),'匹配卡组不符合现行编组规则');
}

export function localProfile(config, opening) {
  validateRecord(config);
  requireRule(config && !Array.isArray(config) && Object.keys(config).every(k => ['seed', 'players', 'duelId'].includes(k)), '整局配置字段无效');
  requireRule(Number.isInteger(config.seed) && config.seed >= 0 && config.seed <= 0xffffffff, '种子必须是32位无符号整数');
  requireRule(Array.isArray(config.players) && config.players.length === 2, '标准本地对局需要双座位');
  const seats = new Set();
  for (const player of config.players) {
    requireRule(player && !Array.isArray(player) && Object.keys(player).every(k => ['id', 'seat', 'ownerId', 'controller', 'team', 'deck'].includes(k)), '座位配置字段无效');
    requireRule(typeof player.seat === 'string' && player.seat && !seats.has(player.seat), '座位无效或重复');
    requireRule(legalTeam(player.team) && legalDeck(player.deck, player.team), '有限卡池编组或牌组无效');
    seats.add(player.seat);
  }
  requireRule(opening, '开局参数等待作者裁决');
  const firstSeat = opening.random ? config.players[0].seat : opening.firstSeat;
  requireRule(seats.has(firstSeat), '开局先手座位无效');
  const sides = [], rhythm = {}, cards = [];
  for (const {seat, team, deck} of config.players) {
    const [value, gold, position] = opening.random ? [0, 0, 0] : [opening.rhythm[seat], opening.gold[seat], opening.positions[seat]];
    requireRule(Number.isSafeInteger(value) && value >= 0 && value <= 12
      && Number.isSafeInteger(gold) && gold >= 0 && Number.isInteger(position) && position >= 0 && position < 42, '开局资源或位置无效');
    const {leader, members} = characterLineup(team);
    const sync = Math.ceil([leader, ...members].reduce((sum, member) => sum + member.sync, 0) * 2.5);
    sides.push({seat, team, sync, syncMax: sync, fascination: 6, gold, position: {kind: 'tile', id: position}, attack: initialAttack(team),
      freeUses: leader.id === 'c000020' ? 1 : 0});
    Object.defineProperty(rhythm, seat, {value: {value, cap: 12}, enumerable: true});
    for (const definitionId of deck) cards.push({id: seat + ':' + definitionId, seat, zone: 'deck', definitionId});
  }
  requireRule(config.duelId === undefined || typeof config.duelId === 'string' && config.duelId.length > 0, '对局标识无效');
  return frozen({owner: 'local-duel', duelId: config.duelId ?? 'local-' + config.seed, players: config.players, seed: config.seed, firstSeat,
    initialState: {rhythm, cards}, duel: {sides, randomOpening: !!opening.random, ...(opening.fixedFirst?{fixedFirst:true}:{})}});
}
