import {handLimitExempt} from './profile-local-duel.js';
import {accept, cardAttributes, selectableHand, breakReceipt, canUseProcessingSlot, changeField, chooseField, chooseOne, chooseReceipt, chooseSacrifice, defer, explicitlyPublic, fieldOptions, fieldTargets, hasAttribute, publicCount, purgeTargets, resource, sameReceipt} from './effects.js';
import {countRole, amplify, liberator, lyrKinds, frostLow, frostOpening, hasSpecial, initiativeCost, leads, ordinaryYu, yuNaturalRhythm} from './cards-characters.js';
import {domainActive, mainRoll} from './board.js';
import {prepareLocation} from './tiles.js';
import {nextLevelCost, upgrade, yuPreparation} from './triggers.js';
import {activeModifiers, domainGain, modifierTotal, activePermanent} from './modifiers.js';
import {itemCards} from './cards-items.js';
import {dealDamage} from './combat.js';

const nextPhase = Object.freeze({prepare: 'main1', main1: 'roll', roll: 'main2', main2: 'end'});
export const phaseAfter = phase => nextPhase[phase];
export function sacrificeAllowance(duel, seat, cards) {
  const side = duel.sides.find(s => s.seat === seat);
  return 1 + Number(!!side.kaedeSacrifice) + Number(hasSpecial(side.team, 'c000007'))
    + duel.modifiers.filter(m => m.seat === seat && m.kind === 'sacrificeAllowance').length
    + Number(cards?.some(c => c.seat === seat && activePermanent(duel, c) && c.definitionId === 'c000090'));
}

async function purge(ctx) {
  const pool = purgeTargets(ctx.view(), ctx.seat, id => ctx.printed(id));
  const hand = pool.filter(c => c.zone === 'hand'), area = pool.filter(c => c.zone !== 'hand');
  if (!pool.length) return;
  const handIds = hand.length ? await ctx.requireChoice({key: '霞:整肃手牌', min: area.length ? 0 : 1, max: Math.min(2, hand.length),
    options: hand.map(c => ({id: c.id, definitionId: c.definitionId}))}) : [];
  const options = fieldOptions(area, ctx.seat);
  const selected = options.length ? await chooseOne(ctx, ctx.seat, '霞:整肃区域',
    [...(handIds.length ? [{id: 'skip', label: '不回洗区域牌'}] : []), ...options]) : 'skip';
  const field = area[options.findIndex(o => o.id === selected)];
  const cards = [...hand.filter(c => handIds.includes(c.id)), ...(field ? [field] : [])];
  ctx.duelCommit([{type: 'purgeCards', targets: cards.map(breakReceipt)}]);
}

const healLeisure = (ctx, seat, first) => activeModifiers(ctx.view(), seat, 'leisureHeal')
  .filter(m => (m.value.turn === ctx.view().duel.turn) === first).map(m => resource(seat, 'sync', m.value.amount));

export async function discardToLimit(ctx, seat) {
  const hand = ctx.view().cards.filter(card => card.seat === seat && card.zone === 'hand' && !handLimitExempt(card.definitionId));
  const excess = hand.length - 6;
  const discarded = excess > 0 ? await ctx.requireChoice({key: 'end-discard', min: excess, max: excess,
    options: hand.map(card => ({id: card.id, definitionId: card.definitionId}))}) : [];
  if (discarded.length) ctx.system(discarded.map(cardId => ({type: 'move', seat, cardId, from: 'hand', to: 'graveyard', reason: 'end-discard'})));
  return discarded.length > 0;
}

const advancePhase = (ctx, phase) => ({type: ctx.localTimings ? 'phaseAdvanceRequest' : phase === 'prepare' ? 'duelTurnEnd' : 'duelPhase', phase});

