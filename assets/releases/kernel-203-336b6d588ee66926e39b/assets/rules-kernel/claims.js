import {requireRule, textId} from './player.js';

export class Claims {
  #state;
  constructor(state) { this.#state = state; }
  prepare(spec, player, turn, windowId) {
    if (!spec) return null;
    textId(spec.key, '次数键');
    requireRule(['turn', 'match'].includes(spec.scope), '次数作用域无效');
    requireRule(['once', 'first'].includes(spec.kind), '次数类型无效');
    const key = JSON.stringify([spec.scope, spec.scope === 'turn' ? turn : null, player.ownerId, spec.key]);
    if (this.#state.held(key)) return false;
    const receipt = {id: 'claim-' + (this.#state.claims().length + 1), key, windowId, seat: player.seat,
      ownerId: player.ownerId, limit: spec.key, scope: spec.scope, kind: spec.kind, turn, state: 'prepared'};
    this.#state.commit([{type: 'claimPrepare', receipt}]);
    return receipt.id;
  }
  complete(id) {
    if (id !== null) this.#state.commit([{type: 'claimComplete', id}]);
  }
  release(id, reason) {
    if (id === null || id === false) return false;
    const receipt = this.#state.claims().find(item => item.id === id);
    requireRule(receipt, '未知次数凭据');
    if (!['prepared', 'committed'].includes(receipt.state)) return false;
    this.#state.commit([{type: 'claimRelease', id, reason}]); return true;
  }
  releaseWindow(windowId, reason) {
    for (const receipt of this.#state.claims()) {
      if (receipt.windowId === windowId) this.release(receipt.id, reason);
    }
  }
  snapshot() { return this.#state.claims(); }
}
