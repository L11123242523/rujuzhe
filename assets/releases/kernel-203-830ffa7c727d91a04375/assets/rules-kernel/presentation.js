import {frozen, requireRule} from './player.js';
import {nextLevelCost} from './triggers.js';
import {projectBuffs} from './presentation-buffs.js';
import {activeModifiers} from './modifiers.js';

const panelFields = ['sync', 'syncMax', 'fascination', 'gold', 'shield', 'level', 'inspiration'];
const slotZones = ['permanent', 'faceDown', 'inUse'];
const publicZones = [...slotZones.filter(zone => zone !== 'faceDown'), 'graveyard', 'publicGraveyard'];
const pick = (data, keys) => Object.fromEntries(keys.filter(key => Object.hasOwn(data, key)).map(key => [key, data[key]]));

function panelProjection(state, viewer, view, provenance) {
  const {duel, rhythm} = view;
  return Object.fromEntries(duel.sides.map(side => {
    const seat = side.seat, own = seat === viewer;
    const slots = slotZones.flatMap(zone => view.zones[seat][zone].map(id => {
      const card = state.card(id);
      const used = own && zone === 'permanent' && [card.activeTurn, card.stay?.wolfTurn, card.stay?.usedTurn].includes(duel.turn);
      return zone === 'faceDown' && !own && !card.revealed ? {zone} :
        {...pick(card, ['id', 'definitionId', 'revealed']), zone, ...(used ? {used: true} : {}),
          ...(zone === 'inUse' && card.use?.copyDefinitionId ? {copyDefinitionId: card.use.copyDefinitionId} : {})};
    }));
    const buffs = projectBuffs(view, viewer, side, provenance);
    const closedTiles = activeModifiers(view, seat, 'tileClosed').map(modifier => modifier.value);
    return [seat, {...pick(side, panelFields), rhythm: rhythm[seat], levelCost: nextLevelCost(side), leader: side.team[0], ...(side.lyrOrigin ? {lyrOrigin: true} : {}), slots, buffs, closedTiles}];
  }));
}