export async function endTurn(ctx, seat) {
  const {duel, rhythm: balances} = ctx.view();
  const healing = healLeisure(ctx, seat, true);
  if (healing.length) {
    const applied = activeModifiers(ctx.view(), seat, 'leisureHeal').filter(m => m.value.turn === duel.turn);
    ctx.duelCommit([...healing, ...applied.flatMap(m => [{type: 'modifierRemove', id: m.id},
      {type: 'modifierAdd', spec: {seat, kind: 'leisureHeal', value: {...m.value, turn: 0},
        duration: {kind: 'action', count: m.expires - duel.actions[seat]}}}])]);
  }
  for (const side of [...duel.sides].sort((a, b) => Number(b.seat === seat) - Number(a.seat === seat))) {
    if (!hasSpecial(side.team, 'c000017') || side.xhzPaymentTurn === duel.turn) continue;
    const cash = balances[side.seat].value;
    const paid = side.sync < side.syncMax && cash > 0 ? Number(await chooseOne(ctx, side.seat, 'xhz-end-payment',
      Array.from({length: cash + 1}, (_, n) => ({id: String(n),
        label: n ? '付 ' + n + ' 音韵，回复 ' + Math.min(side.syncMax - side.sync, n * 2) + ' 同步' : '不付款'})))) : 0;
    ctx.system([{type: 'xhzEndPayment', seat: side.seat, paid}]);
  }
  if (ctx.view().cards.some(card => card.exile?.kind === 'turn' && card.exile.until === duel.turn)) {
    ctx.system([{type: 'returnTurnExiles'}]);
    if (ctx.view().duel.queue.length) { defer(ctx, {kind: 'turn-end', seat}); return; }
  }
  await discardToLimit(ctx, seat);
  const current = ctx.view().duel, yuna = current.sides.some(s => leads(s, 'c000018') && s.graveOrderTurn !== current.turn);
  if (current.queue.some(step => ['halloween-leave', 'extra-roll', 'toma-leave'].includes(step.kind) || yuna && step.kind === 'sent'
    && step.reason !== 'use-finish')) defer(ctx, {kind: 'turn-end', seat});
  else ctx.system([advancePhase(ctx, 'prepare')]);
}

function e3Start(seat, ability, extra = {}) { return [{type: 'e3Start', seat, ability, ...extra}]; }

export function rioForceAction(view, seat, response = false) {
  const side = view.duel.sides.find(s => s.seat === seat);
  if (!leads(side, 'c000028') || side.rioForceRound === view.duel.round) return null;
  const eligible = current => {
    const side = current.duel.sides.find(s => s.seat === seat);
    return leads(side, 'c000028') && side.rioForceRound !== current.duel.round;
  };
  return {eligible, async prepare(ctx) {
    const [target] = await ctx.prepareChoice({key: '里绪万圣:强制献祭目标', options: ctx.view().duel.sides.map(s => ({id: s.seat}))});
    return {kind: 'ready', selection: {target}};
  }, costs: e3Start(seat, 'rioForce', {response}), async run(ctx) {
    const {target} = ctx.selection;
    if (!await chooseSacrifice(ctx, target, '里绪万圣:本人献祭', {area: true})) {
      await dealDamage(ctx, {seat, target, kind: 'fixed', base: 1, attribute: '热忱', definitionId: 'c000028'});
    }
  }};
}

const originDeck = (view, seat) => view.cards.filter(c => c.seat === seat && c.zone === 'deck' && !c.public && !c.use);
const opponent = (view, seat) => view.duel.sides.find(s => s.seat !== seat).seat;

