import {requireRule, textId, frozen, failureMessage} from './player.js';
import {Candidates} from './candidates.js';
import {Chain} from './chain.js';
import {breakReceipt, canBreak, cardAttributes, chooseOne, chooseReceipt, effectContext, sameReceipt, selectableHand, validateRecord} from './effects.js';
import {Activation, normalizeActivation} from './activation.js';
import {controlBudget, diceTotal, judgmentChainId, judgmentSpec, opposingPoint, replacementApplies, rioCanReplace} from './judgments.js';
import {collectPublicTriggers, commitTriggerGroups, immediateStep, runDeferred} from './triggers.js';
import {councilAction} from './cards-orders.js';
import {discardToLimit, graveTopAction, rioForceAction, rollExit} from './turn.js';
import {effectiveAttack} from './combat.js';
import {isNegativeModifier} from './modifiers.js';
import {damageResponseEligible, lensDeltas, punchDamageSource, walkDelta} from './chain-responses.js';
import {walkRoute, previewWalk} from './board.js';

// 仅窗口持有完成权；底层prepare不拥有对外任务，终态与正常完成共用一次性出口。
class ActivationTask {
  #settled = false; #complete;
  constructor() {
    this.promise = new Promise(resolve => { this.#complete = resolve; }); Object.freeze(this);
  }
  complete(result) {
    if (this.#settled) return false;
    this.#settled = true; this.#complete(frozen(result)); return true;
  }
}

export class RuleWindow {
  #host; #id; #owner; #initial; #onClose;
  #state = 'queued'; #chain; #candidates; #priority;
  #finishing = false; #resolving = false; #terminal = null;
  #effectEntry = null; #target = null; #creatingTarget = false; #stopReason = null;
  #completed; #complete; #chainView;
  #activation; #specs = new Map(); #readyTask = new ActivationTask(); #activationTask = null;
  #judgment = null; #rollSerial = 0; #drawBatchSerial = 0; #responseChains = new Set(); #stepSerial = 0; #inlineParent = null;
  #damageSerial = 0; #damageId = null; #walkSerial = 0;
  #negativeEvents = new Map();
  #costSerial = 0;
  constructor(host, id, options) {
    this.#host = host; this.#id = id; this.#owner = textId(options.owner, '规则owner');
    requireRule(options.onClose === undefined || typeof options.onClose === 'function', '关闭回调无效');
    this.#initial = options.initial ? normalizeActivation(options.initial, host.players, host.cards) : null;
    this.#onClose = options.onClose;
    this.#priority = host.firstSeat;
    this.#chain = new Chain(id, host.state, host.cards); this.#candidates = new Candidates(host.players);
    this.#activation = this.#newActivation(this.#chain);
    this.#chainView = Object.freeze({snapshot: () => this.#chain.snapshot()});
    this.#completed = new Promise(resolve => { this.#complete = resolve; });
    Object.freeze(this);
  }
  get id() { return this.#id; }
  get owner() { return this.#owner; }
  get state() { return this.#state; }
  get closed() { return this.#completed; }
  get ready() { return this.#readyTask.promise; }
  get chain() { return this.#chainView; }
  get responseChainId() { return this.#target?.responseChainId; }
  get publicTimingPrompt() { return this.#target?.timing ?? null; }
  #choiceDirection;
  // 只向正在选择的座位提供本次询问的公开路线。未决定格数时只提示范围。
  walkChoices(request) {
    const {key, seat, entryId} = request;
    if (request.purpose === 'movement-response') {
      const state = this.#host.state, walk = state.walk(request.movementId);
      if (!walk?.steps || walk.stopped) return null;
      const view = state.view(), team = view.duel.sides.find(s=>s.seat===seat).team;
      const rows = [...lensDeltas(team),'double','forward','backward'].flatMap(id=>{
        const route = previewWalk(view,walk.seat,walk.steps,{distance:walk.distance,...(id==='double'?{double:true}:id==='forward'||id==='backward'?{direction:id==='forward'?1:-1}:{delta:Number(id)})});
        return route?[{id,...route}]:[];
      });
      return rows.length ? {rows} : null;
    }
    if (!key || request.purpose !== 'effect-choice') return null;
    const {state} = this.#host;
    const view = state.view(), rows = [];
    const direction = id => id === 'forward' ? 1 : -1;
    const previous = this.#choiceDirection;
    const add = (id, steps, options, target = seat) => {
      // 飞踢和枕头先结算响应，后选格数。使用本链已公开的修正，不推断未选分支。
      const bound = this.#boundResponses({id:entryId}, 'walk', target).map(row => row.response);
      const adjusted = {...options};
      for (const response of bound) {
        if (['c000123','c000125'].includes(response.definitionId)) {
          rows.push({id, notice:'已有中断响应，实际落点待结算'}); return;
        }
        if (response.definitionId === 'c000098') adjusted.direction = direction(response.value);
        if (response.definitionId === 'c000101') adjusted.delta ??= response.value;
        if (response.definitionId === 'c000121') adjusted.double = true;
      }
      if (adjusted.double && adjusted.delta !== undefined) {
        rows.push({id, notice:'多次距离修正，实际落点待结算'}); return;
      }
      const route = previewWalk(view, target, steps, adjusted);
      if (route) rows.push({id, ...route});
    };
    if (key === '侦探放大镜:位移' || key === '颠倒骰子:方向') {
      const entry = state.entries(request.windowId).find(e => e.id === entryId);
      const action = entry?.response?.action;
      const walkId = entry && state.card(entry.candidate.sourceId)?.use?.walkId;
      const walk = walkId && state.walk(walkId);
      const steps = action?.steps ?? walk?.steps;
      if (!steps) return {notice:'方向或距离尚未确定，结算时确认落点'};
      if (entry?.response && this.#boundResponses({id:entry.response.entryId}, 'walk', action.target).length)
        return {notice:'同一段移动已有其他响应，按连锁逆序结算'};
      for (const {id} of request.options) {
        const adjustment = key === '侦探放大镜:位移' ? {delta:Number(id)} : {direction:direction(id)};
        add(id, steps, {...adjustment, distance:walk?.distance}, action?.target ?? walk?.seat);
      }
    } else if (['剖析:方向','飞踢:方向','四叶草发卡:方向'].includes(key)) {
      const minimum = key === '飞踢:方向' ? 3 : 1;
      for (const {id} of request.options) add(id, direction(id) * minimum);
      return rows.length ? {rows, notice:'按最短距离预览，格数待定'} : null;
    } else if (['剖析:加付','飞踢:格数','四叶草发卡:步数'].includes(key)) {
      if (previous?.seat !== seat || previous.entryId !== entryId || previous.key !== key.split(':')[0]+':方向')
        return {notice:'请以实际结算的移动方向为准'};
      for (const {id} of request.options) add(id, previous.sign * (Number(id) + Number(key === '剖析:加付')));
    } else if (['直尺:支付音韵','柔软枕头:墓地位移','水着枫:追加前进'].includes(key)) {
      for (const {id} of request.options) add(id, Number(id));
    } else if (key === '绿杖:分支' || key === '碎弧:分支') {
      for (const {id} of request.options) add(id, ({draw:-2, area:3, move:4})[id]);
    } else if (['南瓜:先后退3格','人格修正拳:前进3','海滩踢击:前进3'].includes(key)) {
      add('yes', key.startsWith('南瓜') ? -3 : 3);
    }
    return rows.length ? {rows} : null;
  }
  responseOption(id) {
    const candidates = this.#target?.pool ?? (this.#judgment?.stage === 'collecting'
      ? [...this.#judgment.specs.values()] : [...this.#specs.values()]);
    return this.#host.cards?.responseOption(id, candidates);
  }
  #owned(owner) { requireRule(owner === this.#owner, '窗口owner冲突'); }
  #open(owner) {
    this.#owned(owner);
    requireRule(this.#state === 'open' && this.#host.active() === this, '窗口不在可决策状态');
  }
  #newActivation(chain) {
    return new Activation(this.#host, chain, (candidate, costs) => this.#offerCost(candidate, costs), () => this.#applyNow());
  }
  #applying = 0;
  #applyNow() {
    const {state} = this.#host;
    if (!this.#finishing && state.localChain && state.duel()?.queue.some(immediateStep)) return this.#applySteps();
  }
  async #applySteps() {
    const {state, cards, players} = this.#host, previous = this.#effectEntry;
    this.#applying++;
    try {
      while (!this.#finishing) {
        const queue = state.duel().queue, index = queue.findIndex(immediateStep);
        if (index < 0) return;
        const step = queue[index], id = this.#id + ':apply-' + (++this.#stepSerial);
        state.commit([{type: 'duelDequeue', taskId: this.#id, index}]);
        const candidate = normalizeActivation(cards.issueStep(step.seat, this.#id, id, ctx => runDeferred(ctx, step, true)), players, cards);
        await candidate.effect.run(this.#context({id, candidate}));
      }
    } finally {
      this.#applying--;
      if (!this.#finishing) this.#effectEntry = previous;
    }
  }
  #offerCost(candidate, costs) {
    const {state, cards} = this.#host;
    if (!state.hasF2 || state.settlingChain) return;
    const price = cards?.costOffer(candidate, costs);
    if (!price || !state.view().cards.some(c => c.zone === 'hand' && !c.use && c.definitionId === 'c000128')) return;
    return this.#resolveCost(candidate, price);
  }
  async #resolveCost(candidate, price) {
    const {state, cards, players, claims} = this.#host;
    const costId = this.#id + ':cost-' + (++this.#costSerial), previous = this.#effectEntry;
    state.commit([{type: 'costOffer', id: costId, taskId: this.#id, ...price}]);
    if (this.#finishing) throw this.#interrupted(null);
    const open = () => !this.#finishing && !!state.costOffer(costId);
    const guard = () => { if (!open()) throw this.#interrupted(null); };
    const scope = {kind: 'cost', costId, open};
    const chain = new Chain(costId, state, cards), activation = this.#newActivation(chain);
    this.#responseChains.add(chain);
    const requestEntry = {id: costId, candidate};
    let seat = players.next(candidate.seat), empty = 0;
    const declined = new Set(), key = c => c.sourceId + ':' + !!c.free;
    while (empty < players.all().length) {
      guard();
      const offered = state.view().cards.filter(c => c.seat === seat && c.definitionId === 'c000128')
        .flatMap(c => cards.responses(c.id, scope)).filter(c => !declined.has(key(c)));
      if (!offered.length) { empty++; seat = players.next(seat); continue; }
      const options = offered.map(c => ({id: c.abilityId, sourceId: c.sourceId, definitionId: 'c000128', sourceZone: 'hand',
        ...(c.free ? {free: true} : {})}));
      const answer = await this.#waitRule(requestEntry, seat, 'cost-response',
        {costId, targetSeat: candidate.seat, options, required: false}, guard);
      guard();
      if (answer.kind === 'pass') {
        for (const c of offered) declined.add(key(c));
        empty = 0; seat = players.next(seat); continue;
      }
      const selected = offered.find(c => c.abilityId === answer.candidateId);
      const normalized = normalizeActivation(selected, players, cards);
      const preparation = {id: costId + ':prepare:' + normalized.id, candidate: normalized};
      const result = await activation.submit(normalized, () => this.#context(preparation, 'prepare'),
        open, () => { this.#effectEntry = previous; }, () => this.#target !== null);
      guard();
      if (result.kind === 'failure') throw new Error(result.reason);
      if (result.kind !== 'selected') { declined.add(key(selected)); continue; }
      // 本机会只处理母代价。乌托邦自身的送墓不产生新机会。
      break;
    }
    if (state.entries(costId).length && !await chain.drive(entry => this.#invoke(entry, chain))) throw this.#interrupted(null);
    guard();
    const resolved = state.costOffer(costId), current = state.view();
    const valid = current.cards.some(card => sameReceipt(card, price.receipt))
      && (price.kind !== 'deck-top' || (current.zones[price.seat].deck[0] ?? current.zones[price.seat].graveyard[0]) === price.receipt.id);
    state.commit([{type: 'costClose', id: costId, taskId: this.#id}]);
    this.#responseChains.delete(chain); claims.releaseWindow(costId, 'resolved');
    this.#effectEntry = previous;
    return !resolved.blocked && valid;
  }
  #context(entry, phase = 'run') {
    this.#effectEntry = entry;
    const guard = () => {
      requireRule(!this.#finishing && this.#effectEntry === entry && ['preparing', 'resolving'].includes(this.#state), '效果上下文已经失效');
    };
    return effectContext(entry, {players: this.#host.players, random: this.#host.random,
      state: this.#host.state, cards: this.#host.cards, windowId: this.#id, record: this.#host.record,
      duel: this.#host.duel, applyNow: () => this.#applyNow(), requireChoice: spec => this.#requireChoice(entry, spec, guard), checkpoint: () => this.#checkpoint(),
      commitNumbers: operations => this.#commitNumbers(operations),
      revealContest: target => this.#revealContest(entry, target, guard),
      nextWalkId: () => this.#id + ':walk-' + (++this.#walkSerial),
      nextDrawBatch: () => this.#id + ':draw-' + (++this.#drawBatchSerial),
      interruptWalk: (id, timing, modifiers, allowStop, steps) => this.#interruptWalk(entry, guard, id, timing, modifiers, allowStop, steps),
      resolveDamage: damage => this.#resolveDamage(entry, damage, guard),
      negativeApplied: events => {
        const applied = events.filter(e => e.type === 'modifierAdded' && isNegativeModifier(e));
        if (!this.#host.state.settlingChain && applied.length
          && this.#host.state.view().cards.some(c => ['c000043', 'c000040'].includes(c.definitionId) && c.zone === 'hand')) {
          this.#negativeEvents.set(entry.id, [...(this.#negativeEvents.get(entry.id) ?? []), ...applied]);
        }
      },
      waiting: () => this.#target !== null || this.#creatingTarget || this.#judgment?.parent === entry
        || this.#judgment?.outer?.parent === entry || this.#judgment?.point?.entry === entry || this.#inlineParent === entry,
      judge: this.#host.judgmentResponse ? (spec, seat) => this.#beginJudge(entry, spec, guard, seat) : undefined,
      requireDiceValues: () => this.#requireDiceValues(entry, guard),
      rollTargetLost: () => this.#host.emit('rollTargetLost', {windowId: this.#id, entryId: entry.id}),
      requireTarget: spec => this.#requireTarget(entry, spec, guard)}, guard, phase);
  }
  #interrupted(requestId) {
    return Object.assign(new Error('效果被宿主终止'), {code: 'effect-interrupted', requestId, terminalReason: this.#stopReason});
  }
  #requireTarget(entry, spec, guard) {
    guard();
    const slot = {task: new ActivationTask(), entryId: entry.id, requestId: null, guard};
    this.#creatingTarget = true;
    try {
      this.#host.decisions.requestTarget({windowId: this.#id, owner: this.#owner, entryId: entry.id, seat: entry.candidate.seat},
        spec, this.#host.state.view(), guard, request => { slot.requestId = request.id; this.#target = slot; });
    } catch (error) {
      if (!this.#finishing) throw error;
      this.#host.emit('targetCreationStopped', {windowId: this.#id, error: failureMessage(error)});
      throw this.#interrupted(null);
    } finally { this.#creatingTarget = false; }
    const promise = slot.task.promise.then(result => {
      if (this.#finishing || result.kind !== 'target') throw this.#interrupted(slot.requestId);
      guard(); requireRule(this.#target === slot, '目标任务已经失效'); this.#target = null;
      return result.targetId;
    });
    promise.catch(error => this.#host.emit('targetWaitStopped', {windowId: this.#id, requestId: slot.requestId, error: failureMessage(error)}));
    return promise;
  }
  #answerTarget(requestId, input) {
    const slot = this.#target;
    if (!slot || this.#finishing || this.#effectEntry?.id !== slot.entryId) return frozen({kind: 'rejected', requestId, reason: 'stale-request'});
    try {
      const result = this.#host.decisions.answerTarget(this.#id, slot.entryId, requestId, input, this.#host.state.view(), slot.guard);
      if (result.kind === 'accepted') slot.task.complete({kind: 'target', targetId: input.targetId});
      return result;
    } catch (error) {
      if (!this.#finishing) this.#finish('failed', error);
      return frozen({kind: 'rejected', requestId, reason: this.#stopReason});
    }
  }
  #requireChoice(entry, spec, guard) {
    validateRecord(spec); guard();
    const {key, options, inspected, min = 1, max = min, seat = entry.candidate.seat} = spec;
    this.#host.players.at(seat);
    requireRule(typeof key === 'string' && key.length && Array.isArray(options) && Number.isInteger(min) && Number.isInteger(max)
      && min >= 0 && min <= max && max <= options.length && options.every(option => typeof option.id === 'string' && option.id.length)
      && new Set(options.map(option => option.id)).size === options.length, '必选决策规格无效');
    if(spec.pairSeat)this.#host.players.at(spec.pairSeat);
    return this.#waitRule(entry, seat, 'effect-choice', {key, options, min, max, required: true, ...(spec.pairSeat?{pairSeat:spec.pairSeat}:{}), ...(inspected?.length ? {inspected} : {})}, guard).then(result => result.choices);
  }
  async #revealContest(entry, target, guard) {
    const {state} = this.#host, {seat, sourceId} = entry.candidate;
    const locked = [];
    for (const chooser of [seat, target]) {
      const cards = selectableHand(state.view(), chooser);
      if (!cards.length) return null;
      const [id] = await this.#requireChoice(entry, {key: '对弈:暗选出示牌', seat: chooser,
        options: cards.map(({id, definitionId}) => ({id, definitionId}))}, guard);
      const picked = cards.find(card => card.id === id), attributes = cardAttributes(this.#host.cards.printed(picked.definitionId));
      let attribute;
      if (attributes.length > 1) [attribute] = await this.#requireChoice(entry, {key: '对弈:暗选属性', seat: chooser,
        options: attributes.map(id => ({id}))}, guard);
      locked.push({...breakReceipt(picked), ...(attribute ? {attribute} : {})});
    }
    guard();
    return state.commit([{type: 'contestReveal', targets: locked, taskId: this.#id, actor: seat, entryId: entry.id, sourceId}])
      .find(event => event.type === 'contestRevealed');
  }
  #waitRule(entry, seat, purpose, detail, guard) {
    const slot = {task: new ActivationTask(), entryId: entry.id, requestId: null, guard, first:seat, second:detail.pairSeat};
    this.#host.decisions.requestRule({windowId: this.#id, owner: this.#owner, entryId: entry.id, seat},
      purpose, detail, guard, request => { slot.requestId = request.id; this.#target = slot; });
    const promise = slot.task.promise.then(result => {
      if (this.#finishing || result.kind === 'interrupted') throw this.#interrupted(slot.requestId);
      guard(); requireRule(this.#target === slot, '必选决策任务已经失效');
      this.#target = null; return result;
    });
    promise.catch(error => this.#host.emit('targetWaitStopped', {windowId: this.#id, requestId: slot.requestId, error: failureMessage(error)}));
    return promise;
  }
  #answerChoice(requestId, input) {
    const slot = this.#target;
    const request = this.#host.decisions.forSeat(input?.seat) ?? this.#host.decisions.pending;
    const result = this.#host.decisions.answerRule(this.#id, requestId, input, slot.guard);
    if (result.kind === 'accepted' && ['剖析:方向','飞踢:方向','四叶草发卡:方向'].includes(request.key)) {
      this.#choiceDirection = {key:request.key, seat:request.seat, entryId:request.entryId,
        sign:result.answer.choices[0] === 'forward' ? 1 : -1};
    }
    if(result.kind==='accepted'&&request.pairSeat){
      // 各座答案只保存在当前任务中。重连按输入日志复建，只有两份都锁定才继续。
      slot.locked??=new Map();
      slot.locked.set(request.seat,result.answer.choices[0]);
      if(slot.locked.size===2)slot.task.complete({kind:'choose',choices:[slot.locked.get(slot.first),slot.locked.get(slot.second)]});
    } else if (result.kind === 'accepted') slot.task.complete(result.answer);
    return result;
  }
  _activate(key) {
    requireRule(key === this.#host.schedulerKey && this.#state === 'queued', '只有唯一调度者能开窗');
    this.#state = 'open'; this.#host.emit('windowOpened', {windowId: this.#id, owner: this.#owner});
    try {
      if (this.#initial) this.#start(this.#initial, true);
      else this.#readyTask.complete({kind: 'ready'});
    } catch (error) {
      this.#readyTask.complete({kind: 'failure', reason: failureMessage(error)}); this.#finish('failed', error);
    }
  }
  #start(candidate, initial = false) {
    const task = initial ? this.#readyTask : new ActivationTask(); this.#activationTask = task;
    this.#state = 'preparing';
    const entry = {id: this.#id + ':prepare:' + candidate.id, candidate};
    const finish = result => {
      if (!task.complete(result)) return;
      if (this.#activationTask === task) this.#activationTask = null;
      this.#effectEntry = null;
      if (this.#finishing) return;
      if (result.kind === 'selected') {
        this.#state = 'open';
        if (this.#host.duel) this.#candidates.resetPasses();
        if (!initial || this.#host.duel) this.#priority = this.#host.players.next(candidate.seat);
      } else if (result.kind === 'failure' || initial || result.kind === 'cancel' && !this.#host.duel) {
        const cancelled = result.kind === 'cancel' || result.reason === 'cost-countered';
        this.#finish(cancelled ? 'cancelled' : 'failed', result.reason && !cancelled ? new Error(result.reason) : null);
      } else {
        this.#candidates.reject([candidate.id]); this.#state = 'open';
      }
    };
    const result = this.#activation.submit(candidate, () => this.#context(entry, 'prepare'),
      () => !this.#finishing, () => { this.#effectEntry = null; }, () => this.#host.duel && this.#target !== null);
    if (result && typeof result.then === 'function') {
      Promise.resolve(result).then(finish, error => finish({kind: 'failure', reason: failureMessage(error)}));
    } else finish(result);
    return task.promise;
  }
  offer(owner, input) {
    this.#open(owner);
    const spec = normalizeActivation(input, this.#host.players, this.#host.cards), candidate = this.#candidates.offer(spec);
    if (!this.#specs.has(candidate.id)) this.#specs.set(candidate.id, spec);
    this.#host.emit('candidateOffered', {windowId: this.#id, candidateId: candidate.id, seat: candidate.seat});
    return candidate.id;
  }
  #available(seat) { return this.#candidates.available(seat, this.#chain); }
  #allAvailable() { return this.#host.players.all().flatMap(player => this.#available(player.seat)); }
  collect(owner) {
    this.#owned(owner);
    if (this.#target?.ordinary) return this.#host.decisions.pending;
    if (this.#host.duel && ['effect-choice', 'damage-response', 'movement-response'].includes(this.#host.decisions.pending?.purpose)) return this.#host.decisions.pending;
    if (this.#host.judgmentResponse && this.#state !== 'open') return this.#collectJudgment();
    if (this.#state === 'resolving' && this.#target && this.#host.decisions.pending?.purpose === 'effect-target') return this.#host.decisions.pending;
    this.#open(owner);
    const pending = this.#host.decisions.pending;
    if (pending) return pending;
    try {
      let seat = this.#priority;
      for (let index = 0; index < this.#host.players.all().length; index++) {
        const pool = this.#available(seat);
        if (pool.length) {
          this.#priority = seat;
          return this.#host.decisions.request(this.#id, this.#owner, seat, pool);
        }
        seat = this.#host.players.next(seat);
      }
      this.#host.emit('candidatesExhausted', {windowId: this.#id});
      return frozen({kind: 'ready', windowId: this.#id});
    } catch (error) {
      this.#finish('failed', error); return frozen({kind: 'failure', reason: failureMessage(error)});
    }
  }
  pass(owner, requestId) { return this.choose(owner, requestId, {kind: 'pass'}); }
  async choose(owner, requestId, input) {
    this.#owned(owner);
    if (this.#target?.ordinary) {
      const {ordinary, task} = this.#target;
      if (ordinary.id !== requestId || ordinary.seat !== input?.seat || !['pass', 'select'].includes(input.kind)
        || input.kind === 'select' && !ordinary.candidateIds.includes(input.candidateId)) return frozen({kind: 'rejected'});
      const {answer} = this.#host.decisions.answer(this.#id, requestId, input);
      task.complete(answer);
      return frozen({kind: answer.kind === 'pass' ? 'pass' : 'accepted'});
    }
    if (this.#host.duel && this.#target && ['effect-choice', 'damage-response', 'movement-response', 'negative-response', 'cost-response'].includes(this.#host.decisions.pending?.purpose)) return this.#answerChoice(requestId, input);
    if (this.#host.judgmentResponse && (!this.#host.duel || this.#state !== 'open')) return this.#chooseJudgment(requestId, input);
    if (input?.kind === 'target' || this.#target) return this.#answerTarget(requestId, input);
    this.#open(owner);
    const {request, answer} = this.#host.decisions.answer(this.#id, requestId, input);
    if (answer.kind === 'pass') {
      this.#candidates.reject(request.candidateIds);
      this.#host.emit('passed', {windowId: this.#id, seat: request.seat, candidateIds: request.candidateIds});
      this.#priority = this.#host.players.next(request.seat);
      return frozen({kind: 'pass'});
    }
    if (answer.kind === 'match-ended') {
      await this.#host.end(); return frozen({kind: 'match-ended'});
    }
    if (answer.kind !== 'select') {
      const reason = {cancel: 'cancelled', close: 'closed', failure: 'failed'}[answer.kind];
      await this.#finish(reason, answer.reason ? new Error(answer.reason) : null);
      return frozen({kind: answer.kind});
    }
    const candidate = this.#specs.get(answer.candidateId);
    try {
      if (!this.#available(request.seat).some(item => item.id === candidate.id)) {
        this.#candidates.reject([candidate.id]); return frozen({kind: 'invalid'});
      }
      return await this.#start(candidate);
    } catch (error) {
      if (!this.#finishing) await this.#finish('failed', error);
      else this.#host.emit('latePreparationFailed', {windowId: this.#id, error: failureMessage(error)});
      return frozen({kind: 'failure', reason: failureMessage(error)});
    }
  }
  resolve(owner) {
    this.#owned(owner);
    if (this.#resolving || this.#finishing) return this.#completed;
    this.#open(owner);
    requireRule(!this.#host.decisions.pending, '规则请求尚未完成');
    let available;
    try { available = this.#allAvailable(); }
    catch (error) { return this.#finish('failed', error); }
    requireRule(!available.length, '仍有未拒绝合法候选');
    this.#resolving = true; this.#state = 'resolving';
    this.#chain.drive(entry => this.#invoke(entry, this.#chain)).then(async completed => {
      if (!completed || this.#finishing) return;
      if (this.#host.duel) await this.#drainDuel();
      if (!this.#finishing) this.#finish('resolved');
    }).catch(error => this.#effectFailure(error));
    return this.#completed;
  }
  #commitNumbers(operations) {
    const events = this.#host.state.commit(operations);
    if (events.some(e => e.type === 'duelResourceChanged' && e.value === 0 && ['sync', 'fascination'].includes(e.field))
      && this.#checkpoint()) throw this.#interrupted(null);
    return events;
  }
  #checkpoint() {
    const result = this.#host.state.commit([{type: 'duelCheck', taskId: this.#id}]).find(e => e.type === 'duelFinished');
    if (result) this.#finish('match-ended');
    return !!result;
  }
  #boundResponses(entry, kind, target, definitionId) {
    const {state} = this.#host;
    if (!state.settlingChain) return [];
    return state.entries(state.settlingChain).slice().reverse().filter(({response}) => response?.armed && !response.spent
      && response.entryId === entry.id && response.action.kind === kind && response.action.target === target
      && (definitionId === undefined || response.action.definitionId === definitionId));
  }
  async #applyBoundDamage(entry, damageId, guard) {
    const {state} = this.#host, {spec} = state.damage(damageId);
    const matches = spec.attachedTo ? [] : this.#boundResponses(entry, 'damage', spec.target, spec.definitionId);
    const followups = [];
    for (const {id, response, candidate} of matches) {
      if (!damageResponseEligible(state.view(), state.damage(damageId), response)) continue;
      this.#commitNumbers([{type: 'boundDamage', taskId: this.#id, entryId: entry.id, damageId, responseId: id}]);
      if (['c000099', 'c000104', 'c000133', 'c000166'].includes(response.definitionId)) {
        followups.push({response, candidate});
      }
    }
    if (matches.length) state.commit([{type: 'responseExpire', taskId: this.#id, entryId: entry.id, kind: 'damage', target: spec.target}]);
    for (const {response, candidate} of followups) {
      await candidate.effect.run({...this.#boundContext(entry, response), cancelDamage: () => true});
      guard();
    }
  }
  #boundContext(entry, response) {
    const ctx = this.#context(entry);
    return {...ctx, seat: response.seat, sourceId: response.sourceId, responseSeat: response.action.target,
      recoverRhythm: delta => ctx.duelCommit([{type: 'rhythm', seat: response.seat, delta}])};
  }
  async #finishDamage(entry, damageId, guard) {
    const {state} = this.#host, {duel, cards} = state.view();
    const source = punchDamageSource(duel, cards, state.damage(damageId));
    const op = {taskId: this.#id, entryId: entry.id, damageId};
    if (source) {
      const [choice] = await this.#requireChoice(entry, {key: '人格修正拳:墓地SP', seat: source.seat,
        options: [{id: 'yes'}, {id: 'no'}]}, guard);
      guard();
      if (choice === 'yes') state.commit([{...op, type: 'punchDamageCancel', cardId: source.id}]);
    }
    return this.#commitNumbers([{...op, type: 'damageResolved'}]).find(event => event.type === 'damageResolved');
  }
  async #resolveDamage(entry, spec, guard) {
    const {state, cards, players, claims} = this.#host, taskId = this.#id, entryId = entry.id;
    const parent = this.#inlineParent, parentDamageId = this.#damageId, damageId = taskId + ':damage-' + (++this.#damageSerial);
    guard();
    this.#commitNumbers([{type: 'damageStart', taskId, entryId, damageId, parentDamageId, spec}]);
    guard();
    spec = state.damage(damageId).spec;
    if (this.#applying || state.settlingChain || state.damage(damageId).counter) {
      this.#damageId = damageId;
      if (state.settlingChain && !this.#applying) await this.#applyBoundDamage(entry, damageId, guard);
      guard();
      const value = await this.#finishDamage(entry, damageId, guard);
      this.#damageId = parentDamageId;
      return value;
    }
    this.#damageId = damageId;
    this.#inlineParent = entry;
    const view = state.view();
    const attacks = frozen(Object.fromEntries(view.duel.sides.map(s => [s.seat, effectiveAttack(view, s.seat)])));
    let preparing = null;
    const scope = {kind: 'damage', damageId, attacks, counterChainId: damageId,
      open: () => !this.#finishing && this.#inlineParent === entry && (this.#effectEntry === entry || this.#effectEntry === preparing)};
    let seat = spec.target, chain, activation;
    const declined = new Set(), key = candidate => candidate.sourceId + ':' + !!candidate.free;
    const cross = state.view().cards.some(source => source.seat !== spec.target && cards.canRespond(source, scope)
      || source.zone === 'hand' && source.definitionId === 'c000136');
    let passes = 0;
    for (;;) {
      const sources = state.view().cards.filter(c => c.seat === seat);
      const candidates = sources.flatMap(source => cards.responses(source.id, scope).map(candidate => ({
        candidate, definitionId: source.definitionId, sourceZone: source.zone
      }))).filter(({candidate}) => !declined.has(key(candidate)));
      if (!candidates.length) {
        if (!cross || ++passes === players.all().length) break;
        seat = players.next(seat); continue;
      }
      const options = candidates.map(({candidate, definitionId, sourceZone}) => ({
        id: candidate.abilityId, sourceId: candidate.sourceId, definitionId, sourceZone, ...(candidate.free ? {free: true} : {})
      }));
      const {candidateId: picked} = await this.#waitRule(entry, seat, 'damage-response', {damageId, options, required: false,
        ...(options.some(o => o.definitionId === 'c000135') ? {amount: spec.amount} : {})}, guard);
      guard();
      if (!picked) {
        if (!cross) break;
        for (const {candidate} of candidates) declined.add(key(candidate));
        passes = 0; seat = players.next(seat); continue;
      }
      if (!chain) {
        chain = new Chain(damageId, state, cards);
        activation = this.#newActivation(chain); this.#responseChains.add(chain);
      }
      const candidate = normalizeActivation(candidates.find(c => c.candidate.abilityId === picked).candidate, players, cards);
      preparing = {id: damageId + ':prepare:' + candidate.id, candidate};
      const result = await activation.submit(candidate, () => this.#context(preparing, 'prepare'), scope.open,
        () => { if (!this.#finishing) this.#effectEntry = entry; }, () => this.#target !== null);
      guard();
      if (result.kind === 'failure') throw new Error(result.reason);
      if (cross && result.kind === 'selected') { declined.clear(); passes = 0; seat = players.next(seat); }
      if (cross && result.kind !== 'selected') declined.add(key(candidate));
    }
    if (chain) {
      if (!await chain.drive(child => this.#invoke(child, chain)) || this.#finishing) throw this.#interrupted(null);
      this.#responseChains.delete(chain); claims.releaseWindow(chain.windowId, 'resolved');
      this.#effectEntry = entry;
    }
    guard();
    const value = await this.#finishDamage(entry, damageId, guard);
    guard(); this.#inlineParent = parent; this.#damageId = parentDamageId;
    return value;
  }
  async #interruptWalk(entry, guard, id, timing, modifiers, allowStop, steps) {
    const {state, cards, players, claims} = this.#host, parent = this.#inlineParent;
    guard();
    state.commit([{type: 'walkOpen', id, timing, modifiers, steps, allowStop, taskId: this.#id, entryId: entry.id}]);
    guard();
    if (this.#applying) return state.walk(id).stopped;
    if (state.settlingChain) {
      if (timing === 'starting') await this.#applyBoundWalk(entry, id, steps, allowStop, guard);
      return state.walk(id).stopped;
    }
    this.#inlineParent = entry;
    const targetSeat = state.walk(id).seat, chainId = id + ':' + timing;
    let preparing = null;
    const scope = {kind: 'movement-interrupt', walkId: id, timing, targetSeat, allowStop, counterChainId: chainId,
      open: () => !this.#finishing && this.#inlineParent === entry
        && (this.#effectEntry === entry || this.#effectEntry === preparing) && state.walk(id)?.timing === timing};
    const declined = new Set(), key = candidate => candidate.sourceId + ':' + !!candidate.free;
    const collect = () => state.view().cards.flatMap(source =>
      cards.responses(source.id, scope).map(candidate => ({source, candidate})));
    const initial = collect();
    if (!initial.length) { this.#inlineParent = parent; return false; }
    // 仅翻开盖伏饮料时保留原询问格式，手牌使用标准移动响应和路线预览。
    const legacy = initial.every(({source}) => source.definitionId === 'c000121' && source.zone === 'faceDown')
      && !state.view().cards.some(card => card.zone === 'hand' && card.definitionId === 'c000136');
    let chain, activation, seat = legacy ? players.next(this.#host.firstSeat) : state.duel().seat, passes = 0;
    while (passes < players.all().length) {
      const pool = collect().filter(({source, candidate}) => source.seat === seat && !declined.has(key(candidate)));
      const options = pool.map(({source, candidate}) => ({id: candidate.abilityId, sourceId: source.id,
        definitionId: source.definitionId, sourceZone: source.zone, ...(candidate.free ? {free: true} : {})}));
      let picked;
      if (options.length) {
        if (legacy) {
          const [answer] = await this.#requireChoice(entry, {key: '移动:翻开能量饮料', seat, options: [{id: 'skip'}, ...options]}, guard);
          if (answer !== 'skip') picked = answer;
        } else picked = (await this.#waitRule(entry, seat, 'movement-response',
          {movementId: id, timing, targetSeat, required: false, options}, guard)).candidateId;
      }
      guard();
      if (!picked) {
        for (const {candidate} of pool) declined.add(key(candidate));
        passes = pool.length ? 0 : passes + 1; seat = players.next(seat);
        continue;
      }
      if (!chain) {
        chain = new Chain(chainId, state, cards); activation = this.#newActivation(chain);
        this.#responseChains.add(chain);
      }
      const {candidate} = pool.find(item => item.candidate.abilityId === picked);
      preparing = {id: chainId + ':prepare:' + picked, candidate};
      const result = await activation.submit(normalizeActivation(candidate, players, cards), () => this.#context(preparing, 'prepare'),
        scope.open, () => { if (!this.#finishing) this.#effectEntry = entry; }, () => this.#target !== null);
      if (this.#finishing) throw this.#interrupted(null);
      guard();
      if (result.kind === 'failure') throw new Error(result.reason);
      if (result.kind !== 'selected') declined.add(key(candidate));
      else { declined.clear(); passes = 0; seat = players.next(candidate.seat); }
    }
    if (chain) {
      if (!await chain.drive(child => this.#invoke(child, chain)) || this.#finishing) throw this.#interrupted(null);
      this.#responseChains.delete(chain); claims.releaseWindow(chainId, 'resolved');
      this.#effectEntry = entry;
    }
    guard(); this.#inlineParent = parent;
    return state.walk(id).stopped;
  }
  async #applyBoundWalk(entry, id, steps, allowStop, guard) {
    const {state} = this.#host, target = state.walk(id).seat;
    const matches = this.#boundResponses(entry, 'walk', target);
    const expire = () => state.commit([{type: 'responseExpire', taskId: this.#id, entryId: entry.id, kind: 'walk', target}]);
    const moving = () => walkRoute(state.view(), target, steps, state.walk(id).distance)?.path.length;
    let direction;
    const clearDirection = () => {
      if (direction && state.duel().modifiers.some(m => m.id === direction)) {
        this.#context(entry).duelCommit([{type: 'modifierRemove', id: direction}]);
      }
    };
    for (const {id: responseId, response, candidate, selection} of matches) {
      const walk = state.walk(id), view = state.view(), card = response.definitionId;
      if (walk.stopped || !moving()) break;
      const stop = ['c000123', 'c000125'].includes(card);
      if (stop && !allowStop) continue;
      const quantity = ['c000101', 'c000121'].includes(card);
      const team = view.duel.sides.find(s => s.seat === response.seat).team;
      const delta = quantity && walkDelta(response, walk, view, team);
      if (quantity && (!delta || Math.max(0, walk.distance + delta) === walk.distance)) continue;
      state.commit([{type: 'boundWalk', taskId: this.#id, entryId: entry.id, id, responseId, stop, delta}]);
      if (stop) { expire(); clearDirection(); }
      if (!quantity) {
        const ctx = this.#boundContext(entry, response);
        await candidate.effect.run({...ctx, selection, stopWalk: () => true,
          ...(card === 'c000098' ? {boundDirection: response.value} : {})});
        guard();
        if (card === 'c000098') direction = state.duel().modifiers.find(m => m.kind === 'moveDirection' && m.seat === target)?.id;
      }
      if (stop) return;
    }
    if (direction && !moving()) clearDirection();
    if (matches.length) expire();
  }
  async #drainDuel() {
    const {state} = this.#host;
    let lastTiming;
    while (!this.#finishing) {
      const {queue, phase, phaseAdvance, task} = state.duel();
      const ready = step => !phaseAdvance || step.kind !== 'airport';
      // 原链完整收尾后先演奏。沿用无响应的内部步骤，保留判伤与献祭通道。
      let index = state.localChain ? queue.findIndex(s => s.kind === 'melody') : -1;
      if (index < 0 && state.localChain) index = queue.findIndex(s => this.#triggerStep(s));
      if (index < 0) index = queue.findIndex(s => ready(s) && !['extra-roll', 'turn-end'].includes(s.kind));
      if (index < 0) index = queue.findIndex(s => s.kind === 'extra-roll');
      if (index < 0) index = queue.findIndex(ready);
      const step = queue[index];
      if (lastTiming && (!step || ['extra-roll', 'turn-end'].includes(step.kind))) {
        if (this.#checkpoint()) return;
        const {fact, timing, seat} = lastTiming;
        lastTiming = null;
        await this.#resolveDerivedChain([], fact + ':free', timing, seat);
      } else if (step) {
        if (step.kind === 'extra-roll' && this.#checkpoint()) return;
        const result = state.localChain && this.#triggerStep(step)
          ? await this.#runTriggerWave() : await this.#runDuelStep(index, step);
        if (!result) return;
        if (result.timing && (!lastTiming || result.order > lastTiming.order)) lastTiming = result;
      } else if (task.kind === 'roll' && phase === 'roll' && state.duel().kickRoll === 'granted'
        && task.rollNo === (state.duel().rollStage?.index ?? 1)) {
        if (this.#checkpoint()) return;
        state.commit([{type:'kickContinue',taskId:this.#id}]);
        return;
      } else if (phaseAdvance) {
        if (this.#checkpoint()) return;
        await this.#resumePhase(phaseAdvance);
      } else if (task.kind === 'roll' && phase === 'roll' && task.rollNo === (state.duel().rollStage?.index ?? 1)) {
        state.commit([{type: state.localChain ? 'phaseAdvanceRequest' : 'duelPhase', taskId: this.#id, phase: rollExit(state.duel())}]);
      } else {
        this.#checkpoint();
        return;
      }
    }
  }
  async #resumePhase(advance) {
    const {state, cards} = this.#host, {seat, from, to, fact, turnEnd, opened} = advance;
    if (!opened) {
      state.commit([{type: 'phaseTimingOpen', taskId: this.#id, fact}]);
      const current = state.duel().rollStage?.index ?? 1;
      const timing = frozen({kind: 'phase-before', seat, from, to,
        ...(from === 'roll' && (current > 1 || to === 'roll') ? {fromIndex: current} : {}),
        ...(to === 'roll' && from !== 'main1' ? {toIndex: current + 1} : {})});
      this.#host.emit('publicTimingOpened', {taskId: this.#id, fact, timing});
      await this.#resolveDerivedChain([], fact, timing, seat);
      return;
    }
    if (turnEnd) {
      const id = fact + ':end-check';
      const candidate = cards.issueStep(seat, this.#id, id, () => {});
      const discarded = await discardToLimit(this.#context({id, candidate}), seat);
      this.#effectEntry = null;
      if (discarded || this.#finishing) return;
    }
    state.commit([{type: turnEnd ? 'duelTurnEnd' : 'duelPhase', taskId: this.#id, phase: to, fact}]);
  }
  // 只在原链已经收尾的窗口收集。落格、升阶等步骤仍单独执行。
  async #runTriggerWave() {
    const {state} = this.#host;
    const turnSeat = state.duel().seat, offers = [];
    let latest, chooser, first;
    // 适用类效果可能产生新事实。首次选发前收齐，此后付款、反制及结算都留给下一轮。
    for (;;) {
      const parts = state.duel().queue.map((step, index) => ({step, index}))
        .filter(({step}) => this.#triggerStep(step));
      if (!parts.length) break;
      state.commit(parts.map(({index}) => ({type: 'duelDequeue', taskId: this.#id, index})).reverse());
      for (const {step} of parts) {
        first ??= step;
        if (step.kind === 'public-timing') {
          const result = await this.#collectTiming(step);
          if (!result) return false;
          if (!latest || result.order > latest.order) latest = result;
          chooser ??= result.chooser;
          offers.push(...result.offers.map(o => ({...o, fromFact: step.fact})));
        } else {
          offers.push(...step.offers.map(o => ({...o, fromFact: step.fact})));
        }
      }
      await this.#applyNow();
      if (this.#finishing) return false;
    }
    const id = first.kind === 'public-timing' ? first.fact : this.#id + ':step-' + (++this.#stepSerial);
    if (offers.length) await this.#runTriggerChain({offers, seat: turnSeat, fact: first.fact}, id, latest?.timing, chooser);
    return !this.#finishing && (latest ?? true);
  }
  #triggerStep(step) {
    return ['public-timing', 'trigger-batch', 'trigger-fact'].includes(step.kind);
  }
  async #collectTiming(step) {
    const {state, cards} = this.#host, {taskId, turn, phase, fact, seat, members} = step;
    const clock = state.duel();
    requireRule(!state.settlingChain && !this.#host.decisions.pending && taskId === this.#id
      && clock.turn === turn && clock.phase === phase, '公共时点归属失效');
    const counts = {};
    for (const member of members) {
      const recipient = member.target ?? member.seat;
      counts[recipient] = (counts[recipient] ?? 0) + 1;
    }
    const timing = frozen({kind: step.timing, seat, counts,
      ...(step.timing === 'after-damage' ? {actual: members.reduce((total, member) => total + member.actual, 0)} : {})});
    this.#host.emit('publicTimingOpened', {taskId, fact, timing});
    const id = fact + ':choose', candidate = cards.issueStep(seat, taskId, id, () => {});
    const offers = await collectPublicTriggers(this.#context({id, candidate}), step);
    this.#effectEntry = null;
    if (this.#finishing) return false;
    return {order: step.order, fact, timing, seat, offers, chooser: {id, candidate}};
  }
  async #runTriggerChain({offers, seat, fact, turnSeat = seat}, id, timing, chooser) {
    const {cards} = this.#host, chooserId = id + ':choose';
    chooser ??= {id: chooserId, candidate: cards.issueStep(seat, this.#id, chooserId, () => {})};
    await this.#resolveDerivedChain(async add => {
      await commitTriggerGroups(() => this.#context(chooser), offers, turnSeat, offer => {
        const candidate = offer.id === 'concert-threshold'
          ? cards.issueConcert(offer, () => !this.#finishing, true) : cards.issueTrigger(this.#id, id, offer.fromFact ?? fact, offer);
        if (candidate) return add(candidate);
      });
      this.#effectEntry = null;
    }, id, timing);
  }
  async #runDuelStep(index, step) {
    const {state, cards, claims} = this.#host;
    state.commit([{type: 'duelDequeue', taskId: this.#id, index}]);
    const id = this.#id + ':step-' + (++this.#stepSerial);
    if (step.kind === 'trigger-batch') {
      await this.#runTriggerChain(step, id);
      return !this.#finishing;
    }
    if (step.kind === 'toma-force' || step.kind === 'lily-use') {
      const initial = cards.issueF1(step, () => !this.#finishing);
      const used = initial && await this.#resolveDerivedChain(initial, id);
      if (!this.#finishing && !used && step.kind === 'toma-force'
        && state.view().cards.some(card => card.revealed && sameReceipt(card, step.receipt))) {
        state.commit([{type: 'move', taskId: this.#id, seat: step.seat, cardId: step.receipt.id,
          from: step.receipt.zone, to: 'graveyard', reason: 'card-effect'}]);
      }
      return !this.#finishing;
    }
    if (step.kind === 'mask-attack' || step.kind === 'concert-trigger') {
      const initial = step.kind === 'mask-attack' ? cards.issueMask(step) : cards.issueConcert(step, () => !this.#finishing);
      if (initial) await this.#resolveDerivedChain(initial, id);
      return !this.#finishing;
    }
    const chain = new Chain(id, state, cards);
    this.#responseChains.add(chain);
    const activation = new Activation(this.#host, chain), steps = step.kind === 'batch' ? step.steps : [step];
    for (const [index, item] of steps.entries()) {
      const entryId = id + ':C' + (index + 1);
      const candidate = normalizeActivation(cards.issueStep(item.seat, this.#id, entryId, ctx => runDeferred(ctx, item, state.localChain)), this.#host.players, cards);
      const result = await activation.submit(candidate, () => {}, () => !this.#finishing, () => {});
      if (this.#finishing) return false;
      requireRule(result.kind === 'selected', result.reason ?? '派生步骤发动失败');
    }
    if (!await chain.drive(entry => this.#invoke(entry, chain)) || this.#finishing) return false;
    this.#responseChains.delete(chain); claims.releaseWindow(id, 'resolved');
    return true;
  }
  async #resolveNegatives(entry) {
    const {state, cards, players, claims} = this.#host;
    const events = this.#negativeEvents.get(entry.id);
    this.#negativeEvents.delete(entry.id);
    for (const {id: modifierId, seat} of events) {
      if (this.#finishing) return false;
      const open = () => !this.#finishing && this.#effectEntry !== null;
      const scope = {kind: 'negative', targetSeat: seat, modifierId, open};
      const pool = state.view().cards.filter(c => c.seat === seat).flatMap(c => cards.responses(c.id, scope));
      if (!pool.length) continue;
      const guard = () => requireRule(open() && this.#effectEntry === entry, '负面响应窗口已终止');
      const options = pool.map(c => ({id: c.abilityId, sourceId: c.sourceId, definitionId: state.view().cards.find(card => card.id === c.sourceId).definitionId, sourceZone: 'hand',
        ...(c.free ? {free: true} : {})}));
      const answer = await this.#waitRule(entry, seat, 'negative-response', {modifierId, required: false, options}, guard);
      if (answer.kind === 'pass') continue;
      const id = this.#id + ':' + modifierId + ':negative';
      const chain = new Chain(id, state, cards), activation = new Activation(this.#host, chain);
      this.#responseChains.add(chain);
      const candidate = normalizeActivation(pool.find(c => c.abilityId === answer.candidateId), players, cards);
      const preparation = {id: id + ':prepare:' + candidate.id, candidate};
      const result = await activation.submit(candidate, () => this.#context(preparation, 'prepare'), open,
        () => {}, () => this.#target !== null);
      if (this.#finishing) return false;
      if (result.kind === 'failure') throw new Error(result.reason);
      if (result.kind === 'selected' && !await chain.drive(child => this.#invoke(child, chain))) return false;
      if (this.#finishing) return false;
      this.#responseChains.delete(chain); claims.releaseWindow(id, 'resolved');
      this.#effectEntry = entry;
    }
    return true;
  }
  async #askOrdinary(seat, candidates, timing, responseChainId) {
    const ordinary = this.#host.decisions.request(this.#id, this.#owner, seat, candidates);
    const task = new ActivationTask(), slot = {ordinary, task, pool: candidates, timing, responseChainId};
    this.#target = slot;
    const answer = await task.promise;
    if (this.#finishing) throw this.#interrupted(ordinary.id);
    requireRule(this.#target === slot, '派生连锁请求归属失效');
    this.#target = null;
    return answer;
  }
  async #resolveDerivedChain(initial, id, timing, freeSeat) {
    const {state, cards, players, claims} = this.#host;
    const chain = new Chain(id, state, cards), activation = this.#newActivation(chain);
    this.#responseChains.add(chain);
    const scope = {kind: 'window', counterChainId: id, open: () => !this.#finishing};
    const start = async candidate => {
      const entry = {id: id + ':prepare:' + candidate.id, candidate};
      const result = await activation.submit(candidate, () => this.#context(entry, 'prepare'), scope.open,
        () => { this.#effectEntry = null; }, () => this.#target !== null);
      if (result.kind === 'failure' && !this.#finishing) throw new Error(result.reason);
      return result.kind === 'selected';
    };
    const declined = new Set(), key = candidate => JSON.stringify([candidate.sourceId, !!candidate.free,
      cards.responseOption(candidate.id, [candidate])?.order ?? null]);
    let last = null;
    const add = async input => {
      if (this.#finishing) return;
      if (await start(normalizeActivation(input, players, cards))) last = input;
    };
    if (typeof initial === 'function') await initial(add);
    else for (const input of Array.isArray(initial) ? initial : [initial]) await add(input);
    if (this.#finishing) return false;
    // 只展示已经宣告的分支及链号，不提前选卡或披露候选。
    if (timing && last) {
      const boxes = state.entries(id).filter(e => e.trigger?.boxBranch)
        .map(e => ({order: e.order, branch: e.trigger.boxBranch}));
      const branches = state.entries(id).filter(e => e.trigger?.declaredBranch)
        .map(e => ({order: e.order, branch: e.trigger.declaredBranch}));
      if (boxes.length || branches.length) timing = frozen({...timing,
        ...(boxes.length ? {boxes} : {}), ...(branches.length ? {branches} : {})});
    }
    if ((last || freeSeat !== undefined) && state.duel().task?.kind !== 'openingResources') {
      let seat = last ? players.next(last.seat) : freeSeat, passes = 0;
      while (!this.#finishing && passes < players.all().length) {
        const view = state.view(), action = rioForceAction(view, seat, true);
        const offered = view.cards.filter(c => c.seat === seat).flatMap(source => cards.chainOffers(source.id, scope).map(o => o.candidate));
        if (action) offered.push(cards.issueSystem(seat, 'rioForce', action, scope));
        const kanon=councilAction('kanon',view,seat);
        if(kanon)offered.push(cards.issueSystem(seat,'kanon',kanon,scope));
        const grave = graveTopAction(view, seat);
        if (grave) offered.push(cards.issueSystem(seat, 'graveTop', grave, scope));
        const pool = offered.filter(candidate => !declined.has(key(candidate))).map(candidate => normalizeActivation(candidate, players, cards));
        const answer = pool.length ? await this.#askOrdinary(seat, pool, timing, id) : {kind: 'pass'};
        if (answer.kind === 'pass') {
          for (const candidate of pool) declined.add(key(candidate));
          passes = pool.length ? 0 : passes + 1; seat = players.next(seat);
        } else {
          const picked = pool.find(candidate => candidate.id === answer.candidateId);
          if (await start(picked)) { last = picked; declined.clear(); passes = 0; seat = players.next(seat); }
          else declined.add(key(picked));
        }
      }
    }
    if (this.#finishing || last && !await chain.drive(entry => this.#invoke(entry, chain))) return;
    this.#responseChains.delete(chain);
    claims.releaseWindow(id, 'resolved');
    return last !== null;
  }
  #effectFailure(error) {
    if (!this.#finishing) this.#finish('failed', error);
    else this.#host.emit(error?.code === 'effect-interrupted' ? 'effectInterrupted' : 'lateEffectFailed', {windowId: this.#id, error: failureMessage(error)});
  }
  #invoke(entry, chain) {
      if (this.#finishing) return false;
      const finish = async outcome => {
        const pending = this.#applyNow();
        if (pending) await pending;
        this.#effectEntry = null;
        if (this.#finishing) return false;
        requireRule(!this.#target, 'run-returned-with-pending-target');
        requireRule(this.#judgment?.parent !== entry && this.#judgment?.point?.entry !== entry, 'run-returned-with-pending-judgment');
        requireRule(!this.#host.state.duel()?.movements.some(m => m.entryId === entry.id && m.state === 'running'), 'run-returned-with-pending-movement');
        requireRule(this.#inlineParent !== entry, 'run-returned-with-pending-response');
        if (['cancel', 'invalid'].includes(outcome?.kind)) {
          this.#host.emit('effectStopped', {windowId: this.#id, entryId: entry.id, outcome: outcome.kind});
          this.#finish(outcome.kind === 'cancel' ? 'cancelled' : 'invalid'); return false;
        }
        requireRule(outcome?.kind === undefined || outcome.kind === 'ready', '未知的效果执行结果');
        chain.complete(entry);
        const following = this.#applyNow();
        if (following) await following;
        if (this.#finishing) return false;
        const queue = this.#host.state.duel()?.queue;
        const index = queue?.findIndex(step => step.kind === 'yu-blue' && step.afterEntry === entry.id) ?? -1;
        if (index < 0) return true;
        return this.#host.state.localChain ? this.#resumeBlue(entry, chain, index, queue[index]) : this.#runDuelStep(index, queue[index]);
      };
      let absent;
      if (this.#host.duel && !this.#host.cards.canRun(entry, this.#id, reason => { absent = reason; return false; })) {
        if (this.#finishing) return false;
        this.#host.emit(entry.outcome ? 'effectSkipped' : 'effectSourceAbsent', {windowId: entry.trigger ? chain.windowId : this.#id, entryId: entry.id,
          ...(entry.outcome ? {outcome: entry.outcome} : absent ? {outcome: absent} : {})});
        return finish();
      }
      if (this.#finishing) return false;
      const settle = outcome => !this.#finishing && this.#negativeEvents.has(entry.id)
        ? this.#resolveNegatives(entry).then(ready => ready && finish(outcome)) : finish(outcome);
      if (entry.response) return this.#armResponse(entry).then(settle);
      const result = entry.candidate.effect.run(this.#context(entry));
      return result && typeof result.then === 'function' ? Promise.resolve(result).then(settle) : settle(result);
  }
  async #armResponse(entry) {
    const {state} = this.#host, {response} = entry;
    const ctx = this.#context(entry);
    let value = null;
    if (response.definitionId === 'c000101') {
      const team = state.duel().sides.find(s => s.seat === response.seat).team;
      value = Number(await chooseOne(ctx, response.seat, '侦探放大镜:位移', lensDeltas(team)));
    } else if (response.definitionId === 'c000098') {
      value = await chooseOne(ctx, response.seat, '颠倒骰子:方向', [{id: 'forward', label: '前进'}, {id: 'backward', label: '后退'}]);
    }
    if (!this.#finishing) state.commit([{type: 'responseArm', taskId: this.#id, entryId: entry.id, value}]);
  }
  async #resumeBlue(entry, chain, index, step) {
    const {state, cards, players} = this.#host;
    state.commit([{type: 'duelDequeue', taskId: this.#id, index}]);
    const candidate = normalizeActivation(cards.issueStep(step.seat, this.#id, entry.id, ctx => runDeferred(ctx, step)), players, cards);
    await candidate.effect.run(this.#context({id: entry.id, candidate}));
    await this.#applyNow();
    if (this.#finishing) return false;
    requireRule(!this.#target, '蓝档续段返回时仍有未交付选择');
    this.#effectEntry = null;
    this.#host.emit('chainLinkPresentedReady', {windowId: chain.windowId, entryId: entry.id});
    return true;
  }
  #judgeAlive(slot) {
    requireRule(!this.#finishing && this.#judgment === slot, '判定机会已经终止');
  }
  #beginJudge(entry, input, guard, seat = entry.candidate.seat) {
    const spec = judgmentSpec(input, this.#host.duel), outer = this.#judgment, {state} = this.#host;
    guard();
    requireRule(!this.#target && (!outer || outer.stage === 'settling' && !outer.point && !this.#host.decisions.pending
      && (state.settlingChain === outer.chain.windowId || !state.localChain && !state.settlingChain && this.#responseChains.has(outer.chain))
      && outer.chain.current(entry.id)?.state === 'running'), '禁止并发判定');
    const rollId = this.#id + ':roll-' + (++this.#rollSerial), player = this.#host.players.at(seat);
    const slot = {rollId, parent: entry, outer, guard, task: new ActivationTask(), point: null, activating: false};
    slot.scope = Object.freeze({rollId, get counterChainId() { return slot.chain?.windowId; },
      open: () => !this.#finishing && this.#judgment === slot && slot.stage === 'collecting'});
    this.#judgment = slot;
    const promise = slot.task.promise.then(result => {
      if (this.#finishing || result.kind !== 'ready') throw this.#interrupted(null);
      this.#judgeAlive(slot); this.#effectEntry = entry; guard(); this.#judgment = outer; return result.value;
    });
    promise.catch(error => this.#host.emit('judgmentWaitStopped', {windowId: this.#id, error: failureMessage(error)}));
    const start = async () => {
      const {state} = this.#host, duel = state.duel();
      const modifier = duel?.modifiers.find(m => m.seat === seat && m.kind === 'diceReplacement');
      const eligible = duel?.sides.some(s => s.seat === seat && s.team[0] === 'c000008')
        && rioCanReplace(spec) && !replacementApplies(spec, modifier);
      const rio = eligible && (await this.#requireChoice(entry, {key: '里绪:替换骰组', seat,
        options: [{id: 'keep', label: '保留原骰组'}, {id: 'double', label: '改掷两枚六面骰'}]}, guard))[0] === 'double';
      this.#judgeAlive(slot); guard();
      state.commit([{type: 'rollStart', id: rollId, spec, ...(rio ? {rio: true} : {}), identity: {windowId: this.#id, entryId: entry.id,
        seat: player.seat, ownerId: player.ownerId, playerId: player.id, controllerId: player.controller.id, accountId: player.accountId}}]);
      guard(); return this.#openJudgmentResult(slot);
    };
    start().catch(error => this.#effectFailure(error));
    return promise;
  }
  async #openJudgmentResult(slot) {
    const {state, firstSeat} = this.#host;
    let roll = state.roll(slot.rollId);
    slot.stage = 'appeared';
    const {seat} = roll.identity;
    const budget = controlBudget(roll, state.view());
    if (budget) {
      const values = await this.#requireDiceValues(slot.parent, slot.guard, budget);
      this.#judgeAlive(slot); slot.guard();
      state.commit([{type: 'rollControl', rollId: roll.id, version: roll.revision, taskId: this.#id, values}]);
      roll = state.roll(slot.rollId);
    }
    if (state.duel()?.sides.some(s => s.seat === seat && s.team[0] === 'c000009')) {
      const options = roll.dice.map(die => ({id: die.dieId, label: die.point + ' → ' + opposingPoint(die)}));
      const ids = await this.#requireChoice(slot.parent, {key: '莉莉:选择取对立面的骰子', seat, options, min: 0, max: options.length}, slot.guard);
      this.#judgeAlive(slot); slot.guard();
      if (ids.length) state.commit([{type: 'rollOpposite', rollId: roll.id, version: roll.revision, taskId: this.#id, ids}]);
      roll = state.roll(slot.rollId);
    }
    if (state.duel()?.sides.some(s => s.seat === seat && s.team[0] === 'c000016')) {
      const total = roll.dice.reduce((sum, die) => sum + die.point, 0);
      const [choice] = await this.#requireChoice(slot.parent, {key: '伊织:投掷结果', seat,
        options: [{id: 'keep', label: '保留 ' + total}, {id: '2', label: '改为 2'}]}, slot.guard);
      this.#judgeAlive(slot); slot.guard();
      if (choice === '2') state.commit([{type: 'rollPickTotal', rollId: roll.id, version: roll.revision, taskId: this.#id}]);
    }
    this.#judgeAlive(slot); slot.guard();
    if (state.settlingChain) return this.#finishJudgment(slot);
    const chain = new Chain(judgmentChainId(roll), state, this.#host.cards);
    Object.assign(slot, {chain, activation: this.#newActivation(chain), stage: 'collecting',
      specs: new Map(), declined: new Set(), priority: firstSeat});
    this.#responseChains.add(chain); this.#collectJudgment();
  }
  #collectJudgment() {
    const slot = this.#judgment;
    if (!slot || this.#finishing) return frozen({kind: 'ready', windowId: this.#id});
    const pending = this.#host.decisions.pending;
    if (pending) return pending;
    if (slot.stage !== 'collecting' || slot.activating) return frozen({kind: 'waiting', windowId: this.#id});
    try {
      const offers = this.#host.state.roll(slot.rollId)?.spec.kind !== 'transport' ? this.#host.state.view().cards : [];
      for (const source of offers) if (!source.use) {
        const candidates = this.#host.duel ? this.#host.cards.chainOffers(source.id, slot.scope)
          : [this.#host.cards.response(source.id, slot.scope)].filter(Boolean).map(candidate => ({candidate, key: ''}));
        for (const {candidate: input, key: target} of candidates) {
          const key = JSON.stringify([source.id, source.seat, source.zone, !!input.free, target]);
          if (!slot.specs.has(key)) slot.specs.set(key, normalizeActivation(input, this.#host.players, this.#host.cards));
        }
      }
      let seat = slot.priority;
      for (let i = 0; i < this.#host.players.all().length; i++) {
        const pool = [...slot.specs.values()].filter(c => c.seat === seat && !slot.declined.has(c.id) && !slot.chain.has(c.id) && c.isLegal());
        this.#judgeAlive(slot);
        if (pool.length) {
          slot.priority = seat;
          return this.#host.decisions.requestRule({windowId: this.#id, owner: this.#owner, seat}, 'judgment-response',
            {rollId: slot.rollId, required: false, options: pool.map(c => ({id: c.id, sourceId: c.sourceId, abilityId: c.abilityId, ...(c.free ? {free: true} : {})}))}, () => this.#judgeAlive(slot));
        }
        seat = this.#host.players.next(seat);
      }
      slot.stage = 'settling';
      const attempt = this.#host.state.roll(slot.rollId).attempt;
      slot.chain.drive(entry => this.#invoke(entry, slot.chain)).then(async completed => {
        if (!completed || this.#finishing) return;
        try {
          // 完整完成的使用退出终态清理；历史链环保留在状态中，不再拥有来源收尾权。
          this.#responseChains.delete(slot.chain);
          this.#host.claims.releaseWindow(slot.chain.windowId, 'resolved');
          this.#judgeAlive(slot); this.#effectEntry = slot.parent; slot.guard();
          if (this.#host.state.roll(slot.rollId).attempt !== attempt) return this.#openJudgmentResult(slot).catch(error => this.#effectFailure(error));
          await this.#finishJudgment(slot);
        } catch (error) { this.#effectFailure(error); }
      }, error => this.#effectFailure(error));
      return frozen({kind: 'waiting', windowId: this.#id});
    } catch (error) { this.#effectFailure(error); return frozen({kind: 'failure', reason: failureMessage(error)}); }
  }
  async #finishJudgment(slot) {
    const {state} = this.#host, roll = state.roll(slot.rollId);
    const seat = roll.identity.seat, total = diceTotal(roll);
    const escape = state.duel()?.modifiers.find(m => m.seat === seat && m.kind === 'escapeNext');
    let adjustment;
    if (escape) {
      const [choice] = await this.#requireChoice(slot.parent, {key: '逃脱:最终合计', seat,
        options: [-1, 0, 1].map(delta => ({id: String(delta), label: (delta === 0 ? '保留 ' : '改为 ') + (total + delta)}))}, slot.guard);
      this.#judgeAlive(slot); slot.guard();
      adjustment = {id: escape.id, revision: roll.revision, delta: Number(choice), taskId: this.#id};
    }
    const events = state.commit([{type: 'rollFinish', rollId: slot.rollId, ...(adjustment ? {adjustment} : {})}]);
    const value = events.find(e => e.type === 'judged');
    slot.guard(); this.#judgeAlive(slot); slot.task.complete({kind: 'ready', value});
  }
  #chooseJudgment(requestId, input) {
    const slot = this.#judgment;
    if (!slot || this.#finishing) return frozen({kind: 'rejected', requestId, reason: 'stale-request'});
    try {
      const result = this.#host.decisions.answerRule(this.#id, requestId, input, () => this.#judgeAlive(slot));
      this.#judgeAlive(slot);
      if (result.kind !== 'accepted') return result;
      if (result.answer.kind === 'dice-values') {
        requireRule(slot.point?.requestId === requestId, '点数任务归属冲突');
        slot.point.task.complete({kind: 'values', value: result.answer.values}); return frozen({kind: 'accepted', requestId});
      }
      if (result.answer.kind === 'pass') {
        for (const c of result.request.options) slot.declined.add(c.id);
        slot.priority = this.#host.players.next(result.request.seat); this.#collectJudgment(); return frozen({kind: 'pass'});
      }
      const candidate = [...slot.specs.values()].find(c => c.id === result.answer.candidateId);
      return this.#startResponse(slot, candidate);
    } catch (error) {
      if (!this.#finishing) this.#finish('failed', error);
      return frozen({kind: 'rejected', requestId, reason: this.#stopReason});
    }
  }
  #startResponse(slot, candidate) {
    const task = new ActivationTask(); this.#activationTask = task; slot.activating = true;
    const entry = {id: slot.chain.windowId + ':prepare:' + candidate.id, candidate};
    const finish = result => {
      if (!task.complete(result)) return;
      if (this.#activationTask === task) this.#activationTask = null;
      if (this.#finishing) return;
      slot.activating = false; this.#effectEntry = slot.parent;
      if (result.kind === 'failure') { this.#finish('failed', new Error(result.reason)); return; }
      if (result.kind !== 'selected') slot.declined.add(candidate.id);
      else { slot.declined.clear(); slot.priority = this.#host.players.next(candidate.seat); }
      this.#collectJudgment();
    };
    const result = slot.activation.submit(candidate, () => this.#context(entry, 'prepare'),
      () => !this.#finishing && this.#judgment === slot, () => { this.#effectEntry = null; }, () => this.#host.duel && this.#target !== null);
    if (result && typeof result.then === 'function') Promise.resolve(result).then(finish, error => finish({kind: 'failure', reason: failureMessage(error)}));
    else finish(result);
    return task.promise;
  }
  #requireDiceValues(entry, guard, controlBudget) {
    const slot = this.#judgment; this.#judgeAlive(slot);
    requireRule(!slot.point && (controlBudget ? slot.stage === 'appeared' && slot.parent === entry
      : slot.stage === 'settling' && this.#host.cards.targetValid(entry)), '点数选择目标无效');
    const roll = this.#host.state.roll(slot.rollId), point = {entry, task: new ActivationTask(), requestId: null};
    slot.point = point;
    const promise = point.task.promise.then(result => {
      if (this.#finishing || result.kind !== 'values') throw this.#interrupted(point.requestId);
      guard(); this.#judgeAlive(slot); requireRule(slot.point === point, '点数任务已经失效'); slot.point = null; return result.value;
    });
    promise.catch(error => this.#host.emit('diceWaitStopped', {windowId: this.#id, error: failureMessage(error)}));
    try {
      guard();
      this.#host.decisions.requestRule({windowId: this.#id, owner: this.#owner, entryId: entry.id,
        seat: controlBudget ? roll.identity.seat : entry.candidate.seat}, 'dice-values',
        {rollId: roll.id, revision: roll.revision, dice: roll.dice, required: true,
          ...(controlBudget ? {key: '臂章:控骰', controlBudget} : {})},
        () => { guard(); this.#judgeAlive(slot); }, request => { point.requestId = request.id; });
    } catch (error) { this.#effectFailure(error); }
    return promise;
  }
  close(owner, reason = 'closed') {
    this.#owned(owner);
    requireRule(['closed', 'cancelled', 'failed', 'match-ended'].includes(reason), '关闭原因无效');
    return this.#finish(reason);
  }
  #finish(reason, error = null) {
    if (this.#finishing) return this.#completed;
    this.#finishing = true; this.#state = 'closing'; this.#stopReason = reason;
    this.#effectEntry = null; this.#inlineParent = null; this.#damageId = null;
    this.#negativeEvents.clear();
    if (this.#host.duel) this.#host.state.commit([{type: 'damageAbort', taskId: this.#id, interrupted: reason !== 'resolved'}]);
    let judgment = this.#judgment; this.#judgment = null;
    while (judgment) {
      this.#host.state.commit([{type: 'rollAbort', rollId: judgment.rollId}]);
      judgment.point?.task.complete({kind: 'interrupted'}); judgment.task.complete({kind: 'interrupted'});
      judgment = judgment.outer;
    }
    for (const chain of this.#responseChains) {
      if (reason !== 'resolved') chain.abort();
      this.#host.claims.releaseWindow(chain.windowId, reason);
    }
    this.#responseChains.clear();
    const pending = this.#activationTask ?? this.#readyTask; this.#activationTask = null;
    pending.complete({kind: reason === 'failed' ? 'failure' : reason === 'match-ended' ? 'match-ended' : 'cancel',
      reason: 'window-ended', terminalReason: reason});
    if (reason !== 'resolved') this.#chain.abort();
    this.#host.claims.releaseWindow(this.#id, reason);
    this.#host.decisions.invalidate(this.#id, reason);
    this.#target?.task.complete({kind: 'interrupted'}); this.#target = null;
    this.#host.emit('windowClosing', {windowId: this.#id, owner: this.#owner, reason});
    const complete = async () => {
      let terminal = {reason, error: error === null ? null : failureMessage(error)};
      try {
        const completion = this.#onClose?.(frozen({windowId: this.#id, ...terminal}));
        requireRule(completion !== this.#completed, '关闭回调不能等待自身关闭任务');
        await completion;
      } catch (failure) {
        terminal = {reason: 'failed', error: failureMessage(failure)};
        this.#host.emit('completionFailed', {windowId: this.#id, error: failureMessage(failure)});
      }
      this.#state = 'closed'; this.#terminal = frozen(terminal);
      this.#host.emit('windowClosed', {windowId: this.#id, owner: this.#owner, ...terminal});
      this.#host.release(this, this.#host.schedulerKey);
      this.#complete(this.#terminal);
    };
    complete();
    return this.#completed;
  }
  snapshot() {
    return frozen({id: this.#id, owner: this.#owner, state: this.#state, priority: this.#priority,
      terminal: this.#terminal, chain: this.#chain.snapshot(), candidates: this.#candidates.snapshot()});
  }
}
