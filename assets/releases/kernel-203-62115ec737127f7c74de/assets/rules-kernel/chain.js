import {frozen} from './player.js';

export class Chain {
  #state; #windowId; #cards;
  constructor(windowId, state, cards = null) { this.#windowId = windowId; this.#state = state; this.#cards = cards; }
  get windowId() { return this.#windowId; }
  current(entryId) { return this.#state.entries(this.#windowId).find(entry => entry.id === entryId); }
  has(candidateId) { return this.#state.entries(this.#windowId).some(entry => entry.candidate.id === candidateId); }
  commit(candidate, receipt, costs = [], selection = null) {
    const counterable = this.#state.hasF2 && this.#cards?.effectCounterable(candidate, selection);
    this.#state.commit([...costs, ...(receipt === null ? [] : [{type: 'claimCommit', id: receipt}]),
      {type: 'chainAppend', windowId: this.#windowId, candidate, receipt, selection, ...(counterable ? {counterable} : {}),
        ...(this.#state.localChain ? this.#cards.chainFacts(candidate, selection) : {})}]);
    return this.#state.entries(this.#windowId).at(-1);
  }
  complete(entry) {
    const current = this.current(entry.id);
    this.#state.commit([...(this.#cards?.finish(current) ?? []), ...(entry.receipt === null || current.outcome === 'activation-negated' ? [] : [{
      type: 'claimComplete', id: entry.receipt}]),
      {type: 'chainEntry', windowId: this.#windowId, entryId: entry.id, state: 'resolved'}]);
  }
  async drive(invoke) {
    this.#state.commit([{type: 'chainStart', windowId: this.#windowId}]);
    const entries = this.#state.entries(this.#windowId);
    for (let index = entries.length - 1; index >= 0; index--) {
      const entry = entries[index];
      if (this.#state.entries(this.#windowId)[index].state === 'cancelled') return false;
      this.#state.commit([{type: 'chainEntry', windowId: this.#windowId, entryId: entry.id, state: 'running'}]);
      const completed = await invoke(this.current(entry.id));
      if (!completed) return false;
    }
    if (this.#state.settlingChain === this.#windowId) this.#state.commit([{type: 'chainEnd', windowId: this.#windowId}]);
    return true;
  }
  abort() {
    const cleanup = this.#state.entries(this.#windowId).flatMap(entry => this.#cards?.finish(entry) ?? []);
    this.#state.commit([...cleanup, {type: 'chainAbort', windowId: this.#windowId}]);
  }
  snapshot() {
    return frozen(this.#state.entries(this.#windowId).map(entry => ({id: entry.id, order: entry.order,
      candidateId: entry.candidate.id, seat: entry.candidate.seat, receipt: entry.receipt, state: entry.state})));
  }
}