async function originEffect(ctx, kind, seat) {
  const view = ctx.view();
  if (kind === 'lyrEvent') {
    const definitionId = view.duel.pools.event[0];
    if (!definitionId) return;
    const [choice] = await ctx.requireChoice({key: '本源:查看事件', inspected: [{definitionId}],
      options: [{id: 'skip', label: '保留在事件堆顶'}, {id: 'yes', label: '加入手卡'}]});
    if (choice === 'yes' && ctx.view().duel.pools.event[0] === definitionId)
      ctx.duelCommit([{type: 'publicTake', pool: 'event', seat, originEvent: true}]);
    return;
  }
  if (kind === 'lyrReturn') {
    const deck = originDeck(view, seat).sort((a, b) => a.id.localeCompare(b.id));
    if (!deck.length) return;
    const cardId = await chooseOne(ctx, seat, '本源:牌组送墓', deck.map(({id, definitionId}) => ({id, definitionId})));
    ctx.duelCommit([{type: 'lyrMill', cardId}]);
    await ctx.applyNow();
    const removed = ctx.view().cards.filter(c => c.zone === 'removed' && !c.public && !c.use && !c.exile?.hidden);
    if (!removed.length) return;
    const selected = await chooseOne(ctx, seat, '本源:归还牌顶', [{id: 'skip', label: '不归还'},
      ...removed.map(c => ({id: c.id, definitionId: c.definitionId, label: c.seat === seat ? '己方牌顶' : '对方牌顶'}))]);
    if (selected !== 'skip') ctx.duelCommit([{type: 'lyrRestore', cardId: selected}]);
    return;
  }
  const hand = selectableHand(view, opponent(view, seat)), inspected = [], options = [{id: 'skip', label: '不破坏'}];
  const threshold = view.zones[seat].hand.length;
  while (hand.length && inspected.length < 2) {
    const [card] = hand.splice(ctx.randomInt(hand.length), 1);
    const {id, definitionId} = card, cost = ctx.printed(definitionId)?.cost;
    inspected.push({definitionId, cost: cost ?? null});
    if (Number.isFinite(cost) && cost >= threshold) options.push({id, definitionId});
  }
  if (!inspected.length) return;
  ctx.record({kind: 'lyr-inspected', seat, count: inspected.length});
  const [choice] = await ctx.requireChoice({key: '本源:侦察手牌', options, inspected});
  if (choice !== 'skip') {
    const card = selectableHand(ctx.view(), opponent(view, seat)).find(c => c.id === choice);
    if (card) ctx.duelCommit([{type: 'breakHand', target: breakReceipt(card)}]);
  }
}

export function lyrAction(kind, view, seat) {
  const eligible = current => {
    const {duel} = current, side = duel.sides.find(s => s.seat === seat);
    if (side.lyrOrigin && leads(side, 'c000007') && side.lyrOptionTurn !== duel.turn && side.lyrRounds?.[kind] !== duel.round) {
      if (kind === 'lyrEvent') return duel.pools.event.length > 0;
      if (kind === 'lyrReturn') return originDeck(current, seat).length > 0;
      if (kind === 'lyrInspect') return selectableHand(current, opponent(current, seat)).length > 0;
    }
    if (!liberator(side)) return false;
    return kind === 'lyrExchange' ? duel.seat === seat && side.lyrExchangeTurn !== duel.turn
      && selectableHand(current, seat).length > 0
      : kind === 'lyrAwaken' && side.lyrAwakenTurn !== duel.turn && side.lyrTypes?.length >= 4;
  };
  if (!eligible(view)) return null;
  const common = {eligible, costs: e3Start(seat, kind)};
  if (view.duel.sides.find(s => s.seat === seat).lyrOrigin)
    return {...common, run: ctx => originEffect(ctx, kind, seat)};
  if (kind === 'lyrAwaken') return {...common, run(ctx) { ctx.duelCommit([{type: kind}]); }};
  return {...common, async prepare(ctx) {
    const [cardId] = await ctx.prepareChoice({key: '里尔亚斯:送墓后抽牌',
      options: [{id: 'skip', label: '放弃发动'}, ...selectableHand(ctx.view(), seat)
        .map(card => ({id: card.id, definitionId: card.definitionId}))]});
    return cardId === 'skip' ? {kind: 'cancel'} : {kind: 'ready', selection: {cardId}};
  }, recheck: (current, _ids, selection) => selectableHand(current, seat).some(c => c.id === selection?.cardId),
  async run(ctx) {
    const card = selectableHand(ctx.view(), seat).find(c => c.id === ctx.selection.cardId);
    if (!card) return;
    ctx.duelCommit([{type: kind, cardId: card.id, attributes: cardAttributes(ctx.printed(card.definitionId))}]);
    await ctx.applyNow();
    await ctx.drawOperations([{type: 'draw', seat, count: 1, cardEffect: true}], true);
  }};
}

