import {Players, requireRule, frozen} from './player.js';
import {Claims} from './claims.js';
import {DecisionPort} from './decisions.js';
import {exileTurnsLeft, explicitlyPublic, hiddenCard, Random, validateRecord} from './effects.js';
import {RuleWindow} from './window.js';
import {BattleState} from './state.js';
import {CardRuntime} from './card-runtime.js';
import {councilAction} from './cards-orders.js';
import {naturalRhythm, lyrAction, graveTopAction, rioForceAction, turnAction} from './turn.js';
import {lyrKinds} from './cards-characters.js';
import {effectiveAttack} from './combat.js';
import {createPresentation} from './presentation.js';
import {isActorSkill} from './chain-responses.js';

// 两个公开入口共用窗口调度。整局的回合与任务从BattleState读取。
export function createRuleHost(config, real, onRequest, observe, localChain = false) {
  const duel = config.duel, realOwner = config.owner, runtime = config.runtime;
  const players = new Players(config.players), history = [], windows = new Map(), queue = [];
  let turn = 1, active = null, ended = false, firstSeat = config.firstSeat, phase = config.phase ?? 'main1';
  players.at(firstSeat);
  const emit = (type, detail) => {
    if (type === 'decisionRequested') onRequest?.(detail);
    const turn = currentTurn();
    const length = history.push(frozen({...detail, seq: history.length + 1, turn, type}));
    observe?.(type, detail, turn, state);
    return length;
  };
  const state = new BattleState(config.initialState, players, config.seed, emit, real, duel && {...duel, firstSeat}, localChain);
  const openingId = config.duelId + ':opening';
  const frame = duel ? seat => {
    const clock = state.duel(); return {duelId: config.duelId, taskId: clock.task?.id ?? openingId, turn: clock.turn, round: clock.round, action: clock.actions[seat]};
  } : null;
  const claims = new Claims(state), decisions = new DecisionPort(emit, frame), random = new Random(config.seed, state);
  const currentTurn = () => duel ? state.duel().turn : turn;
  const isEnded = () => duel ? !['playing', 'opening'].includes(state.duel().status) : ended;
  const idle = () => !isEnded() && (!duel || state.duel().status === 'playing') && !active && !queue.length && !state.duel()?.task;
  const schedulerKey = Symbol('窗口调度者');
  function pump() {
    if (active || isEnded()) return;
    while (queue.length) {
      const next = queue.shift();
      if (next.state !== 'queued') continue;
      active = next; next._activate(schedulerKey); break;
    }
  }
  const host = {players, claims, decisions, random, state, schedulerKey, emit, duel: !!duel,
    judgmentResponse: !!duel || runtime === 'judgment-response-v1',
    get firstSeat() { return duel ? state.duel().seat : firstSeat; }, turn: currentTurn, active: () => active,
    record(value) { state.commit([{type: 'record', value}]); },
    release(window, key) {
      requireRule(key === schedulerKey, '调度释放归属冲突');
      if (duel) {
        requireRule(active === window, '当前整局任务归属冲突');
        state.commit([{type: 'duelTaskFinish', id: window.id, reason: window.snapshot().terminal.reason}]);
      }
      if (active === window) active = null;
      else { const index = queue.indexOf(window); if (index >= 0) queue.splice(index, 1); }
      pump();
    },
    end() {
      if (!isEnded()) {
        if (state.duel()?.status === 'opening') decisions.invalidate(openingId, 'match-ended');
        if (duel) state.commit([{type: 'duelStop', reason: 'match-ended'}]);
        else { ended = true; emit('matchEnded', {}); }
      }
      return Promise.all([...windows.values()].filter(window => window.state !== 'closed')
        .map(window => window.close(window.owner, 'match-ended')));
    }};
  if (duel?.randomOpening) state.commit([{type: 'duelSetup'}]);
  emit('matchCreated', {seed: config.seed, firstSeat: host.firstSeat, players: players.all()});
  if (real) {
    state.commit([{type: 'stabilize'}]);
    host.cards = new CardRuntime({state, players, owner: realOwner, phase: () => duel ? state.duel().phase : phase,
      firstSeat: () => host.firstSeat, idle, responses: host.judgmentResponse, duel: !!duel});
  }
  const open = (options, kind) => {
    requireRule(!isEnded(), '对局已经结束');
    if (duel) requireRule(idle(), '整局动作不能排队');
    const window = new RuleWindow(host, (duel ? config.duelId + ':' : '') + 'window-' + (windows.size + 1), options);
    if (duel) state.commit([{type: 'duelTaskStart', id: window.id, seat: options.initial.seat, abilityId: options.initial.abilityId, kind}]);
    windows.set(window.id, window); queue.push(window);
    emit('windowQueued', {windowId: window.id, owner: window.owner}); pump(); return window;
  };
  return {host, idle, open, openingId, trace: () => Object.freeze(history.slice()),
    phase: () => phase, setPhase(next) { phase = next; emit('phaseChanged', {phase}); },
    setTurn(seat) { players.at(seat); firstSeat = seat; turn++; emit('turnStarted', {firstSeat}); },
    snapshot: () => frozen({turn, firstSeat, ended, active: active?.id ?? null, ...(real ? {runtime, phase, handLimit: 6} : {}),
      queued: queue.map(window => window.id), players: players.all(), random: random.snapshot(),
      battle: state.view(), claims: claims.snapshot(), effects: state.records(), windows: [...windows.values()].map(window => window.snapshot())})};
}

