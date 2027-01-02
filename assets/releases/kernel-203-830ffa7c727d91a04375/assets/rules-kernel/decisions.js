import {requireRule, frozen} from './player.js';
import {validateRecord} from './effects.js';
import {diceValues} from './judgments.js';

export class DecisionPort {
  #pending = null;
  #peer = null;
  forSeat(seat) { return this.#pending?.seat===seat ? this.#pending : this.#peer?.seat===seat ? this.#peer : null; }
  #serial = 0;
  #emit;
  #frame;
  constructor(emit, frame = null) { this.#emit = emit; this.#frame = frame; }
  get pending() { return this.#pending; }
  #id(windowId) { return (this.#frame ? windowId + ':' : '') + 'request-' + (++this.#serial); }
  request(windowId, owner, seat, candidates) {
    requireRule(!this.#pending, '已有未完成规则请求');
    this.#pending = frozen({kind: 'decision', id: this.#id(windowId), windowId, owner, seat, ...this.#frame?.(seat),
      candidateIds: candidates.map(candidate => candidate.id),
      options: candidates.map(candidate => ({id: candidate.id, sourceId: candidate.sourceId, abilityId: candidate.abilityId, ...(candidate.free ? {free: true} : {})}))});
    this.#emit('decisionRequested', this.#pending);
    return this.#pending;
  }
  answer(windowId, id, answer) {
    const request = this.#pending;
    requireRule(request?.windowId === windowId && request.id === id, '过期或未知规则请求');
    requireRule(answer && ['select', 'pass', 'cancel', 'close', 'failure', 'match-ended'].includes(answer.kind), '答案类型无效');
    if (answer.kind === 'select') requireRule(request.candidateIds.includes(answer.candidateId), '选择不在合法选项内');
    const result = frozen({kind: answer.kind, candidateId: answer.kind === 'select' ? answer.candidateId : null,
      reason: answer.reason == null ? null : String(answer.reason)});
    this.#pending = null;
    this.#emit('decisionAnswered', {windowId, requestId: id, seat: request.seat, ...result});
    return {request, answer: result};
  }
  #targetSpec = null;
  requestRule(identity, purpose, detail, guard, install = () => {}) {
    requireRule(!this.#pending, '已有未完成规则请求');
    validateRecord(detail); guard();
    const request = frozen({kind: 'decision', id: this.#id(identity.windowId), ...identity, purpose, ...detail, ...this.#frame?.(identity.seat)});
    guard(); this.#pending = request; install(request);
    if(detail.pairSeat){
      requireRule(purpose==='effect-choice' && detail.pairSeat!==identity.seat && detail.min===1 && detail.max===1,'双人密选请求无效');
      const seat=detail.pairSeat;
      this.#peer=frozen({...request,id:this.#id(identity.windowId),seat,pairSeat:identity.seat,...this.#frame?.(seat)});
    }
    this.#emit('decisionRequested', request);
    if(this.#peer)this.#emit('decisionRequested',this.#peer);
    return request;
  }
  answerRule(windowId, id, input, guard) {
    const reject = reason => frozen({kind: 'rejected', requestId: id, reason});
    try { validateRecord(input); } catch { guard(); return reject('invalid-data'); }
    guard();
    if (!input || typeof input !== 'object' || Array.isArray(input)) return reject('invalid-data');
    const request = this.#peer?.id===id ? this.#peer : this.#pending;
    if (request?.windowId !== windowId || request.id !== id) return reject('stale-request');
    if (!input || input.seat !== request.seat) return reject('wrong-seat');
    let answer;
    if (['judgment-response', 'damage-response', 'movement-response', 'negative-response', 'cost-response'].includes(request.purpose)) {
      if (!['select', 'pass'].includes(input.kind) || !Object.keys(input).every(k => ['kind', 'seat', 'candidateId'].includes(k))) return reject('invalid-answer');
      if (input.kind === 'select' && !request.options.some(c => c.id === input.candidateId)) return reject('invalid-candidate');
      answer = frozen({kind: input.kind, candidateId: input.candidateId ?? null});
    } else if (request.purpose === 'dice-values') {
      if (input.kind !== 'dice-values') return reject('mandatory-values');
      if (!Object.keys(input).every(k => ['kind', 'seat', 'rollId', 'revision', 'values'].includes(k))
        || input.rollId !== request.rollId || input.revision !== request.revision) return reject('stale-result');
      try { answer = frozen({kind: 'dice-values', values: diceValues(request.dice, input.values, request.controlBudget)}); }
      catch { guard(); return reject('invalid-values'); }
    } else if (request.purpose === 'effect-choice') {
      if (input.kind !== 'choose' || !Object.keys(input).every(k => ['kind', 'seat', 'choices'].includes(k))) return reject('mandatory-choice');
      const ids = input.choices;
      if (!Array.isArray(ids) || Object.getPrototypeOf(ids) !== Array.prototype || ids.length < request.min || ids.length > request.max
        || new Set(ids).size !== ids.length || ![...ids].every(id => request.options.some(option => option.id === id))) return reject('invalid-choices');
      answer = frozen({kind: 'choose', choices: ids});
    } else return reject('invalid-purpose');
    guard();
    if(request===this.#peer)this.#peer=null;
    else { this.#pending=this.#peer;this.#peer=null; }
    this.#emit('decisionAnswered', {windowId, requestId: id, seat: request.seat, kind: answer.kind});
    return frozen({kind: 'accepted', request, answer});
  }
  #legalTargets(spec, view, guard) {
    return spec.targetIds.filter(id => {
      let legal = view.cards.some(card => card.id === id);
      if (legal && spec.validateTarget) {
        try { legal = spec.validateTarget(view, id); } finally { guard(); }
        requireRule(typeof legal === 'boolean', '目标校验必须同步返回布尔值');
      }
      guard(); return legal;
    });
  }
  requestTarget(identity, spec, view, guard, install) {
    requireRule(!this.#pending, '已有未完成规则请求');
    requireRule(spec && typeof spec.key === 'string' && spec.key.length > 0, '目标步骤名无效');
    requireRule(Array.isArray(spec.targetIds) && spec.targetIds.length > 0
      && spec.targetIds.every(id => typeof id === 'string') && new Set(spec.targetIds).size === spec.targetIds.length, '目标列表无效');
    requireRule(spec.validateTarget === undefined || typeof spec.validateTarget === 'function', '目标校验器无效');
    const targetSpec = Object.freeze({targetIds: Object.freeze(spec.targetIds.slice()), validateTarget: spec.validateTarget});
    const legal = this.#legalTargets(targetSpec, view, guard); guard();
    requireRule(legal.length > 0, 'no-legal-target');
    requireRule(legal.length === targetSpec.targetIds.length, '初始目标描述不合法');
    const request = frozen({kind: 'decision', purpose: 'effect-target', id: 'request-' + (++this.#serial),
      ...identity, key: spec.key, required: true, options: legal.map(id => ({id}))});
    this.#targetSpec = targetSpec; this.#pending = request; install(request); this.#emit('decisionRequested', request); return request;
  }
  answerTarget(windowId, entryId, id, input, view, guard) {
    const request = this.#pending, reject = reason => frozen({kind: 'rejected', requestId: id, reason});
    if (request?.purpose !== 'effect-target' || request.windowId !== windowId || request.entryId !== entryId || request.id !== id) return reject('stale-request');
    if (input?.kind !== 'target') return reject('mandatory-target');
    if (input.seat !== request.seat) return reject('wrong-seat');
    if (!request.options.some(option => option.id === input.targetId)) return reject('invalid-target');
    const legal = this.#legalTargets(this.#targetSpec, view, guard); guard(); requireRule(legal.length > 0, 'no-legal-target');
    if (!legal.includes(input.targetId)) return reject('invalid-target');
    this.#pending = null; this.#targetSpec = null;
    this.#emit('decisionAnswered', {windowId, requestId: id, seat: request.seat, targetId: input.targetId, kind: 'target'});
    return frozen({kind: 'accepted', requestId: id});
  }
  invalidate(windowId, reason) {
    if (this.#pending?.windowId !== windowId) return;
    const requestId = this.#pending.id; this.#pending = null; this.#peer=null; this.#targetSpec = null;
    this.#emit('decisionClosed', {windowId, requestId, reason});
  }
}
