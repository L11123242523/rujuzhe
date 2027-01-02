import {requireRule, frozen} from './player.js';

export class Random {
  #store;
  constructor(seed, store) {
    requireRule(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff, '种子必须是32位无符号整数');
    this.#store = store;
  }
  int(bound, identity) {
    return this.#store.commit([{type: 'random', bound, identity}])[0].result;
  }
  snapshot() { return this.#store.random(); }
}

export const drawEligible = card => card?.use?.mode !== 'lily-use';

export function effectContext(entry, host, guard, phase = 'run') {
  const player = host.players.at(entry.candidate.seat);
  const identity = {windowId: host.windowId, entryId: entry.id, seat: player.seat,
    ownerId: player.ownerId, playerId: player.id, controllerId: player.controller.id, accountId: player.accountId};
  const writing = () => {
    guard(); requireRule(phase === 'run', '准备阶段只有只读能力');
    requireRule(!host.waiting(), '效果正在等待必选目标');
    host.cards?.running(entry);
  };
  const submit = operations => {
    writing(); requireRule(Array.isArray(operations) && operations.length > 0, '原语提交不能为空');
    requireRule(!host.cards, '真实卡不接受fake状态原语');
    validateRecord(operations);
    const commands = operations.map(op => {
      requireRule(op && ['resource', 'move'].includes(op.type), '效果只能使用受控原语');
      return op.type === 'resource' ? {type: 'resource', seat: player.seat, delta: op.delta}
        : {type: 'move', seat: player.seat, cardId: op.cardId, from: op.from, to: op.to};
    });
    host.state.commit(commands);
  };
  const lilyDraw = seat => host.state.duel()?.sides.some(s => s.seat === seat && s.team[0] === 'c000009');
  const drawOperations = (ops, system = false) => {
    const commit = operations => system ? context.system(operations) : context.duelCommit(operations);
    const isDraw = op => ['draw', 'penDraw', 'halloweenDraw'].includes(op.type) && lilyDraw(op.seat)
      && !host.state.duel().modifiers.some(m=>m.kind==='yuGrey') && !host.state.duel().sides.find(s=>s.seat===op.seat).yuSkipDraw;
    if (!ops.some(isDraw)) {
      const events = commit(ops), applying = host.applyNow?.();
      return applying ? applying.then(() => events) : events;
    }
    return (async () => {
      const events = [], batch = [];
      const flush = () => { if (batch.length) events.push(...commit(batch.splice(0))); };
      for (const op of ops) {
        if (!isDraw(op)) { batch.push(op); continue; }
        flush();
        const count = op.count ?? 1;
        const drawBatch = host.state.localChain ? host.nextDrawBatch() : null;
        for (let i = 0; i < count; i++) {
          writing();
          let view = host.state.view();
          const eligible = current => current.zones[op.seat].deck.filter(id => drawEligible(current.cards.find(card => card.id === id)));
          if (!eligible(view).length && view.zones[op.seat].graveyard.length) {
            context.duelCommit([{type: 'drawRefill', seat: op.seat}]);
            view = host.state.view();
          }
          const deck = eligible(view), top = deck[0], bottom = deck.at(-1);
          if (!top) break;
          const visible = view.cards.find(c => c.id === bottom);
          const [end] = await host.requireChoice({seat: op.seat, key: '莉莉:选顶或底',
            options: [{id: 'top', label: '从顶抽'}, {id: 'bottom', label: '从底抽', definitionId: visible.definitionId}]});
          events.push(...commit([{...op, count: 1, pick: {end, top, bottom}, ...(drawBatch ? {drawBatch} : {})}]));
        }
      }
      flush();
      await host.applyNow?.();
      return events;
    })();
  };
  const context = frozen({windowId: host.windowId, entryId: entry.id, seat: player.seat, selection: entry.selection ?? null,
    ownerId: player.ownerId, playerId: player.id, controller: player.controller, accountId: player.accountId,
    view() { guard(); return host.state.view(); }, submit,
    ...(host.duel ? {
      sourceId: entry.candidate.sourceId, responseSeat: host.cards.scopeTarget(entry), drawOperations, applyNow: host.applyNow, localTimings: host.state.localChain,
      applyCounter() { writing(); return host.state.commit([{...host.cards.applyCounter(entry), taskId: host.windowId}]); },
      // 处理中的选人不属于发动时指定对象。
      designatePlayers() { writing(); },
      revealContest(target) { writing(); return host.revealContest(target); },
      attackSource(seat, definitionId) { guard(); return host.cards.attackSource(entry, seat, definitionId); },
      damageOrigin(seat, sourceId) { guard(); return host.cards.damageOrigin(entry, seat, sourceId); },
      damageCardIdentity(seat, sourceId) { guard(); return host.cards.damageCardIdentity(entry, seat, sourceId); },
      damageCardCost(seat, definitionId) { guard(); return host.cards.damageCardCost(entry, seat, definitionId); },
      ignoreAttackRange: host.cards.ignoreAttackRange(entry),
      declarations() { guard(); return host.cards.declarations(entry); },
      maskOffers() { guard(); return host.cards.maskOffers(entry); },
      grantMaskAttack(id) { writing(); host.cards.maskOffers(entry, id); },
      printed(id) { guard(); return host.cards.printed(id); },
      canBindRoll() { guard(); requireRule(phase === 'prepare', '只能准备骰组替换'); return host.cards.canBindRoll(entry); },
      requiredFee(id, effectEntry = false) { guard(); return host.cards.requiredFee(id, player.seat, effectEntry); },
      extraPaymentLimit(maximum) {
        guard(); requireRule(phase === 'prepare', '只能在准备阶段报价');
        return host.cards.extraPaymentLimit(entry.candidate, maximum);
      },
      requireChoice(spec) { writing(); return host.requireChoice(spec); },
      prepareChoice(spec) {
        guard(); requireRule(phase === 'prepare' && !host.waiting(), '只能在准备阶段选择发动前对象');
        return host.requireChoice(spec);
      },
      rollFor(seat, spec) { writing(); return host.judge(spec, seat); },
      reroll() {
        writing();
        if (!host.cards.targetValid(entry)) { host.rollTargetLost(); return; }
        host.state.commit([{...host.cards.reroll(entry), taskId: host.windowId}]);
      },
      resolveDamage(damage) { writing(); validateRecord(damage); return host.resolveDamage(damage); },
      cancelDamage() {
        writing();
        const operation = host.cards.damageCancellation(entry);
        return host.state.commit([{...operation, taskId: host.windowId}]).some(event => event.type === 'damageCancelled');
      },
      reduceDamage() {
        writing();
        return host.commitNumbers([{...host.cards.damageReduction(entry), taskId: host.windowId}]);
      },
      planWalk(seat, distance) {
        writing();
        const id = host.nextWalkId();
        host.state.commit([{type: 'walkPlan', id, seat, distance, taskId: host.windowId, entryId: entry.id}]);
        return id;
      },
      walkPlan(id) {
        guard(); const plan = host.state.walk(id);
        requireRule(plan?.entryId === entry.id && plan.taskId === host.windowId, '移动意图归属冲突');
        return plan;
      },
      interruptWalk(id, timing, modifiers, allowStop, steps) { writing(); return host.interruptWalk(id, timing, modifiers, allowStop, steps); },
      walkQuantity() { writing(); return host.cards.walkQuantity(entry); },
      editWalk(delta, drink = false) {
        writing();
        const operation = host.cards.walkCancellation(entry);
        return host.state.commit([{...operation, type: 'walkEdit', taskId: host.windowId, delta, drink, seat: player.seat}]);
      },
      stopWalk() {
        writing();
        const operation = host.cards.walkCancellation(entry);
        return host.state.commit([{...operation, taskId: host.windowId}]).some(event => event.type === 'movementInterrupted');
      },
      checkpoint() { writing(); return host.checkpoint(); },
      breakAndExile(cardId) {
        writing();
        const target = host.state.view().cards.find(card => card.id === cardId);
        requireRule(processingCard(target), '破坏目标已离开处理区');
        return host.state.commit([{type: 'breakAndExile', target: breakReceipt(target), taskId: host.windowId, entryId: entry.id}]);
      },
      breakAlongWalk(movementId, card) {
        writing();
        return host.state.commit([{type: 'breakAlongWalk', movementId, actor: player.seat, target: breakReceipt(card),
          taskId: host.windowId, entryId: entry.id}]);
      },
      duelCommit(operations) {
        writing(); validateRecord(operations);
        requireRule(Array.isArray(operations) && operations.every(op => [
          'movementBegin', 'movementStep', 'movementFinish', 'movementHalt', 'walkDone',
          'modifierAdd', 'modifierRemove', 'duelResource', 'rhythm', 'duelEnqueue', 'publicTake',
          'move', 'sideSet', 'draw', 'recycleDeck', 'sacrifice', 'penDraw', 'crownUse', 'summerTurn',
          'fieldChange', 'echoBreak', 'echoRecover', 'ringBoost', 'swordUse', 'halloweenDraw', 'aoiClaim', 'dispel', 'shuffleGraveCard', 'yuReveal',
          'purgeCards', 'caseRecover', 'blueprintReady', 'flightStart', 'flightStep',
          'sandReveal', 'sandPair', 'sandFinish', 'watermelonRecover', 'kaedeDraw', 'temporaryExile', 'edwardBonus', 'showEncore', 'breakHand',
          'e3Start', 'lyrExchange', 'lyrAwaken', 'lyrMill', 'lyrRestore', 'kickGrant', 'researchExile', 'justiceSend', 'graveOrder', 'graveTop', 'rioSwap', 'contestReveal', 'contestSend', 'revealHand', 'tokenPay', 'supplierRecover', 'rioSacrificeClaim',
          'councilMark', 'issueOrder', 'orderTop', 'orderReveal', 'councilBottom', 'ruriClaim', 'drawRefill', 'tomaReveal', 'tomaClaim', 'tomaReset', 'huiDiscount', 'lilyRecover'
        ].includes(op.type)), '对局原语类型无效');
        const events = host.commitNumbers(operations.map(op => ({...op, actor: player.seat, taskId: host.windowId, entryId: entry.id})));
        host.negativeApplied(events);
        return events;
      },
      system(operations) {
        writing(); host.cards.system(entry); validateRecord(operations);
        requireRule(Array.isArray(operations) && operations.every(op =>
          ['draw', 'rhythm', 'move', 'duelPhase', 'duelTurnEnd', 'phaseAdvanceRequest', 'xhzEndPayment', 'returnTurnExiles'].includes(op.type)), '系统操作类型无效');
        return host.state.commit(operations.map(op => ({...op, taskId: host.windowId, ...(host.state.localChain ? {entryId: entry.id} : {})})));
      }
    } : {}),
    requireTarget(spec) { writing(); return host.requireTarget(spec); },
    changeResource(delta) { submit([{type: 'resource', delta}]); },
    moveCard(cardId, from, to) { submit([{type: 'move', cardId, from, to}]); },
    draw(count = 1) {
      writing(); requireRule(Number.isSafeInteger(count) && count > 0, '抽卡数量无效');
      if (host.cards) {
        if (host.duel && lilyDraw(player.seat)) {
          return drawOperations([{type: 'draw', seat: player.seat, count, cardEffect: host.cards.cardEffect(entry)}]);
        }
        host.state.commit([{type: 'draw', seat: player.seat, count, ...(host.duel ? {taskId: host.windowId,
          cardEffect: host.cards.cardEffect(entry), ...(host.state.localChain ? {entryId: entry.id} : {})} : {})}]); return host.applyNow?.();
      }
      const deck = host.state.view().zones[player.seat].deck;
      requireRule(deck.length >= count, '牌组数量不足');
      submit(deck.slice(0, count).map(cardId => ({type: 'move', cardId, from: 'deck', to: 'hand'})));
    },
    judge(spec) {
      writing(); requireRule(host.cards, '普通判定仅用于真实规则'); validateRecord(spec);
      if (host.judge) return host.judge(spec);
      requireRule(spec && Object.keys(spec).every(k => ['key', 'faces', 'successAtLeast'].includes(k))
        && typeof spec.key === 'string' && spec.key.length > 0 && Number.isInteger(spec.faces) && spec.faces > 0
        && Number.isInteger(spec.successAtLeast) && spec.successAtLeast > 0 && spec.successAtLeast <= spec.faces, '普通判定参数无效');
      writing();
      return host.state.commit([{type: 'judge', bound: spec.faces, minimum: spec.successAtLeast, key: spec.key, identity}])
        .find(event => event.type === 'judged');
    },
    rollTargetValid() {
      writing(); const valid = host.cards.targetValid(entry);
      if (!valid) host.rollTargetLost(); return valid;
    },
    requireDiceValues() { writing(); return host.requireDiceValues(); },
    modifyRollPoints(values) {
      writing(); if (!host.cards.targetValid(entry)) return false;
      const target = host.cards.target(entry);
      host.state.commit([{type: 'rollSet', rollId: target.rollId, version: target.version, values}]); return true;
    },
    recoverRhythm(amount) {
      writing(); requireRule(host.cards && Number.isSafeInteger(amount) && amount > 0, '真实音韵回复无效');
      host.state.commit([{type: 'rhythm', seat: player.seat, delta: amount}]);
    },
    randomInt(bound) { writing(); return host.random.int(bound, identity); },
    record(value) { writing(); validateRecord(value); host.record({...identity, value}); }});
  return context;
}

export async function chooseOne(ctx, seat, key, choices) {
  const options = choices.map(option => typeof option === 'string' ? {id: option} : option);
  return (await ctx.requireChoice({seat, key, options}))[0];
}

export const accept = async (ctx, seat, key) => ctx.confirmedChoice?.seat === seat && ctx.confirmedChoice.key === key
  || await chooseOne(ctx, seat, key, ['yes', 'no']) === 'yes';

export const resource = (seat, field, delta, cost = false) => ({type: 'duelResource', seat, field, delta, cost});
export const hasTag = (card, tag) => card?.tag === tag || !!card?.additionalTags?.includes(tag);
export const cardAttributes = card => card?.attribute
  ? [card.attribute, ...(card.alternateAttributes ?? [])] : [];
export const hasAttribute = (card, attribute) => cardAttributes(card).includes(attribute);
export const sameAttribute = (a, b) => cardAttributes(a).some(attribute => hasAttribute(b, attribute));
export const phoneCredits = (stay, turn) => stay.phoneTurn === turn ? stay.phoneCredits : 1;
export const rhythm = (seat, delta) => ({type: 'rhythm', seat, delta});
export const defer = (ctx, step) => ctx.duelCommit([{type: 'duelEnqueue', step}]);
export const sandMatches = (top, hand) => !!top && !!hand
  && (sameAttribute(top, hand) || top.cost === hand.cost);

export function drawUpTo(ctx, seat, limit) {
  const {deck, graveyard} = ctx.view().zones[seat];
  const count = Math.min(limit, deck.length + graveyard.length);
  if (count > 0) return ctx.drawOperations([{type: 'draw', seat, count, cardEffect: true}]);
}

export const processingCard = card => !!card && ['faceDown', 'permanent', 'inUse'].includes(card.zone);
export const samePermanentStay = (source, use) => source.zone === 'permanent' && !!source.stay && source.stay.id === use.stayId;
export const echoTargets = (view, sourceId) => view.cards.filter(card => card.id !== sourceId && processingCard(card));
export const canBreak = card => processingCard(card) || card?.zone === 'hand' && !card.use;

export const contestLocked = (duel, id) => duel?.contest?.stage === 'revealed' && duel.contest.cards.some(card => card.id === id);

export const selectableHand = (view, seat) => view.cards.filter(card => card.seat === seat && card.zone === 'hand'
  && !card.use && !contestLocked(view.duel, card.id));

export const ritualTargets = (view, seat, printed) => {
  const hand = selectableHand(view, seat).filter(card => !card.public);
  return hand.length ? hand : fieldTargets(view, printed, 'break', seat).filter(card => !card.public);
};

export async function chooseSacrifice(ctx, seat, key, {area = false, removed = false, sourceId} = {}) {
  const view = ctx.view();
  const cards = area ? ritualTargets(view, seat, id => ctx.printed(id)) : selectableHand(view, seat).filter(card => !card.public);
  if (!cards.length) return null;
  const target = await chooseReceipt(ctx, seat, key, cards, area && cards[0].zone !== 'hand');
  if (!target) return null;
  ctx.duelCommit([{type: 'sacrifice', seat, cardId: target.id, ritual: {area, removed, sourceId: sourceId ?? null, target}}]);
  await ctx.applyNow();
  return target.id;
}

export function explicitlyPublic(view, card) {
  const {yuReveal, turn, status} = view.duel;
  return card.zone === 'permanent' || card.zone === 'deck' && card.faceUpTop
      && [view.zones[card.seat].deck[0], view.zones[card.seat].deck.at(-1)].includes(card.id)
    || card.zone === 'faceDown' && card.revealed === true
    || card.zone === 'hand' && (card.revealed === true || contestLocked(view.duel, card.id)
      || status === 'playing' && yuReveal?.turn === turn && yuReveal?.seat === card.seat
        && yuReveal.cards.some(row => row.id === card.id && row.visit === (card.zoneVisit ?? 0)));
}

export const publicCount = (view, seat) => view.cards.filter(card => card.seat === seat && explicitlyPublic(view, card)).length;

export const sameReceipt = (card, receipt) => !!card && !!receipt
  && Object.entries(breakReceipt(card)).every(([key, value]) => receipt[key] === value);

export const breakReceipt = card => ({id: card.id, seat: card.seat, zone: card.zone, graveEntries: card.graveEntries,
  zoneVisit: card.zoneVisit ?? 0, setTurn: card.setTurn ?? null, stayId: card.stay?.id ?? null, useId: card.use?.useId ?? null});

export const counterField = card => !!card && (['permanent', 'inUse'].includes(card.zone)
  || card.zone === 'faceDown' && card.revealed === true);

export const fieldEligible = (card, printed, mode) => !!card && (mode === 'destroy' ? !card.use : mode === 'recover' ? card.zone === 'permanent' && !card.use : mode === 'halloween'
  ? ['permanent', 'faceDown'].includes(card.zone) && !card.use
  : mode === 'send' ? canBreak(card, printed)
  : ['permanent', 'faceDown'].includes(card.zone) || mode === 'break' && canBreak(card, printed) && card.zone === 'inUse');

export const fieldTargets = (view, printed, mode, seat) => view.cards.filter(card =>
  (seat === undefined || seat === card.seat) && fieldEligible(card, printed, mode));

export function canUseProcessingSlot(cards, source, setting = false) {
  // 手牌及牌组发动需要空格。翻开盖伏、场上能力与墓地 SP 不另占格。
  if (source.public || !setting && !['hand', 'deck'].includes(source.zone)) return true;
  let occupied = 0;
  for (const card of cards) {
    if (card.seat === source.seat && !card.public && ['permanent', 'faceDown', 'inUse'].includes(card.zone)) occupied++;
  }
  return occupied < 3;
}

export const previousCard = (view, seat, receipt = view.duel.useReceipts?.seats[seat]) => receipt
  && view.duel.useReceipts?.instances[receipt.cardId] === receipt.useId
  && view.cards.find(c => c.id === receipt.cardId && c.seat === seat && !c.public && !c.use
    && ['graveyard', 'removed', 'deck'].includes(c.zone));

export function purgeTargets(view, seat, printed) {
  return fieldTargets(view, printed, 'send', seat).filter(c => !c.public && (c.zone !== 'hand' || !c.use));
}

export const hiddenCard = (card, viewer) => card.seat !== viewer
  && (card.zone === 'hand' || card.zone === 'faceDown' && !card.revealed || card.zone === 'removed' && card.exile?.hidden);
export const exileTurnsLeft = (card, duel) => card.exile?.kind === 'action'
  ? card.exile.until - Math.max(1, duel.actions[card.seat]) : null;

export const fieldOptions = (cards, viewer) => cards.map((card, index) => ({id: 'slot-' + (index + 1),
  label: card.seat.toUpperCase() + ' 座 · ' + ({hand: '手牌', faceDown: '盖伏', permanent: '永续', inUse: '处理中', removed: '移出区', graveyard: '墓地'})[card.zone],
  ...(hiddenCard(card, viewer) ? {} : {definitionId: card.definitionId})}));

export const removedOptions = (cards, viewer) => cards.map((card, i) => ({id: hiddenCard(card, viewer) ? 'removed-slot-' + (i + 1) : card.id,
  ...(hiddenCard(card, viewer) ? {} : {definitionId: card.definitionId})}));

export async function chooseReceipt(ctx, seat, key, cards, optional = false) {
  if (!cards.length) return null;
  const options = fieldOptions(cards, seat);
  const id = await chooseOne(ctx, seat, key, optional ? [{id: 'skip', label: '放弃'}, ...options] : options);
  return id === 'skip' ? null : breakReceipt(cards[options.findIndex(option => option.id === id)]);
}

export async function choosePlayer(ctx, seat, key, options) {
  const player = await chooseOne(ctx, seat, key, options);
  if (ctx.view().duel.sides.some(s => s.seat === player)) await ctx.designatePlayers([player]);
  return player;
}

export const warrantTargets = (view, seat) => view.cards.filter(c => c.seat !== seat && c.zone === 'hand' && !c.public && !c.use);

export async function chooseField(ctx, seat, key, mode, owner) {
  const cards = fieldTargets(ctx.view(), id => ctx.printed(id), mode, owner);
  if (!cards.length) return null;
  const options = fieldOptions(cards, seat), id = await chooseOne(ctx, seat, key, options);
  return breakReceipt(cards[options.findIndex(option => option.id === id)]);
}

export const changeField = (ctx, mode, target, claim = null) => ctx.duelCommit([{type: 'fieldChange', mode, target, claim}])
  .some(event => ['cardMoved', 'cardDestroyed'].includes(event.type));

export const personalSearch = (view, seat, predicate, zones = ['deck', 'graveyard', 'removed']) => view.cards.filter(card => card.seat === seat
  && zones.includes(card.zone) && !card.public && !card.use && predicate(card.definitionId));
export const searchMove = operation => operation.from === 'deck' ? {...operation, search: true} : operation;

export async function searchToHand(ctx, key, predicate, study = false, {seat = ctx.seat, zones} = {}) {
  if (ctx.view().duel?.modifiers?.some(m=>m.kind==='yuGrey')) return false;
  const candidates = () => personalSearch(ctx.view(), seat, id => predicate(ctx.printed(id)), zones);
  const pool = candidates();
  if (!pool.length) return false;
  const id = await chooseOne(ctx, seat, key, pool.slice().sort((a, b) => a.zone.localeCompare(b.zone) || a.id.localeCompare(b.id))
    .map(card => ({id: card.id, definitionId: card.definitionId, zone: card.zone})));
  const card = candidates().find(card => card.id === id);
  if (!card) return false;
  ctx.duelCommit([searchMove({type: 'move', seat, cardId: id, from: card.zone, to: 'hand', reason: 'card-effect', ...(study ? {study: true} : {})})]);
  await ctx.applyNow();
  return true;
}

export async function paidGraveRecovery(ctx, {seat, cardId, graveEntry}, cost, key) {
  if (ctx.view().duel?.modifiers?.some(m=>m.kind==='yuGrey')) return false;
  const source = () => {
    const view = ctx.view();
    return view.rhythm[seat].value >= cost && view.cards.find(card => card.id === cardId && card.seat === seat
      && card.zone === 'graveyard' && !card.use && card.graveEntries === graveEntry);
  };
  if (source() && await accept(ctx, seat, key) && source()) ctx.duelCommit([{...rhythm(seat, -cost), cost: true},
    {type: 'move', seat, cardId, from: 'graveyard', to: 'hand', reason: 'self-recovery', cardEffect: true, graveEntry}]);
}

export function validateRecord(value, seen = new Set()) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') { requireRule(Number.isFinite(value), '效果记录不能含非有限数字'); return; }
  requireRule(typeof value === 'object' && !seen.has(value), '效果记录必须是无环纯数据');
  const prototype = Object.getPrototypeOf(value);
  requireRule(Array.isArray(value) || prototype === Object.prototype || prototype === null, '效果记录必须是纯数据');
  seen.add(value);
  for (const descriptor of Object.values(Object.getOwnPropertyDescriptors(value))) {
    requireRule('value' in descriptor, '效果记录必须是纯数据，不能含访问器');
    validateRecord(descriptor.value, seen);
  }
  seen.delete(value);
}