export function graveTopAction(view, seat) {
  const eligible = current => {
    const side = current.duel.sides.find(s => s.seat === seat);
    return leads(side, 'c000018')
      && side.graveTopTurn !== current.duel.turn && current.zones[seat].graveyard.length > 0;
  };
  return eligible(view) ? {eligible, costs: e3Start(seat, 'graveTop'),
    async run(ctx) {
      if (!ctx.view().zones[seat].graveyard.length) return;
      const position = await chooseOne(ctx, seat, '往昔羽奈:放置位置',
        [{id:'top', label:'正面置于牌组顶'}, {id:'bottom', label:'正面置于牌组底'}]);
      ctx.duelCommit([{type: 'graveTop', position}]);
    }} : null;
}

function e3Action(kind, view, side, instanceId) {
  const {seat, team} = side, {turn, phase} = view.duel;
  if (kind === 'rioForce') return rioForceAction(view, seat);
  if (kind === 'graveTop') return graveTopAction(view, seat);
  if (kind === 'rioSwap' && leads(side, 'c000028') && phase === 'main1' && !side.rioSwapUsed) return {
    costs: e3Start(seat, kind), async run(ctx) {
      const [first, second] = await ctx.requireChoice({key: '里绪万圣:交换位置', min: 2, options: team.map(definitionId => ({id: definitionId, definitionId}))});
      ctx.duelCommit([{type: 'rioSwap', first, second}]);
    }
  };
  if (kind !== 'artisan' && kind !== 'supplier') return null;
  const card = view.cards.find(c => c.seat === seat && activePermanent(view.duel, c) && !c.use
    && (instanceId === undefined || c.id === instanceId)
    && (kind === 'supplier' ? c.definitionId === 'c000091' && c.stay.supplyTurn !== turn : c.definitionId === 'c000090' && !side.artisanUsed));
  if (!card) return null;
  return {instanceId: card.id,
    costs: e3Start(seat, kind, {cardId: card.id, stayId: card.stay.id}), async run(ctx) {
    if (kind === 'supplier') {
      ctx.duelCommit([resource(seat, 'inspiration', 3)]);
      await upgrade(ctx, seat);
      return;
    }
    const paid = await chooseSacrifice(ctx, seat, '巧匠:移出献祭', {removed: true, sourceId: card.id});
    if (!paid) return;
    const pool = ctx.view().cards.filter(c => c.seat === seat && c.zone === 'removed' && !c.use && c.id !== paid);
    const target = await chooseReceipt(ctx, seat, '巧匠:回收其他移出牌', pool, true);
    if (target) ctx.duelCommit([{type: 'move', seat, cardId: target.id, from: 'removed', to: 'hand', reason: 'card-effect'}]);
  }};
}

const hiddenHand = (view, seat) => view.cards.filter(c => c.zone === 'hand' && (!seat || c.seat === seat)
  && !c.use && !explicitlyPublic(view, c));
function huiReveal(view, side) {
  const {seat} = side, {turn, phase} = view.duel;
  if (phase !== 'main2' || !leads(side, 'c000004') || side.huiTurn === turn || !hiddenHand(view, seat).length) return null;
  return {
    async prepare(ctx) {
      const hand = hiddenHand(ctx.view(), seat);
      const [id] = await ctx.prepareChoice({key: '松山惠 SP · 选择一张手牌公开',
        options: [{id: 'skip', label: '放弃发动'}, ...hand.map(c => ({id: c.id, definitionId: c.definitionId}))]});
      if (id === 'skip') return {kind: 'cancel'};
      return {kind: 'ready', selection: {target: breakReceipt(hand.find(c => c.id === id))}};
    },
    recheck(current, _ids, {target}) {
      return current.duel.turn === turn && current.duel.phase === phase
        && current.cards.some(c => c.zone === 'hand' && sameReceipt(c, target));
    },
    costs: ({target}) => [{type: 'huiReveal', seat, target}],
    run(ctx) { ctx.duelCommit([{type: 'huiDiscount', seat, target: ctx.selection.target}]); }
  };
}
const hiddenCovers = view => [...view.cards.filter(c => c.zone === 'faceDown' && !c.revealed && !c.use),
  ...hiddenHand(view)];
