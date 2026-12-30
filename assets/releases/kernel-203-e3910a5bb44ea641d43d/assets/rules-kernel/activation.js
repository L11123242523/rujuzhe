import {requireRule, frozen, failureMessage} from './player.js';
import {normalizeCandidate} from './candidates.js';
import {validateRecord} from './effects.js';

export function normalizeActivation(input, players, cards = null) {
  const candidate = normalizeCandidate(input, players), cost = input.cost ?? {};
  validateRecord(cost); validateRecord(input.targets ?? []);
  requireRule(Object.keys(cost).every(key => ['resource', 'toGraveyard'].includes(key)), '不支持的发动费用');
  requireRule(Number.isSafeInteger(cost.resource ?? 0) && (cost.resource ?? 0) >= 0, '发动资源费用无效');
  requireRule(Array.isArray(cost.toGraveyard ?? []) && (cost.toGraveyard ?? []).every(id => typeof id === 'string')
    && new Set(cost.toGraveyard ?? []).size === (cost.toGraveyard ?? []).length, '发动实例费用无效');
  requireRule(Array.isArray(input.targets ?? []) && (input.targets ?? []).every(id => typeof id === 'string'), '目标必须为实例ID列表');
  requireRule(input.validateTargets === undefined || typeof input.validateTargets === 'function', '目标验证器无效');
  const normalized = Object.freeze({...candidate, cost: frozen({resource: cost.resource ?? 0, toGraveyard: cost.toGraveyard ?? []}),
    targets: frozen(input.targets ?? []), validateTargets: input.validateTargets});
  return cards ? cards.adopt(input, normalized) : normalized;
}

// 同步与异步准备共用同一个提交尾部；尾部没有await，不留半笔发动。
export class Activation {
  #host; #chain; #beforeCommit;
  #afterCommit;
  constructor(host, chain, beforeCommit, afterCommit) { this.#afterCommit = afterCommit; this.#host = host; this.#chain = chain; this.#beforeCommit = beforeCommit; }
  submit(candidate, context, alive, revoke, waiting = () => false) {
    let receipt = null;
    const reject = (kind, reason) => {
      revoke(); this.#host.claims.release(receipt, reason ?? kind);
      return frozen({kind, ...(reason ? {reason} : {})});
    };
    const failure = error => {
      if (!alive()) {
        this.#host.emit('latePreparationFailed', {windowId: this.#chain.windowId, error: failureMessage(error)});
        return reject('cancel', 'window-ended');
      }
      return reject(error?.code === 'insufficient-cost' ? 'insufficient-cost' : 'failure', failureMessage(error));
    };
    const finish = prepared => {
      try {
        if (!alive()) return reject('cancel', 'window-ended');
        requireRule(!waiting(), 'prepare-returned-with-pending-choice');
        revoke();
        if (prepared?.kind === 'cancel') return reject('cancel');
        if (prepared === false || prepared?.kind === 'invalid') return reject('invalid');
        requireRule(prepared === undefined || prepared === true || prepared?.kind === 'ready', '未知的效果准备结果');
        const selection = prepared?.selection ?? null; validateRecord(selection);
        const sealedSelection = frozen(selection);
        const eligible = () => {
          const view = this.#host.state.view();
          if (!candidate.isLegal() || candidate.targets.some(id => !view.cards.some(c => c.id === id))) return false;
          if (!candidate.validateTargets) return true;
          const legal = candidate.validateTargets(view, candidate.targets, sealedSelection);
          requireRule(typeof legal === 'boolean', '目标资格必须同步返回布尔值');
          return legal;
        };
        const quote = () => this.#host.cards?.costs(candidate, this.#chain.windowId,
          this.#chain.windowId + ':C' + (this.#host.state.entries(this.#chain.windowId).length + 1), sealedSelection) ?? [];
        if (!eligible()) return reject('invalid');
        const initialCosts = quote();
        const continueCommit = (allowed, recheck) => {
          if (!alive()) return reject('cancel', 'window-ended');
          if (this.#host.state.settlingChain) return reject('invalid', 'chain-settling');
          if (!allowed) return reject('invalid', 'cost-countered');
          if (recheck && !eligible()) return reject('invalid');
          const view = this.#host.state.view(), costs = recheck ? quote() : initialCosts;
          if (candidate.cost.resource) costs.push({type: 'resource', seat: candidate.seat, delta: -candidate.cost.resource, cost: true});
          for (const id of candidate.cost.toGraveyard) {
            const card = view.cards.find(c => c.id === id);
            if (!card || card.seat !== candidate.seat || card.zone === 'graveyard') return reject('insufficient-cost');
            costs.push({type: 'move', cardId: id, seat: candidate.seat, from: card.zone, to: 'graveyard', cost: true});
          }
          if (!alive()) return reject('cancel', 'window-ended');
          const entry = this.#chain.commit(candidate, receipt, costs, sealedSelection);
          const result = frozen({kind: 'selected', entryId: entry.id});
          const priority = this.#afterCommit?.();
          return priority ? priority.then(() => result) : result;
        };
        const payment = this.#beforeCommit?.(candidate, initialCosts);
        return payment ? Promise.resolve(payment).then(allowed => continueCommit(allowed, true)).catch(failure) : continueCommit(true, false);
      } catch (error) { return failure(error); }
    };
    try {
      if (this.#host.state.settlingChain) return reject('invalid', 'chain-settling');
      if (!candidate.isLegal()) return reject('invalid');
      if (!alive()) return reject('cancel', 'window-ended');
      receipt = this.#host.claims.prepare(candidate.claim, this.#host.players.at(candidate.seat), this.#host.turn(), this.#chain.windowId);
      if (receipt === false) return reject('invalid', 'claim-unavailable');
      const prepared = candidate.effect.prepare?.(context());
      return prepared && typeof prepared.then === 'function' ? Promise.resolve(prepared).then(finish, failure) : finish(prepared);
    } catch (error) { return failure(error); }
  }
}