// 白名单字段在事件发生时复制。各座的序号仅由该座收到的记录推进。
export function createPresentation(seats) {
  const rows = new Map(seats.map(seat => [seat, []]));
  const listeners = new Map(seats.map(seat => [seat, new Set()]));
  const contexts = new WeakMap();
  const barriers = new WeakMap();
  const chainRefs = new Map(seats.map(seat => [seat, {ids: new Map(), next: 0}]));
  const active = [], origins = new Map(), lastPanels = new Map();
  const modifierSources = new Map(), permanentActions = new Map(), shownRolls = new Map();
  const provenance = (viewer, id) => modifierSources.get(id)?.get(viewer);
  const links = new Set(['chainCommitted', 'effectStarted', 'effectCompleted', 'effectStopped',
    'effectSkipped', 'effectSourceAbsent', 'rollTargetLost', 'chainLinkPresentedReady']);
  const panelEvents = new Set(['duelTaskFinished', 'matchEnded', 'phaseChanged', 'turnStarted', 'teamSwapped', 'lyrAwakened', 'lyrExchanged', 'e3AbilityStarted',
    'modifierAdded', 'modifierRemoved', 'damageResolved', 'effectCompleted', 'cardSealed', 'cardUnsealed',
    'duelResourceChanged', 'movementFinished', 'roadblockUsed', 'diceReplacementConsumed', 'escapeAdjusted',
    'phoneCreditBought', 'ringBoostPaid', 'handCardRevealed', 'tomaCoverRevealed', 'contestRevealed',
    'yuHandRevealed', 'sacrificeCompleted', 'xhzEndPayment', 'melodyCounted', 'initiativeSpent', 'rioRollOffered']);
  const pointEvents = new Set(['rollPointsSet', 'rollControlled', 'lilyRollSelected', 'ioriRollSelected']);
  const signals = new Set(['decisionRequested', 'decisionAnswered', 'decisionInvalidated', 'duelTaskStarted', 'duelTaskFinished', 'matchEnded']);
  const fields = {
    kickGranted:['seat'], kickReady:['seat'],
    turnStarted: ['seat', 'round', 'phase'], phaseChanged: ['seat', 'phase', 'rollStage'],
    rollPhaseGranted: ['seat','source','nextTurn'],
    walkSummary: ['seat','steps','distance','kinds','cheer'],
    movementStep: ['seat', 'position', 'index'], rhythmChanged: ['seat', 'delta', 'value', 'cost'],
    duelFinished: ['kind', 'winners', 'reason'],
    damageResolved: ['seat', 'target', 'actual', 'blocked', 'hit', 'base', 'attack', 'defense', 'afterDefense', 'critical', 'amount', 'shieldOnly', 'shieldIgnored', 'immune'],
    handCardRevealed: ['seat', 'definitionId']
  };
  function notify(seat) {
    for (const listener of listeners.get(seat)) queueMicrotask(listener);
  }
  function source(entry, state, viewer) {
    const candidate = entry?.candidate;
    if (!candidate) return {};
    const councilSkill = ({'kanon-after':'SP','rena-leave':'SP','iroha-free':'SP','iroha-fee':'①','iroha-sync':'②'})[entry.trigger?.ability];
    if (entry.trigger) return {seat: candidate.seat, ...(councilSkill?{councilSkill}:{}), ...pick(entry.trigger, ['definitionId', 'sourceZone', 'boxBranch', 'declaredBranch'])};
    const permanent = permanentActions.get(candidate.abilityId);
    if (permanent) return {seat: candidate.seat, ...permanent};
    const card = state.card?.(candidate.sourceId);
    const visible = card && (card.zone==='destroyed' && card.use || card.seat === viewer || card.revealed || publicZones.includes(card.zone) || card.zone === 'removed' && !card.exile?.hidden);
    if (entry.copiedDefinitionId) return {seat: candidate.seat, definitionId: entry.copiedDefinitionId};
    const copyDefinitionId = entry.selection?.blueprint?.definitionId;
    if (copyDefinitionId) return {seat: candidate.seat, definitionId: 'c000106', copyDefinitionId};
    const definitionId = visible ? card.definitionId : entry.realLink && candidate.sourceId.startsWith('system:')
      ? state.duel?.()?.sides.find(side => side.seat === candidate.seat)?.team[0] : null;
    return {seat: candidate.seat,
      ...(definitionId==='c000175' && entry.selection?.target ? {issuerSeat:entry.selection.target} : {}),
      ...(candidate.sourceId.startsWith('system:lyr') ? {lyrSkill: candidate.sourceId.slice(7)} : {}), ...(definitionId ? {definitionId} : {})};
  }
  function rollData(roll) {
    const dice = roll.dice.map(({point, faces}) => ({point, faces}));
    return {dice, total: roll.resultTotal ?? dice.reduce((sum, die) => sum + die.point, 0)};
  }
  function prompt(detail, state) {
    const roll = detail.rollId && state.roll(detail.rollId);
    if (roll && ['judgment-response', 'dice-values'].includes(detail.purpose)) {
      const entry = state.entries(roll.identity.windowId).find(row => row.id === roll.identity.entryId);
      return {timing: 'judgment', ...source(entry, state, detail.seat), seat: roll.identity.seat, ...rollData(roll)};
    }
    const entries = state.entries(detail.windowId);
    if (!detail.purpose) return {timing: 'activation', ...source(entries.at(-1), state, detail.seat)};
    if (detail.purpose.endsWith('-response')) return {timing: detail.purpose, ...source(entries.find(row => row.state === 'running'), state, detail.seat)};
    return null;
  }
  function emit(type, detail, turn, state) {
    // 永续主动的费用提交已核验在场来源，入链和结算共用这份公开卡面。
    if (type === 'e3AbilityStarted' && ['artisan', 'supplier'].includes(detail.ability)) {
      const {abilityId} = state.duel().task;
      const {definitionId} = state.card(detail.cardId);
      permanentActions.set(abilityId, {definitionId, sourceZone: 'permanent'});
    }
    if (type === 'modifierAdded' && !detail.sourceId && active.length) {
      const item = active.at(-1), entry = state.entries(item.windowId).find(row => row.id === item.entryId);
      modifierSources.set(detail.id, new Map(seats.map(seat => [seat, source(entry, state, seat).definitionId])));
    }
    if (type === 'cardMoved' && (detail.to === 'inUse' || detail.to === 'removed'
      && ['grave-effect', 'damage-counter'].includes(detail.reason))) origins.set(detail.cardId, detail.from);
    if (type === 'decisionRequested') {
      contexts.set(detail, frozen(prompt(detail, state)));
      barriers.set(detail, rows.get(detail.seat).length);
    }
    if (type === 'effectRecord') detail = detail.value;
    let common;
    if(type==='orderReveal')common=pick(detail,['seat','cards','color','choices','branch']);
    if(type==='orderIssued')common=pick(detail,['seat','definitionId','to']);
    if(type==='cardDestroyed' && ['c000174','c000175','c000176','c000177'].includes(detail.definitionId))
      common=pick(detail,['seat','definitionId']);
    let entry, parent;
    if (links.has(type)) {
      entry = state.entries(detail.windowId).find(row => row.id === detail.entryId);
      parent = active.findLast(item => item.windowId !== detail.windowId);
      if (type === 'effectStarted' && entry) active.push({...detail, order: entry.order});
      if (type === 'effectCompleted') {
        const index = active.findLastIndex(item => item.entryId === detail.entryId && item.windowId === detail.windowId);
        if (index >= 0) active.splice(index, 1);
      }
    } else if (type === 'walkChanged' || type === 'movementInterrupted') {
      const card = state.card(detail.cardId);
      common = {seat: detail.seat ?? state.walk(detail.movementId)?.seat,
        ...pick(detail, ['before','distance','timing']),
        ...(card && (card.revealed || publicZones.includes(card.zone)) ? {definitionId: card.definitionId} : {})};
    } else if (type === 'roadblockUsed') {
      const move = state.duel().movements.find(m => m.id === detail.movementId);
      common = {seat: move?.seat, tile: detail.tile};
    } else if (type === 'movementFinished' && detail.mode === 'walk') {
      common = {seat: detail.seat, distance: detail.index, tile: detail.path.at(-1).id};
    } else if (type === 'movementAborted') {
      common = {seat: detail.seat};
    } else if (type === 'movementStep') {
      const move = state.duel()?.movements.find(item => item.id === detail.id);
      if (move?.mode === 'walk') common = {walk: true};
    } else if (type === 'duelResourceChanged' && panelFields.includes(detail.field)) {
      common = pick(detail, ['seat', 'field', 'value', 'delta', 'cost']);
      if (detail.field === 'level') common.levelCost = nextLevelCost({level: detail.value});
    } else if (type === 'rhythmCapChanged') {
      common = pick(detail, ['seat', 'cap', 'value']);
    } else if (type === 'modifierAdded' && state.localChain && detail.kind === 'useDiscount') {
      common = {seat: detail.seat, kind: 'useDiscount', value: detail.value};
    } else if (type === 'lyrAwakened') {
      common = pick(detail, ['seat', 'lyrAttack']);
    } else if (type === 'lyrExchanged') {
      common = pick(detail, ['seat', 'lyrTypes']);
    } else if (type === 'effectRecord' && detail.kind === 'lyr-inspected') {
      common = pick(detail, ['kind', 'seat', 'count']);
    } else if (type === 'searchRevealed') {
      common = pick(detail, ['seat', 'definitionId']);
    } else if (type === 'publicObtained' && detail.pool === 'gift') {
      common = pick(detail, ['seat', 'pool', 'definitionId']);
    } else if (type === 'publicTimingOpened') {
      common = pick(detail.timing, ['kind', 'seat', 'counts', 'actual', 'from', 'to', 'fromIndex', 'toIndex']);
    } else if (type === 'rollStarted' || type === 'rollRedone') {
      const value = rollData(detail);
      shownRolls.set(detail.id, JSON.stringify(value));
      common = {seat: detail.identity.seat, domain: detail.spec.kind, label: detail.spec.key, ...value};
    } else if (pointEvents.has(type) && detail.changed !== false) {
      const roll = state.roll(detail.rollId);
      if (roll) {
        const value = rollData(roll), signature = JSON.stringify(value);
        if (signature !== shownRolls.get(roll.id)) {
          shownRolls.set(roll.id, signature);
          type = 'rollPointsChanged';
          common = {seat: roll.identity.seat, domain: roll.spec.kind, label: roll.spec.key, ...value};
        }
      }
    } else if (type === 'judged') {
      shownRolls.delete(detail.rollId);
      const dice = detail.dice?.map(({point, faces}) => ({point, faces})) ?? [{point: detail.face, faces: detail.faces}];
      common = {seat: detail.seat, domain: detail.domain, label: detail.key, dice, total: detail.total ?? detail.face, success: detail.success};
    } else if (type === 'effectRecord' && detail.kind === 'landing') {
      common = {kind: detail.kind, seat: detail.seat, tileId: detail.tileId, effect: detail.effect};
    } else if (type === 'effectRecord' && detail.kind === 'damage-coin') {
      common = pick(detail, ['kind', 'seat', 'target', 'definitionId', 'face']);
    } else if (type === 'effectRecord' && detail.kind === 'coin') {
      common = {kind: 'game-coin', seat: detail.seat, guess: detail.guess, face: detail.face};
    } else if (type === 'effectRecord' && detail.kind === 'game-result') {
      common = {kind: detail.kind, seat: detail.seat, guess: detail.guess, face: detail.face, count: detail.count};
    }
    // 只传递数值。加成来源可能含暗牌实例，不能把计算中间对象发给对方。
    if (type === 'damageResolved') {
      const before = detail.reduction?.before ?? detail.amount;
      common = {before, reduction: before - detail.amount, ...(detail.attachedTo ? {attached: true} : {})};
    }
    if (type === 'cardMoved') {
      const card = state.card?.(detail.cardId);
      const visible = publicZones.includes(detail.to) || detail.to === 'removed' && card?.zone === 'removed' && !card.exile?.hidden;
      if (visible || publicZones.includes(detail.from)) {
        common = {...pick(detail, ['seat', 'from', 'to', 'toSeat']),
          ...(visible && card ? {definitionId: card.definitionId} : {}),
          ...(detail.from==='inUse' && detail.to==='deck' && detail.reason==='use-finish' && card?.definitionId==='c000067'
            ? {definitionId:'c000067',bottom:true} : {})};
      }
    }
    if (type === 'rollAborted') shownRolls.delete(detail.rollId);
    const zoneChanged = type === 'cardMoved' && [detail.from, detail.to].some(zone => slotZones.includes(zone) || publicZones.includes(zone));
    const snapshot = (panelEvents.has(type) || zoneChanged) && state.view?.();
    if (snapshot?.duel && modifierSources.size) {
      const live = new Set(snapshot.duel.modifiers.map(m => m.id));
      for (const id of modifierSources.keys()) if (!live.has(id)) modifierSources.delete(id);
    }
    for (const [seat, events] of rows) {
      let data = common;
      const {ids} = chainRefs.get(seat);
      if (type === 'realChainStarted' && ids.has(detail.windowId)) data = {chain: ids.get(detail.windowId)};
      if (entry) {
        if (!ids.has(detail.windowId)) ids.set(detail.windowId, ++chainRefs.get(seat).next);
        const card = state.card(entry.candidate.sourceId), origin = origins.get(card?.id);
        const seen = source(entry, state, seat);
        const realLink = entry.realLink ?? !!card;
        data = {order: entry.order, chain: ids.get(detail.windowId), subchain: detail.windowId !== state.duel?.()?.task?.id, ...seen, realLink,
          ...(detail.continuing ? {continuing: true} : {}),
          ...(parent && ids.has(parent.windowId) ? {parent: {chain: ids.get(parent.windowId), order: parent.order}} : {}),
          ...(detail.outcome ? {outcome: detail.outcome} : {}),
          ...(seen.definitionId && card ? {sourceZone: ['inUse', 'removed'].includes(card.zone) ? origin ?? card.zone : card.zone} : {}),
          ...(seen.definitionId && card?.zone === 'inUse' ? {slotId: card.id} : {})};
      }
      if (Object.hasOwn(fields, type)) data = {...pick(detail, fields[type]), ...data};
      if (type==='missedTiming' && detail.notice && detail.seat===seat)
        data=pick(detail,['seat','ability','retained','cause']);
      if (type==='effectRecord' && detail.kind==='kick-result') data=pick(detail,['kind','seat','target','base']);
      if (type === 'cardsDrawn') data = {seat: detail.seat, count: detail.cardIds.length,
        ...(seat === detail.seat ? {cardIds: detail.cardIds} : {})};
      if (type === 'effectRecord' && detail.kind === 'landing-offer' && detail.seat === seat) {
        data = {kind: detail.kind, activity: detail.activity, price: detail.price, balance: detail.balance, available: false};
      }
      if (type === 'publicObtained' && detail.originEvent)
        data = pick(detail, seat === detail.seat ? ['seat', 'pool', 'definitionId'] : ['seat', 'pool']);
      if (data) events.push(frozen({type, turn, ...data, cursor: events.length + 1}));
      let changed = false;
      if (snapshot) {
        const panels = Object.fromEntries(Object.entries(panelProjection(state, seat, snapshot, provenance)).map(([id, panel]) => [id, pick(panel, ['slots', 'buffs', 'leader', 'lyrOrigin', 'closedTiles'])]));
        const signature = JSON.stringify(panels);
        if (signature !== lastPanels.get(seat)) {
          lastPanels.set(seat, signature); changed = true;
          events.push(frozen({type: 'panelChanged', turn, panels, cursor: events.length + 1}));
        }
      }
      if (type === 'duelTaskFinished' && ids.size) {
        ids.clear(); changed = true;
        events.push(frozen({type: 'chainBoundary', turn, cursor: events.length + 1}));
      }
      if (data || changed || signals.has(type) && (detail.seat === undefined || detail.seat === seat || type.startsWith('duelTask'))) notify(seat);
    }
    if (type === 'cardMoved' && ['inUse', 'removed'].includes(detail.from) && detail.to !== 'inUse') origins.delete(detail.cardId);
    if (type === 'duelTaskFinished') {
      active.length = 0;
      permanentActions.delete(detail.abilityId);
    }
  }
  return Object.freeze({emit, declaration: (entry,state,seat) => source(entry,state,seat),
    context: request => contexts.get(request) ?? null, barrier: request => barriers.get(request),
    panels: (state, seat) => frozen(panelProjection(state, seat, state.view(), provenance)),
    events(seat, cursor = 0) {
      const events = rows.get(seat);
      requireRule(events && Number.isSafeInteger(cursor) && cursor >= 0 && cursor <= events.length, '座位事件游标无效');
      return Object.freeze({cursor: events.length, events: Object.freeze(events.slice(cursor))});
    },
    subscribe(seat, listener) {
      const local = listeners.get(seat);
      requireRule(local && typeof listener === 'function', '座位事件订阅无效');
      local.add(listener);
      return () => local.delete(listener);
    }
  });
}
