import {requireRule, textId, frozen} from './player.js';

export function candidateId(candidate) {
  return JSON.stringify([textId(candidate.seat, '候选座位'),
    textId(candidate.sourceId, '来源实例ID'), textId(candidate.abilityId, '能力ID')]);
}

export function normalizeCandidate(input, players) {
  const id = candidateId(input), player = players.at(input.seat);
  requireRule(input.ownerId === undefined || input.ownerId === player.ownerId, '候选归属与座位冲突');
  requireRule(typeof input.effect?.run === 'function', '效果必须有明确执行体');
  requireRule(input.effect.prepare === undefined || typeof input.effect.prepare === 'function', '准备执行体无效');
  requireRule(input.isLegal === undefined || typeof input.isLegal === 'function', '资格查询无效');
  const legal = input.isLegal ?? (() => true);
  return Object.freeze({id, seat: player.seat, sourceId: input.sourceId, abilityId: input.abilityId,
    effect: Object.freeze({prepare: input.effect.prepare, run: input.effect.run}),
    claim: input.claim ? frozen(input.claim) : null, ...(input.free === true ? {free: true} : {}), isLegal() {
      const result = legal(); requireRule(typeof result === 'boolean', '候选资格必须同步返回布尔值');
      return result;
    }});
}

export class Candidates {
  #queue = new Map();
  #declined = new Set();
  #players;
  constructor(players) { this.#players = players; }
  offer(input) {
    const candidate = normalizeCandidate(input, this.#players);
    if (!this.#queue.has(candidate.id)) this.#queue.set(candidate.id, candidate);
    return this.#queue.get(candidate.id);
  }
  get(id) { return this.#queue.get(id); }
  available(seat, chain) {
    return [...this.#queue.values()].filter(candidate => candidate.seat === seat
      && !this.#declined.has(candidate.id) && !chain.has(candidate.id) && candidate.isLegal());
  }
  reject(ids) { for (const id of ids) this.#declined.add(id); }
  resetPasses() { this.#declined.clear(); }
  snapshot() { return frozen({ids: [...this.#queue.keys()], declined: [...this.#declined]}); }
}