function tomaDeclare(view, side) {
  const {seat} = side, {turn, phase} = view.duel;
  const pool = hiddenCovers(view);
  if (!leads(side, 'c000001') || side.tomaTurn === turn || !pool.length) return null;
  return {
    async prepare(ctx) {
      const [attribute] = await ctx.prepareChoice({key: '冬马:声明属性',
        options: ['无序', '热忱', '理智', '混沌', '神圣'].map(id => ({id}))});
      const cards = hiddenCovers(ctx.view());
      if (!cards.length) return false;
      const options = fieldOptions(cards, seat);
      const [id] = await ctx.prepareChoice({key: '冬马:暗置卡', options});
      return {kind: 'ready', selection: {attribute, target: breakReceipt(cards[options.findIndex(o => o.id === id)])}};
    },
    recheck(current, _ids, selection) {
      return current.duel.turn === turn && current.duel.phase === phase
        && hiddenCovers(current).some(c => sameReceipt(c, selection?.target));
    },
    costs: [{type: 'tomaStart', seat}],
    async run(ctx) {
      const {target, attribute} = ctx.selection;
      const revealed = ctx.duelCommit([{type: 'tomaReveal', target}]).find(e => e.type === 'tomaCoverRevealed' || e.type === 'handCardRevealed');
      if (!revealed) return;
      if (!hasAttribute(ctx.printed(revealed.definitionId), attribute)) {
        defer(ctx, {kind: 'toma-force', seat: target.seat, receipt: target, turn, phase});
        return;
      }
      const choice = await chooseOne(ctx, target.seat, '冬马:同色持有者选择',
        [{id: 'bottom', label: '放回牌组底'}, {id: 'damage', label: '留在原区，受到伤害'}]);
      if (choice === 'damage') {
        await dealDamage(ctx, {seat, target: target.seat, kind: 'fixed', base: 4, attribute: '无序', definitionId: 'c000001'});
      } else if (ctx.view().cards.some(c => sameReceipt(c, target))) {
        ctx.duelCommit([{type: 'move', seat: target.seat, cardId: target.id, from: target.zone, to: 'deck', reason: 'card-effect'}]);
      }
    }
  };
}

export const naturalRhythm = (side, first, live = side) => {
  const kaede = hasSpecial(live.team, 'c000025') ? 50 : 0;
  return Math.floor(5 * (100 + side.regeneration + amplify(live, kaede)) / 100) - Number(first)
    + 4 * Number(frostLow(live)) + amplify(live, frostOpening(live.team)) + amplify(live, yuNaturalRhythm(live));
};