const rollToken = clock => clock.kickRoll==='ready' ? clock.turn+':'+(clock.rollStage?.index??1)+':kick'
  : clock.rollStage ? clock.turn+':'+clock.rollStage.index : undefined;
const systemKinds = ['kanon','rena','advance', 'draw', 'roll', 'sacrifice', 'core', 'recoverPermanent', 'purge', 'initiative', ...lyrKinds, 'edwardBreak', 'graveTop', 'rioForce', 'rioSwap', 'artisan', 'supplier', 'huiReveal', 'tomaDeclare', 'lilyRecover'];
const ordinaryKinds = ['kanon','rena','useCard', ...lyrKinds, 'recoverPermanent', 'edwardBreak', 'graveTop', 'rioForce', 'rioSwap', 'artisan', 'supplier', 'huiReveal', 'tomaDeclare'];
const commandFields = Object.freeze({...Object.fromEntries(systemKinds.map(kind => [kind, ['seat', 'kind']])),
  artisan: ['seat', 'kind', 'instanceId'], supplier: ['seat', 'kind', 'instanceId'],
  useCard: ['seat', 'kind', 'instanceId', 'free'], setCard: ['seat', 'kind', 'instanceId'], phoneBuy: ['seat', 'kind', 'instanceId'],
  roll: ['seat', 'kind', 'rollStage'], surrender: ['seat', 'kind']});
let sessionSerial = 0n;

function commandData(input) {
  validateRecord(input);
  requireRule(input && !Array.isArray(input) && typeof input === 'object', '命令必须为纯数据记录');
  return input;
}