export function turnAction(command, view, resourcesAtOpening = false) {
  const {seat, kind} = command, {phase, actions, firstSeat} = view.duel;
  const side = view.duel.sides.find(s => s.seat === seat), inMain = ['main1', 'main2'].includes(phase);
  if (lyrKinds.includes(kind)) return lyrAction(kind, view, seat);
  if (inMain && seat === view.duel.seat) {
    if (kind === 'huiReveal') return huiReveal(view, side);
    if (kind === 'tomaDeclare') return tomaDeclare(view, side);
    if (kind === 'lilyRecover' && leads(side, 'c000009') && side.lilyTurn !== view.duel.turn) {
      const [old, next] = view.zones[seat].graveyard;
      const card = view.cards.find(c => c.id === old);
      if (card && !card.use && !card.public) return {run(ctx) {
        if (!ctx.duelCommit([{type: 'lilyRecover', cardId: card.id, graveEntry: card.graveEntries}])
          .some(e => e.type === 'lilyRecovered')) return;
        const single = id => ctx.printed(ctx.view().cards.find(c => c.id === id)?.definitionId)?.category === '道具/单次';
        if (next && single(old) && !single(next)) defer(ctx, {kind: 'lily-use', seat, sourceId: old,
          receipt: breakReceipt(ctx.view().cards.find(c => c.id === old))});
      }};
    }
    if (kind === 'phoneBuy' && side.gold >= 500) {
      const phone = view.cards.find(card => card.id === command.instanceId && card.seat === seat
        && card.definitionId === 'c000084' && activePermanent(view.duel, card) && !card.use);
      if (phone) return {costs: [{type: 'phoneBuy', seat, cardId: phone.id, stayId: phone.stay.id}], run() {}};
    }
    const extra = e3Action(kind, view, side, command.instanceId);
    if (extra) return extra;
    if (kind === 'purge' && leads(side, 'c000014') && side.purgeTurn !== view.duel.turn
      && purgeTargets(view, seat, id => itemCards[id]?.card).length) return {costs: [{type: 'purgeStart', seat}], run: purge};
    if (kind === 'initiative' && leads(side, 'c000015')) {
      const paid = initiativeCost(side, view.duel.turn);
      if ((side.initiative ?? 0) < paid) return null;
      return {costs: [{type: 'initiativeSpend', seat, amount: paid}],
        run: ctx => { defer(ctx, {kind: 'extra-roll', seat, source: 'koharu:' + ctx.entryId}); }};
    }
  }
  if (kind === 'roll' && phase === 'roll') return {async run(ctx) {
    await mainRoll(ctx, seat);
    if (activeModifiers(ctx.view(), seat, 'yuGrey').length) defer(ctx, {kind: 'yu-grey', seat});
  }};
  if (kind === 'core' && inMain && side.core > 0 && side.level < 10) return {costs: [resource(seat, 'core', -1, true)], async run(ctx) {
    const current = ctx.view().duel.sides.find(s => s.seat === seat);
    ctx.duelCommit([resource(seat, 'inspiration', Math.max(0, nextLevelCost(current) - current.inspiration))]);
    await upgrade(ctx, seat);
  }};
  const hand = view.cards.filter(c => c.seat === seat && c.zone === 'hand' && !c.public);
  if (kind === 'edwardBreak' && inMain && view.duel.seat === seat && leads(side, 'c000012')
    && countRole(side.team, '破坏者') >= 3 && side.edwardAction !== view.duel.turn) {
    const targets = current => [...new Set(fieldTargets(current, id => itemCards[id]?.card, 'break').map(c => c.seat))];
    if (targets(view).length) return {
      async prepare(ctx) {
        const [target] = await ctx.prepareChoice({key: '露璐缇雅:破坏对象',
          options: [{id: 'skip'}, ...targets(ctx.view()).map(id => ({id}))]});
        return target === 'skip' ? {kind: 'cancel'} : {kind: 'ready', selection: {target}};
      },
      recheck: (current, _ids, selection) => targets(current).includes(selection?.target),
      costs: [{type: 'edwardStart', seat}],
      async run(ctx) {
        const {target} = ctx.selection;
        const card = await chooseField(ctx, seat, '露璐缇雅:区域牌', 'break', target);
        if (card && changeField(ctx, 'break', card)) {
          await ctx.applyNow();
          ctx.duelCommit([{type: 'rhythm', seat: target, delta: 4}]);
        }
      }
    };
  }
  if (kind === 'recoverPermanent' && inMain && view.duel.seat === seat && side.team[0] === 'c000019' && side.sync >= 4) {
    const targets = fieldTargets(view, null, 'recover', seat);
    if (targets.length) return {
      async prepare(ctx) {
        const options = fieldOptions(targets, seat);
        const [id] = await ctx.prepareChoice({key: '万圣琉璃:回收永续', options: [{id: 'skip'}, ...options]});
        return id === 'skip' ? {kind: 'cancel'} : {kind: 'ready',
          selection: {target: breakReceipt(targets[options.findIndex(option => option.id === id)])}};
      },
      recheck(current, _ids, {target}) {
        return current.duel.sides.find(s => s.seat === seat).sync >= 4 && fieldTargets(current, null, 'recover', seat)
          .some(card => card.id === target.id && card.stay.id === target.stayId);
      },
      costs: ({target}) => [{type: 'recoverPermanentCost', seat, mode: 'recover', target}],
      run: ctx => changeField(ctx, 'recover', ctx.selection.target)
    };
  }
  if (kind === 'setCard' && inMain && hand.some(c => c.id === command.instanceId && itemCards[c.definitionId]?.card.cover
    && canUseProcessingSlot(view.cards, c))) {
    return {costs: [{type: 'move', cardId: command.instanceId, seat, from: 'hand', to: 'faceDown', reason: 'set'}], run() {}};
  }
  if (kind === 'sacrifice' && inMain && side.sacrificed < sacrificeAllowance(view.duel, seat, view.cards) && hand.length) return {
    async prepare(ctx) {
      const [cardId] = await ctx.prepareChoice({key: '献祭:手牌', options: [{id: 'skip'}, ...hand.map(c => ({id: c.id, definitionId: c.definitionId}))]});
      return cardId === 'skip' ? {kind: 'cancel'} : {kind: 'ready', selection: {cardId}};
    },
    costs: selection => [{type: 'sacrifice', seat, cardId: selection.cardId}],
    run() {}
  };
  const firstDomainDraw = side.team.includes('c000011') && side.paidDrawTurn !== view.duel.turn;
  const drawDiscount = firstDomainDraw && domainActive(view, seat);
  const drawCost = drawDiscount ? 2 : 3;
  if (kind === 'draw' && ['main1', 'roll', 'main2', 'end'].includes(phase)
    && view.rhythm[seat].value >= drawCost && view.zones[seat].deck.length) {
    return {costs: [{type: 'rhythm', seat, delta: -drawCost, cost: true},
      ...(firstDomainDraw ? [{type: 'domainDraw', seat, discounted: drawDiscount}] : [])], run: ctx => ctx.draw()};
  }
  if (kind !== 'advance' || phase === 'roll') return null;
  if (phase === 'prepare') return {async run(ctx) {
    await prepareLocation(ctx, seat);
    const firstAction = actions[seat] === 1, alreadyPaid = firstAction && resourcesAtOpening;
    const current = ctx.view(), zone = current.zones[seat];
    const extra = current.cards.filter(card => card.seat === seat && activePermanent(current.duel, card) && card.definitionId === 'c000081').length;
    const tokens = current.cards.some(c => c.seat === seat && activePermanent(current.duel, c) && c.definitionId === 'c000093')
      ? Math.min(3, publicCount(current, seat)) : 0;
    const count = Math.min(zone.deck.length + (extra || tokens ? zone.graveyard.length : 0),
      (alreadyPaid ? 0 : firstAction && seat !== firstSeat ? 2 : 1) + extra + tokens);
    const now = current.duel.sides.find(s => s.seat === seat);
    const healing = healLeisure(ctx, seat, false);
    if (healing.length) ctx.duelCommit(healing);
    const rings = current.cards.filter(card => card.seat === seat && activePermanent(current.duel, card) && card.definitionId === 'c000085').length;
    const recovered = (alreadyPaid ? 0 : naturalRhythm(side, firstAction && seat === firstSeat, now))
      + domainGain(current, seat, Number(domainActive(current, seat))) + amplify(now, 2) * rings + modifierTotal(current, seat, 'sandRhythm');
    const operations = [...(!alreadyPaid || recovered ? [{type: 'rhythm', seat, delta: recovered, natural: true}] : []),
      ...(count ? [{type: 'draw', seat, count}] : []), ...(ordinaryYu(now) ? [] : [advancePhase(ctx, 'main1')])];
    if (operations.length) await ctx.drawOperations(operations, true);
    if (ordinaryYu(now)) {
      await yuPreparation(ctx, seat);
      ctx.system([advancePhase(ctx, 'main1')]);
    }
    if (side.airportAction === actions[seat]) defer(ctx, {kind: 'airport', seat});
  }};
  if (phase === 'end') return {run: ctx => endTurn(ctx, seat)};
  return {run: ctx => ctx.system([advancePhase(ctx, phaseAfter(phase))])};
}