export function createBattleSession(profile, localChain = false, observeInput) {
  // 公开答复绑定本次开局。内核请求编号留给确定性事件与回放。
  const sessionPrefix = `session-${++sessionSerial}:`;
  const requestIds = new WeakMap(), seatSerials = new Map();
  const presentation = createPresentation(profile.players.map(player => player.seat));
  const kernel = createRuleHost(profile, true, request => {
    const serial = (seatSerials.get(request.seat) ?? 0) + 1;
    seatSerials.set(request.seat, serial);
    requestIds.set(request, `${sessionPrefix}${request.seat}:request-${serial}`);
  }, (type, detail, turn, state) => {
    if (type === 'decisionAnswered') observeInput?.(detail.seat);
    presentation.emit(type, detail, turn, state);
  }, localChain), {host} = kernel, {state, players, decisions} = host;
  const owner = profile.owner, liveRequestId = request => requestIds.get(request);
  if (!profile.duel.randomOpening) state.commit(players.all().map(({seat}) => ({type: 'draw', seat, count: 4})));
  const rejected = reason => frozen({kind: 'rejected', reason});
  const {openingId} = kernel;
  let finishOpening;
  const opening = new Promise(resolve => { finishOpening = resolve; });
  function completeOpening(reason) {
    finishOpening?.(frozen({kind: 'closed', reason}));
    finishOpening = null;
  }
  function openingGuard(seat) {
    const clock = state.duel();
    const choice = clock.opening?.[0];
    requireRule(clock.status === 'opening' && (choice?.seat ?? choice) === seat, '开局任务已经结束');
  }
  function publishOpening() {
    const choice = state.duel().opening?.[0];
    if (choice === undefined) {
      if (!profile.duel.randomOpening) { completeOpening('resolved'); return; }
      const {firstSeat, sides} = state.duel(), kind = 'openingResources';
      const gains = sides.map(side => ({type: 'rhythm', seat: side.seat, natural: true, delta: naturalRhythm(side, side.seat === firstSeat)}));
      const action = {run: ctx => ctx.drawOperations([...gains, {type: 'draw', seat: players.next(firstSeat), count: 2}], true)};
      const initial = host.cards.issueSystem(firstSeat, kind, action);
      const window = kernel.open({owner, initial}, kind);
      window.ready.then(() => drive(window));
      window.closed.then(({reason}) => completeOpening(reason));
      return;
    }
    if (typeof choice === 'object') {
      const {seat, ...detail} = choice;
      if (detail.key === 'lily-opening-draw') {
        const view = state.view(), bottom = view.cards.find(card => card.id === view.zones[seat].deck.at(-1));
        Object.assign(detail, {key: '莉莉:选顶或底', min: 1, max: 1,
          options: [{id: 'top', label: '抽牌顶'}, {id: 'bottom', label: '抽牌底', definitionId: bottom.definitionId}]});
      }
      decisions.requestRule({owner, windowId: openingId, seat}, 'effect-choice', {...detail, required: true}, () => openingGuard(seat));
      return;
    }
    const seat = choice, view = state.view(), options = view.zones[seat].deck.slice(0, 7).map(id =>
      ({id, definitionId: view.cards.find(card => card.id === id).definitionId}));
    decisions.requestRule({owner, windowId: openingId, seat}, 'effect-choice',
      {key: '雨清:开局七选五', min: 5, max: 5, required: true, options}, () => openingGuard(seat));
  }
  publishOpening();
  // 响应引用绑定本局当前询问及选项位置，宿主签发编号仅留在规则层。
  const optionId = (request, option, index) => option.sourceId ? liveRequestId(request) + ':option-' + (index + 1) : option.id;
  const projectRequest = request => {
    const {owner: _owner, entryId: _entryId, ...visible} = request;
    if (visible.options?.some(option => option.sourceId)) {
      const covered = state.view().cards.filter(card => card.seat === request.seat && (card.zone === 'faceDown'
        || card.zone === 'permanent' && card.definitionId === 'c000094'));
      visible.options = visible.options.map(({abilityId: _abilityId, ...option}, index) => {
        option.id = optionId(request, option, index);
        const source = covered.find(card => card.id === option.sourceId);
        if (option.sourceId === 'system:recoverPermanent') return {...option, definitionId: 'c000019', sourceZone: 'character'};
        if (option.sourceId === 'system:kanon') return {...option,definitionId:'c000169',sourceZone:'character'};
        if (option.sourceId === 'system:rioForce') return {...option, definitionId: 'c000028', sourceZone: 'character'};
        if (lyrKinds.some(kind => option.sourceId === 'system:' + kind)) return {...option, definitionId: 'c000007', sourceZone: 'character'};
        if (option.sourceId === 'system:graveTop') return {...option, definitionId: 'c000018', sourceZone: 'character'};
        const response = host.active()?.responseOption(request.options[index].id);
        const item = source ? {...option, definitionId: source.definitionId, sourceZone: source.zone} : option;
        return response ? {...item, response} : item;
      });
      if (visible.candidateIds) visible.candidateIds = visible.options.map(option => option.id);
    }
    return frozen({...visible, id: liveRequestId(request)});
  };
  const visibleRequest = seat => decisions.forSeat(seat) ? projectRequest(decisions.forSeat(seat)) : null;
  const cardInput = ({seat, instanceId, free}) => ({owner, seat, instanceId, ...(free === undefined ? {} : {free})});
  const scanned = new WeakMap();
  function drive(window) {
    if (window.state !== 'open') return;
    const {kind} = state.duel().task;
    if ((ordinaryKinds.includes(kind) || localChain && isActorSkill('system:' + kind)) && !decisions.pending) {
      if (!scanned.has(window)) scanned.set(window, new Set());
      const seen = scanned.get(window);
      const scope = {kind: 'window', counterChainId: window.id, open: () => host.active() === window && ['open', 'preparing'].includes(window.state)};
      for (const card of state.view().cards) for (const {candidate, key: target} of host.cards.chainOffers(card.id, scope)) {
        const key = JSON.stringify([card.id, card.seat, card.zone, !!candidate.free, target]);
        if (!seen.has(key)) { seen.add(key); window.offer(owner, candidate); }
      }
      for (const {seat} of players.all()) {
        for (const kind of lyrKinds) {
          if (kind === 'lyrExchange') continue;
          const action = turnAction({kind, seat}, state.view());
          if (action && !seen.has(kind + ':' + seat)) {
            seen.add(kind + ':' + seat);
            window.offer(owner, host.cards.issueSystem(seat, kind, action, scope));
          }
        }
        const kanon=councilAction('kanon',state.view(),seat);
        if(kanon&&!seen.has('kanon:'+seat)){
          seen.add('kanon:'+seat);window.offer(owner,host.cards.issueSystem(seat,'kanon',kanon,scope));
        }
        const grave = graveTopAction(state.view(), seat);
        if (grave && !seen.has('graveTop:' + seat)) {
          seen.add('graveTop:' + seat);
          window.offer(owner, host.cards.issueSystem(seat, 'graveTop', grave, scope));
        }
        const key = 'rioForce:' + seat, action = rioForceAction(state.view(), seat, true);
        if (action && !seen.has(key)) {
          seen.add(key);
          window.offer(owner, host.cards.issueSystem(seat, 'rioForce', action, scope));
        }
      }
    }
    if (window.collect(owner).kind === 'ready') window.resolve(owner);
  }
  function legalActions(seat) {
    players.at(seat);
    const view = state.view();
    if (!kernel.idle()) return frozen([]);
    const actions = (view.duel.seat === seat ? systemKinds : ['kanon',...lyrKinds]).flatMap(kind => {
      const action = turnAction({seat, kind}, view, profile.duel.randomOpening);
      if (!action) return [];
      if (kind === 'roll' && rollToken(view.duel)) return [{kind, rollStage: rollToken(view.duel)}];
      return [action.instanceId ? {kind, instanceId: action.instanceId} : {kind}];
    });
    for (const instanceId of [...view.zones[seat].hand, ...view.zones[seat].faceDown, ...view.zones[seat].graveyard, ...view.zones[seat].permanent]) {
      for (const free of [false, true]) if (host.cards.status(cardInput({seat, instanceId, free})).kind === 'legal') {
        actions.push({kind: 'useCard', instanceId, ...(free ? {free} : {})});
      }
      if (view.duel.seat === seat) for (const kind of ['setCard', 'phoneBuy']) {
        if (turnAction({seat, kind, instanceId}, view)) actions.push({kind, instanceId});
      }
    }
    return frozen(actions);
  }
  function cardBlocks(seat, actions = legalActions(seat)) {
    players.at(seat);
    const playable = new Set(actions.filter(action => action.kind === 'useCard').map(action => action.instanceId));
    const blocks = state.view().zones[seat].hand.filter(id => !playable.has(id))
      .map(instanceId => [instanceId, host.cards.handBlock(cardInput({seat, instanceId}))]);
    return frozen(Object.fromEntries(blocks));
  }
  return Object.freeze({
    legalActions, cardBlocks, opening, events: presentation.events, subscribe: presentation.subscribe,
    close() {
      const closed = host.end();
      completeOpening('match-ended');
      return closed;
    },
    dispatch(input) {
      const command = commandData(input), fields = commandFields[command.kind];
      if (!Array.isArray(fields) || !Object.keys(command).every(k => fields.includes(k))) return rejected('invalid-command');
      const view = state.view(), {seat, kind} = command;
      if (!players.all().some(player => player.seat === seat)) return rejected('unavailable-action');
      if (kind === 'roll' && command.rollStage !== rollToken(view.duel))
        return rejected('stale-frame');
      if (kind === 'surrender') {
        if (!['playing', 'opening'].includes(view.duel.status)) return rejected('unavailable-action');
        if (view.duel.status === 'opening') decisions.invalidate(openingId, 'match-ended');
        state.commit([{type: 'duelSurrender', seat}]);
        completeOpening('surrender');
        const done = host.end().then(() => frozen({kind: 'closed', reason: 'surrender'}));
        return Object.freeze({kind: 'started', taskId: sessionPrefix + 'surrender', done});
      }
      if (!kernel.idle() || kind !== 'useCard' && kind!=='kanon' && !lyrKinds.includes(kind) && seat !== view.duel.seat) return rejected('unavailable-action');
      let initial;
      if (kind === 'useCard') {
        const input = cardInput(command);
        if (typeof input.instanceId !== 'string' || !input.instanceId || host.cards.status(input).kind !== 'legal') return rejected('unavailable-card');
        initial = host.cards.create(input);
      } else {
        const action = turnAction(command, view, profile.duel.randomOpening);
        if (!action) return rejected('unavailable-action');
        initial = host.cards.issueSystem(seat, kind, action);
      }
      const window = kernel.open({owner, initial}, kind);
      window.ready.then(() => drive(window));
      return Object.freeze({kind: 'started', taskId: window.id, done: window.closed});
    },
    pendingDecision(seat) { players.at(seat); return visibleRequest(seat); },
    promptContext(seat) {
      players.at(seat);
      if (!decisions.forSeat(seat)) return null;
      if(decisions.forSeat(seat).pairSeat)return presentation.context(decisions.forSeat(seat));
      if(decisions.pending.purpose==='damage-response'){
        const targetSeat=state.damage(decisions.pending.damageId).spec.target;
        return frozen({...presentation.context(decisions.pending),targetSeat});
      }
      const preview = host.active()?.walkChoices(decisions.pending);
      if (preview && decisions.pending.purpose==='movement-response')
        return frozen({...presentation.context(decisions.pending),movementPreview:preview});
      if (preview) return frozen({walkPreview:preview});
      const timing = host.active()?.publicTimingPrompt;
      const context=presentation.context(decisions.pending);
      // 派生连锁的请求归父窗口管理，已宣告的效果须从正在响应的链顶读取。
      const chainId=host.active()?.responseChainId;
      if (chainId) {
        const top=presentation.declaration(state.entries(chainId).at(-1),state,seat);
        if (top.councilSkill || top.issuerSeat) return frozen({timing:'activation',...top});
      } else if (context?.issuerSeat || context?.councilSkill) return context;
      return timing ? frozen({timing: 'public-timing', summary: timing}) : context;
    },
    promptBarrier(seat) {
      players.at(seat);
      return decisions.forSeat(seat) ? presentation.barrier(decisions.forSeat(seat)) : null;
    },
    scenePanels(seat) { players.at(seat); return presentation.panels(state, seat); },
    async answer(input) {
      const answer = commandData(input), {requestId, ...payload} = answer, window = host.active(), request = decisions.forSeat(payload.seat) ?? decisions.pending;
      if (request?.windowId === openingId && state.duel().status === 'opening') {
        if (liveRequestId(request) !== requestId || request.seat !== payload.seat) return rejected('stale-or-foreign-request');
        const result = decisions.answerRule(openingId, request.id, payload, () => openingGuard(request.seat));
        if (result.kind !== 'accepted') return frozen({...result, requestId});
        state.commit([{type: 'openingSelect', seat: request.seat, choices: result.answer.choices}]);
        publishOpening();
        return frozen({kind: 'answered', requestId});
      }
      if (!window || !request || liveRequestId(request) !== requestId || request.windowId !== window.id || request.seat !== payload.seat) return rejected('stale-or-foreign-request');
      const clock = state.duel();
      if (request.duelId !== profile.duelId || request.taskId !== clock.task?.id || request.turn !== clock.turn) return rejected('stale-frame');
      if (!request.purpose && (!['pass', 'select'].includes(payload.kind) || !Object.keys(payload).every(k => ['seat', 'kind', 'candidateId'].includes(k)))) return rejected('invalid-answer');
      const internalId = id => request.options?.find((option, index) => optionId(request, option, index) === id)?.id;
      if (payload.kind === 'select') {
        payload.candidateId = internalId(payload.candidateId);
        if (payload.candidateId === undefined) return rejected('invalid-candidate');
      } else if (payload.kind === 'choose' && Array.isArray(payload.choices)) {
        payload.choices = payload.choices.map(internalId);
        if (payload.choices.includes(undefined)) return rejected('invalid-choices');
      }
      const projected = request.purpose ? projectRequest(request) : null;
      const result = await window.choose(owner, request.id, payload);
      if (host.active() === window) drive(window);
      if (result.request) return frozen({...result, request: projected, answer: {...result.answer,
        ...(result.answer.kind === 'choose' ? {choices: input.choices} : {}),
        ...('candidateId' in result.answer ? {candidateId: result.answer.kind === 'select' ? input.candidateId : null} : {})}});
      if (result.requestId !== undefined) return frozen({...result, requestId});
      return result;
    },
    ownDeck(seat) {
      players.at(seat);
      const {zones, cards} = state.view();
      const definitions = new Map(cards.map(card => [card.id, card.definitionId]));
      return frozen(zones[seat].deck.map(id => definitions.get(id)));
    },
    view(seat) {
      players.at(seat);
      const battle = state.view();
      const {duel: {sides, pools: _pools, queue: _queue, opening: _opening, useReceipts: _uses, tomaLeaves: _tomaLeaves,
        phaseAdvance: _phaseAdvance, yuReveal, kaedeReveal, sandcastle, ...clock},
        zones, rhythm, cards} = battle;
      const publicCard = card => card && {id: card.id, definitionId: card.definitionId};
      const shownFields = (record, keys) => Object.fromEntries(keys.filter(key => Object.hasOwn(record, key)).map(key => [key, record[key]]));
      if (state.localChain && clock.task) clock.task = shownFields(clock.task, ['id', 'kind', 'seat', 'turn', 'phase', 'interrupted']);
      const zoneCard = card => ({...shownFields(card, ['id', 'definitionId', 'seat', 'zone', 'public', 'borrowed', 'revealed']),
        ...(card.zone === 'inUse' && card.use?.copyDefinitionId ? {copyDefinitionId: card.use.copyDefinitionId} : {}),
        ...(card.seal ? {seal: {turn: card.seal.turn}} : {}),
        ...(card.stay ? {stay: shownFields(card.stay, ['moveTurn', 'steps', 'concertTurn', 'concertCount'])} : {})});
      const sand = sandcastle && {seat: sandcastle.seat, top: publicCard(cards.find(c => c.id === sandcastle.top)) ?? null,
        pairs: sandcastle.pairs.map(pair => [publicCard(pair.top), publicCard(pair.match)])};
      const reveal = clock.status !== 'match-ended' && publicCard(kaedeReveal);
      return frozen({clock: sand ? {...clock, sandcastle: sand} : clock,
        ...(reveal ? {revealedCard: reveal} : {}), decision: visibleRequest(seat), sides: Object.fromEntries(sides.map(side => {
        const z = zones[side.seat], hand = side.seat === seat ? cards.filter(c => c.seat === seat && c.zone === 'hand') : null;
        const revealView = {zones, duel: {...clock, yuReveal}};
        const revealed = cards.filter(c => c.seat === side.seat && c.zone === 'hand' && explicitlyPublic(revealView, c)).map(publicCard);
        const revealedCovers = cards.filter(c => c.seat === side.seat && c.zone === 'faceDown' && c.revealed).map(publicCard);
        const top = cards.find(card => card.id === z.deck[0] && card.faceUpTop);
        const bottom = cards.find(card => card.id === z.deck.at(-1) && card.faceUpTop);
        const faceDown = side.seat === seat && z.faceDown.length ? cards.filter(c => c.seat === seat && c.zone === 'faceDown') : null;
        return [side.seat, {...side, attack: effectiveAttack(battle, side.seat),
          rhythm: rhythm[side.seat], deckCount: z.deck.length, handCount: z.hand.length, faceDownCount: z.faceDown.length,
          ...(bottom ? {deckBottom: {id: bottom.id, definitionId: bottom.definitionId}} : {}),
          ...(top ? {deckTop: {id: top.id, definitionId: top.definitionId}} : {}),
          ...(hand ? {hand: hand.map(card => {
            const rhythmCost = host.cards.handRhythmCost(card, battle);
            return {...zoneCard(card), ...(rhythmCost ? {rhythmCost} : {})};
          })} : {}), ...(faceDown ? {faceDown: faceDown.map(zoneCard)} : {}),
          graveyard: z.graveyard.map(id => zoneCard(cards.find(c => c.id === id))),
          ...(revealed.length || yuReveal?.seat === side.seat ? {revealedHand: revealed} : {}),
          ...(revealedCovers.length ? {revealedCovers} : {}),
          inUse: cards.filter(c => c.seat === side.seat && c.zone === 'inUse').map(zoneCard),
          ...(z.permanent.length ? {permanent: cards.filter(c => c.seat === side.seat && c.zone === 'permanent').map(zoneCard)} : {}),
          removed: cards.filter(c => c.seat === side.seat && c.zone === 'removed').map((card, i) => {
            if (!card.exile) return zoneCard(card);
            const duration = card.exile.kind === 'turn' ? {untilTurn: card.exile.until} : {remainingActions: exileTurnsLeft(card, clock)};
            return {...(hiddenCard(card, seat) ? {id: 'removed-slot-' + (i + 1), hidden: true} : publicCard(card)),
              seat: card.seat, zone: 'removed', ...duration};
          }),
          publicGraveyard: cards.filter(c => c.seat === side.seat && c.zone === 'publicGraveyard').map(zoneCard)}];
      }))});
    },
    trace: kernel.trace
  });
}
