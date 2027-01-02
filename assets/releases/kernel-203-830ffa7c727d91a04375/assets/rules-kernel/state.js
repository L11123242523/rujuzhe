import {requireRule, textId, frozen} from './player.js';
import {controlBudget, judgmentSpec, diceValues, finalJudgment, judgmentChainId, opposingValues, replacementApplies, replacementSpec, rerollable, rioCanReplace, rioDiceSpec} from './judgments.js';
import {triggerEligible} from './triggers.js';
import {phaseAfter, plannedPhase, rollExit, sacrificeAllowance} from './turn.js';
import {handLimitExempt} from './profile-local-duel.js';
import {domainActive, flightContact, isCountedWalk, nextFlightTile, validPosition} from './board.js';
import {activePermanent, isNegativeModifier, makeModifier, modifierActive, rhythmRoom, sourceEffectActive} from './modifiers.js';
import {liberator, lyrKinds, characterDefinitions, crossedThresholds, frostImmune, initiativeCost, leads, countRole, openingBonus, openingChoices, hasSpecial, isRationalMoveItem, nextMelody, ordinaryYu, rioLuck} from './cards-characters.js';
import {carriedCards} from './cards-carried.js';
import {applyShield, isAdvantage, receivedDamageKey, sameDamageUse, victory} from './combat.js';
import {breakReceipt, processingCard, canBreak, canUseProcessingSlot, cardAttributes, contestLocked, counterField, drawEligible, fieldEligible, hasAttribute, hasTag, phoneCredits, previousCard, purgeTargets, ritualTargets, sameReceipt, sandMatches} from './effects.js';
import {orderCards} from './cards-orders.js';
import {itemCards} from './cards-items.js';
import {card as tuningFork} from './card-c000120.js';
import {card as remoteDice} from './card-c000118.js';
// 回声可将正在使用的牌交给另一座。原链的发动者直到收尾都不变。
const useSeat = card => card?.use?.originalSeat ?? card?.seat;
import {punchDamageSource, wholeDamage} from './chain-responses.js';

const printedItem = id => itemCards[id]?.card ?? [tuningFork, remoteDice].find(card => card.id === id);
const printedPersonal = id => carriedCards[id]?.card ?? orderCards[id]?.card ?? printedItem(id);

const zones = ['hand', 'deck', 'graveyard'];
const extraZones = ['removed', 'faceDown', 'permanent', 'publicGraveyard'];
const zoneKey = (seat, zone) => JSON.stringify([seat, zone]);
const reject = (ok, message, code = 'invalid-state') => {
  if (!ok) { const error = new Error(message); error.code = code; throw error; }
};

// 战斗数据唯一所有者。仅复制本次触及的集合与记录；全部验证后发布，无快照回滚。
export class BattleState {
  #data; #players; #emit; #real; #trackField; #trackUses; #hasF2; #localChain;
  constructor(input = {}, players, seed, emit, real = false, duel = null, localChain = false) {
    this.#localChain = localChain;
    this.#players = players; this.#emit = emit;
    this.#real = real;
    const resources = new Map(), locations = new Map(), cards = new Map(), rhythm = new Map();
    requireRule(input && Array.isArray(input.cards ?? []), '卡实例输入无效');
    this.#hasF2 = !!duel && !!input.cards?.some(c => ['c000128', 'c000136'].includes(c.definitionId));
    this.#trackUses = !!duel && input.cards?.some(c => c.definitionId === 'c000042');
    this.#trackField = !!duel && (this.#hasF2 || duel.sides?.some(s => ordinaryYu(s) || ['c000014', 'c000001', 'c000009'].includes(s.team[0]))
      || input.cards?.some(card => ['c000052', 'c000083', 'c000085', 'c000086', 'c000089', 'c000106'].includes(card.definitionId)));
    for (const player of players.all()) {
      const value = input.resources?.[player.seat] ?? 0;
      requireRule(Number.isSafeInteger(value) && value >= 0, '测试资源必须为非负安全整数');
      resources.set(player.seat, value);
      if (real) {
        const {value: amount = 0, cap = 12} = input.rhythm?.[player.seat] ?? {};
        requireRule(Number.isSafeInteger(amount) && Number.isSafeInteger(cap) && amount >= 0 && cap >= amount, '真实音韵或上限无效');
        rhythm.set(player.seat, frozen({value: amount, cap}));
      }
      for (const zone of real ? [...zones, 'inUse', ...(duel ? extraZones : [])] : zones) locations.set(zoneKey(player.seat, zone), Object.freeze([]));
    }
    for (const seat of Object.keys(input.resources ?? {})) players.at(seat);
    for (const seat of Object.keys(input.rhythm ?? {})) players.at(seat);
    for (const item of input.cards ?? []) {
      const id = textId(item.id, '卡实例ID'), player = players.at(item.seat);
      requireRule(!cards.has(id), '卡实例ID重复'); requireRule(zones.includes(item.zone), '卡实例区域无效');
      requireRule(item.ownerId === undefined || item.ownerId === player.ownerId, '卡实例归属冲突');
      const team = duel?.sides.find(s => s.seat === player.seat)?.team;
      const aoiOpening = team && item.zone === 'deck' && hasSpecial(team, 'c000006');
      cards.set(id, frozen({id, ownerId: player.ownerId, seat: player.seat, zone: item.zone, ...(duel ? {graveEntries: 0} : {}),
        ...(aoiOpening ? {aoiOpening: true} : {}),
        ...(real ? {definitionId: textId(item.definitionId, '定义ID')} : {})}));
      const key = zoneKey(player.seat, item.zone);
      locations.set(key, Object.freeze([...locations.get(key), id]));
    }
    this.#data = {resources, locations, cards, rhythm, judgements: Object.freeze([]), rolls: new Map(), claims: new Map(), held: new Map(), chains: new Map(),
      random: frozen({state: seed, consumed: 0}), records: Object.freeze([]), damage: [], walks: new Map(), costs: new Map(), activationReceipts: new Map(), staySerial: 0};
    if (localChain) this.#data.damageGroups = new Map();
    if (duel) {
      const {firstSeat, sides} = duel;
      players.at(firstSeat);
      this.#data.duel = frozen({status: duel.randomOpening ? 'setup' : 'playing', firstSeat, seat: firstSeat, phase: 'prepare', turn: 1, round: 1, task: null, result: null,
        actions: Object.fromEntries(players.all().map(p => [p.seat, p.seat === firstSeat ? 1 : 0])),
        ...(duel.fixedFirst?{fixedFirst:true}:{}),
        serial: 0, modifiers: [], movements: [], damages: [], queue: [], pools: {gift: [], omikuji: [], event: []},
        sides: sides.map(side => ({...side, inspiration: 0, level: 1, core: 0, shield: 0, attack: side.attack ?? 0, defense: 0,
          crit: 0, regeneration: 0, musicIndex: 0, giftMisses: 0, sacrificed: 0, ruriCount: 0, rideAction: null, airportAction: null, boardingTile: null}))});
    }
  }
  view() {
    return frozen({resources: Object.fromEntries(this.#data.resources), cards: [...this.#data.cards.values()],
      zones: Object.fromEntries(this.#players.all().map(p => [p.seat,
        Object.fromEntries((this.#real ? [...zones, 'inUse', ...(this.#data.duel ? extraZones : [])] : zones).map(z => [z, this.#data.locations.get(zoneKey(p.seat, z))]))])),
      ...(this.#real ? {rhythm: Object.fromEntries(this.#data.rhythm), judgements: this.#data.judgements} : {}),
      ...(this.#data.rolls.size ? {rolls: [...this.#data.rolls.values()]} : {}),
      ...(this.#data.duel ? {duel: this.#data.duel} : {})});
  }
  get hasF2() { return this.#hasF2; }
  get localChain() { return this.#localChain; }
  get settlingChain() { return this.#data.settlingChain; }
  costOffer(id) { return this.#data.costs.get(id); }
  duel() { return this.#data.duel; }
  roll(id) { return this.#data.rolls.get(id); }
  card(id) { return this.#data.cards.get(id); }
  damage(id) { const active = this.#data.damage.at(-1); return active?.id === id ? active : null; }
  walk(id) { return this.#data.walks.get(id); }
  claims() { return frozen([...this.#data.claims.values()]); }
  held(key) { return this.#data.held.has(key); }
  entries(windowId) { return this.#data.chains.get(windowId)?.entries ?? Object.freeze([]); }
  random() { return this.#data.random; }
  records() { return this.#data.records; }
  commit(operations) {
    requireRule(Array.isArray(operations) && operations.length > 0, '提交必须包含操作');
    const draft = {...this.#data}, copied = new Set(), events = [];
    const map = name => {
      if (!copied.has(name)) { draft[name] = new Map(draft[name]); copied.add(name); }
      return draft[name];
    };
    const event = (type, detail) => events.push([type, detail]);
    const updateResponse = (chain, entry, fields) => {
      map('chains').set(draft.settlingChain, Object.freeze({...chain, entries: Object.freeze(chain.entries.map(row =>
        row === entry ? Object.freeze({...entry, response: Object.freeze({...entry.response, ...fields})}) : row))}));
    };
    const spendResponse = (op, kind, seat) => {
      const chain = draft.chains.get(draft.settlingChain);
      const entry = chain?.entries.find(row => row.id === op.responseId), response = entry?.response;
      requireRule(entry?.state === 'resolved' && response?.armed && !response.spent && response.entryId === op.entryId
        && response.action.kind === kind && response.action.target === seat
        && chain.entries.some(row => row.id === op.entryId && row.state === 'running'), '前置响应作用归属失效');
      updateResponse(chain, entry, {spent: true});
      event('boundResponseApplied', {entryId: op.responseId, targetEntryId: op.entryId, definitionId: response.definitionId, seat});
      return response;
    };
    const cancelSegment = (segment, counter, attachments, entryId) => {
      if (segment.group && wholeDamage(counter)) {
        map('damageGroups').set(segment.group, {counter, attachments, taskId: segment.taskId});
      }
      draft.damage = [...draft.damage.slice(0, -1), frozen({...segment, counter, attachments})];
      event('damageCancelled', {damageId: segment.id, entryId, counter, attachments});
    };
    // 只保存本次发动可能占用的使用事实，付款资源及减免不在可撤销字段中。
    // 只保留本回合依赖使用先后的角色记录，按发动序登记，不随逆序收尾改序。
    const roleUses = seat => draft.roleUses?.[seat]?.turn === draft.duel.turn ? draft.roleUses[seat].items : [];
    const setRoleUses = (seat, items) => {
      draft.roleUses = {...draft.roleUses, [seat]: {turn: draft.duel.turn, items}};
    };
    const sameFee = (seat, useId) => {
      const items = roleUses(seat), index = items.findIndex(item => item.useId === useId);
      return index > 0 && items[index].fee != null && items[index - 1].fee === items[index].fee;
    };
    const useFacts = (card, duel) => {
      const side = duel.sides.find(s => s.seat === card.seat);
      const pick = (object, keys) => Object.fromEntries(keys.map(key => [key, object?.[key]]));
      const history = duel.useReceipts;
      return {card: pick(card, ['damageUses', 'cheerUses', 'redLayers', 'activeTurn']),
        stayId: card.stay?.id, stay: pick(card.stay, ['usedTurn', 'wolfTurn', 'phoneTurn', 'phoneCredits', 'concertUsed']),
        side: pick(side, ['ravensUsed','kickTurn','orderUsed']), last: history?.seats[card.seat], instance: history?.instances[card.id]};
    };
    const reverseFacts = (current, before, after) => {
      const result = {...current};
      for (const key of Object.keys(before)) {
        if (before[key] === after[key] || JSON.stringify(result[key]) !== JSON.stringify(after[key])) continue;
        if (before[key] === undefined) delete result[key];
        else result[key] = before[key];
      }
      return result;
    };
    const changeCap = (seat, delta, cardId) => {
      const current = draft.rhythm.get(seat), cap = current.cap + delta, value = Math.min(current.value, cap);
      map('rhythm').set(seat, frozen({cap, value}));
      event('rhythmCapChanged', {seat, cap, value, ...(cardId ? {cardId} : {})});
    };
    const ringCap = (card, seat, delta) => {
      if (draft.duel && card.definitionId === 'c000085') changeCap(seat, delta, card.id);
    };
    let operation;
    const moveBatches = new Map();
    const timingBatch = () => {
      draft.timingSerial = (draft.timingSerial ?? 0) + 1;
      return `${draft.duel.task.id}:timing-${draft.timingSerial}`;
    };
    const canRecordTiming = () => this.#localChain && draft.duel?.status === 'playing'
      && !!draft.duel.task && !draft.duel.task.interrupted;
    const recordTiming = (timing, member, batch, offers = []) => {
      if (!canRecordTiming()) return;
      const duel = draft.duel, queue = [...duel.queue];
      const index = queue.findIndex(step => step.kind === 'public-timing' && step.timing === timing && step.batch === batch);
      const prior = index < 0 ? null : queue[index];
      if (member || !prior) draft.timingOrder = (draft.timingOrder ?? 0) + 1;
      const step = frozen({kind: 'public-timing', timing, batch, taskId: duel.task.id, turn: duel.turn, phase: duel.phase,
        order: !member && prior ? prior.order : draft.timingOrder,
        fact: prior?.fact ?? timingBatch(), seat: duel.seat, members: [...(prior?.members ?? []), ...(member ? [member] : [])],
        offers: [...(prior?.offers ?? []), ...offers]});
      if (index < 0) queue.push(step); else queue[index] = step;
      draft.duel = frozen({...duel, queue});
      if (member) event('publicTimingRecorded', {fact: step.fact, timing, taskId: step.taskId, turnSeat: step.seat, phase: step.phase, member});
    };
    // 用卡身份在入链时确定。收尾时只合并本环的送墓事实，没有送墓也要保留使用后触发。
    const afterUse = (entryId, seat, summer, effective, movement = false) => {
      if (!canRecordTiming()) return;
      const duel = draft.duel, {team} = duel.sides.find(s => s.seat === seat), offers = [];
      const target = duel.sides.find(s => s.seat !== seat).seat;
      const add = (id, definitionId, key, mandatory = false) =>
        offers.push({id, definitionId, key, mandatory, seat, turn: duel.turn, target});
      if (summer?.carry && summer.attribute === '热忱' && seat === duel.seat && ['main1','main2'].includes(duel.phase))
        add('summer-use-damage', 'c000011', '琉璃水着:热忱携带');
      if (summer?.item && summer.attribute === '热忱') {
        add('summer-draw', 'c000011', '琉璃水着:热忱道具');
        // 收尾只登记使用时点，不得把同批移动和离区挤出最后时点。
        offers.at(-1).when = draft.roleMoment ?? 0;
      }
      if (summer?.origin) add('origin-attack','c000007','本源:携带卡加攻');
      if (effective?.attribute === '理智' && effective.category?.startsWith('道具/') && team[0] === 'c000022') add('yu-rhythm', 'c000022', '予:理智用卡回复');
      if (isRationalMoveItem(effective) && hasSpecial(team, 'c000022')) add('yu-coin', 'c000022', '予:移动道具硬币');
      if (team[0] === 'c000023' && (movement || isRationalMoveItem(effective))) add('yuna-move-damage', 'c000023', '羽奈:移动道具后');
      if (!offers.length) return;
      const queue = [...duel.queue];
      const i = queue.findIndex(s => s.kind === 'public-timing' && s.timing === 'after-grave' && s.batch === entryId);
      if (i >= 0) queue[i] = {...queue[i], offers: [...queue[i].offers, ...offers]};
      else queue.push({kind: 'trigger-fact', seat: duel.seat, fact: entryId + ':after-use', offers});
      draft.duel = frozen({...duel, queue});
    };
    // 仅对第二版的选发「时」冻结资格。一次提交中同一批移区共享序号，清理动作不占时点。
    let lastMove;
    const occurred = (key, cause='其他效果处理') => {
      if (!canRecordTiming()) return;
      if (!key || key !== lastMove) draft.roleMoment = (draft.roleMoment ?? 0) + 1;
      lastMove = key;
      draft.roleCause = cause;
      return draft.roleMoment;
    };
    const trigger = (id, seat, definitionId, key, more = {}) => {
      const duel = draft.duel;
      if (!canRecordTiming()) return;
      const fact = timingBatch();
      const offer = {id, seat, definitionId, key, mandatory: false, turn: duel.turn, ...more};
      draft.duel = frozen({...duel, queue: [...duel.queue, {kind: 'trigger-batch', fact, seat: duel.seat, offers: [offer]}]});
    };
    const councilAfter=()=>{
      if(!canRecordTiming())return [];
      const {sides,turn,task}=draft.duel,chain=(operation.entryId??task.id).replace(/:C\d+$/,''),out=[];
      for(const s of sides){
        const {seat}=s;
        if(hasSpecial(s.team,'c000169')&&s.kanonChain!==chain)
          out.push({id:'kanon-after',seat,turn,chain,definitionId:'c000169',key:'华音 SP · 回复1音韵',mandatory:false});
        if(s.mobilizeTurn!==turn&&s.sync<s.syncMax){
          for(const id of draft.locations.get(zoneKey(seat,'graveyard'))){
            const c=draft.cards.get(id);
            if(c?.definitionId==='c000172'&&c.zone==='graveyard'&&!c.use)
              out.push({id:'mobilize',seat,turn,definitionId:c.definitionId,origin:{id},graveEntry:c.graveEntries,
                key:'学生会长的动员 · 回复1同步回收',mandatory:false});
          }
        }
      }
      return out;
    };
    const noteLeave = (card, reason, timing, paidOther = false) => {
      const duel = draft.duel;
      if (duel?.status !== 'playing' || !duel.task
        || ['opening', 'draw', 'deck-refill', 'use-start', 'use-finish', 'permanent-enter'].includes(reason)
        || reason === 'use-cost' && !paidOther) return;
      if (reason === 'fixture') return;
      const halloween = duel.sides.filter(s => s.halloweenDrawTurn !== duel.turn && hasSpecial(s.team, 'c000019'));
      // 墓地效果的代价和另付的手牌不是使用该卡。冬马仍按原例外。
      const holders = ['grave-effect','damage-counter','use-cost'].includes(reason) ? [] : duel.sides.filter(s => leads(s, 'c000001'));
      if (this.#localChain) {
        const key = JSON.stringify([operation.entryId ?? duel.task.id, card.id]);
        const previous = duel.tomaLeaves ?? [];
        const toma = !duel.task.interrupted && !['set', 'fixture'].includes(reason) && !previous.includes(key) ? holders : [];
        const rena=duel.sides.filter(s=>s.renaTurn!==duel.turn&&hasSpecial(s.team,'c000170'));
        if (!toma.length && !halloween.length && !rena.length) return;
        const serial = (draft.leaveSerial ?? 0) + 1;
        draft.leaveSerial = serial;
        const fact = duel.task.id + ':leave-' + serial, {turn} = duel;
        const offers = [...toma.map(({seat}) => ({id: 'toma', definitionId: 'c000001', key: '冬马:非使用离区SP',
          seat, target: card.seat, serial, ...(timing ? {unit: card.id} : {})})), ...halloween.map(({seat}) => ({id: 'halloween', definitionId: 'c000019',
          key: '万圣琉璃:非使用离区抽牌', seat})), ...rena.map(({seat})=>({id:'rena-leave',definitionId:'c000170',key:'玲奈 SP · 回复3同步',seat}))].map(offer => ({...offer, turn, when: draft.roleMoment, mandatory: false}));
        const step = {kind: 'trigger-fact', seat: duel.seat, fact, offers};
        draft.duel = frozen({...duel, ...(toma.length ? {tomaLeaves: [...previous, key]} : {}),
          ...(timing ? {} : {queue: [...duel.queue, step]})});
        event('triggerFact', {fact, reason, cardId: card.id, from: card.zone, turn});
        return offers;
      }
      if (holders.length && !duel.task.interrupted && !['set', 'fixture'].includes(reason)) {
        const cause = operation.entryId ?? duel.task.id, key = JSON.stringify([cause, card.id]);
        const previous = duel.tomaLeaves ?? [];
        if (!previous.includes(key)) {
          const serial = draft.leaveSerial = (draft.leaveSerial ?? 0) + 1;
          const steps = holders.map(holder => ({kind: 'toma-leave', seat: holder.seat, target: card.seat, serial}));
          draft.duel = frozen({...duel, tomaLeaves: [...previous, key], queue: [...duel.queue, ...steps]});
        }
      }
      if (!halloween.length) return;
      const step = {kind: 'halloween-leave', seat: card.seat, cardId: card.id, from: card.zone, reason};
      draft.duel = frozen({...draft.duel, queue: [...draft.duel.queue, step]});
    };
    const random = (bound, identity) => {
      requireRule(Number.isInteger(bound) && bound > 0 && bound <= 0x100000000, '随机上界无效');
      const state = (draft.random.state + 0x6d2b79f5) >>> 0;
      let value = Math.imul(state ^ (state >>> 15), 1 | state);
      value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
      const result = Math.floor((((value ^ (value >>> 14)) >>> 0) / 0x100000000) * bound);
      draft.random = frozen({state, consumed: draft.random.consumed + 1});
      event('rng', {...identity, consumption: draft.random.consumed, bound, result}); return result;
    };
    const move = op => {
      const original = draft.cards.get(op.cardId);
      if (op.to==='hand' && draft.duel?.modifiers.some(m=>m.kind==='yuGrey')) {
        event('handEntryBlocked',{seat:op.seat}); return;
      }
      // 只有正常用卡进入处理区才保留复制身份，离区后的事件和墓地均按蓝图。
      const restore = original?.blueprint && !(op.from === 'hand' && op.to === 'inUse' && op.reason === 'use-start');
      const card = restore ? {...original, definitionId: 'c000106'} : original;
      if (restore) delete card.blueprint;
      const available = this.#real ? [...zones, 'inUse', ...(draft.duel ? extraZones : [])] : zones;
      reject(card && card.seat === op.seat && card.zone === op.from && available.includes(op.to) && op.from !== op.to,
        '卡实例区域或归属不符', op.cost ? 'insufficient-cost' : 'invalid-state');
      requireRule(!contestLocked(draft.duel, card.id), '对弈揭示牌仍由本环保留');
      const setting = draft.duel && op.to === 'faceDown' && op.reason === 'set';
      if (setting) requireRule(canUseProcessingSlot(draft.cards.values(), card, true), '效果处理区已满');
      const recipient = op.toSeat === undefined ? this.#players.at(card.seat) : this.#players.at(op.toSeat);
      if (op.search) requireRule(op.from === 'deck' && op.to === 'hand' && recipient.seat === card.seat && !card.public && !card.use, '检索入手凭据无效');
      const timing = canRecordTiming() && (['graveyard', 'publicGraveyard'].includes(op.to) ? 'after-grave'
        : op.to === 'removed' && !card.public ? 'after-exile' : op.drawBatch || op.search ? 'after-hand' : null);
      const timingOffers = [];
      if (!['opening','deck-refill','use-start','use-finish','permanent-enter','fixture'].includes(op.reason))
        occurred(op.roleBatch ?? JSON.stringify([operation.entryId,op.to,op.reason,op.drawBatch]), op.drawBatch||op.reason==='draw'?'抽牌':op.search?'检索':op.to==='graveyard'?'送墓':op.to==='removed'?'移出游戏':'卡牌移区');
      if (op.from==='hand' && orderCards[card.definitionId]) {
        reject(!(op.cost && op.reason==='role-cost' && op.to==='graveyard'),'发令卡不能支付送墓代价','insufficient-cost');
        destroy(card,op.reason??'effect');
        if(op.binding)map('cards').set(card.id,frozen({...card,zone:'destroyed',use:op.binding}));
        return;
      }
      if(op.reason==='order-place')requireRule(op.from==='deck'&&op.to==='permanent'&&printedItem(card.definitionId)?.category==='道具/永续'
        &&canUseProcessingSlot(draft.cards.values(),card),'发令放置永续卡失败');
      let sentFact;
      if (op.to === 'removed' && card.public) {
        destroy(card, 'public-exile');
        // 公共牌移出即销毁，保留链环凭据到收尾，不在任何可选区域。
        if (card.use) map('cards').set(card.id, frozen({...card, zone: 'destroyed'}));
        return;
      }
      const from = zoneKey(card.seat, op.from), to = zoneKey(recipient.seat, op.to);
      const source = draft.locations.get(from), target = draft.locations.get(to);
      reject(source.filter(id => id === card.id).length === 1 && !target.includes(card.id), '卡实例区域必须唯一');
      map('locations').set(from, Object.freeze(source.filter(id => id !== card.id)));
      if (op.faceUpTop) requireRule(draft.duel && ['removed', 'graveyard'].includes(op.from) && op.to === 'deck' && !card.public && !op.toSeat, '公开牌顶归属无效');
      map('locations').set(to, Object.freeze((op.faceUpTop || op.lyrRestore) && !op.bottom ? [card.id, ...target] : [...target, card.id]));
      const updated = {...card, zone: op.to};
      if (op.to === 'hand' && op.reason === 'use-finish' && card.use?.blueprintReady) {
        updated.definitionId = card.use.copyDefinitionId;
        updated.blueprint = true;
      }
      delete updated.revealed;
      // 自己将手牌盖下时延续该卡的下次使用标记，其他离区仍清除。
      const keepForUse = setting && op.from === 'hand' && recipient.seat === card.seat;
      if (!keepForUse) delete updated.huiDiscount;
      if (op.reason !== 'permanent-enter') delete updated.seal;
      if (op.from === 'removed') delete updated.exile;
      if (op.exile) updated.exile = op.exile;
      if (this.#trackField || draft.duel?.movements.some(m => m.encounters?.some(e => e.seat === card.seat) && m.taskId === draft.duel.task?.id)) {
        updated.zoneVisit = (card.zoneVisit ?? 0) + 1;
      }
      if (op.faceUpTop) updated.faceUpTop = true;
      else if (op.from === 'deck') delete updated.faceUpTop;
      const clock = draft.duel, effectEntry = clock?.task && clock.status === 'playing' && op.to === 'hand'
        && !op.cost && (op.cardEffect || ['effect', 'card-effect'].includes(op.reason));
      if(effectEntry || timing==='after-grave' && !op.cost && !['use-finish','activation-failed','use-cost','opening','fixture','role-cost'].includes(op.reason)
        && (op.cardEffect || ['effect','card-effect','destroy','drop'].includes(op.reason))) timingOffers.push(...councilAfter());
      const recovery = effectEntry && !timing && canRecordTiming();
      if (!keepForUse && ['hand', 'faceDown'].includes(op.from)) delete updated.effectHand;
      if (effectEntry) {
        const side = clock.sides.find(side => side.seat === recipient.seat);
        if (side.team.includes('c000024')) updated.effectHand = true;
        if (op.study) updated.studySeat = recipient.seat;
        if (side.team[0] === 'c000024') {
          const step = {kind: 'rain-enter', seat: recipient.seat, cardId: card.id};
          if (timing === 'after-hand' || recovery) timingOffers.push({id: 'rain-enter', definitionId: 'c000024', key: '雨清:卡效入手',
            seat: recipient.seat, turn: clock.turn, mandatory: false});
          else draft.duel = frozen({...clock, queue: [...clock.queue, step]});
        }
      }
      if (op.to === 'permanent') updated.stay = {id: ++draft.staySerial};
      else if (op.from === 'permanent') delete updated.stay;
      if (op.graveEntry !== undefined) requireRule(card.graveEntries === op.graveEntry, '入墓事实已经失效');
      if (op.reason === 'self-recovery') updated.returnToDeck = true;
      else if (!keepForUse && op.to !== 'inUse' && op.exile?.to !== 'inUse') delete updated.returnToDeck;
      if (recipient.seat !== card.seat) { updated.seat = recipient.seat; updated.ownerId = recipient.ownerId; }
      if (setting) updated.setTurn = draft.duel.turn;
      else if (op.returnSetTurn !== undefined) updated.setTurn = op.returnSetTurn;
      else if (op.from === 'faceDown') delete updated.setTurn;
      if (timing === 'after-exile') {
        // 此时区域索引已更新，实例表仍含离开的牌。按入墓次数锁定当时在墓地的每一张研习。
        for (const c of draft.cards.values()) {
          if (c.definitionId !== 'c000167' || c.zone !== 'graveyard' || c.id === card.id) continue;
          timingOffers.push({id: 'research-return', definitionId: c.definitionId, key: '研习：从墓地加入手卡',
            seat: c.seat, turn: draft.duel.turn, origin: {id: c.id}, graveEntry: c.graveEntries, mandatory: false});
        }
      }
      if (timing === 'after-exile' && card.definitionId === 'c000166') {
        timingOffers.push({id: 'justice-removed', definitionId: card.definitionId, key: '小小的正义伙伴:移出游戏抽2张',
          seat: card.seat, turn: draft.duel.turn, origin: {id: card.id}, mandatory: false});
      }
      if (draft.duel && op.to === 'graveyard') {
        updated.graveEntries = card.graveEntries + 1;
        const duel = draft.duel;
        if (card.definitionId === 'c000130') {
          const side = duel.sides.find(s => s.seat === card.seat), count = Math.min(7, (side.greedMarks ?? 0) + 1);
          draft.duel = frozen({...duel, sides: updateSide(duel, card.seat, {greedMarks: count})});
          if (count !== side.greedMarks) event('greedMarked', {seat: card.seat, cardId: card.id, count});
        }
        if (duel.task && duel.status === 'playing') {
          const pens = carriedCards[card.definitionId]?.card.kind ? [...draft.cards.values()]
            .filter(c => c.definitionId === 'c000079' && activePermanent(duel, c) && c.stay.penTurn !== duel.turn)
            .map(c => ({seat: c.seat, cardId: c.id, stayId: c.stay.id})) : [];
          const step = {kind: 'sent', seat: card.seat, cardId: card.id, definitionId: card.definitionId,
            graveEntry: updated.graveEntries, reason: op.reason ?? 'effect', ...(op.cardEffect ? {cardEffect: true} : {}),
            ...(op.reason === 'sacrifice' && duel.sides.some(s => leads(s, 'c000028')) ? {from: card.zone} : {}),
            ...(op.reason === 'use-finish' && card.use?.effectiveUse ? {effectiveUse: card.use.effectiveUse} : {}),
            ...(pens.length && !timing ? {pens} : {})};
          if (timing) for (const pen of pens) timingOffers.push({id: 'pen-sent', definitionId: 'c000079', key: '钢笔:入墓SP',
            ...pen, turn: duel.turn, mandatory: false, origin: {id: pen.cardId, stayId: pen.stayId}});
          if (timing) {
            sentFact = step;
            if (op.reason==='use-finish' && leads(duel.sides.find(s=>s.seat===card.seat),'c000026'))
              draft.duel = frozen({...draft.duel, queue:[...draft.duel.queue,{...step,kind:'direct-sena'}]});
            if (['c000061', 'c000057', 'c000110', 'c000114', 'c000067'].includes(card.definitionId))
              draft.duel = frozen({...draft.duel, queue: [...draft.duel.queue, {...step, kind: 'direct-sent'}]});
          }
          else draft.duel = frozen({...draft.duel, queue: [...draft.duel.queue, step]});
        }
      }
      const duel = draft.duel;
      if (effectEntry && card.definitionId === 'c000100') {
        const step = {kind: 'clover-enter', seat: recipient.seat, cardId: card.id, turnSeat: duel.seat};
        draft.duel = frozen({...duel, queue: [...duel.queue, step]});
      }
      if (op.binding) updated.use = frozen({...op.binding, ...(op.snapshotGrave ? {graveEntriesAtStart: card.graveEntries} : {})});
      else if (op.binding === null) delete updated.use;
      if (op.escalating) updated.damageUses = (card.damageUses ?? 0) + 1;
      map('cards').set(card.id, frozen(updated));
      event('cardMoved', {cardId: card.id, seat: card.seat, from: op.from, to: op.to,
        ...(recipient.seat !== card.seat ? {toSeat: recipient.seat} : {}),
        ...(op.reason === 'sacrifice' && op.cardEffect ? {cardEffect: true} : {}),
        ...(this.#real ? {reason: op.reason ?? 'effect'} : {})});
      if (op.to === 'graveyard' && !card.public && draft.duel?.task && draft.duel.status === 'playing'
        && !draft.duel.task.interrupted) {
        const duel = draft.duel, queue = [...duel.queue];
        for (const holder of draft.cards.values()) {
          if (holder.definitionId !== 'c000088' || !activePermanent(duel, holder) || holder.seat !== duel.seat) continue;
          const previous = holder.stay.concertTurn === duel.turn ? holder.stay.concertCount : 0;
          const count = previous + 1;
          const stay = {...holder.stay, concertTurn: duel.turn, concertCount: count, concertUsed: previous ? holder.stay.concertUsed ?? 0 : 0};
          map('cards').set(holder.id, frozen({...holder, stay}));
          if (count % 3 === 0) {
            const step = {kind: 'concert-trigger', seat: holder.seat, cardId: holder.id, stayId: stay.id,
              turn: duel.turn, threshold: count / 3};
            if (timing) timingOffers.push({id: 'concert-threshold', definitionId: 'c000088', key: '乐曲:每三张选发',
              ...step, mandatory: false, origin: {id: step.cardId, stayId: step.stayId}, unit: step.threshold});
            else queue.push(step);
            event('concertThreshold', {...step, graveCardId: card.id, graveSeat: recipient.seat});
          }
        }
        if (queue.length !== duel.queue.length) draft.duel = frozen({...duel, queue});
      }
      if (op.from === 'permanent' && op.to !== 'permanent' && sourceEffectActive(draft.duel, card)) ringCap(card, card.seat, -2);
      if (op.to === 'permanent' && op.from !== 'permanent' && sourceEffectActive(draft.duel, updated)) ringCap(card, recipient.seat, 2);
      const leave = noteLeave(card, op.reason ?? 'effect', timing || recovery, op.cost && !op.binding);
      // 同一批回手和非使用离区共用触发链。回手本身不新增抽牌、检索的公共响应。
      if (recovery && (timingOffers.length || leave?.length)) {
        const key = JSON.stringify(['recovery', operation.entryId ?? draft.duel.task.id]);
        if (!moveBatches.has(key)) moveBatches.set(key, timingBatch());
        const fact = moveBatches.get(key), {queue, seat} = draft.duel;
        const prior = queue.find(step => step.kind === 'trigger-fact' && step.fact === fact);
        const step = {kind: 'trigger-fact', fact, seat, offers: [...(prior?.offers ?? []), ...timingOffers, ...(leave ?? [])]};
        draft.duel = frozen({...draft.duel, queue: prior ? queue.map(s => s === prior ? step : s) : [...queue, step]});
      }
      if (timing) {
        const key = JSON.stringify([timing, operation.entryId ?? draft.duel.task.id]);
        if (!op.drawBatch && !moveBatches.has(key)) moveBatches.set(key, timingBatch());
        // 同一结算环的效果送墓和用毕送墓分次提交，共用一个触发时点。
        const batch = timing === 'after-grave' && draft.settlingChain && operation.entryId
          ? operation.entryId : op.drawBatch ?? moveBatches.get(key);
        recordTiming(timing, {seat: recipient.seat, cardId: card.id, from: op.from, to: op.to,
          definitionId: card.definitionId, reason: op.reason ?? 'effect', hidden: !!op.exile?.hidden, ...(sentFact ? {sentFact} : {}),
          entryId: operation.entryId ?? draft.duel.task.id + ':C1', ...(op.search || op.drawBatch ? {method: op.search ? 'search' : 'draw'} : {})},
        batch, [...timingOffers, ...(leave ?? [])]);
      }
    };
    const refill = seat => {
      const key = zoneKey(seat, 'deck'), deck = draft.locations.get(key);
      if (!this.#real || deck.some(id => drawEligible(draft.cards.get(id)))) return;
      const grave = draft.locations.get(zoneKey(seat, 'graveyard'));
      for (const cardId of grave) {
        const {use} = draft.cards.get(cardId);
        if (use?.watermelonCost || use?.sacrificed) continue;
        move({seat, cardId, from: 'graveyard', to: 'deck', reason: 'deck-refill'});
      }
      if (deck.length && draft.locations.get(key) !== deck) map('locations').set(key,
        Object.freeze([...draft.locations.get(key).slice(deck.length), ...deck]));
    };
    // 正义伙伴在响应环先登记抵消，直到母环处理该段伤害后才收回占位。
    const finishJustice = entry => {
      if (entry.response?.definitionId !== 'c000166' || !entry.response.armed) return;
      const card = draft.cards.get(entry.response.sourceId);
      if (card?.use?.entryId !== entry.id) return;
      if (card.zone === 'inUse') {
        move({seat: card.seat, cardId: card.id, from: 'inUse', to: card.returnToDeck ? 'deck' : 'graveyard',
          reason: 'use-finish', binding: null});
      } else {
        const {use, ...released} = card;
        if (card.exile?.to === 'inUse') released.exile = {...card.exile, to: 'graveyard'};
        map('cards').set(card.id, frozen(released));
      }
      refill(card.seat);
    };
    const destroy = (card, reason = 'use-finish') => {
      requireRule(!contestLocked(draft.duel, card.id), '对弈揭示牌仍由本环保留');
      const key = zoneKey(card.seat, card.zone), ids = draft.locations.get(key);
      requireRule(ids.includes(card.id), '销毁来源区域无效');
      map('locations').set(key, Object.freeze(ids.filter(id => id !== card.id)));
      map('cards').delete(card.id);
      event('cardDestroyed', {cardId: card.id, seat: card.seat, from: card.zone, definitionId: card.definitionId});
      if (activePermanent(draft.duel, card)) ringCap(card, card.seat, -2);
      noteLeave(card, reason);
    };
    const returnExiles = (kind, seat, until) => {
      for (const card of [...draft.cards.values()]) {
        const exile = card.exile;
        if (card.zone !== 'removed' || exile?.kind !== kind || exile.until > until
          || kind === 'action' && card.seat !== seat) continue;
        requireRule(!card.use && exile.to !== 'inUse', '暂移出的原环尚未收尾');
        if (exile.to==='hand' && draft.duel.modifiers.some(m=>m.kind==='yuGrey')) continue;
        if (exile.to === 'destroy') destroy(card, 'exile-return');
        else move({seat: card.seat, cardId: card.id, from: 'removed', to: exile.to, reason: 'exile-return',
          ...(exile.setTurn === undefined ? {} : {returnSetTurn: exile.setTurn})});
        event('exileReturned', {seat: card.seat, cardId: card.id, to: exile.to, exileId: exile.id});
        if (exile.to === 'graveyard') refill(card.seat);
      }
    };
    const shuffle = (values, identity) => {
      const result = values.slice();
      for (let i = result.length - 1; i > 0; i--) {
        const j = random(i + 1, identity); [result[i], result[j]] = [result[j], result[i]];
      }
      return Object.freeze(result);
    };
    const shuffleDeck = (seat, purpose, entryId) => {
      const key = zoneKey(seat, 'deck'), deck = draft.locations.get(key);
      for (const id of deck) if (draft.cards.get(id).faceUpTop) {
        const {faceUpTop: _faceUp, ...card} = draft.cards.get(id);
        map('cards').set(id, frozen(card));
      }
      const eligible = deck.filter(id => drawEligible(draft.cards.get(id)));
      const held = deck.filter(id => !drawEligible(draft.cards.get(id)));
      map('locations').set(key, Object.freeze([...shuffle(eligible, {purpose, seat, entryId}), ...held]));
      event('deckShuffled', {seat, purpose});
    };
    const finishSand = (sand, aborted) => {
      const {seat, pairs, entryId} = sand, deckKey = zoneKey(seat, 'deck'), handKey = zoneKey(seat, 'hand');
      const deck = draft.locations.get(deckKey), hand = draft.locations.get(handKey).slice();
      const restored = [];
      for (const {top, match} of pairs) {
        restored.push(top.id);
        map('cards').set(top.id, top);
        if (aborted) map('cards').set(match.id, match);
        else {
          const {effectHand: _effectHand, returnToDeck: _bottom, ...card} = match;
          map('cards').set(match.id, frozen({...card, zone: 'deck'}));
          restored.push(match.id);
        }
      }
      if (aborted) for (const {match, at} of pairs.slice().reverse()) hand.splice(at, 0, match.id);
      map('locations').set(handKey, Object.freeze(hand));
      map('locations').set(deckKey, Object.freeze([...restored, ...deck]));
      if (!aborted && restored.length) shuffleDeck(seat, 'sandcastle', entryId);
      const {sandcastle: _sand, ...clock} = draft.duel;
      draft.duel = frozen(clock);
      event(aborted ? 'sandAborted' : 'sandFinished', {seat, entryId, count: pairs.length});
    };
    const draw = (seat, count, cardEffect = false, pick) => {
      const drawn = [];
      if (draft.duel?.modifiers.some(m=>m.kind==='yuGrey')) return drawn;
      if (count && draft.duel?.sides.find(s=>s.seat===seat)?.yuSkipDraw) {
        draft.duel=frozen({...draft.duel,sides:updateSide(draft.duel,seat,{yuSkipDraw:0})});
        event('drawSkipped',{seat,count});return drawn;
      }
      const drawBatch = canRecordTiming() ? operation.drawBatch ?? timingBatch() : null;
      if (draft.duel) refill(seat);
      for (let i = 0; i < count; i++) {
        const deck = draft.locations.get(zoneKey(seat, 'deck')).filter(id => drawEligible(draft.cards.get(id)));
        if (pick) requireRule(count === 1 && ['top', 'bottom'].includes(pick.end) && pick.top === deck[0]
          && pick.bottom === deck.at(-1) && leads(draft.duel.sides.find(s => s.seat === seat), 'c000009'), '莉莉牌组端点失效');
        const cardId = pick?.end === 'bottom' ? deck.at(-1) : deck[0];
        requireRule(cardId, '牌组数量不足');
        move({seat, cardId, from: 'deck', to: 'hand', reason: 'draw', cardEffect, drawBatch}); drawn.push(cardId); refill(seat);
      }
      event('cardsDrawn', {seat, cardIds: drawn});
      const rain = draft.duel?.sides.find(s => s.seat === seat);
      if (drawn.length && draft.duel?.status === 'playing' && draft.duel.task && leads(rain,'c000024') && rain.rainDrawTurn !== draft.duel.turn) {
        const clock = draft.duel;
        draft.duel = frozen({...clock, sides: updateSide(clock, seat, {rainDrawTurn: clock.turn}),
          queue: [...clock.queue, {kind:'rain-first',seat}]});
      }
      const duel = draft.duel;
      if (drawn.length === 3 && duel?.status === 'playing' && duel.task && leads(duel.sides.find(s => s.seat === seat), 'c000014'))
        recordTiming('after-hand', null, drawBatch, [{id: 'kasumi-three', definitionId: 'c000014', key: '霞:实抽三张回复', seat, turn: duel.turn, mandatory: false}]);
      if (drawn.length === 2 && duel?.status === 'playing' && duel.task && duel.sides.find(s => s.seat === seat).team[0] === 'c000016') {
        if (drawBatch) recordTiming('after-hand', null, drawBatch, [{id: 'iori-draw', definitionId: 'c000016',
          key: '伊织:实抽二补抽', seat, turn: duel.turn, mandatory: false}]);
        else draft.duel = frozen({...duel, queue: [...duel.queue, {kind: 'iori-draw', seat}]});
      }
      return drawn;
    };
    const currentTask = op => {
      const duel = draft.duel;
      requireRule(duel?.status === 'playing' && duel.task?.id === op.taskId, '整局原语任务失效');
      return duel;
    };
    const updateSide = (duel, seat, changes) => {
      this.#players.at(seat);
      return duel.sides.map(side => side.seat === seat ? {...side, ...changes} : side);
    };
    const changeRhythm = op => {
      if (op.taskId) currentTask(op);
      requireRule(this.#real, '未启用真实音韵');
      const current = draft.rhythm.get(op.seat);
      const side = draft.duel?.sides.find(s => s.seat === op.seat);
      const extra = op.delta>0 && current.value<current.cap ? (side?.yuRecovery??0) : 0;
      const bonus = op.delta > 0 ? (side?.greedMarks ?? 0) + extra : 0;
      if (extra) draft.duel=frozen({...draft.duel,sides:updateSide(draft.duel,op.seat,{yuRecovery:0})});
      const total = current?.value + op.delta + bonus;
      const debtAllowed = op.delta >= 0 && (!op.cost || op.delta === 0) || op.forceLoss === true && !op.cost
        || op.cardPayment === true && op.cost && -op.delta <= rhythmRoom(draft.duel, op.seat, current?.value);
      reject(current && Number.isSafeInteger(op.delta) && Number.isSafeInteger(total) && (total >= 0 || draft.duel && debtAllowed),
        '真实音韵不足或无效', op.cost ? 'insufficient-cost' : 'invalid-state');
      const value = Math.min(current.cap, total);
      if (value !== current.value && !op.cost) occurred(op.roleBatch, '音韵变化');
      map('rhythm').set(op.seat, frozen({...current, value}));
      event('rhythmChanged', {seat: op.seat, delta: value - current.value, value, ...(op.cost ? {cost: true} : {}), ...(op.damageId ? {damageId: op.damageId} : {})});
    };
    const countRuler = (duel, movement) => {
      if (!isCountedWalk(movement)) return duel.queue;
      const queue = duel.queue.slice();
      for (const id of draft.locations.get(zoneKey(movement.seat, 'permanent'))) {
        const card = draft.cards.get(id);
        if (card.definitionId !== 'c000087' || !activePermanent(duel, card)) continue;
        const count = (card.stay.moveTurn === duel.turn ? card.stay.steps : 0) + 1;
        const steps = count % 6, times = Math.floor(count / 6);
        map('cards').set(id, frozen({...card, stay: {...card.stay, moveTurn: duel.turn, steps}}));
        event('rulerCounted', {cardId: id, movementId: movement.id, steps, times});
        for (let i = 0; i < times; i++) queue.push({kind: 'ruler-threshold', seat: movement.seat, cardId: id, stayId: card.stay.id});
      }
      return queue;
    };
    const countedMovement = (duel, movement, queue) => {
      const {seat, index: moved, id: movementId} = movement, {turn} = duel;
      const side = duel.sides.find(s => s.seat === seat);
      const rio = leads(side, 'c000008'), koharu = leads(side, 'c000015') && seat === duel.seat;
      if (!isCountedWalk(movement) || !(rio || koharu)) return duel.sides;
      const total = (side.walkTally?.turn === turn ? side.walkTally.steps : 0) + moved, threshold = rio ? 7 : 4;
      const steps = total % threshold, times = Math.floor(total / threshold), walkTally = {turn, steps};
      if (rio) {
        for (let i = 0; i < times; i++) queue.push({kind:'trigger-batch',seat:duel.seat,fact:timingBatch(),
          offers:[{id:'rio-threshold',seat,definitionId:'c000008',key:'里绪:第'+(i+1)+'档',turn,mandatory:false,unit:movementId+':'+i}]});
        event('rioCounted', {seat, movementId, moved, steps, times});
        return updateSide(duel, seat, {walkTally});
      }
      const passed = new Set(movement.encounters.map(e => e.seat)).size;
      const initiative = Math.min(6, (side.initiative ?? 0) + times + passed);
      event('initiativeWalk', {seat, movementId, steps, times, passed, initiative});
      return updateSide(duel, seat, {walkTally, initiative});
    };
    let terminalSeat;
    const changeResource = op => {
      const duel = currentTask(op), side = duel.sides.find(s => s.seat === op.seat);
      const {field} = op;
      const delta = op.delta;
      requireRule(side && ['gold', 'inspiration', 'core', 'shield', 'fascination', 'sync', 'attack', 'defense', 'crit', 'regeneration', 'freeUses', 'level', 'sacrificed', 'ruriCount'].includes(field)
        && Number.isSafeInteger(delta) && Number.isSafeInteger(side[field] + delta), '整局资源变动无效');
      reject(!op.cost || side[field] + delta >= (field === 'sync' ? 1 : 0), '支付资源不足', 'insufficient-cost');
      const value = field === 'sync' ? Math.min(side.syncMax, Math.max(0, side.sync + delta)) : Math.max(0, side[field] + delta);
      if (!value && (field === 'sync' || field === 'fascination')) terminalSeat = op.seat;
      const changes = {[field]: value};
      if (side[field] !== value && !op.cost) occurred(undefined, field==='sync'?'同步值变化':field==='gold'?'金币变化':'玩家数值变化');
      if (field === 'sync' && side.team[0] === 'c000020') changes.freeUses = Math.min(2, side.freeUses + crossedThresholds(side.sync, value));
      draft.duel = frozen({...duel, sides: updateSide(duel, op.seat, changes)});
      if(field==='sync'&&value!==side.sync&&leads(side,'c000171')&&side.irohaTurn!==duel.turn)
        trigger('iroha-sync',op.seat,'c000171','伊吕波② · 同步值变化抽卡');
      event('duelResourceChanged', {seat: op.seat, field, value, delta: value - side[field], ...(op.cost ? {cost: true} : {})});
    };
    const movementModifiers = (duel, seat, ids, includeFixed) => {
      const kinds = ['moveDelta', 'doubleMove', 'moveDirection', ...(includeFixed ? ['moveFixed'] : [])];
      requireRule(new Set(ids).size === ids.length && ids.every(id => duel.modifiers.some(m =>
        m.id === id && m.seat === seat && kinds.includes(m.kind))), '移动修正归属冲突');
    };
    const markStay = (op, duel) => {
      const card = draft.cards.get(op.cardId), ring = op.type === 'ringBoost';
      const field = ring ? 'ringTurn' : 'swordTurn';
      requireRule(card?.seat === op.actor && card.definitionId === (ring ? 'c000085' : 'c000086')
        && activePermanent(duel, card) && card.stay.id === op.stayId && card.stay[field] !== duel.turn, '在场触发身份或次数失效');
      if (ring) changeResource({...op, seat: card.seat, field: 'sync', delta: -2, cost: true});
      map('cards').set(card.id, frozen({...card, stay: {...card.stay, [field]: duel.turn}}));
      event(ring ? 'ringBoostPaid' : 'swordTriggerUsed', {cardId: card.id, stayId: op.stayId, seat: card.seat, entryId: op.entryId, turn: duel.turn});
    };
    const consumeMovement = (duel, seat, ids, includeFixed = false) => {
      movementModifiers(duel, seat, ids, includeFixed);
      if (!ids.length) return duel;
      for (const id of ids) event('modifierRemoved', {id});
      return {...duel, modifiers: duel.modifiers.filter(m => !ids.includes(m.id))};
    };
    const stopWalk = (duel, walk, entryId, cardId) => {
      draft.duel = frozen(consumeMovement(duel, walk.seat, walk.modifiers));
      map('walks').set(walk.id, frozen({...walk, stopped: true}));
      event('movementInterrupted', {movementId: walk.id, seat: walk.seat, timing: walk.timing, entryId, cardId});
    };
    for (const op of operations) {
      // 同一笔双方归零须一起判定，跳过后续奖励或其他操作。
      if (terminalSeat && !(op.type === 'duelResource' && op.seat !== terminalSeat
        && ['sync', 'fascination'].includes(op.field) && op.delta < 0)) break;
      operation = op;
      if (op.type === 'councilMark') {
        const duel=currentTask(op), {seat,field,value}=op;
        requireRule(['kanonRound','renaTurn','kanonChain','mobilizeTurn','irohaTurn','neutralBan','orderJump','orderPrepare',
          'orderLock','sacrificeBonus','nameLock','cannotTarget'].includes(field),'未知发令记录');
        draft.duel=frozen({...duel,sides:updateSide(duel,seat,{[field]:value})});
        event('councilStatus',{seat,field});
      } else if (op.type === 'issueOrder') {
        const duel=currentTask(op),{seat,definitionId,to}=op,serial=(draft.orderSerial??0)+1;
        requireRule(orderCards[definitionId] && ['hand','deck','removed'].includes(to),'专属发令卡来源错误');
        if(to==='hand'&&duel.modifiers.some(m=>m.kind==='yuGrey'))continue;
        const id=seat+':order-'+serial,key=zoneKey(seat,to),ids=draft.locations.get(key);
        requireRule(!draft.cards.has(id),'专属卡实例重复');
        draft.orderSerial=serial;
        const side=duel.sides.find(s=>s.seat===seat);
        map('cards').set(id,frozen({id,ownerId:this.#players.at(seat).ownerId,seat,zone:to,definitionId,graveEntries:0,
          ...(to==='deck'?{faceUpTop:true}:{}),...(to==='hand'&&side.team.includes('c000024')?{effectHand:true}:{})}));
        map('locations').set(key,Object.freeze(to==='deck'?[id,...ids]:[...ids,id]));
        event('orderIssued',{seat,definitionId,to,cardId:id});
        occurred(op.roleBatch,'生成专属发令卡');
        if(to==='hand'){
          if(leads(side,'c000024'))trigger('rain-enter',seat,'c000024','雨清:卡效入手');
          for(const offer of councilAfter())trigger(offer.id,offer.seat,offer.definitionId,offer.key,offer);
        }
        if(to==='removed'){
          const offers=[...draft.cards.values()].filter(c=>c.definitionId==='c000167'&&c.zone==='graveyard'&&!c.use)
            .map(c=>({id:'research-return',definitionId:c.definitionId,key:'研习：从墓地加入手卡',seat:c.seat,turn:duel.turn,
              origin:{id:c.id},graveEntry:c.graveEntries,mandatory:false}));
          recordTiming('after-exile',{seat,cardId:id,from:'generated',to,definitionId,reason:'card-effect'},timingBatch(),offers);
        }
      } else if (op.type === 'councilBottom') {
        currentTask(op);
        const card=draft.cards.get(op.cardId);
        requireRule(card?.seat===op.seat&&!card.public&&!orderCards[card.definitionId]&&['hand','inUse','permanent','faceDown'].includes(card.zone),'华音回底对象失效');
        move({seat:op.seat,cardId:card.id,from:card.zone,to:'deck',reason:'card-effect',cardEffect:true});
      } else if (op.type === 'orderTop') {
        currentTask(op);
        const key=zoneKey(op.seat,'deck'),ids=draft.locations.get(key);
        requireRule(ids.slice(0,3).includes(op.cardId),'发令牌顶已变化');
        map('locations').set(key,Object.freeze([op.cardId,...ids.filter(id=>id!==op.cardId)]));
      } else if (op.type === 'orderReveal') {
        currentTask(op);
        const {seat,color,cards,choices,branch}=op;
        if(cards)requireRule(cards.length===3&&cards.every((id,i)=>draft.cards.get(draft.locations.get(zoneKey(seat,'deck'))[i])?.definitionId===id),'发令公开不符');
        event('orderReveal',{seat,...(color?{color}:{cards}),...(choices?{choices,branch}:{})});
      } else if (op.type === 'duelSetup') {
        requireRule(draft.duel?.status === 'setup', '整局只能初始化一次');
        const seats = this.#players.all().map(p => p.seat);
        const firstSeat = draft.duel.fixedFirst ? draft.duel.firstSeat :
          seats[random(seats.length, {purpose: 'opening-first-seat'})];
        const next = this.#players.next(firstSeat);
        const pending = [];
        draft.duel = frozen({...draft.duel, status: 'setup', seat: firstSeat, firstSeat, actions: {[firstSeat]: 1, [next]: 0}});
        for (const seat of [firstSeat, next]) {
          const {team} = draft.duel.sides.find(side => side.seat === seat), leader = team[0];
          const count = characterDefinitions[leader].opening ?? 4;
          const key = zoneKey(seat, 'deck');
          map('locations').set(key, shuffle(draft.locations.get(key), {purpose: 'opening-deck', seat}));
          event('deckShuffled', {seat, purpose: 'opening'});
          if (count === 7) pending.push(seat);
          else if (leader === 'c000009') {
            draw(seat, count);
            for (let i = 0; i < openingBonus(team); i++) pending.push({seat, key: 'lily-opening-draw'});
          } else draw(seat, count + openingBonus(team));
        }
        pending.push(...openingChoices(draft.duel, carriedCards));
        const eventIds = Array.from({length: 10}, (_, i) => 'c000' + (149 + i));
        draft.duel = frozen({...draft.duel, status: pending.length ? 'opening' : 'playing', ...(pending.length ? {opening: pending} : {}),
          pools: {...draft.duel.pools, event: shuffle(eventIds, {purpose: 'opening-event'})}});
      } else if (op.type === 'openingSelect') {
        const {opening, ...duel} = draft.duel, {seat, choices} = op;
        const choice = opening?.[0];
        requireRule(duel.status === 'opening' && (choice?.seat ?? choice) === seat, '开局选择归属失效');
        if (typeof choice !== 'string') {
          if (choice.key === 'lily-opening-draw') {
            requireRule(choices.length === 1 && ['top', 'bottom'].includes(choices[0]), '莉莉开局抽牌选项无效');
            const deck = draft.locations.get(zoneKey(seat, 'deck'));
            draw(seat, 1, false, {top: deck[0], bottom: deck.at(-1), end: choices[0]});
          } else requireRule(choices.length >= choice.min && choices.length <= choice.max && new Set(choices).size === choices.length
            && choices.every(id => choice.options.some(option => option.id === id)), '开局选项或顺序无效');
          if (choice.key === 'xhz-borrow' && choices[0] !== 'skip') {
            const definitionId = choices[0], cardId = seat + ':borrowed:' + definitionId, key = zoneKey(seat, 'hand');
            requireRule(!draft.cards.has(cardId), '借牌实例已经存在');
            map('cards').set(cardId, frozen({id: cardId, seat, ownerId: this.#players.at(seat).ownerId, zone: 'hand',
              definitionId, borrowed: true, graveEntries: 0}));
            map('locations').set(key, Object.freeze([...draft.locations.get(key), cardId]));
            event('attackBorrowed', {seat, cardId, definitionId});
          }
          const extra = [];
          if (choice.key === 'kaede-opening') for (const option of choices) {
            if (option === 'rhythm-draw') {
              changeRhythm({seat, delta: 2});
              if (leads(duel.sides.find(s => s.seat === seat), 'c000009')) extra.push({seat, key: 'lily-opening-draw'});
              else draw(seat, 1);
            } else {
              const side = draft.duel.sides.find(s => s.seat === seat);
              const changes = option === 'core' ? {core: side.core + 1} : {kaedeSacrifice: true};
              draft.duel = frozen({...draft.duel, sides: updateSide(draft.duel, seat, changes)});
            }
            event('kaedeOpeningApplied', {seat, option});
          }
          const remaining = [...extra, ...opening.slice(1)], {opening: _selection, ...clock} = draft.duel;
          draft.duel = frozen({...clock, status: remaining.length ? 'opening' : 'playing', ...(remaining.length ? {opening: remaining} : {})});
          continue;
        }
        const top = draft.locations.get(zoneKey(seat, 'deck')).slice(0, 7), selected = new Set(choices);
        requireRule(choices.length === 5 && selected.size === 5 && choices.every(id => top.includes(id)), '开局必须从七张牌中选五张');
        for (const cardId of top) move({seat, cardId, from: 'deck', to: selected.has(cardId) ? 'hand' : 'graveyard', reason: 'opening'});
        const remaining = opening.slice(1);
        if (typeof remaining[0] !== 'string') for (const side of duel.sides) {
          const count = side.team[0] === 'c000024' ? openingBonus(side.team) : 0;
          if (count) draw(side.seat, count);
        }
        draft.duel = frozen({...duel, status: remaining.length ? 'opening' : 'playing', ...(remaining.length ? {opening: remaining} : {})});
        event('openingSelected', {seat, kept: 5, sent: 2});
      } else if (op.type === 'duelTaskStart') {
        const duel = draft.duel;
        requireRule(duel?.status === 'playing' && !duel.task && (op.kind === 'useCard' || op.kind==='kanon' || lyrKinds.includes(op.kind) || duel.seat === op.seat), '无法启动整局任务');
        const task = frozen({id: textId(op.id, '任务ID'), kind: op.kind, abilityId: op.abilityId, seat: op.seat,
          turn: duel.turn, phase: duel.phase, ...(op.kind === 'roll' ? {rollNo: duel.rollStage?.index ?? 1} : {})});
        const {kaedeReveal: _previousReveal, contest: _previousContest, ...clock} = duel;
        draft.duel = frozen({...clock, task}); event('duelTaskStarted', task);
      } else if (op.type === 'duelTaskFinish') {
        let duel = draft.duel;
        requireRule(duel?.task && duel.task.id === op.id, '任务完成归属冲突');
        for (const cost of draft.costs.values()) if (cost.taskId === op.id) map('costs').delete(cost.id);
        if (duel.sandcastle) {
          requireRule(op.reason !== 'resolved' && duel.sandcastle.taskId === op.id, '沙堡暂存尚未收尾');
          finishSand(duel.sandcastle, true);
          duel = draft.duel;
        }
        if (duel.flight?.taskId === op.id && duel.flight.state === 'flying') {
          requireRule(op.reason !== 'resolved', '泳圈尚未收尾');
          const flight = {...duel.flight, state: 'aborted'};
          draft.duel = duel = frozen({...duel, flight});
          event('flightAborted', {id: flight.id, reason: op.reason});
        }
        const active = duel.movements.filter(m => m.taskId === op.id && m.state === 'running');
        requireRule(!active.length || op.reason !== 'resolved', '移动尚未完成');
        for (const [id, walk] of draft.walks) if (walk.taskId === op.id) {
          requireRule(op.reason !== 'resolved', '移动意图尚未收尾');
          map('walks').delete(id);
        }
        const movements = duel.movements.map(m => active.includes(m) ? {...m, state: 'aborted'} : m);
        for (const m of active) event('movementAborted', {id: m.id, seat: m.seat, reason: op.reason});
        const {tomaLeaves: _tomaLeaves, phaseAdvance, contest, ...clock} = duel;
        if (duel.status !== 'playing' || (duel.yuReveal?.taskId === op.id && op.reason !== 'resolved')) delete clock.yuReveal;
        requireRule(contest?.stage !== 'revealed' || op.reason !== 'resolved', '对弈揭示牌尚未送墓');
        if (phaseAdvance) {
          requireRule(op.reason !== 'resolved', '阶段推进尚未交付');
          event('phaseAdvanceAborted', {fact: phaseAdvance.fact, taskId: op.id, reason: op.reason});
        }
        draft.duel = frozen({...clock, ...(contest?.stage === 'sent' ? {contest} : {}), task: null, movements, queue: []}); event('duelTaskFinished', {...duel.task, reason: op.reason});
      } else if (op.type === 'e3Start') {
        const duel = currentTask(op), {seat, ability, cardId} = op, side = duel.sides.find(s => s.seat === seat);
        const main = duel.seat === seat && ['main1', 'main2'].includes(duel.phase);
        if (ability === 'supplier' || ability === 'artisan') {
          const card = draft.cards.get(cardId), isSupplier = ability === 'supplier';
          requireRule(main && card?.seat === seat && activePermanent(duel, card) && !card.use && card.stay.id === op.stayId
            && card.definitionId === (isSupplier ? 'c000091' : 'c000090')
            && (isSupplier ? card.stay.supplyTurn !== duel.turn : !side.artisanUsed), '永续主动资格失效');
          if (isSupplier) map('cards').set(card.id, frozen({...card, stay: {...card.stay, supplyTurn: duel.turn}}));
          else draft.duel = frozen({...duel, sides: updateSide(duel, seat, {artisanUsed: true})});
        } else {
          const rio = leads(side, 'c000028'), yuna = leads(side, 'c000018');
          if (['lyrEvent', 'lyrReturn', 'lyrInspect'].includes(ability)) {
            requireRule(leads(side, 'c000007') && side.lyrOrigin && side.lyrOptionTurn !== duel.turn
              && side.lyrRounds?.[ability] !== duel.round, '本源发动资格失效');
            draft.duel = frozen({...duel, sides: updateSide(duel, seat, {lyrOptionTurn: duel.turn,
              lyrRounds: {...side.lyrRounds, [ability]: duel.round}})});
          } else if (lyrKinds.includes(ability)) {
            const exchange = ability === 'lyrExchange', marker = exchange ? 'lyrExchangeTurn' : 'lyrAwakenTurn';
            requireRule(liberator(side) && side[marker] !== duel.turn && (exchange
              ? duel.seat === seat && duel.phase === 'main1' && draft.locations.get(zoneKey(seat, 'hand')).length
              : side.lyrTypes?.length >= 4), '世界解放者发动资格失效');
            draft.duel = frozen({...duel, sides: updateSide(duel, seat, {[marker]: duel.turn})});
          } else if (ability === 'rioForce') {
            requireRule(rio && side.rioForceRound !== duel.round && (duel.task.kind === 'rioForce' ? main : op.response === true),
              '强制献祭发动资格失效');
            draft.duel = frozen({...duel, sides: updateSide(duel, seat, {rioForceRound: duel.round})});
          } else if (ability === 'rioSwap') {
            requireRule(main && duel.phase === 'main1' && rio && !side.rioSwapUsed, '换位资格失效');
            draft.duel = frozen({...duel, sides: updateSide(duel, seat, {rioSwapUsed: true})});
          } else {
            const marker = ability === 'past-grave' ? 'graveOrderTurn' : 'graveTopTurn';
            requireRule(['graveTop', 'past-grave'].includes(ability) && yuna && side[marker] !== duel.turn
              && draft.locations.get(zoneKey(seat, 'graveyard')).length, '憧憬的正义发动资格失效');
            draft.duel = frozen({...duel, sides: updateSide(duel, seat, {[marker]: duel.turn})});
          }
        }
        event('e3AbilityStarted', {seat, ability, ...(cardId ? {cardId} : {})});
      } else if (op.type === 'huiReveal' || op.type === 'huiDiscount') {
        const duel = currentTask(op), {seat, target} = op, card = draft.cards.get(target.id);
        const side = duel.sides.find(s => s.seat === seat);
        requireRule(duel.task.kind === 'huiReveal' && duel.seat === seat && duel.phase === 'main2'
          && leads(side, 'c000004'), '松山惠 SP 发动时点失效');
        const held = card?.zone === 'hand' && card.seat === seat && !card.use && sameReceipt(card, target);
        if (op.type === 'huiReveal') {
          requireRule(held && (!card.revealed || card.huiDiscount) && !contestLocked(duel, card.id) && side.huiTurn !== duel.turn,
            '松山惠 SP 公开对象或次数失效');
          draft.duel = frozen({...duel, sides: updateSide(duel, seat, {huiTurn: duel.turn})});
          map('cards').set(card.id, frozen({...card, revealed: true}));
          event('handCardRevealed', {seat, cardId: card.id, definitionId: card.definitionId});
        } else if (held && card.revealed && side.huiTurn === duel.turn) {
          map('cards').set(card.id, frozen({...card, huiDiscount: (card.huiDiscount ?? 0) + 1}));
        }
      } else if (op.type === 'tomaStart' || op.type === 'tomaReveal' || op.type === 'lilyStart' || op.type === 'lilyRecover') {
        const duel = currentTask(op), seat = op.seat ?? op.actor;
        const side = duel.sides.find(s => s.seat === seat);
        requireRule(duel.seat === seat && ['main1', 'main2'].includes(duel.phase), '角色主动时点失效');
        if (op.type === 'tomaStart') {
          requireRule(duel.task.kind === 'tomaDeclare' && leads(side, 'c000001') && side.tomaTurn !== duel.turn, '冬马本回合次数失效');
          draft.duel = frozen({...duel, sides: updateSide(duel, seat, {tomaTurn: duel.turn})});
        } else if (op.type === 'tomaReveal') {
          const card = draft.cards.get(op.target.id);
          requireRule(duel.task.kind === 'tomaDeclare' && leads(side, 'c000001'), '暗置牌公开不属于冬马');
          if (!['hand', 'faceDown'].includes(card?.zone) || card.revealed || card.use
            || contestLocked(duel, card.id) || !sameReceipt(card, op.target)) continue;
          map('cards').set(card.id, frozen({...card, revealed: true}));
          event(card.zone === 'hand' ? 'handCardRevealed' : 'tomaCoverRevealed',
            {seat: card.seat, cardId: card.id, definitionId: card.definitionId});
        } else if (op.type === 'lilyStart') {
          requireRule(duel.task.kind === 'lilyRecover' && duel.phase === 'main1' && leads(side, 'c000009')
            && side.lilyTurn !== duel.turn, '莉莉本回合次数失效');
          draft.duel = frozen({...duel, sides: updateSide(duel, seat, {lilyTurn: duel.turn})});
        } else {
          const card = draft.cards.get(op.cardId);
          requireRule(duel.task.kind === 'lilyRecover' && leads(side, 'c000009') && side.lilyTurn === duel.turn
            && card?.zone === 'graveyard' && card.seat === seat && !card.use
            && op.graveEntry === card.graveEntries && draft.locations.get(zoneKey(seat, 'graveyard'))[0] === card.id, '莉莉墓底资格失效');
          move({seat, cardId: card.id, from: 'graveyard', to: 'deck', reason: 'card-effect'});
          event('lilyRecovered', {seat, cardId: card.id});
        }
      } else if (op.type === 'phoneBuy') {
        const duel = currentTask(op), {seat, cardId, stayId} = op, card = draft.cards.get(cardId);
        requireRule(duel.seat === seat && ['main1', 'main2'].includes(duel.phase) && duel.task.kind === 'phoneBuy'
          && card?.seat === seat && card.definitionId === 'c000084' && activePermanent(duel, card)
          && card.stay.id === stayId && !card.use, '手机购次来源失效');
        changeResource({...op, field: 'gold', delta: -500, cost: true});
        const credits = phoneCredits(card.stay, duel.turn) + 1;
        map('cards').set(card.id, frozen({...card, stay: {...card.stay, phoneTurn: duel.turn, phoneCredits: credits}}));
        event('phoneCreditBought', {seat, cardId, stayId, credits});
      } else if (op.type === 'graveOrder' || op.type === 'graveTop') {
        const duel = currentTask(op), seat = !this.#localChain && op.type === 'graveOrder' ? op.seat ?? op.actor : op.actor;
        const side = duel.sides.find(row => row.seat === seat), key = zoneKey(seat, 'graveyard');
        const marker = op.type === 'graveTop' ? 'graveTopTurn' : 'graveOrderTurn';
        requireRule(leads(side, 'c000018') && side[marker] === duel.turn, '羽奈墓地资格失效');
        const ordered = draft.locations.get(key).slice();
        if (op.type === 'graveTop') {
          // 非正式合同链不设置 settlingChain，按任务当前正在处理的链环核对。
          const chain = draft.settlingChain ?? (!this.#localChain ? duel.task.id : undefined);
          requireRule(duel.task.kind === 'graveTop' || draft.chains.get(chain)?.entries.some(e =>
            e.state === 'running' &&
            e.id === op.entryId && e.candidate.sourceId === 'system:graveTop' && e.candidate.seat === seat), '墓地取底凭据失效');
          requireRule(['top','bottom'].includes(op.position), '正面放置位置无效');
          const bottom = op.position === 'bottom';
          if (ordered.length) move({seat, cardId: ordered[0], from: 'graveyard', to: 'deck', faceUpTop: true, bottom,
            reason: bottom ? 'grave-bottom' : 'grave-top'});
        } else {
          const moved = new Set();
          requireRule(Array.isArray(op.moves) && op.moves.length <= 2, '墓地最多调整两张');
          for (const {id, index, graveEntries} of op.moves) {
            const from = ordered.indexOf(id), card = draft.cards.get(id);
            requireRule(from !== -1 && !moved.has(id) && !card.use && graveEntries === card.graveEntries
              && Number.isInteger(index) && index >= 0 && index < ordered.length, '墓地调整凭据失效');
            ordered.splice(from, 1);
            ordered.splice(index, 0, id);
            moved.add(id);
          }
          if (moved.size) {
            map('locations').set(key, Object.freeze(ordered));
            event('graveReordered', {seat, ordered});
          }
        }
      } else if (op.type === 'rioSwap' || op.type === 'rioSacrificeClaim') {
        const duel = currentTask(op), seat = op.actor, side = duel.sides.find(row => row.seat === seat);
        requireRule(leads(side, 'c000028'), '里绪队长资格失效');
        if (op.type === 'rioSacrificeClaim') {
          requireRule(side.rioStrikeTurn !== duel.turn, '献祭伤害次数失效');
          draft.duel = frozen({...duel, sides: updateSide(duel, seat, {rioStrikeTurn: duel.turn})});
        } else {
          const {first, second} = op, team = side.team.slice(), i = team.indexOf(first), j = team.indexOf(second);
          requireRule(duel.task.kind === 'rioSwap' && side.rioSwapUsed && i >= 0 && j >= 0 && i !== j, '换位对象失效');
          [team[i], team[j]] = [team[j], team[i]];
          draft.duel = frozen({...duel, sides: updateSide(duel, seat, {team})});
          event('teamSwapped', {seat, team});
        }
      } else if (op.type === 'contestReveal' || op.type === 'contestSend') {
        const duel = currentTask(op), source = draft.cards.get(op.sourceId);
        requireRule(source?.definitionId === 'c000031' && useSeat(source) === op.actor && source.use?.entryId === op.entryId, '对弈归属失效');
        if (op.type === 'contestReveal') {
          requireRule(duel.contest?.stage !== 'revealed' && Array.isArray(op.targets) && op.targets.length === 2, '对弈牌数无效');
          const selected = op.targets.map(row => {
            const card = draft.cards.get(row.id);
            requireRule(card?.zone === 'hand' && !card.use && Object.entries(breakReceipt(card)).every(([k, v]) => row[k] === v), '对弈牌已失格');
            const attributes = cardAttributes(printedPersonal(card.definitionId));
            const attribute = attributes.length > 1 ? row.attribute : attributes[0] ?? null;
            requireRule(attributes.length < 2 || attributes.includes(attribute), '对弈有效属性无效');
            return {id: card.id, seat: card.seat, definitionId: card.definitionId, attribute};
          });
          const [a, b] = selected;
          requireRule(a.seat === useSeat(source) && b.seat !== a.seat, '对弈双方不符');
          const wins = (x, y) => x.attribute && y.attribute && isAdvantage(x.attribute, y.attribute);
          const winner = wins(a, b) && !wins(b, a) ? a.seat : wins(b, a) && !wins(a, b) ? b.seat : null;
          const contest = {entryId: op.entryId, stage: 'revealed', cards: selected, winner};
          draft.duel = frozen({...duel, contest});
          event('contestRevealed', contest);
        } else {
          const contest = duel.contest;
          requireRule(contest?.entryId === op.entryId && contest.stage === 'revealed', '对弈揭示已结束');
          draft.duel = frozen({...duel, contest: {...contest, stage: 'sent'}});
          for (const {id, seat} of contest.cards) {
            const card = draft.cards.get(id);
            move({seat, cardId: id, from: 'hand', to: card.public ? 'publicGraveyard' : 'graveyard', reason: 'card-effect'});
            if (!card.public) refill(seat);
          }
        }
      } else if (op.type === 'kickGrant' || op.type === 'kickContinue') {
        const duel = currentTask(op), {seat} = duel;
        requireRule(duel.phase==='roll' && duel.sides.find(s=>s.seat===seat).kickTurn===duel.turn, '临门一脚阶段无效');
        if (op.type === 'kickGrant') {
          requireRule(op.actor===seat && !duel.kickRoll, '临门一脚不能重复追加');
          occurred(undefined, '追加投掷');
          draft.duel = frozen({...duel,kickRoll:'granted'});
          event('kickGranted',{seat});
        } else {
          requireRule(duel.kickRoll==='granted' && duel.task.kind==='roll' && !draft.settlingChain, '尚不能进行额外投掷');
          const {phaseAdvance, ...clock}=duel;
          draft.duel=frozen({...clock,kickRoll:'ready'});
          event('kickReady',{seat});
        }
      } else if (op.type === 'researchExile') {
        currentTask(op);
        const {seat, sourceId, target} = op, source = draft.cards.get(sourceId), card = draft.cards.get(target.id);
        requireRule(source?.definitionId === 'c000167' && source.seat === seat && seat === op.actor
          && source.use?.entryId === op.entryId && source.zone === 'graveyard', '研习来源已失效');
        // 发动送墓的本卡仍绑定本环，移出后由原环负责解绑。
        requireRule(card?.seat === seat && card.zone === 'graveyard' && !card.public && (!card.use || card.id === sourceId)
          && card.graveEntries === target.graveEntries, '研习移出对象已失效');
        move({seat, cardId: card.id, from: 'graveyard', to: 'removed', reason: 'card-effect'});
      } else if (op.type === 'justiceSend') {
        const duel = currentTask(op), {seat, sourceId, target} = op, source = draft.cards.get(sourceId), card = draft.cards.get(target.id);
        const segment = draft.damage.at(-1);
        const bound = draft.chains.get(draft.settlingChain)?.entries.find(e => e.response?.sourceId === sourceId
          && e.response.spent && e.response.entryId === op.entryId && e.response.seat === seat);
        requireRule(source?.definitionId === 'c000166' && useSeat(source) === seat && segment?.counter === source.definitionId
          && (bound || source.use?.entryId === op.entryId && source.use.damageId === segment.id), '小小的正义伙伴抵消凭据失效');
        requireRule(card?.seat === seat && sameReceipt(card, target) && !contestLocked(duel, card.id)
          && (card.zone === 'hand' && !card.use || ['inUse', 'permanent', 'faceDown'].includes(card.zone)), '送墓对象已失效');
        move({seat, cardId: card.id, from: card.zone, to: card.public ? 'publicGraveyard' : 'graveyard',
          reason: 'card-effect', cardEffect: true, ...(card.use ? {binding: {...card.use, sacrificed: true}} : {})});
        if (bound) finishJustice(bound);
        else refill(seat);
      } else if (op.type === 'revealHand' || op.type === 'tokenPay' || op.type === 'supplierRecover') {
        const duel = currentTask(op), {seat, sourceId, target} = op, source = draft.cards.get(sourceId), card = draft.cards.get(target.id);
        requireRule(activePermanent(duel, source) && source.seat === seat && source.stay.id === op.stayId
          && source.definitionId === (op.type === 'supplierRecover' ? 'c000091' : 'c000093'), '永续来源已失格');
        requireRule(card?.seat === seat && !card.use && Object.entries(breakReceipt(card)).every(([k, v]) => target[k] === v), '永续选择已失格');
        if (op.type === 'supplierRecover') {
          const side = duel.sides.find(row => row.seat === seat);
          requireRule(card.zone === 'removed' && !card.public && !side.supplierRecovered, '供给者整局回收已使用');
          draft.duel = frozen({...duel, sides: updateSide(duel, seat, {supplierRecovered: true})});
          move({seat, cardId: card.id, from: 'removed', to: 'hand', reason: 'card-effect'});
        } else {
          requireRule(card.zone === 'hand' && !contestLocked(duel, card.id), '手牌选择已失格');
          if (op.type === 'revealHand') {
            requireRule(source.use?.entryId === op.entryId, '公开不属于令牌入场');
            map('cards').set(card.id, frozen({...card, revealed: true}));
            event('handCardRevealed', {seat, cardId: card.id, definitionId: card.definitionId});
          } else {
            requireRule(duel.sides.find(s => s.seat === seat).tokenTurn !== duel.turn, '死灵令牌本回合已增伤');
            draft.duel = frozen({...duel, sides: updateSide(duel, seat, {tokenTurn: duel.turn})});
            move({seat, cardId: card.id, from: 'hand', to: card.public ? 'publicGraveyard' : 'graveyard', reason: 'damage-cost', cost: true});
            if (!card.public) refill(seat);
          }
        }
      } else if (op.type === 'kaedeDraw') {
        const duel = currentTask(op), {seat, attribute, useId} = op;
        requireRule(op.actor === seat && leads(duel.sides.find(s => s.seat === seat), 'c000002'), '敏锐洞察归属失效');
        if (!draft.locations.get(zoneKey(seat, 'deck')).length && !draft.locations.get(zoneKey(seat, 'graveyard')).length) continue;
        const [cardId] = draw(seat, 1, true), card = draft.cards.get(cardId);
        if (!card) continue;
        const same = hasAttribute(printedPersonal(card.definitionId), attribute);
        event('kaedeCardRevealed', {seat, useId, cardId, definitionId: card.definitionId, same});
        draft.duel = frozen({...draft.duel, kaedeReveal: {seat, id: cardId, definitionId: card.definitionId}});
        if (!same) {
          move({seat, cardId, from: 'hand', to: 'graveyard', reason: 'card-effect', cardEffect: true});
          refill(seat);
          changeRhythm({seat, delta: 2});
        }
      } else if (op.type === 'lyrMill' || op.type === 'lyrRestore') {
        const duel = currentTask(op), side = duel.sides.find(s => s.seat === op.actor), card = draft.cards.get(op.cardId);
        requireRule(side.lyrOrigin && side.lyrOptionTurn === duel.turn && side.lyrRounds.lyrReturn === duel.round
          && card && !card.use && !card.public, '本源归还凭据失效');
        const {seat, id: cardId} = card;
        if (op.type === 'lyrMill') {
          requireRule(seat === op.actor && card.zone === 'deck', '本源送墓区域失效');
          move({seat, cardId, from: 'deck', to: 'graveyard', reason: 'card-effect', cardEffect: true});
          refill(seat);
          shuffleDeck(seat, 'lyr-return', op.entryId);
        } else {
          requireRule(card.zone === 'removed' && !card.exile?.hidden, '本源归还对象失效');
          move({seat, cardId, from: 'removed', to: 'deck', reason: 'lyr-return', lyrRestore: true});
        }
      } else if (op.type === 'lyrExchange' || op.type === 'lyrAwaken') {
        const duel = currentTask(op), seat = op.actor, side = duel.sides.find(s => s.seat === seat);
        requireRule(duel.task.kind === op.type && duel.task.seat === seat || draft.chains.get(draft.settlingChain)?.entries.some(e =>
          e.id === op.entryId && e.candidate.sourceId === 'system:' + op.type && e.candidate.seat === seat), '世界解放者链环失效');
        if (!liberator(side)) continue;
        if (op.type === 'lyrExchange') {
          const {cardId, attributes} = op, card = draft.cards.get(cardId);
          requireRule(duel.seat === seat && duel.phase === 'main1' && side.lyrExchangeTurn === duel.turn && card?.seat === seat
            && card.zone === 'hand' && !card.use, '里尔亚斯送墓资格失效');
          move({seat, cardId, from: 'hand', to: card.public ? 'publicGraveyard' : 'graveyard', reason: 'card-effect', cardEffect: true});
          const lyrTypes = [...new Set([...(side.lyrTypes ?? []), ...attributes])];
          draft.duel = frozen({...draft.duel, sides: updateSide(draft.duel, seat, {lyrTypes})});
          event('lyrExchanged', {seat, cardId, lyrTypes});
        } else {
          requireRule(side.lyrAwakenTurn === duel.turn && side.lyrTypes?.length >= 4, '自我之源不足');
          const lyrAttack = side.lyrTypes.length;
          draft.duel = frozen({...duel, sides: updateSide(duel, seat, {lyrTypes: []})});
          changeResource({...op, seat, field: 'attack', delta: lyrAttack});
          // 本源在抽牌之后生效。补牌后仍无可抽牌也完成切换。
          refill(seat);
          if (draft.locations.get(zoneKey(seat, 'deck')).some(id => drawEligible(draft.cards.get(id)))) draw(seat, 1, true);
          draft.duel = frozen({...draft.duel, sides: updateSide(draft.duel, seat, {lyrOrigin: true, lyrAttack})});
          event('lyrAwakened', {seat, lyrAttack});
        }
      } else if (op.type === 'xhzEndPayment') {
        const duel = currentTask(op), {seat, paid} = op, side = duel.sides.find(s => s.seat === seat);
        const owed = [duel.seat, this.#players.next(duel.seat)].find(id => {
          const candidate = duel.sides.find(s => s.seat === id);
          return hasSpecial(candidate.team, 'c000017') && candidate.xhzPaymentTurn !== duel.turn;
        });
        requireRule(duel.phase === 'end' && duel.task.kind === 'advance' && owed === seat && side
          && Number.isSafeInteger(paid) && paid >= 0 && paid <= Math.max(0, draft.rhythm.get(seat).value)
          && (!paid || side.sync < side.syncMax), 'XHZD 结束付款资格失效');
        const recovered = Math.min(side.syncMax - side.sync, paid * 2);
        if (paid) {
          changeRhythm({seat, delta: -paid, cost: true});
          changeResource({...op, field: 'sync', delta: recovered});
        }
        draft.duel = frozen({...draft.duel, sides: updateSide(draft.duel, seat, {xhzPaymentTurn: duel.turn})});
        event('xhzEndPayment', {seat, paid, recovered});
      } else if (op.type === 'yuReveal') {
        const duel = currentTask(op), {seat} = duel;
        requireRule(op.actor === seat && duel.phase === 'prepare' && ordinaryYu(duel.sides.find(side => side.seat === seat)), '公开手牌归属失效');
        requireRule(!duel.yuReveal, '手牌已公开');
        // 只公开本回合此刻仍在手中的这批牌，离手后即使原卡返回也不继承。
        const cards = draft.locations.get(zoneKey(seat, 'hand')).map(id => ({id, visit: draft.cards.get(id).zoneVisit ?? 0}));
        draft.duel = frozen({...duel, ...(!this.#localChain ? {sides: updateSide(duel, seat, {yuTurn: duel.turn})} : {}), yuReveal: {seat, turn: duel.turn, taskId: op.taskId, cards}});
        event('yuHandRevealed', {seat, count: cards.length});
      } else if (op.type === 'temporaryExile') {
        const duel = currentTask(op), card = draft.cards.get(op.target.id), source = draft.cards.get(op.sourceId);
        const actor = duel.sides.find(s => s.seat === op.actor), warrant = op.kind === 'warrant';
        const link = draft.chains.get(draft.settlingChain)?.entries.find(e=>e.id===op.entryId);
        requireRule(warrant ? source?.use?.entryId===op.entryId && useSeat(source)===op.actor
          && (source.use.executionId ?? source.use.effectiveUse?.definitionId ?? source.definitionId)==='c000116'
          : op.kind==='yui' && leads(actor,'c000005') && link?.trigger?.ability==='yui-exile'
            && link.candidate.seat===op.actor && link.trigger.subject===op.target.seat, '临时移出的来源失效');
        if (!card || warrant && card.seat === op.actor || !Object.entries(breakReceipt(card)).every(([k, v]) => op.target[k] === v)
          || !(warrant ? card.zone === 'hand' && !card.public && !card.use : canBreak(card, printedItem))) continue;
        const exile = {id: op.entryId + ':' + op.kind, kind: warrant ? 'action' : 'turn',
          until: warrant ? Math.max(1, duel.actions[card.seat]) + 3 : duel.turn, to: card.zone,
          hidden: false,
          ...(card.zone === 'faceDown' && card.setTurn !== undefined ? {setTurn: card.setTurn} : {})};
        move({seat: card.seat, cardId: card.id, from: card.zone, to: 'removed', reason: 'temporary-exile', exile});
        if (!card.public) event('cardTemporarilyExiled', {seat: card.seat, cardId: card.id, ...exile});
      } else if (op.type === 'returnTurnExiles') {
        const duel = currentTask(op);
        requireRule(duel.phase === 'end' && duel.task.kind === 'advance', '回合结束返还时点失效');
        returnExiles('turn', duel.seat, duel.turn);
      } else if (op.type === 'edwardStart') {
        const duel = currentTask(op), side = duel.sides.find(s => s.seat === op.seat);
        requireRule(duel.task.kind === 'edwardBreak' && duel.seat === op.seat && duel.phase === 'main1'
          && leads(side, 'c000012') && countRole(side.team, '破坏者') >= 3 && side.edwardAction !== duel.turn, '露璐缇雅主动资格失效');
        draft.duel = frozen({...duel, sides: updateSide(duel, op.seat, {edwardAction: duel.turn})});
      } else if (op.type === 'edwardBonus') {
        const duel = currentTask(op), side = duel.sides.find(s => s.seat === op.actor);
        requireRule(duel.seat === op.actor && leads(side, 'c000012') && side.edwardFees?.turn === duel.turn, '露璐缇雅同费奖励失效');
        const count = side.edwardFees.count + 1, serial = duel.serial + 1;
        const attack = makeModifier(duel, 'modifier-' + serial, {seat: op.actor, kind: 'attack', value: 1, duration: {kind: 'turn'}});
        draft.duel = frozen({...duel, serial, modifiers: [...duel.modifiers, attack],
          sides: updateSide(duel, op.actor, {edwardFees: {...side.edwardFees, count}})});
        changeRhythm({seat: op.actor, delta: 1});
        event('edwardBonus', {seat: op.actor, count, useId: op.useId});
      } else if (op.type === 'breakHand') {
        currentTask(op);
        const card = draft.cards.get(op.target.id);
        if (card?.zone !== 'hand' || card.use || !Object.entries(breakReceipt(card)).every(([k, v]) => op.target[k] === v)) continue;
        move({seat: card.seat, cardId: card.id, from: 'hand', to: card.public ? 'publicGraveyard' : 'graveyard', reason: 'destroy'});
        refill(card.seat);
      } else if (op.type === 'showEncore') {
        currentTask(op);
        const source = draft.cards.get(op.cardId), hold = source?.use?.showHold, card = draft.cards.get(hold?.id);
        requireRule(source?.definitionId === 'c000065' && source.use?.entryId === op.entryId && hold
          && card?.zone === 'graveyard' && card.graveEntries === hold.graveEntries, '拿手好戏追加目标失效');
        move({seat: card.seat, cardId: card.id, from: 'graveyard', to: 'removed', reason: 'show-exile'});
        map('cards').set(source.id, frozen({...source, use: {...source.use, showDestroy: true}}));
        refill(card.seat);
      } else if (op.type === 'phaseTimingOpen') {
        const duel = currentTask(op), advance = duel.phaseAdvance;
        requireRule(advance?.fact === op.fact && !advance.opened && !draft.settlingChain, '阶段响应归属无效');
        draft.duel = frozen({...duel, phaseAdvance: {...advance, opened: true}});
      } else if (['duelPhase', 'duelTurnEnd', 'phaseAdvanceRequest'].includes(op.type)) {
        const {phaseAdvance, ...duel} = currentTask(op), task = duel.task;
        requireRule(duel?.status === 'playing' && task && task.id === op.taskId && task.phase === duel.phase && task.turn === duel.turn, '回合推进任务失效');
        const base = duel.phase === 'roll' ? rollExit(duel) : duel.phase === 'end' ? 'prepare' : phaseAfter(duel.phase);
        const to = plannedPhase(duel), turnEnd = to === 'prepare';
        const requested = op.type === 'duelTurnEnd' ? 'prepare' : op.phase;
        requireRule(task.kind === (duel.phase === 'roll' ? 'roll' : 'advance') && to
          && requested === (phaseAdvance ? to : base)
          && (duel.phase !== 'roll' || task.rollNo === (duel.rollStage?.index ?? 1)), '阶段次序无效');
        if (op.type === 'phaseAdvanceRequest') {
          requireRule(this.#localChain && !phaseAdvance, '阶段推进已登记或不可用');
          const advance = {fact: timingBatch(), taskId: task.id, seat: duel.seat, turn: duel.turn, from: duel.phase, to, turnEnd};
          draft.duel = frozen({...duel, phaseAdvance: advance});
          event('phaseAdvancePending', advance);
          continue;
        }
        if (phaseAdvance || op.fact) requireRule(phaseAdvance?.opened && phaseAdvance.fact === op.fact && phaseAdvance.to === to
          && !draft.settlingChain, '阶段推进凭据失效');
        if (!turnEnd) {
          let phaseClock = duel;
          if (duel.kickRoll) { const {kickRoll,...rest}=duel; phaseClock=rest; }
          if (to === 'roll' && duel.phase !== 'main1') {
            const queue = duel.rollQueue.slice(), i = queue.findIndex(row => row.seat === duel.seat);
            requireRule(i >= 0, '缺少本次追加投掷阶段');
            const [row] = queue.splice(i, 1);
            const rollStage = {index: (duel.rollStage?.index ?? 1) + 1, source: row.source};
            const rollHistory = [...(duel.rollHistory ?? []), {source: row.source, exit: base}];
            phaseClock = {...phaseClock, rollStage, rollHistory, rollQueue: queue, rollExit: base};
          }
          draft.duel = frozen({...phaseClock, phase: to, modifiers: duel.modifiers.filter(m => m.clock !== 'phase')});
          event('phaseChanged', {phase: to, seat: duel.seat, ...(to === 'roll' && phaseClock.rollStage ? {rollStage: phaseClock.rollStage} : {})});
        } else {
          const count = draft.locations.get(zoneKey(duel.seat, 'hand')).filter(id => !handLimitExempt(draft.cards.get(id).definitionId)).length;
          requireRule(count <= 6, '手牌尚未弃到上限');
          for (const card of draft.cards.values()) if (card.seal?.turn === duel.turn) {
            const {seal: _seal, ...unsealed} = card;
            map('cards').set(card.id, frozen(unsealed));
            if (card.zone === 'permanent') ringCap(card, card.seat, 2);
            event('cardUnsealed', {cardId: card.id, reason: 'turn-end'});
          }
          const seat = this.#players.next(duel.seat), round = duel.round + Number(seat === duel.firstSeat);
          const {yuReveal, rollStage: _stage, rollHistory: _history, rollExit: _exit, ...next} = duel;
          if (yuReveal) event('yuHandHidden', {seat: yuReveal.seat});
          draft.duel = frozen({...next, phase: 'prepare', turn: duel.turn + 1, round, seat,
            sides: updateSide(duel, seat, {sacrificed: 0}).map(s=>{
              if(!s.orderLock && !s.sacrificeBonus)return s;
              const nextSide={...s};
              if(s.orderLock?.round<round)delete nextSide.orderLock;
              if(s.seat===duel.seat && s.sacrificeBonus<=duel.actions[s.seat])delete nextSide.sacrificeBonus;
              return nextSide;
            }), actions: {...duel.actions, [seat]: duel.actions[seat] + 1}});
          const clock = draft.duel;
          for (const m of clock.modifiers) if (m.kind==='orderCap' && !modifierActive(clock,m,[]))
            changeCap(m.seat,-m.value);
          draft.duel = frozen({...clock, modifiers: clock.modifiers.filter(m => m.clock === 'graveyard' || modifierActive(clock, m, []))});
          event('turnStarted', {seat, round, action: draft.duel.actions[seat], phase: 'prepare'});
          if (duel.modifiers.some(m=>m.kind==='yuGrey')) returnExiles('turn',duel.seat,duel.turn);
          returnExiles('action', seat, draft.duel.actions[seat]);
        }
      } else if (op.type === 'walkPlan') {
        const duel = currentTask(op);
        requireRule(!draft.walks.has(op.id) && Number.isSafeInteger(op.distance) && op.distance > 0
          && duel.sides.some(s => s.seat === op.seat && s.position.kind === 'tile'), '移动意图无效');
        map('walks').set(op.id, frozen({id: op.id, taskId: op.taskId, entryId: op.entryId, seat: op.seat,
          distance: op.distance, revision: 0, drinkOwner: null, timing: null, stopped: false, modifiers: []}));
      } else if (op.type === 'walkOpen' || op.type === 'walkDone') {
        const duel = currentTask(op), walk = draft.walks.get(op.id);
        requireRule(walk?.taskId === op.taskId && walk.entryId === op.entryId, '移动意图归属冲突');
        if (op.type === 'walkDone') {
          // 只记录本次已经确定的距离与公开修正种类，不改变移动结算。
          if (walk.steps && Number.isInteger(op.distance)) {
            const kinds = duel.modifiers.filter(m => op.modifiers.includes(m.id)).map(m => m.kind);
            if (kinds.length || op.cheer || walk.distance !== op.distance)
              event('walkSummary', {seat:walk.seat, steps:walk.steps, distance:op.distance, kinds, cheer:op.cheer});
          }
          map('walks').delete(walk.id);
        } else {
          requireRule(!walk.stopped && (op.timing === 'appeared' && walk.timing === null
            || op.timing === 'starting' && walk.timing === 'appeared'), '移动响应时点失效');
          movementModifiers(duel, walk.seat, op.modifiers, false);
          map('walks').set(walk.id, frozen({...walk, steps:op.steps, timing: op.timing, modifiers: op.modifiers, allowStop: op.allowStop === true}));
        }
      } else if (op.type === 'boundWalk') {
        const duel = currentTask(op), walk = draft.walks.get(op.id);
        requireRule(walk?.entryId === op.entryId && !walk.stopped, '绑定的移动意图已结束');
        const response = spendResponse(op, 'walk', walk.seat);
        if (op.stop) {
          draft.duel = frozen(consumeMovement(duel, walk.seat, walk.modifiers));
          map('walks').set(walk.id, frozen({...walk, stopped: true}));
          event('movementInterrupted', {movementId: walk.id, seat: walk.seat, timing: walk.timing,
            entryId: op.responseId, cardId: response.sourceId});
        } else if (op.delta) {
          const distance = Math.max(0, walk.distance + op.delta), revision = walk.revision + 1;
          map('walks').set(walk.id, frozen({...walk, distance, revision, drinkOwner: response.definitionId === 'c000121'
            ? response.seat : walk.drinkOwner}));
          event('walkChanged', {movementId: walk.id, timing: walk.timing, before: walk.distance, distance, revision, cardId: response.sourceId});
        }
      } else if (op.type === 'walkStop' || op.type === 'walkEdit') {
        const duel = currentTask(op), walk = draft.walks.get(op.walkId), use = draft.cards.get(op.cardId)?.use;
        requireRule(walk?.taskId === op.taskId && use?.walkId === walk.id && use.entryId === op.entryId
          && use.windowId === walk.id + ':' + walk.timing
          && draft.chains.get(use.windowId)?.entries.some(e => e.id === op.entryId && e.state === 'running'), '中断链环与移动意图归属冲突');
        if (walk.stopped) continue;
        if (op.type === 'walkEdit') {
          requireRule(Number.isSafeInteger(use.walkRevision) && Number.isSafeInteger(op.delta), '位移数量修正无效');
          if (walk.revision !== use.walkRevision) continue;
          const distance = Math.max(0, walk.distance + op.delta);
          requireRule(Number.isSafeInteger(distance), '位移超出整数范围');
          if (distance === walk.distance) continue;
          const revision = walk.revision + 1, drinkOwner = op.drink ? op.seat : walk.drinkOwner;
          map('walks').set(walk.id, frozen({...walk, distance, revision, drinkOwner}));
          event('walkChanged', {movementId: walk.id, timing: walk.timing, before: walk.distance, distance, revision, cardId: op.cardId});
        } else stopWalk(duel, walk, op.entryId, op.cardId);
      } else if (op.type === 'movementBegin') {
        const duel = consumeMovement(currentTask(op), op.seat, op.modifiers ?? [], true);
        const side = duel.sides.find(s => s.seat === op.seat);
        requireRule(side && Array.isArray(op.path) && op.path.length && op.path.every(validPosition), '移动路径或座位无效');
        const serial = duel.serial + 1, move = {id: 'movement-' + serial, taskId: op.taskId, entryId: op.entryId,
          seat: op.seat, mode: textId(op.mode, '移动类型'), from: side.position, path: op.path, index: 0, state: 'running',
          ...(op.trackEncounters || op.seat === duel.seat && leads(side, 'c000015') && isCountedWalk(op) ? {encounters: []} : {})};
        draft.duel = frozen({...duel, serial, movements: [...duel.movements, move]}); event('movementStarted', move);
      } else if (op.type === 'movementStep' || op.type === 'movementFinish') {
        const duel = currentTask(op), move = duel.movements.find(m => m.id === op.id);
        requireRule(move?.state === 'running' && move.taskId === op.taskId && move.entryId === op.entryId, '移动任务归属失效');
        let sides = duel.sides, modifiers = duel.modifiers, queue = duel.queue, updated;
        if (op.type === 'movementStep') {
          const position = move.path[move.index];
          requireRule(move.index === op.index && position?.id === op.position.id && position.kind === op.position.kind, '移动步序或位置不符');
          sides = updateSide(duel, move.seat, {position}); updated = {...move, index: move.index + 1};
          if (move.encounters) updated.encounters = [...move.encounters, ...duel.sides.filter(side => side.seat !== move.seat
            && side.position.kind === position.kind && side.position.id === position.id)
            .map(side => ({seat: side.seat, index: updated.index, position}))];
          queue = countRuler(duel, updated);
          event('movementStep', {id: move.id, seat: move.seat, position, index: updated.index});
          if (op.roadblock) {
            const block = modifiers.find(m => m.id === op.roadblock);
            requireRule(move.mode === 'walk' && updated.index === move.path.length && position.kind === 'tile'
              && block?.kind === 'roadblock' && block.value === position.id, '路障消费归属失效');
            modifiers = modifiers.filter(m => m !== block);
            event('roadblockUsed', {id: block.id, movementId: move.id, tile: position.id, seat: block.seat});
          }
        } else {
          requireRule(move.index === move.path.length, '移动尚未抵达');
          occurred(undefined, '移动');
          updated = {...move, state: 'completed'}; event('movementFinished', updated);
          if (isCountedWalk(updated) && (leads(sides.find(s => s.seat === move.seat), 'c000008')
            || move.seat === duel.seat && leads(sides.find(s => s.seat === move.seat), 'c000015'))) {
            queue = queue.slice();
            sides = countedMovement(duel, updated, queue);
          }
          if (['walk', 'knockback'].includes(move.mode) && move.index >= 5 && sides.find(s => s.seat === move.seat).team[0] === 'c000026') {
            queue = [...queue, {kind: 'trigger-batch', fact: timingBatch(), seat: duel.seat, offers: [{id:'sena-walk', seat:move.seat,
              turn:duel.turn, definitionId:'c000026', key:'戏水:位移伤害', mandatory:false, target:this.#players.next(move.seat)}]}];
          }
          const side = sides.find(s => s.seat === move.seat), {seat, from, path} = move, end = path.at(-1);
          const steps = side.kaedeWalk?.turn === duel.turn ? side.kaedeWalk.steps : 0;
          if (leads(side, 'c000025') && isCountedWalk(updated) && steps < 8) {
            const next = steps + updated.index;
            sides = updateSide({...duel, sides}, seat, {kaedeWalk: {turn: duel.turn, steps: next}});
            if (next >= 8) queue = [...queue, {kind:'trigger-batch',seat:duel.seat,fact:timingBatch(),
              offers:[{id:'kaede-eight',seat,definitionId:'c000025',key:'水着枫:满八格回收',turn:duel.turn,mandatory:false}]}];
          }
          if (hasSpecial(side.team, 'c000015') && isCountedWalk(updated)) {
            const prior = side.springWalk?.turn === duel.turn ? side.springWalk.steps : 0, total = prior + updated.index;
            const live = sides.find(s => s.seat === seat);
            sides = sides.map(s => s !== live ? s : {...s, springWalk:{turn:duel.turn,steps:total}});
            const offers = [6,12,18,30].filter(t => prior<t && total>=t).map(unit => ({id:'spring-draw',unit,
              seat,turn:duel.turn,definitionId:'c000015',key:'小春:位移'+unit+'格抽牌',mandatory:false,when:draft.roleMoment}));
            if (offers.length) queue = [...queue,{kind:'trigger-batch',fact:timingBatch(),seat:duel.seat,offers}];
          }
        }
        draft.duel = frozen({...duel, sides, modifiers, queue, movements: duel.movements.map(m => m === move ? updated : m)});
      } else if (op.type === 'movementHalt') {
        const duel = currentTask(op);
        requireRule(Array.isArray(op.seats), '终止移动座位无效');
        for (const seat of op.seats) this.#players.at(seat);
        const entry = draft.chains.get(draft.settlingChain)?.entries.find(e => e.id === op.entryId && e.state === 'running');
        const source = draft.cards.get(entry?.candidate.sourceId), use = source?.use, walk = draft.walks.get(use?.walkId);
        if (source?.definitionId !== 'c000153' || !walk?.allowStop || walk.stopped || !op.seats.includes(walk.seat)) continue;
        requireRule(walk.taskId === op.taskId && source.seat === op.actor && use.entryId === op.entryId
          && use.windowId === walk.id + ':' + walk.timing, '大风的移动意图归属冲突');
        stopWalk(duel, walk, op.entryId, source.id);
      } else if (op.type === 'modifierAdd' || op.type === 'modifierRemove') {
        const duel = currentTask(op);
        if (op.type === 'modifierAdd') {
          const {seat} = op.spec;
          if (isNegativeModifier(op.spec) && op.actor && frostImmune(duel.sides.find(s => s.seat === seat), op.actor)) continue;
          const serial = duel.serial + 1, mod = makeModifier(duel, 'modifier-' + serial, op.spec);
          const modifiers = duel.modifiers.filter(m => !mod.replace || m.seat !== mod.seat || m.kind !== mod.kind);
          // 实际施加、改变持续时间才推进时点。免疫、等值覆盖及消耗清理不占时点。
          const replaced = mod.replace && duel.modifiers.filter(m => !modifiers.includes(m));
          const same = replaced?.length === 1 && replaced[0].clock === mod.clock && replaced[0].sourceId === mod.sourceId
            && JSON.stringify(replaced[0].expires) === JSON.stringify(mod.expires)
            && JSON.stringify(replaced[0].value) === JSON.stringify(mod.value);
          if (!same && !op.cost) occurred(op.roleBatch, '状态变化');
          draft.duel = frozen({...duel, serial, modifiers: [...modifiers, mod]}); event('modifierAdded', mod);
          if(mod.kind==='orderCap') changeCap(seat,mod.value);
        } else {
          requireRule(duel.modifiers.some(m => m.id === op.id && m.kind !== 'moveFixed'), '未知或不可移除的修正来源');
          draft.duel = frozen({...duel, modifiers: duel.modifiers.filter(m => m.id !== op.id)}); event('modifierRemoved', {id: op.id});
        }
      } else if (op.type === 'duelResource') {
        changeResource(op);
      } else if (op.type === 'domainDraw') {
        const duel = currentTask(op), {seat} = op, side = duel.sides.find(s => s.seat === seat);
        requireRule(duel.task.kind === 'draw' && duel.task.seat === seat && side.paidDrawTurn !== duel.turn
          && side.team.includes('c000011') && op.discounted === domainActive({duel, cards: []}, seat), '领域抽牌优惠已失效');
        draft.duel = frozen({...duel, sides: updateSide(duel, seat, {paidDrawTurn: duel.turn})});
      } else if (op.type === 'duelCheck') {
        const duel = currentTask(op), result = victory(duel.sides);
        if (result) {
          draft.duel = frozen({...duel, status: 'finished', result}); event('duelFinished', result);
        }
      } else if (op.type === 'duelEnqueue' || op.type === 'duelDequeue') {
        const duel = currentTask(op);
        if (op.type === 'duelEnqueue') {
          const step = op.step;
          if (step.kind === 'roll-phase') {
            const {seat, source} = step;
            requireRule(duel.sides.some(s => s.seat === seat)
              && ['initiative','c000059','c000067','c000096','again'].includes(source), '追加投掷阶段来源无效');
            // 只公开收益人与已公开来源。非回合玩家的记录保留至其自己的投掷阶段。
            const next = {...duel, rollQueue: [...(duel.rollQueue ?? []), {seat, source}]};
            if (duel.phaseAdvance) {
              const to = plannedPhase(next);
              next.phaseAdvance = {...duel.phaseAdvance, to, turnEnd: to === 'prepare'};
            }
            draft.duel = frozen(next);
            event('rollPhaseGranted', {seat, source, nextTurn: seat !== duel.seat});
            continue;
          }
          draft.duel = frozen({...duel, queue: op.front ? [step, ...duel.queue] : [...duel.queue, step]});
        }
        else {
          const index = op.index ?? 0;
          requireRule(Number.isInteger(index) && index >= 0 && index < duel.queue.length, '没有派生任务');
          draft.duel = frozen({...duel, queue: duel.queue.filter((_, i) => i !== index)});
        }
      } else if (op.type === 'sideSet') {
        const duel = currentTask(op), {seat, field, value} = op;
        requireRule(['rideAction', 'airportAction', 'boardingTile','yuPaidTurn','yuSkipDraw','yuRecovery','xhzPaymentTurn'].includes(field) && (value === null || Number.isInteger(value)), '座位时钟字段无效');
        draft.duel = frozen({...duel, sides: updateSide(duel, seat, {[field]: value})}); event('sideMarker', {seat, field, value});
      } else if (op.type === 'initiativeSpend' || op.type === 'purgeStart') {
        const duel = currentTask(op), {seat} = op, side = duel.sides.find(s => s.seat === seat);
        const spend = op.type === 'initiativeSpend';
        requireRule(duel.seat === seat && ['main1', 'main2'].includes(duel.phase)
          && duel.task.kind === (spend ? 'initiative' : 'purge') && leads(side, spend ? 'c000015' : 'c000014'), '角色主动时点失效');
        if (spend) {
          const paid = initiativeCost(side, duel.turn);
          reject((side.initiative ?? 0) >= paid && paid === op.amount, '先机支出失效', 'insufficient-cost');
          const initiativeUse = {turn: duel.turn, count: (side.initiativeUse?.turn === duel.turn ? side.initiativeUse.count : 0) + 1};
          draft.duel = frozen({...duel, sides: updateSide(duel, seat, {initiative: side.initiative - paid, initiativeUse})});
          event('initiativeSpent', {seat, paid, remaining: side.initiative - paid});
        } else {
          reject(side.purgePhase !== duel.turn + ':' + duel.phase, '整肃本回合已发动');
          draft.duel = frozen({...duel, sides: updateSide(duel, seat, {purgeTurn: duel.turn, purgePhase: duel.turn + ':' + duel.phase})});
        }
      } else if (['flightStart', 'flightStep', 'sandReveal', 'sandPair', 'sandFinish', 'watermelonRecover'].includes(op.type)) {
        const duel = currentTask(op), {actor: seat, entryId} = op;
        const source = draft.cards.get(op.cardId);
        const definitionId = op.type.startsWith('flight') ? 'c000051' : op.type.startsWith('sand') ? 'c000075' : 'c000074';
        requireRule(useSeat(source) === seat && source.definitionId === definitionId && source.use?.entryId === entryId,
          'D4 处理来源归属失效');
        if (op.type === 'watermelonRecover') {
          requireRule(source.zone === 'graveyard' && source.use.watermelonCost, '西瓜墓地绑定已失效');
          move({seat, cardId: source.id, from: 'graveyard', to: 'hand', reason: 'self-recovery', cardEffect: true});
          refill(seat);
        } else if (op.type === 'flightStart') {
          const {position} = duel.sides.find(s => s.seat === seat);
          requireRule(source.zone === 'inUse' && position.kind === 'tile' && [1, -1].includes(op.direction)
            && duel.flight?.state !== 'flying' && duel.flight?.entryId !== entryId, '泳圈发动归属失效');
          const flight = {id: entryId + ':flight', taskId: op.taskId, entryId, seat, direction: op.direction,
            origin: position.id, tile: position.id, misses: 0, hits: [], steps: [], state: 'flying'};
          draft.duel = frozen({...duel, flight});
          event('flightStarted', flight);
        } else if (op.type === 'flightStep') {
          const flight = duel.flight;
          requireRule(source.zone === 'inUse' && flight?.entryId === entryId && flight.state === 'flying'
            && flight.id === op.id && flight.steps.length === op.index, '泳圈步序失效');
          const tile = nextFlightTile(flight.tile, flight.direction), target = flightContact(duel.sides, flight, tile);
          const misses = target ? 0 : flight.misses + 1, step = {tile, target, misses};
          const updated = {...flight, tile, misses, hits: target ? [...flight.hits, target] : flight.hits,
            steps: [...flight.steps, step], state: misses === 4 ? 'destroyed' : 'flying'};
          draft.duel = frozen({...duel, flight: updated});
          event('flightStepped', {id: flight.id, ...step});
          if (misses === 4) event('flightDestroyed', {id: flight.id, tile});
        } else {
          const deckKey = zoneKey(seat, 'deck'), handKey = zoneKey(seat, 'hand');
          const sand = duel.sandcastle ?? {seat, taskId: op.taskId, entryId, pairs: []};
          requireRule(source.zone === 'inUse' && sand.entryId === entryId && sand.taskId === op.taskId, '沙堡暂存归属失效');
          if (op.type === 'sandReveal') {
            requireRule(!sand.top, '须先处理当前亮牌');
            refill(seat);
            const top = draft.locations.get(deckKey)[0] ?? null;
            draft.duel = frozen({...draft.duel, sandcastle: {...sand, top}});
            if (top) event('sandRevealed', {seat, cardId: top, definitionId: draft.cards.get(top).definitionId});
          } else {
            requireRule(duel.sandcastle, '沙堡尚未开始');
            const top = draft.cards.get(sand.top), hand = draft.locations.get(handKey);
            const matches = card => card?.seat === seat && card.zone === 'hand' && !card.public && !card.use
              && sandMatches(printedPersonal(top?.definitionId), printedPersonal(card.definitionId));
            if (op.type === 'sandFinish') {
              requireRule(!hand.some(id => matches(draft.cards.get(id))), '仍有卡可以配对');
              finishSand(sand, false);
            } else {
              const match = draft.cards.get(op.matchId), at = hand.indexOf(op.matchId), deck = draft.locations.get(deckKey);
              requireRule(top?.id === deck[0] && at >= 0 && matches(match), '沙堡配对已失效');
              map('locations').set(deckKey, Object.freeze(deck.slice(1)));
              map('locations').set(handKey, Object.freeze(hand.filter(id => id !== match.id)));
              map('cards').set(top.id, frozen({...top, zone: 'sand-aside'}));
              map('cards').set(match.id, frozen({...match, zone: 'sand-aside'}));
              draft.duel = frozen({...duel, sandcastle: {...sand, top: null, pairs: [...sand.pairs, {top, match, at}]}});
              event('sandPaired', {seat, top: top.id, match: match.id, count: sand.pairs.length + 1});
            }
          }
        }
      } else if (op.type === 'publicTake') {
        const duel = currentTask(op), {pool, seat} = op, side = duel.sides.find(s => s.seat === seat);
        requireRule(side && ['gift', 'event', 'music', 'omikuji'].includes(pool), '公共池无效');
        let definitionId, pools = duel.pools, changes = {}, bonus = false, resonance = false;
        if (['music','event'].includes(pool) && duel.modifiers.some(m=>m.kind==='yuGrey')) continue;
        if (pool === 'music') {
          if (side.musicIndex >= 6) continue;
          definitionId = 'c000' + (143 + side.musicIndex); changes.musicIndex = side.musicIndex + 1;
        } else {
          let list = pools[pool];
          resonance = pool === 'gift' && draft.locations.get(zoneKey(seat, 'permanent'))
            .some(id => draft.cards.get(id).definitionId === 'c000080' && activePermanent(duel, draft.cards.get(id)));
          const iori = pool === 'gift' && side.team[0] === 'c000016';
          const eligible = id => (!resonance || id !== 'c000137') && (!iori || id !== 'c000138');
          const luck = rioLuck(side) && ['gift', 'omikuji'].includes(pool);
          const forced = luck ? pool === 'gift' ? 'c000141' : 'c000159'
            : pool === 'gift' && op.forceHarmony === true ? 'c000141' : null;
          if (!list.length && pool !== 'event') {
            const start = pool === 'gift' ? 137 : 159, count = pool === 'gift' ? 6 : 7;
            list = shuffle(Array.from({length: count}, (_, i) => 'c000' + (start + i)), {purpose: 'public-pool', pool});
            event('publicPoolShuffled', {pool});
          }
          if (!list.length) continue;
          if (pool === 'gift' && !forced && !list.some(eligible)) {
            const refill = ['c000137', 'c000138', 'c000139', 'c000140', 'c000141', 'c000142'].filter(eligible);
            list = [...list, ...shuffle(refill, {purpose: 'public-pool', pool})];
            event('publicPoolShuffled', {pool, eligibleOnly: true});
          }
          const candidates = list.map((id, i) => eligible(id) ? i : -1).filter(i => i >= 0);
          const excluded = [];
          if (op.filterGift) {
            requireRule(pool === 'gift' && leads(side, 'c000027') && !forced && candidates.length >= 3, '馈赠筛选资格无效');
            for (let i = 0; i < 2; i++) excluded.push(candidates.splice(random(candidates.length,
              {purpose: 'rio-gift-filter', seat, entryId: op.entryId}), 1)[0]);
            event('giftFiltered', {seat, skipped: excluded.map(i => list[i])});
          }
          const index = forced ? list.indexOf(forced) : candidates[0];
          definitionId = forced ?? list[index];
          pools = {...pools, [pool]: list.filter((_, i) => i !== index)};
          if (luck) changes.rioLuck = pool;
          if (pool === 'gift') {
            const misses = definitionId === 'c000141' ? 0 : side.giftMisses + 1;
            bonus = misses === 6; changes.giftMisses = bonus ? 0 : misses;
          }
        }
        const serial = duel.serial + 1, id = 'public-' + serial;
        if (['music', 'event'].includes(pool)) {
          const player = this.#players.at(seat), key = zoneKey(seat, 'hand');
          map('cards').set(id, frozen({id, seat, ownerId: player.ownerId, zone: 'hand', definitionId, public: true, graveEntries: 0}));
          map('locations').set(key, Object.freeze([...draft.locations.get(key), id]));
        }
        draft.duel = frozen({...duel, pools, serial, sides: updateSide(duel, seat, changes)});
        event('publicObtained', {id, seat, pool, definitionId, bonus, ...(op.originEvent ? {originEvent: true} : {}), ...(resonance ? {resonance: true} : {})});
      } else if (op.type === 'damageStart') {
        const duel = currentTask(op), side = duel.sides.find(s => s.seat === op.spec.target);
        const parent = draft.damage.at(-1);
        requireRule(side && (parent?.id ?? null) === op.parentDamageId && (!parent || parent.taskId === op.taskId)
          && !draft.damage.some(s => s.id === op.damageId), '伤害段父子归属或对象无效');
        const {attackSource, consumeDamageBonuses = [], damageGroup, ...spec} = op.spec;
        if (spec.shieldOnly) spec.base = spec.amount = side.shield;
        // 响应之前占用本回合首段，抵消、护盾及零张公开牌均不返还次数。
        const sourceSide = duel.sides.find(s => s.seat === spec.seat);
        const first = !spec.shieldOnly && !spec.lethal && sourceSide && hasSpecial(sourceSide.team, 'c000018')
          && sourceSide.yunaDamageTurn !== duel.turn;
        if (consumeDamageBonuses.length) {
          const modifiers = duel.modifiers.filter(m => !consumeDamageBonuses.includes(m.id));
          requireRule(duel.modifiers.length - modifiers.length === consumeDamageBonuses.length && spec.amount > 0
            && consumeDamageBonuses.every(id => duel.modifiers.some(m => m.id === id && m.seat === spec.seat
              && (m.kind === 'crownBonus' && spec.kind === 'judgment' || m.kind === 'ruriSummerBonus' && spec.attribute === '热忱'))), '下一段增伤归属失效');
          draft.duel = frozen({...duel, modifiers});
          for (const id of consumeDamageBonuses) event('modifierRemoved', {id});
        }
        const shard = spec.seat !== spec.target && spec.amount > 0 && !spec.immune
          && duel.modifiers.find(m => m.seat === spec.seat && m.kind === 'shardNext');
        let sync = side.sync;
        if (shard) {
          const clock = draft.duel;
          draft.duel = frozen({...clock, modifiers: clock.modifiers.filter(m => m !== shard)});
          event('modifierRemoved', {id: shard.id, damageId: op.damageId});
          changeResource({...op, seat: spec.target, field: 'sync', delta: -shard.value});
          sync = Math.max(0, sync - shard.value);
          event('shardSyncLost', {seat: spec.seat, target: spec.target, damageId: op.damageId, actual: side.sync - sync});
          if (terminalSeat) break;
          if (spec.lethal) spec.base = spec.amount = sync;
        }
        const pierce = !spec.shieldOnly && attackSource && duel.modifiers.find(m => m.seat === spec.seat && m.kind === 'attackPierce' && m.entryId === op.entryId);
        const shield = applyShield(spec.amount, side.shield, 'hit', pierce?.value);
        const group = this.#localChain && damageGroup ? JSON.stringify([op.entryId, spec.seat, spec.target, damageGroup]) : null;
        const protection = group && draft.damageGroups?.get(group);
        const segment = frozen({id: op.damageId, taskId: op.taskId, entryId: op.entryId, spec, ...(pierce ? {pierce} : {}),
          preview: spec.shieldOnly ? 0 : Math.min(sync, shield.loss), counter: protection?.counter ?? null,
          ...(group ? {group} : {}), ...(protection?.attachments ? {attachments: true} : {})});
        if (first) {
          const latest = draft.duel;
          draft.duel = frozen({...latest, sides: updateSide(latest, spec.seat, {yunaDamageTurn: duel.turn})});
        }
        draft.damage = [...draft.damage, segment];
      } else if (op.type === 'damageAbort') {
        draft.damage = draft.damage.filter(segment => segment.taskId !== op.taskId);
        if (draft.damageGroups) {
          for (const [key, value] of draft.damageGroups) if (value.taskId === op.taskId) map('damageGroups').delete(key);
        }
        if (op.interrupted && draft.duel?.task?.id === op.taskId && draft.duel.sides.some(s => s.team.includes('c000015'))) {
          draft.duel = frozen({...draft.duel, task: {...draft.duel.task, interrupted: true}});
        }
      } else if (op.type === 'boundDamage') {
        currentTask(op);
        const segment = draft.damage.at(-1);
        requireRule(segment?.id === op.damageId && segment.entryId === op.entryId && !segment.counter, '绑定的伤害段已结束');
        const response = spendResponse(op, 'damage', segment.spec.target);
        const id = response.definitionId;
        if (id === 'c000135') {
          const reduction = {cardId: response.sourceId, entryId: op.responseId, seat: response.seat,
            before: segment.spec.amount, amount: Math.floor(segment.spec.amount / 4)};
          draft.damage = [...draft.damage.slice(0, -1), frozen({...segment, reduction})];
          event('damageReduced', {damageId: segment.id, ...reduction});
          changeResource({...op, seat: response.seat, field: 'sync', delta: -3});
        } else if (id !== 'c000133') {
          cancelSegment(segment, id === 'c000038' ? 'punch-sp' : id, id === 'c000104', op.responseId);
        }
      } else if (op.type === 'punchDamageCancel') {
        currentTask(op);
        const segment = draft.damage.at(-1);
        requireRule(segment?.id === op.damageId && segment.entryId === op.entryId
          && (draft.chains.get(segment.id)?.entries.every(e => e.state === 'resolved') ?? true), '拳SP的伤害段尚未就绪');
        const source = punchDamageSource(draft.duel, draft.cards.values(), segment);
        requireRule(source && source.id === op.cardId, '拳SP来源或伤害资格已变化');
        move({...op, seat: source.seat, from: 'graveyard', to: 'removed', reason: 'damage-counter'});
        cancelSegment(segment, 'punch-sp', false, op.entryId);
      } else if (op.type === 'damageCancel') {
        currentTask(op);
        const segment = draft.damage.at(-1), card = draft.cards.get(op.cardId), use = card?.use;
        requireRule(segment?.id === op.damageId && use?.damageId === op.damageId && use.entryId === op.entryId
          && (card.seat === segment.spec.target || card.definitionId === 'c000166') && draft.chains.get(use.windowId)?.entries.some(e => e.id === op.entryId && e.state === 'running'),
          '抵消链环与伤害段归属冲突');
        if (!segment.counter) cancelSegment(segment, op.counter, op.attachments, op.entryId);
      } else if (op.type === 'damageReduce') {
        currentTask(op);
        const segment = draft.damage.at(-1), card = draft.cards.get(op.cardId), use = card?.use;
        requireRule(segment?.id === op.damageId && (use?.executionId ?? card?.definitionId) === 'c000135' && use?.damageId === op.damageId
          && use.entryId === op.entryId && draft.chains.get(use.windowId)?.entries.some(e => e.id === op.entryId && e.state === 'running'),
          '减免链环与伤害段归属冲突');
        if (!segment.counter && !segment.reduction && !segment.spec.immune && segment.spec.amount > 0) {
          const reduction = {cardId: card.id, entryId: op.entryId, seat: card.seat, before: segment.spec.amount,
            amount: Math.floor(segment.spec.amount / 4)};
          draft.damage = [...draft.damage.slice(0, -1), frozen({...segment, reduction})];
          event('damageReduced', {damageId: segment.id, ...reduction});
          changeResource({...op, seat: card.seat, field: 'sync', delta: -3});
        }
      } else if (op.type === 'damageResolved') {
        const duel = currentTask(op), segment = draft.damage.at(-1), serial = duel.serial + 1;
        requireRule(segment?.id === op.damageId && segment.entryId === op.entryId
          && (draft.chains.get(segment.id)?.entries.every(e => e.state === 'resolved') ?? true), '伤害段不能最终化');
        const {maximum, definitionId, sourceId, rollId, yuAttributed, ...spec} = segment.spec;
        const side = duel.sides.find(s => s.seat === spec.target);
        const pierce = duel.modifiers.find(m => m.id === segment.pierce?.id);
        const amount = segment.reduction?.amount ?? spec.amount;
        const {hit, blocked, loss} = applyShield(amount, side.shield, segment.counter || spec.immune ? 'cancelled' : 'hit', pierce?.value);
        const actual = spec.shieldOnly ? 0 : Math.min(side.sync, loss);
        const rewards = actual > 0 ? duel.modifiers.filter(m => m.kind === 'damageRhythm' && m.seat === spec.target
          && modifierActive(duel, m, []) && !duel.damages.some(d => d.damageRewards?.includes(m.id) && sameDamageUse(d, {...spec, entryId: op.entryId, definitionId, sourceId}))) : [];
        const crown = actual > 0 && spec.kind === 'judgment' && [...draft.cards.values()].find(c =>
          c.seat === spec.seat && c.definitionId === 'c000092' && activePermanent(duel, c) && c.crownTurn !== duel.turn);
        const sword = actual >= 5 && [...draft.cards.values()].find(c => c.seat === spec.seat
          && c.definitionId === 'c000086' && activePermanent(duel, c) && c.stay.swordTurn !== duel.turn);
        if (hit) {
          changeResource({...op, seat: spec.target, field: 'shield', delta: -blocked});
          changeResource({...op, seat: spec.target, field: 'sync', delta: -actual});
          if (pierce) {
            draft.duel = frozen({...draft.duel, modifiers: draft.duel.modifiers.filter(m => m.id !== pierce.id)});
            event('modifierRemoved', {id: pierce.id});
          }
        }
        occurred(undefined, '伤害结算');
        const damage = {id: 'damage-' + serial, taskId: op.taskId, entryId: op.entryId, state: 'completed',
          ...spec, amount, hit, blocked, actual, maximum, definitionId, sourceId, rollId, cancelled: segment.counter,
          ...(segment.reduction ? {reduction: segment.reduction} : {}),
          ...(segment.attachments ? {attachmentsCancelled: true} : {}), ...(hit && pierce ? {shieldIgnored: pierce.value} : {}),
          ...(rewards.length ? {damageRewards: rewards.map(m => m.id)} : {}), ...(crown ? {crown: {id: crown.id, stayId: crown.stay.id}} : {}),
          ...(sword ? {sword: {id: sword.id, stayId: sword.stay.id}} : {})};
        draft.damage = draft.damage.slice(0, -1);
        draft.duel = frozen({...draft.duel, serial, damages: [...duel.damages, damage]}); event('damageResolved', damage);
        if (terminalSeat) break;
        if (actual > 0) recordTiming('after-damage', damage, receivedDamageKey(damage));
        // 同一用卡的多段沿用一次回复。实际伤害达标后适用，不进入触发候选。
        if (this.#localChain && actual > 3 && duel.sides.some(s => s.seat === spec.seat && hasSpecial(s.team, 'c000020'))
          && !duel.damages.some(d => d.actual > 3 && sameDamageUse(d, damage))) {
          const clock = draft.duel;
          draft.duel = frozen({...clock, queue: [...clock.queue, {kind: 'direct-sakura', seat: spec.seat}]});
        }
        if (sword && this.#localChain) {
          const clock = draft.duel;
          draft.duel = frozen({...clock, queue: [...clock.queue, {kind: 'direct-sword', seat: spec.seat, damage}]});
        }
        const drink = actual > 0 && !damage.attachmentsCancelled && duel.modifiers.find(m => m.seat === spec.seat
          && m.kind === 'drinkCoin' && modifierActive(duel, m, []));
        if (drink) {
          const clock = draft.duel, step = {kind: 'drink-coin', seat: spec.seat, target: spec.target, damageId: damage.id};
          draft.duel = frozen({...clock, modifiers: clock.modifiers.filter(m => m.id !== drink.id), queue: [...clock.queue, step]});
          event('modifierRemoved', {id: drink.id, damageId: damage.id});
        }
        for (const modifier of rewards) changeRhythm({seat: spec.target, delta: modifier.value, taskId: op.taskId, damageId: damage.id});
      } else if (op.type === 'duelSurrender') {
        requireRule(['playing', 'opening'].includes(draft.duel?.status), '对局已停止');
        const {opening: _opening, yuReveal: _reveal, ...duel} = draft.duel;
        const result = frozen({kind: 'win', winners: [this.#players.next(op.seat)], reason: 'surrender'});
        draft.duel = frozen({...duel, status: 'finished', result});
        event('duelFinished', result);
      } else if (op.type === 'duelStop') {
        requireRule(['playing', 'opening'].includes(draft.duel?.status), '对局已停止');
        const {opening: _opening, yuReveal: _reveal, ...duel} = draft.duel;
        draft.duel = frozen({...duel, status: op.reason}); event('matchEnded', {reason: op.reason});
      } else if (op.type === 'rollStart') {
        requireRule(this.#real && !draft.rolls.has(op.id), '判定身份无效或重复');
        const base = judgmentSpec(op.spec, !!draft.duel), duel = draft.duel;
        const replacement = duel?.modifiers.find(m => m.kind === 'diceReplacement' && m.seat === op.identity.seat);
        if (op.rio) requireRule(rioCanReplace(base) && !replacementApplies(base, replacement)
          && leads(duel?.sides.find(s => s.seat === op.identity.seat), 'c000008'), '里绪替骰资格失效');
        const spec = op.rio ? rioDiceSpec(base) : replacementSpec(base, replacement);
        if (spec.replacement) {
          draft.duel = frozen({...duel, modifiers: duel.modifiers.filter(m => m.id !== replacement.id)});
          event('diceReplacementConsumed', {id: replacement.id, rollId: op.id, seat: op.identity.seat});
        }
        const dice = spec.dice.map(d => { const point = random(d.faces, {...op.identity, rollId: op.id, dieId: d.dieId}) + 1; return {...d, rawPoint: point, point}; });
        const position = duel?.sides.find(side => side.seat === op.identity.seat)?.position;
        const trackOrigin = position?.kind === 'tile' && [...draft.cards.values()].some(c => c.definitionId === 'c000077');
        const roll = frozen({id: op.id, identity: op.identity, spec, dice, revision: 0, state: 'responding',
          ...(op.rio ? {rio: true} : {}),
          ...(trackOrigin ? {originTile: position.id} : {})});
        map('rolls').set(op.id, roll); event('rollStarted', roll);
      } else if (['rollSet', 'rollControl', 'rollOpposite', 'rollPickTotal', 'rollRedo', 'rollFinish', 'rollAbort'].includes(op.type)) {
        const roll = draft.rolls.get(op.rollId);
        if (op.type === 'rollAbort') {
          if (roll?.state === 'responding') { map('rolls').set(roll.id, frozen({...roll, state: 'aborted'})); event('rollAborted', {rollId: roll.id}); }
        } else {
          requireRule(roll?.state === 'responding', '判定已经终结');
          if (['rollSet', 'rollControl', 'rollOpposite'].includes(op.type)) {
            requireRule(roll.revision === op.version, '原结果目标已经失效');
            let budget;
            if (op.type === 'rollControl') {
              currentTask(op);
              budget = controlBudget(roll, {duel: draft.duel, cards: [...draft.cards.values()]});
              requireRule(roll.identity.windowId === op.taskId && budget > 0, '臂章控骰资格失效');
            }
            if (op.type === 'rollOpposite') {
              const duel = currentTask(op);
              requireRule(roll.identity.windowId === op.taskId && leads(duel.sides.find(s => s.seat === roll.identity.seat), 'c000009'),
                '莉莉对立面资格已经失效');
            }
            const values = diceValues(roll.dice, op.type === 'rollOpposite' ? opposingValues(roll, op.ids) : op.values, budget);
            const changed = values.some((v, i) => v.value !== roll.dice[i].point);
            const {resultTotal, ...base} = roll;
            const updated = frozen(changed ? {...base, revision: roll.revision + 1, dice: roll.dice.map((d, i) => ({...d, point: values[i].value}))} : roll);
            map('rolls').set(roll.id, updated);
            event(op.type === 'rollOpposite' ? 'lilyRollSelected' : budget ? 'rollControlled' : 'rollPointsSet', {rollId: roll.id, changed, revision: updated.revision});
          } else if (op.type === 'rollPickTotal') {
            const duel = currentTask(op), {seat} = roll.identity;
            requireRule(roll.revision === op.version && duel.sides.find(s => s.seat === seat)?.team[0] === 'c000016', '伊织选择已失效');
            const dice = roll.dice.length === 1 ? [{...roll.dice[0], point: 2}] : roll.dice;
            map('rolls').set(roll.id, frozen({...roll, dice, resultTotal: 2, revision: roll.revision + 1}));
            event('ioriRollSelected', {rollId: roll.id, seat, total: 2});
          } else if (op.type === 'rollRedo') {
            currentTask(op);
            const card = draft.cards.get(op.cardId), use = card?.use;
            requireRule(rerollable(roll) && roll.revision === op.version && card?.definitionId === 'c000096'
              && use?.rollId === roll.id && use.version === op.version && use.entryId === op.entryId
              && draft.chains.get(use.windowId)?.entries.some(e => e.id === op.entryId && e.state === 'running'), '重判目标已经失效');
            const attempt = (roll.attempt ?? 0) + 1;
            const dice = roll.spec.dice.map(d => {
              const point = random(d.faces, {...roll.identity, rollId: roll.id, dieId: d.dieId, attempt}) + 1;
              return {...d, rawPoint: point, point};
            });
            const {resultTotal, ...base} = roll;
            const updated = frozen({...base, dice, attempt, revision: roll.revision + 1});
            map('rolls').set(roll.id, updated); event('rollRedone', updated);
          } else {
            const {seat} = roll.identity, adjustment = op.adjustment;
            if (adjustment) {
              const clock = currentTask(adjustment);
              const mark = clock.modifiers.find(m => m.seat === seat && m.kind === 'escapeNext');
              requireRule(mark?.id === adjustment.id && roll.identity.windowId === adjustment.taskId
                && roll.revision === adjustment.revision && [-1, 0, 1].includes(adjustment.delta), '逃脱骰组凭据失效');
              draft.duel = frozen({...clock, modifiers: clock.modifiers.filter(m => m !== mark)});
              event('escapeAdjusted', {seat, rollId: roll.id, delta: adjustment.delta});
            }
            const duel = draft.duel;
            const drunk = roll.spec.kind !== 'transport' && duel?.modifiers.find(m => m.kind === 'drunk' && m.seat === seat);
            if (drunk) {
              draft.duel = frozen({...duel, modifiers: duel.modifiers.filter(m => m.id !== drunk.id)});
              event('modifierRemoved', {id: drunk.id});
            }
            const value = finalJudgment(roll, !!duel, !!drunk, adjustment?.delta);
            occurred(undefined, '骰子判定');
            map('rolls').set(roll.id, frozen({...roll, state: 'finalized', ...(adjustment ? {escapeFinal: value.total} : {})}));
            draft.judgements = Object.freeze([...draft.judgements, value]); event('judged', value);
            // “场合”在最终骰点确定时记录本次入墓身份，等待连锁收尾。硬币与随机伤害不走这里。
            if (draft.duel?.phase==='roll' && value.total>=5 && canRecordTiming()) {
              for (const c of draft.cards.values()) if (c.definitionId==='c000168' && c.seat===seat
                && c.zone==='graveyard' && !c.use) {
                trigger('kick-return',seat,c.definitionId,'临门一脚:回手判定伤害',
                  {origin:{id:c.id},graveEntry:c.graveEntries,unit:roll.id});
              }
            }
            const ordinary = draft.duel?.sides.find(s => s.seat === seat);
            if (ordinary && hasSpecial(ordinary.team, 'c000027') && !ordinary.rioFirstRoll) {
              const first = {turn: duel.turn, id: roll.id};
              draft.duel = frozen({...draft.duel, sides: updateSide(draft.duel, seat, {rioFirstRoll: first})});
              trigger('rio-first-roll',seat,'c000027','水着里绪:首投回复',{total:value.total});
            }
            if (ordinaryYu(ordinary)) {
              const clock = draft.duel, count = (ordinary.yuRollCount ?? 0) + 1;
              draft.duel = frozen({...clock, sides: updateSide(clock, seat, {yuRollCount: count})});
              if (count % 3 === 0) changeRhythm({seat, delta: 1, taskId: roll.identity.windowId});
            }
            if (duel?.sides.some(s => s.team[0] === 'c000006')) {
              const clock = draft.duel, tally = clock.sides.find(s => s.seat === seat).aoiRoll;
              const count = tally?.turn === clock.turn ? tally.count + 1 : 1;
              const offers = count !== 2 ? [] : clock.sides.filter(s=>leads(s,'c000006') && s.aoiUsed?.[seat]!==clock.round)
                .map(s=>({id:'aoi-recover',seat:s.seat,roller:seat,round:clock.round,turn:clock.turn,
                  mandatory:false,key:'葵:福音雅颂',definitionId:'c000006'}));
              const queue = !offers.length ? clock.queue : [...clock.queue, this.#localChain
                ? {kind:'trigger-batch',seat:clock.seat,fact:timingBatch(),offers}
                : {kind:'aoi-roll',seat,turn:clock.turn,round:clock.round}];
              draft.duel = frozen({...clock, sides: updateSide(clock, seat, {aoiRoll: {turn: clock.turn, count}}), queue});
            }
            if (roll.spec.replacement?.recover) {
              const seat = roll.identity.seat, duel = draft.duel, side = duel.sides.find(s => s.seat === seat);
              const sync = Math.min(side.syncMax, side.sync + roll.spec.replacement.recover);
              draft.duel = frozen({...duel, sides: updateSide(duel, seat, {sync})});
              if(sync!==side.sync&&leads(side,'c000171')&&side.irohaTurn!==duel.turn)
                trigger('iroha-sync',seat,'c000171','伊吕波② · 同步值变化抽卡');
              event('duelResourceChanged', {seat, field: 'sync', value: sync, delta: sync - side.sync});
            }
          }
        }
      } else if (op.type === 'rioRollRecover') {
        const duel = currentTask(op), roll = draft.rolls.get(op.rollId);
        const side = duel.sides.find(s => s.seat === op.seat);
        const value = draft.judgements.findLast(j => j.rollId === op.rollId);
        requireRule(side?.rioFirstRoll?.turn === duel.turn && side.rioFirstRoll.id === op.rollId && side.rioRecoverTurn !== duel.turn
          && roll?.state === 'finalized' && roll.identity.seat === op.seat
          && roll.identity.windowId === op.taskId && value && hasSpecial(side.team, 'c000027'), '里绪首投凭据失效');
        draft.duel = frozen({...duel, sides: updateSide(duel, op.seat, {rioRecoverTurn: duel.turn})});
        changeRhythm({...op, delta: value.total});
      } else if (op.type === 'aoiClaim' || op.type === 'dispel') {
        const duel = currentTask(op), {seat} = op;
        const target = duel.sides.find(s => s.seat === seat);
        requireRule(target, '状态处理目标无效');
        if (op.type === 'aoiClaim') {
          const owner = duel.sides.find(s => s.seat === op.holder);
          requireRule(owner?.team[0] === 'c000006' && duel.turn === op.turn && duel.round === op.round
            && target.aoiRoll?.turn === op.turn && target.aoiRoll.count >= 2
            && owner.aoiUsed?.[seat] !== op.round, '福音雅颂次数已失效');
          draft.duel = frozen({...duel, sides: updateSide(duel, owner.seat, {aoiUsed: {...owner.aoiUsed, [seat]: op.round}})});
          event('aoiClaimed', {seat, holder: owner.seat, round: op.round});
        } else {
          const current = duel.modifiers.filter(m => m.seat === seat && isNegativeModifier(m) && modifierActive(duel, m, []));
          const removed = duel.modifiers.filter(m => current.includes(m) || current.some(parent => m.sourceId === parent.id));
          draft.duel = frozen({...duel, modifiers: duel.modifiers.filter(m => !removed.includes(m))});
          if (removed.length) occurred(op.roleBatch, '驱散');
          for (const m of removed) event('modifierRemoved', {id: m.id});
        }
      } else if (op.type === 'resource') {
        this.#players.at(op.seat);
        const value = draft.resources.get(op.seat) + op.delta;
        reject(Number.isSafeInteger(op.delta) && Number.isSafeInteger(value) && value >= 0,
          '测试资源不足或数值无效', op.cost ? 'insufficient-cost' : 'invalid-state');
        map('resources').set(op.seat, value); event('resourceChanged', {seat: op.seat, delta: op.delta, value});
      } else if (op.type === 'rhythm') {
        changeRhythm(op);
      } else if (op.type === 'sacrifice') {
        const duel = currentTask(op), {seat, cardId} = op, card = draft.cards.get(cardId);
        const side = duel.sides.find(s => s.seat === seat);
        const allowance = sacrificeAllowance(duel, seat, [...draft.cards.values()]);
        const score = draft.cards.get(op.scoreSource);
        const scoreExtra = score?.definitionId === 'c000030' && useSeat(score) !== seat && score.use?.entryId === op.entryId
          && hasAttribute(printedPersonal(card?.definitionId), '混沌');
        const ritual = op.ritual, actor = duel.sides.find(s => s.seat === op.actor);
        const order=op.orderSource && draft.cards.get(op.orderSource);
        if(order){
          requireRule(order.definitionId==='c000174'&&order.use?.entryId===op.entryId&&card?.seat===seat&&card.zone==='hand'&&!card.use&&!card.public,'发令献祭失效');
        } else if (ritual) {
          const source = draft.cards.get(ritual.sourceId);
          requireRule(ritual.area ? leads(actor, 'c000028') && actor.rioForceRound === duel.round && !ritual.removed
            : seat === op.actor && (ritual.removed ? duel.task.kind === 'artisan' && actor.artisanUsed
              : useSeat(source) === seat && source.definitionId === 'c000090' && source.use?.entryId === op.entryId),
          '卡效献祭来源失效');
          const cards = [...draft.cards.values()];
          requireRule(card && !card.public && !contestLocked(duel, card.id)
            && Object.entries(breakReceipt(card)).every(([k, v]) => ritual.target[k] === v)
            && (ritual.area ? ritualTargets({duel, cards}, seat, printedPersonal).includes(card)
              : card.seat === seat && card.zone === 'hand' && !card.use), '卡效献祭对象失效');
        } else requireRule((scoreExtra || op.extra === 2 || duel.task.kind === 'sacrifice' && duel.seat === seat && side.sacrificed < allowance)
          && card?.seat === seat && card.zone === 'hand' && !card.public && !card.use, '献祭资格失效');
        const first = side.sacrificeTurn !== duel.turn && hasSpecial(side.team, 'c000003');
        const leaderBonus = first && side.team[0] === 'c000003';
        const to = ritual?.removed ? 'removed' : 'graveyard';
        const binding = card.use && {...card.use, sacrificed: true};
        move({seat, cardId, from: card.zone, to, reason: 'sacrifice', cost: !ritual&&!order, cardEffect: leaderBonus||!!order,
          ...(binding ? {binding} : {})});
        refill(seat);
        if (!op.extra && !scoreExtra && !ritual && !order) changeResource({...op, field: 'sacrificed', delta: 1});
        if (first) {
          const clock = draft.duel;
          draft.duel = frozen({...clock, sides: updateSide(clock, seat, {sacrificeTurn: duel.turn})});
          trigger('light-sacrifice', seat, 'c000003', '光太郎:首次献祭');
        }
        if (order || ritual || side.team.includes('c000028')) event('sacrificeCompleted', {seat, cardId, from: card.zone, to});
        if (side.team.includes('c000028') && side.rioFirstSacrifice !== duel.turn) {
          const clock = draft.duel, special = hasSpecial(side.team, 'c000028');
          const queue = special && !this.#localChain ? [...clock.queue, {kind: 'rio-sacrifice-sp', seat}] : clock.queue;
          draft.duel = frozen({...clock, sides: updateSide(clock, seat, {rioFirstSacrifice: duel.turn}), queue});
          if (special) trigger('rio-sacrifice-sp', seat, 'c000028', '里绪万圣:首次献祭送牌顶');
        }
        let bonus = Number(leaderBonus) + (op.extra ?? 0) + Number(side.sacrificeBonus>=duel.actions[seat]);
        for (const id of draft.locations.get(zoneKey(seat, 'permanent'))) {
          const source = draft.cards.get(id);
          if (source.definitionId !== 'c000081' || source.stay.sacrificeTurn === duel.turn) continue;
          map('cards').set(id, frozen({...source, stay: {...source.stay, sacrificeTurn: duel.turn}}));
          bonus++;
        }
        changeRhythm({...op, delta: 2 + bonus, natural: true});
        if (!side.lyrOrigin && hasSpecial(side.team, 'c000007')) {
          const clock = draft.duel, serial = clock.serial + 1;
          const mod = makeModifier(clock, 'modifier-' + serial, {seat, kind: 'lyrSkill', value: 1,
            duration: {kind: 'next'}, replace: true});
          draft.duel = frozen({...clock, serial, modifiers: [...clock.modifiers.filter(m => m.seat !== seat || m.kind !== mod.kind), mod]});
          event('modifierAdded', mod);
        }
      } else if (op.type === 'penDraw' || op.type === 'penClaim') {
        const duel = currentTask(op), card = draft.cards.get(op.cardId);
        requireRule(card?.seat === op.seat && card.definitionId === 'c000079' && activePermanent(duel, card)
          && card.stay.id === op.stayId && card.stay.penTurn !== duel.turn, '钢笔在场触发已失效');
        map('cards').set(card.id, frozen({...card, stay: {...card.stay, penTurn: duel.turn}}));
        if (op.type === 'penDraw') draw(card.seat, 1, true, op.pick);
      } else if (op.type === 'crownUse') {
        const duel = currentTask(op), card = draft.cards.get(op.cardId);
        requireRule(card?.seat === op.seat && card.definitionId === 'c000092' && activePermanent(duel, card)
          && card.stay.id === op.stayId && card.crownTurn !== duel.turn, '极夜冠在场触发已失效');
        map('cards').set(card.id, frozen({...card, crownTurn: duel.turn}));
      } else if (op.type === 'ringBoost' || op.type === 'swordUse') {
        markStay(op, currentTask(op));
      } else if (op.type === 'tomaClaim' || op.type === 'tomaReset') {
        const duel = currentTask(op), side = duel.sides.find(s => s.seat === op.seat);
        requireRule(leads(side, 'c000001') && duel.turn === op.turn, '冬马 SP 回合已失效');
        if (op.type === 'tomaClaim') {
          requireRule(side.tomaSpTurn !== duel.turn && op.serial > (side.tomaCutoff ?? 0), '冬马 SP 次数已使用');
          draft.duel = frozen({...duel, sides: updateSide(duel, op.seat, {tomaSpTurn: duel.turn})});
        } else {
          requireRule(side.tomaSpTurn === duel.turn, '冬马 SP 尚未发动');
          // 恢复次数只对结算以后的新离区生效，同批和本链已经发生的事实不能补问。
          draft.duel = frozen({...duel, sides: updateSide(duel, op.seat, {tomaSpTurn: null, tomaCutoff: draft.leaveSerial})});
        }
      } else if (op.type === 'halloweenRecover') {
        const duel = currentTask(op), side = duel.sides.find(s => s.seat === op.seat);
        requireRule(duel.task.kind === 'recoverPermanent' && duel.seat === op.seat && duel.phase === 'main1'
          && leads(side,'c000019') && side.halloweenRecoverTurn !== duel.turn, '万圣琉璃回收资格失效');
        changeResource({...op, field:'sync', delta:-6, cost:true});
        draft.duel = frozen({...draft.duel, sides:updateSide(draft.duel,op.seat,{halloweenRecoverTurn:duel.turn})});
      } else if (['halloweenDraw', 'halloweenClaim'].includes(op.type)) {
        const duel = currentTask(op), side = duel.sides.find(s => s.seat === op.seat);
        requireRule(side.halloweenDrawTurn !== duel.turn && hasSpecial(side.team, 'c000019'), '万圣琉璃抽牌次数失效');
        if (op.type === 'halloweenClaim') requireRule(duel.turn === op.turn && draft.locations.get(zoneKey(op.seat, 'deck')).length,
          '万圣琉璃发动资格已经失效');
        draft.duel = frozen({...duel, sides: updateSide(duel, side.seat, {halloweenDrawTurn: duel.turn})});
        if (op.type === 'halloweenDraw') draw(side.seat, 1, true, op.pick);
       } else if (op.type === 'ruriClaim') {
        const duel=currentTask(op), side=duel.sides.find(s=>s.seat===op.seat);
        requireRule(leads(side,'c000010') && (op.reset ? side.ruriRound === duel.round : side.ruriRound !== duel.round),'与子同行次数失效');
        draft.duel=frozen({...duel,sides:updateSide(duel,op.seat,{ruriRound:op.reset ? null : duel.round,
          ruriCount:side.ruriCount+Number(!op.reset)})});
      } else if (op.type === 'summerTurn') {
        const duel = currentTask(op), {seat, field} = op, side = duel.sides.find(s => s.seat === seat);
        requireRule(['summerDrawTurn', 'summerDamageTurn','summerCarryTurn','originAttackTurn','yunaMoveTurn','yunaHitTurn'].includes(field) && side[field] !== duel.turn, '水着琉璃本回合已触发');
        draft.duel = frozen({...duel, sides: updateSide(duel, seat, {[field]: duel.turn})});
      } else if (op.type === 'blueprintReady') {
        currentTask(op);
        const card = draft.cards.get(op.cardId);
        requireRule(useSeat(card) === op.actor && card.use?.entryId === op.entryId && card.use.mode === 'blueprint'
          && card.use.copyDefinitionId && !card.use.blueprintReady, '蓝图结算来源无效');
        if (card.zone === 'inUse') map('cards').set(card.id, frozen({...card, use: {...card.use, blueprintReady: true}}));
      } else if (op.type === 'caseRecover' || op.type === 'purgeCards') {
        const duel = currentTask(op), card = draft.cards.get(op.cardId), {actor: seat} = op;
        if (op.type === 'purgeCards') {
          requireRule(duel.task.kind === 'purge' && duel.task.seat === seat && Array.isArray(op.targets), '整肃归属无效');
          const view = {cards: [...draft.cards.values()]};
          const legal = purgeTargets(view, seat, printedItem);
          const pool = op.targets.map(receipt => legal.find(c => c.id === receipt.id
            && Object.entries(breakReceipt(c)).every(([key, value]) => receipt[key] === value))).filter(Boolean);
          requireRule(pool.filter(c => c.zone === 'hand').length <= 2 && pool.filter(c => c.zone !== 'hand').length <= 1
            && new Set(pool.map(c => c.id)).size === pool.length, '整肃选牌无效');
          if (!pool.length) continue;
          for (const target of pool) move({seat, cardId: target.id, from: target.zone, to: 'deck', reason: 'purge'});
          shuffleDeck(seat, 'purge', op.entryId);
          draw(seat, pool.length, true);
          // 抽三奖励由实际抽牌批次产生。
          event('purged', {seat, count: pool.length});
          continue;
        }
        const use = card?.use, chain = draft.chains.get(use?.windowId);
        requireRule(useSeat(card) === seat && use?.entryId === op.entryId
          && chain?.entries.some(e => e.id === op.entryId && e.state === 'running'), '用卡派生归属无效');
        if (op.type === 'caseRecover') {
          requireRule(card.definitionId === 'c000042' && use.caseReceipt, '案件还原缺少上一张用卡凭据');
          const target = previousCard({duel, cards: [...draft.cards.values()]}, seat, use.caseReceipt);
          if (target) {
            move({seat, cardId: target.id, from: target.zone, to: 'hand', reason: 'card-effect'});
            refill(seat);
            event('caseRecovered', {seat, cardId: target.id, definitionId: target.definitionId, useId: use.caseReceipt.useId});
          }
        }
      } else if (op.type === 'permanentEnter') {
        currentTask(op);
        const card = draft.cards.get(op.cardId), use = card?.use;
        requireRule(card?.zone === 'inUse' && use?.entryId === op.entryId
          && draft.chains.get(use.windowId)?.entries.some(e => e.id === op.entryId && e.state === 'running'), '永续入场归属失效');
        move({seat: card.seat, cardId: card.id, from: 'inUse', to: 'permanent', reason: 'permanent-enter'});
      } else if (['move', 'useStart', 'useFinish'].includes(op.type)) {
        if (op.taskId) currentTask(op);
        let command = op;
        if (op.type !== 'move') {
          requireRule(this.#real, '未启用真实用卡');
          const card = draft.cards.get(op.cardId), binding = {windowId: op.windowId, entryId: op.entryId, useId: op.useId,
            ...(draft.duel ? {paid: op.paid, free: op.free} : {}),
            ...(op.required !== undefined ? {required: op.required} : {}),
            ...(op.declared !== undefined ? {declared: op.declared, redLayers: card.redLayers ?? 0} : {}),
            ...(op.mask ? {mask: true} : {}),
            ...(this.#hasF2 && op.from === 'faceDown' ? {coverOpened: true} : {}),
            ...(op.mode ? {mode: op.mode} : {}), ...(op.templateReceipt ? {templateReceipt: op.templateReceipt} : {}),
            ...(op.executionId ? {executionId: op.executionId} : {}),
            ...(op.copyDefinitionId ? {copyDefinitionId: op.copyDefinitionId} : {}),
            ...(op.summerUse ? {summerUse: op.summerUse} : {}),
            ...(op.caseReceipt ? {caseReceipt: op.caseReceipt} : {}),
            ...(op.effectiveUse ? {effectiveUse: op.effectiveUse} : {}),
            ...(op.damageId ? {damageId: op.damageId} : {}),
            ...(op.negativeId ? {negativeId: op.negativeId} : {}),
            ...(op.graveEffect ? {graveEffect: true} : {}),
            ...(op.watermelonCost ? {watermelonCost: op.watermelonCost} : {}),
            ...(op.permanentSkill ? {permanentSkill: true} : {}),
            ...(op.walkId ? {walkId: op.walkId, ...(op.walkRevision !== undefined ? {walkRevision: op.walkRevision} : {})} : {}),
            ...(op.rollId ? {rollId: op.rollId, version: op.version} : {})};
          if (op.type === 'useStart' && op.damageId) {
            const segment = draft.damage.at(-1);
            requireRule(segment?.id === op.damageId && segment.id === op.windowId && !segment.counter && !segment.spec.immune
              && (card?.definitionId === 'c000135' ? !segment.reduction : card?.definitionId === 'c000166' || segment.spec.target === op.seat), '伤害响应提交目标失效');
          }
          if (op.type === 'useStart' && op.walkId) {
            const walk = draft.walks.get(op.walkId);
            requireRule(walk?.taskId === draft.duel?.task?.id && !walk.stopped
              && op.windowId === walk.id + ':' + walk.timing
              && (op.walkRevision === undefined || op.walkRevision === walk.revision), '移动响应提交目标失效');
          }
          if (op.type === 'useStart' && op.rollId) requireRule(draft.rolls.get(op.rollId)?.state === 'responding'
            && draft.rolls.get(op.rollId).revision === op.version, '响应提交目标已经失效');
          if (op.type === 'useStart' && op.negativeId) requireRule(['c000043', 'c000040'].includes(card?.definitionId) && draft.duel?.modifiers
            .some(m => m.id === op.negativeId && m.seat === card.seat && isNegativeModifier(m)), '祛祟响应事实已经失效');
          requireRule(card && (op.type === 'useStart' ? card.definitionId === op.definitionId && !card.use
            : card.use?.windowId === op.windowId && card.use.entryId === op.entryId && card.use.useId === op.useId), '来源使用归属不符');
          if (op.type === 'useStart' && draft.duel && !orderCards[card.definitionId]) requireRule(canUseProcessingSlot(draft.cards.values(), card), '效果处理区已满');
          if (op.type === 'useStart' && this.#hasF2) {
            requireRule(sourceEffectActive(draft.duel, card), '封印来源不能提交发动');
            map('activationReceipts').set(op.useId, {taskId: draft.duel.task.id, before: useFacts(card, draft.duel)});
          }
          if (op.type === 'useStart' && (op.effectiveUse?.definitionId ?? op.executionId ?? card.definitionId) === 'c000168') {
            const duel = draft.duel, side = duel.sides.find(s=>s.seat===op.seat);
            requireRule(duel.task && duel.phase==='roll' && duel.seat===op.seat && side.kickTurn!==duel.turn, '临门一脚使用资格失效');
            draft.duel = frozen({...duel,sides:updateSide(duel,op.seat,{kickTurn:duel.turn})});
          }
          if (op.type === 'useFinish' && this.#hasF2) map('activationReceipts').delete(op.useId);
          if (op.type === 'useStart' && op.mode === 'blueprint') {
            const template = draft.cards.get(op.templateReceipt.id);
            requireRule(card.definitionId === 'c000106' && ['hand', 'graveyard'].includes(template?.zone)
              && sameReceipt(template, op.templateReceipt) && template.seat === card.seat
              && !template.public && !template.use && !template.blueprint && template.definitionId !== 'c000106'
              && printedItem(template.definitionId)?.category === '道具/单次'
              && template.definitionId === op.copyDefinitionId, '蓝图复制身份已经失效');
          }
          if (op.type === 'useStart' && op.from === 'faceDown') requireRule(draft.duel && card.setTurn === op.setTurn
            && Number.isSafeInteger(card.setTurn) && card.setTurn < draft.duel.turn, '盖伏实例本回合不能翻开');
          if (op.type === 'useStart' && draft.duel && (op.from ?? 'hand') === card.zone
            && ['hand', 'faceDown'].includes(card.zone)) {
            const duel = draft.duel, seat = card.seat, side = duel.sides.find(s => s.seat === seat);
            if(orderCards[card.definitionId]){
              requireRule(side.orderUsed?.[card.definitionId]!==duel.turn,'同名发令卡已使用');
              draft.duel=frozen({...duel,sides:updateSide(duel,seat,{orderUsed:{...side.orderUsed,[card.definitionId]:duel.turn}})});
            }
            if (duel.seat === seat && leads(side, 'c000012')) {
              const prior = side.edwardFees?.turn === duel.turn ? side.edwardFees : null;
              const fee = printedPersonal(op.effectiveUse?.definitionId ?? card.definitionId)?.cost ?? null;
              setRoleUses(seat, [...roleUses(seat), {useId: op.useId, fee}]);
              draft.duel = frozen({...duel, sides: updateSide(duel, seat, {...(orderCards[card.definitionId]?{orderUsed:draft.duel.sides.find(s=>s.seat===seat).orderUsed}:{}),edwardFees: {turn: duel.turn, fee, count: prior?.count ?? 0}})});
            }
            if (card.definitionId === 'c000055') map('cards').set(card.id, frozen({...card, cheerUses: (card.cheerUses ?? 0) + 1}));
          }
          if (op.type === 'useFinish' && draft.duel?.status === 'playing' && !draft.duel.task?.interrupted
            && (['hand', 'faceDown'].includes(op.zone) || op.mode === 'lily-use') && !card.public
            && leads(draft.duel.sides.find(s => s.seat === op.seat), 'c000002')) {
            const definition = card.use.effectiveUse ?? printedPersonal(card.definitionId);
            if (hasTag(definition, '战术') || hasTag(definition, '增益')) {
              trigger('kaede-insight', op.seat, 'c000002', '敏锐洞察:取馈赠', {attribute: definition.attribute, useId: op.useId});
            }
          }
          if (op.type === 'useFinish' && draft.duel?.status === 'playing' && sameFee(op.seat, op.useId) && !draft.duel.task?.interrupted) {
            const duel = draft.duel;
            draft.duel = frozen({...duel, queue: [...duel.queue, {kind: 'edward-match', seat: op.seat, useId: op.useId}]});
          }
          event(op.type === 'useStart' ? 'cardUseStarted' : 'cardUseFinished', {...binding, cardId: card.id,
            definitionId: binding.effectiveUse?.definitionId ?? (binding.mode !== 'wolf' && binding.executionId || card.definitionId)});
          if (op.type === 'useStart' && this.#trackUses) {
            const duel = draft.duel, history = duel.useReceipts;
            if (op.caseReceipt) requireRule(card.definitionId === 'c000042' && history?.seats[card.seat]?.useId === op.caseReceipt.useId
              && previousCard({duel, cards: [...draft.cards.values()]}, card.seat, op.caseReceipt), '案件提交目标已失效');
            const useReceipts = {seats: {...history?.seats, [card.seat]: {cardId: card.id, useId: op.useId}},
              instances: {...history?.instances, [card.id]: op.useId}};
            draft.duel = frozen({...duel, useReceipts});
          }
          if (draft.duel && (op.attack || op.type === 'useFinish')) {
            const duel = draft.duel, pierce = duel.modifiers.find(m => m.kind === 'attackPierce' && m.seat === op.seat
              && (op.attack ? !m.entryId : m.entryId === op.entryId));
            if (pierce) {
              const modifiers = op.attack ? duel.modifiers.map(m => m === pierce ? {...m, entryId: op.entryId} : m)
                : duel.modifiers.filter(m => m !== pierce);
              draft.duel = frozen({...duel, modifiers});
              event(op.attack ? 'attackPierceBound' : 'modifierRemoved', {id: pierce.id, entryId: op.entryId});
            }
          }
          if (op.type === 'useStart' && (op.mode === 'lily-use' || op.mode === 'wolf')) {
            const duel = currentTask(op), template = draft.cards.get(op.templateReceipt.id);
            requireRule(sameReceipt(template, op.templateReceipt) && template.seat === card.seat, '执行模板已离开原停留');
            if (op.mode === 'wolf') {
              requireRule(card.definitionId === 'c000089' && card.zone === 'permanent' && card.stay.id === op.stayId
                && card.stay.wolfTurn !== duel.turn && duel.seat === card.seat && ['main1', 'main2'].includes(duel.phase)
                && template.zone === 'graveyard' && template.definitionId === op.executionId, '狼牙在场次数或时点失效');
              map('cards').set(card.id, frozen({...card, use: binding, stay: {...card.stay, wolfTurn: duel.turn}}));
            } else {
              requireRule(card === template && card.zone === 'deck' && leads(duel.sides.find(s => s.seat === card.seat), 'c000009'),
                '莉莉视为使用来源失效');
              map('cards').set(card.id, frozen({...card, use: binding}));
            }
            continue;
          }
          if (op.type === 'useStart' && op.permanentSkill) {
            const duel = currentTask(op);
            const ownMain = duel.seat === card.seat && ['main1', 'main2'].includes(duel.phase);
            if (['ravens', 'phone', 'concert'].includes(op.active)) {
              const stay = {...card.stay};
              const requiredId = {ravens: 'c000078', phone: 'c000084', concert: 'c000088'}[op.active];
              requireRule(card.zone === 'permanent' && stay.id === op.stayId && card.definitionId === requiredId,
                '在场能力来源失效');
              if (op.active === 'concert') {
                const {turn, threshold} = op.concert ?? {};
                requireRule(duel.seat === card.seat && turn === duel.turn && stay.concertTurn === turn
                  && Number.isSafeInteger(threshold) && threshold > (stay.concertUsed ?? 0) && stay.concertCount >= threshold * 3,
                '乐曲选发档次失效');
                stay.concertUsed = threshold;
              } else {
                requireRule(ownMain, '在场能力须在自己的主要阶段');
                if (op.active === 'ravens') {
                  requireRule(!duel.sides.find(s => s.seat === card.seat).ravensUsed, '双鸦本局已使用');
                  changeRhythm({seat: card.seat, delta: -3, cost: true, taskId: op.taskId});
                  draft.duel = frozen({...draft.duel, sides: updateSide(draft.duel, card.seat, {ravensUsed: true})});
                } else {
                  const credits = phoneCredits(stay, duel.turn);
                  requireRule(credits > 0, '手机没有发动额度');
                  changeResource({...op, field: 'gold', delta: -700, cost: true});
                  stay.phoneTurn = duel.turn;
                  stay.phoneCredits = credits - 1;
                }
              }
              map('cards').set(card.id, frozen({...card, use: binding, stay}));
              continue;
            }
            if (op.active) {
              const roll = draft.rolls.get(op.activeRollId);
              const scope = op.activeScope === 'main' ? ownMain : op.activeScope === 'window'
                || op.activeScope === 'judgment' && roll?.state === 'responding' && roll.spec.kind !== 'transport'
                  && op.windowId === judgmentChainId(roll);
              requireRule(card.zone === 'permanent' && card.stay.id === op.stayId && card.activeTurn !== duel.turn
                && (op.active === 'coin' ? card.definitionId === 'c000082' && ownMain && op.activeScope === 'main'
                  : op.active === 'thunder' && card.definitionId === 'c000094' && scope), '在场主动技能时点或身份失效');
              map('cards').set(card.id, frozen({...card, use: binding, activeTurn: duel.turn}));
              continue;
            }
            requireRule(card.zone === 'permanent' && card.stay.id === op.stayId && card.stay.usedTurn !== duel.turn
              && duel.seat === card.seat, '在场技能次数或身份失效');
            map('cards').set(card.id, frozen({...card, use: binding, stay: {...card.stay, usedTurn: duel.turn}}));
            continue;
          }
          if (op.type === 'useFinish' && draft.duel?.status === 'playing' && !card.public
            && (['hand', 'faceDown'].includes(op.zone) || card.use.mode === 'lily-use')
            && (carriedCards[card.use.executionId ?? card.definitionId]
              || (card.use.effectiveUse ?? printedItem(card.definitionId))?.category === '道具/单次')
            && draft.duel.modifiers.some(m => m.seat === op.seat && m.kind === 'yuBlue')
            && ordinaryYu(draft.duel.sides.find(s => s.seat === op.seat))) {
            const duel = draft.duel, step = {kind: 'yu-blue', seat: op.seat, afterEntry: op.entryId};
            draft.duel = frozen({...duel, queue: [...duel.queue, step]});
          }
          if (op.type === 'useFinish' && card.use.showHold) refill(card.use.showHold.seat);
          if (op.type === 'useFinish' && card.use.showDestroy) changeRhythm({seat: op.seat, delta: -3, forceLoss: true});
          if (op.type === 'useFinish' && card.zone === 'destroyed') {
            map('cards').delete(card.id);
            continue;
          }
          if (op.type === 'useFinish' && !card.use.echoExile && (op.destroySource && card.exile?.to !== 'inUse' || card.use.showDestroy)) {
            destroy(card);
            continue;
          }
          if (op.type === 'useFinish' && draft.duel?.status === 'playing' && !draft.duel.task?.interrupted
            && !card.public && draft.duel.seat === op.seat && ['hand', 'faceDown'].includes(op.zone) && leads(draft.duel.sides.find(s => s.seat === op.seat), 'c000015')) {
            const printed = card.use.effectiveUse ?? printedItem(card.definitionId);
            if (printed?.category?.startsWith('道具/') && ['移动','战术'].includes(printed.tag)) {
              const duel = draft.duel, side = duel.sides.find(s => s.seat === op.seat);
              const initiative = Math.min(6, (side.initiative ?? 0) + 1);
              draft.duel = frozen({...duel, sides: updateSide(duel, op.seat, {initiative})});
              event('initiativeItem', {seat: op.seat, useId: op.useId, initiative});
            }
          }
          if (op.type === 'useStart' && op.watermelonCost) {
            const duel = currentTask(op), price = draft.cards.get(op.watermelonCost);
            requireRule(card.definitionId === 'c000074' && card.zone === 'graveyard' && op.graveEffect
              && duel.seat === card.seat && ['main1', 'main2'].includes(duel.phase)
              && price?.seat === card.seat && price.zone === 'hand' && !price.public && !price.use, '西瓜墓地代价失效');
            map('cards').set(card.id, frozen({...card, use: binding}));
            move({seat: card.seat, cardId: price.id, from: 'hand', to: 'graveyard', reason: 'use-cost', cost: true});
            refill(card.seat);
            continue;
          }
          if (op.type === 'useFinish' && card.definitionId === 'c000166' && card.zone === 'inUse'
            && draft.chains.get(op.windowId)?.entries.some(e => e.id === op.entryId && e.response?.armed)) continue;
          if (op.type === 'useFinish' && card.zone !== 'inUse') {
            const {use: _finished, ...released} = card;
            const exile = released.exile;
            if (exile?.to === 'inUse') released.exile = {...exile,
              to: op.destroySource ? 'destroy' : op.destination ?? (card.public ? 'publicGraveyard' : 'graveyard')};
            map('cards').set(card.id, frozen(released)); command = null;
            if (card.use.watermelonCost || card.use.sacrificed) refill(card.seat);
          } else {
            const removal = op.type === 'useStart' && (op.damageId || op.graveEffect) && op.from === 'graveyard';
            const allowReturn = !draft.duel?.modifiers.some(m=>m.kind==='yuGrey');
            const copyHand = allowReturn && op.type === 'useFinish' && card.use.blueprintReady && draft.duel?.status === 'playing'
              && !draft.duel.task?.interrupted;
            command = {...op, from: op.type === 'useStart' ? (op.from ?? 'hand') : 'inUse',
              to: op.type === 'useStart' ? (removal ? 'removed' : op.sendSource ? 'graveyard' : 'inUse')
                : (copyHand ? 'hand' : op.destination ?? (card.public ? 'publicGraveyard' : 'graveyard')),
              reason: removal ? (op.damageId ? 'damage-counter' : 'grave-effect') : op.type === 'useStart'
                ? (op.sendSource ? 'use-cost' : 'use-start') : 'use-finish',
              binding: op.type === 'useStart' ? binding : null};
          }
        } else requireRule(op.from !== 'inUse' && op.to !== 'inUse' && !draft.cards.get(op.cardId)?.use,
          '正在绑定链环的来源必须由用卡生命周期管理');
        if (command) {
          move(command);
          if (op.type === 'useStart' && op.aoiFirst) {
            const card = draft.cards.get(op.cardId);
            requireRule(card.aoiOpening && !card.aoiUsed, '葵的首次用卡已失效');
            map('cards').set(card.id, frozen({...card, aoiUsed: true}));
          }
          if (op.declared >= 7 && !op.free && op.type === 'useStart') {
            const card = draft.cards.get(op.cardId);
            requireRule((op.effectiveUse?.definitionId ?? card.definitionId) === 'c000103' && op.declared <= 10, '红杖宣告凭据无效');
            map('cards').set(card.id, frozen({...card, redLayers: Math.min(5, (card.redLayers ?? 0) + 1)}));
          }
          // 只公布本次检索结果，不给手牌挂公开标记。取尽牌组时先按原规则回填再洗切。
          if (op.search) event('searchRevealed', {seat: op.seat, definitionId: draft.cards.get(op.cardId).definitionId});
          if (!op.holdRefill) refill(op.seat);
          if (op.search) shuffleDeck(op.seat, 'search', op.entryId);
        }
        if (draft.duel && op.type === 'useFinish' && draft.duel.status === 'playing' && op.movementItem && !op.effectiveUse?.yuAfter) {
          if (this.#localChain) afterUse(op.entryId, op.seat, null, null, true);
          else {
            const duel = draft.duel, step = {kind: 'use-after', seat: op.seat, definitionId: op.definitionId,
              ...(op.effectiveUse ? {effectiveUse: op.effectiveUse} : {})};
            draft.duel = frozen({...duel, queue: [...duel.queue, step]});
          }
        }
      } else if (op.type === 'recoverPermanentCost' || op.type === 'fieldChange') {
        const duel = currentTask(op), {target, mode} = op, card = draft.cards.get(target.id);
        requireRule(['recover', 'halloween', 'return', 'break', 'destroy', 'send'].includes(mode), '区域处理类型无效');
        const eligible = fieldEligible(card, printedItem, mode)
          && Object.entries(breakReceipt(card)).every(([key, value]) => target[key] === value);
        if (op.type === 'recoverPermanentCost') {
          const actor = duel.sides.find(s => s.seat === op.seat);
          reject(eligible && mode === 'recover' && card.seat === op.seat && actor.team[0] === 'c000019'
            && duel.task.kind === 'recoverPermanent' && duel.seat === op.seat
            && duel.phase === 'main1' && actor.halloweenRecoverTurn !== duel.turn, '永续回收资格失效', 'invalid-target');
          changeResource({...op, field: 'sync', delta: -6, cost: true});
          draft.duel = frozen({...draft.duel, sides:updateSide(draft.duel,op.seat,{halloweenRecoverTurn:duel.turn})});
        } else if (eligible && (!['recover', 'halloween', 'send'].includes(mode) || card.seat === op.actor)) {
          if (op.claim) {
            requireRule(op.claim.type === 'swordUse' && mode === 'break', '区域处理次数类型无效');
            markStay({...op.claim, actor: op.actor, entryId: op.entryId}, duel);
          }
          const to = ['break', 'send'].includes(mode) ? (card.public ? 'publicGraveyard' : 'graveyard') : 'hand';
          if (mode === 'destroy') destroy(card, 'card-effect');
          else move({seat: card.seat, cardId: card.id, from: card.zone, to, reason: mode === 'break' ? 'destroy' : 'card-effect',
            ...(mode === 'send' ? {cardEffect: true} : {})});
          if (op.holdShow) {
            const source = draft.cards.get(op.holdShow);
            requireRule(mode === 'break' && !card.public && source?.definitionId === 'c000065'
              && source.use?.entryId === op.entryId && printedPersonal(card.definitionId)?.attribute === '无序', '拿手好戏破坏凭据失效');
            map('cards').set(source.id, frozen({...source, use: {...source.use, showHold: {id: card.id, seat: card.seat,
              graveEntries: card.graveEntries + 1}}}));
          } else refill(card.seat);
        }
      } else if (op.type === 'breakAlongWalk') {
        const duel = currentTask(op), receipt = op.target, card = draft.cards.get(receipt.id);
        const movement = duel.movements.find(m => m.id === op.movementId && m.taskId === op.taskId && m.entryId === op.entryId);
        const actor = duel.sides.find(s => s.seat === op.actor);
        requireRule(movement?.state === 'completed' && movement.seat === actor?.seat && movement.encounters && !movement.brokeCard,
          '沿路破坏不属于当前已完成移动');
        const eligible = movement.encounters.some(e => e.seat === receipt.seat && (actor.level >= 7 || e.index === movement.index));
        if (!card || !eligible || !canBreak(card, id => itemCards[id]?.card)
          || !Object.entries(breakReceipt(card)).every(([key, value]) => receipt[key] === value)) continue;
        draft.duel = frozen({...duel, movements: duel.movements.map(m => m === movement ? {...m, brokeCard: true} : m)});
        move({seat: card.seat, cardId: card.id, from: card.zone, to: card.public ? 'publicGraveyard' : 'graveyard', reason: 'destroy'});
        refill(card.seat);
      } else if (['breakAndExile', 'echoBreak', 'echoRecover'].includes(op.type)) {
        const duel = currentTask(op), echo = op.type !== 'breakAndExile';
        const card = draft.cards.get(op.target.id);
        requireRule(sameReceipt(card, op.target), '破坏或回收对象已变化');
        if (echo) {
          const source = draft.cards.get(op.sourceId);
          // 系统直接处理事件时没有实体事件卡，核对当前任务签发的链环与发动座。
          const system = op.sourceId === 'system:' + duel.task.kind && draft.chains.get(op.taskId)?.entries.some(e =>
            e.id === op.entryId && e.state === 'running' && e.candidate.sourceId === op.sourceId && e.candidate.seat === op.actor);
          requireRule(op.sourceId !== card.id && (system || source?.definitionId === 'c000151'
            && source.use?.entryId === op.entryId && source.seat === op.actor), '回声来源无效');
        }
        if (op.type === 'echoRecover') {
          requireRule(card.zone === 'removed' && (!card.use || card.use.echoExile === op.entryId)
            && duel.sides.find(s => s.seat === op.actor).team.includes('c000012'), '回声回收无效');
          move({seat: card.seat, toSeat: op.actor, cardId: card.id, from: 'removed', to: 'hand', reason: 'effect'});
          continue;
        }
        requireRule(processingCard(card), '破坏目标已离开处理区');
        if (echo && card.use && !card.public) map('cards').set(card.id, frozen({...card,
          use: {...card.use, echoExile: op.entryId, originalSeat: card.seat}}));
        const base = {seat: card.seat, cardId: card.id}, grave = card.public ? 'publicGraveyard' : 'graveyard';
        move({...base, from: card.zone, to: grave, reason: 'destroy'});
        move({...base, from: grave, to: 'removed', reason: echo ? 'effect' : 'blade-exile'});
        refill(card.seat);
      } else if (op.type === 'recycleDeck') {
        currentTask(op); this.#players.at(op.seat);
        for (const from of ['graveyard', 'removed']) for (const cardId of draft.locations.get(zoneKey(op.seat, from))) {
          if (!draft.cards.get(cardId).public) move({seat: op.seat, cardId, from, to: 'deck', reason: 'deck-recycle'});
        }
        shuffleDeck(op.seat, 'deck-recycle', op.entryId);
      } else if (op.type === 'shuffleGraveCard') {
        currentTask(op);
        const card = draft.cards.get(op.cardId);
        if (card?.seat !== op.seat || card.seat === op.actor || card.zone !== 'graveyard' || card.public
          || card.use || card.graveEntries !== op.graveEntry) continue;
        move({...op, from: 'graveyard', to: 'deck', reason: 'grave-shuffle'});
        shuffleDeck(card.seat, 'grave-shuffle', op.entryId);
      } else if (op.type === 'drawRefill') {
        const duel = currentTask(op);
        requireRule(leads(duel.sides.find(s => s.seat === op.seat), 'c000009'), '抽牌回填身份无效');
        refill(op.seat);
      } else if (op.type === 'draw') {
        if (op.taskId) currentTask(op);
        requireRule(this.#real && Number.isSafeInteger(op.count) && op.count > 0, '真实抽卡数量无效');
        draw(op.seat, op.count, op.cardEffect, op.pick);
      } else if (op.type === 'stabilize') {
        requireRule(this.#real, '只适用于真实区域'); for (const player of this.#players.all()) refill(player.seat);
      } else if (op.type === 'claimPrepare') {
        const receipt = op.receipt;
        requireRule(!draft.held.has(receipt.key) && !draft.claims.has(receipt.id), '次数已占用');
        map('held').set(receipt.key, receipt.id); map('claims').set(receipt.id, frozen(receipt));
        event('claim', receipt);
      } else if (['claimCommit', 'claimComplete', 'claimRelease'].includes(op.type)) {
        const receipt = draft.claims.get(op.id);
        requireRule(receipt, '未知次数凭据');
        const next = {claimCommit: 'committed', claimComplete: 'resolved', claimRelease: 'released'}[op.type];
        requireRule(op.type === 'claimCommit' ? receipt.state === 'prepared'
          : op.type === 'claimComplete' ? receipt.state === 'committed'
          : ['prepared', 'committed'].includes(receipt.state), '次数凭据状态不符');
        const updated = frozen({...receipt, state: next}); map('claims').set(op.id, updated);
        if (next === 'released') map('held').delete(receipt.key);
        event({committed: 'claimCommitted', resolved: 'claimResolved', released: 'release'}[next],
          {...updated, ...(next === 'released' ? {reason: op.reason} : {})});
      } else if (op.type === 'chainAppend') {
        const chain = draft.chains.get(op.windowId) ?? {started: false, entries: []};
        requireRule(!chain.started && !draft.settlingChain, '逆结算开始后不能写链');
        requireRule(!chain.entries.some(e => e.candidate.id === op.candidate.id), '同一候选不能重复提交');
        if (op.response) {
          const target = chain.entries.find(e => e.id === op.response.entryId);
          requireRule(target?.state === 'pending' && !target.outcome && target.intent === op.response.action
            && op.response.seat === op.candidate.seat && op.response.sourceId === op.candidate.sourceId, '前置响应提交目标失效');
        }
        if (op.receipt !== null) requireRule(draft.claims.get(op.receipt)?.state === 'committed', '入链必须同时提交次数');
        const order = chain.entries.length + 1;
        const use = draft.cards.get(op.candidate.sourceId)?.use;
        const entry = Object.freeze({id: op.windowId + ':C' + order, order, candidate: op.candidate,
          receipt: op.receipt, selection: op.selection, state: 'pending', ...(op.counterable ? {counterable: true} : {}),
          ...(this.#localChain ? {realLink: op.realLink, intent: op.intent, response: op.response, ...(op.trigger ? {trigger: op.trigger} : {})} : {}),
          ...(this.#localChain && use?.entryId===op.windowId+':C'+order && !use.graveEffect&&!use.permanentSkill
            && draft.duel.sides.find(s=>s.seat===op.candidate.seat)?.team.includes('c000171')
            ? {irohaUse:{paid:use.paid,fee:printedPersonal(use.effectiveUse?.definitionId??use.executionId??draft.cards.get(op.candidate.sourceId).definitionId)?.cost??use.required??0}}:{}),
          ...(use?.entryId === op.windowId + ':C' + order && use.required !== undefined ? {required: use.required} : {}),
          ...(use?.entryId === op.windowId + ':C' + order && use.executionId && use.mode !== 'wolf'
            ? {copiedDefinitionId: use.executionId} : {}),
          ...(use?.entryId === op.windowId + ':C' + order && use.summerUse ? {summerUse: use.summerUse} : {}),
          ...(use?.entryId === op.windowId + ':C' + order && use.effectiveUse?.yuAfter ? {effectiveUse: use.effectiveUse} : {})});
        map('chains').set(op.windowId, Object.freeze({...chain, entries: Object.freeze([...chain.entries, entry])}));
        const receipt = draft.activationReceipts.get(use?.useId);
        if (receipt && use.entryId === entry.id) map('activationReceipts').set(use.useId,
          {...receipt, after: useFacts(draft.cards.get(op.candidate.sourceId), draft.duel)});
        if (this.#localChain && use?.entryId === entry.id && !use.graveEffect && !use.permanentSkill) {
          const seat = entry.candidate.seat, side = draft.duel.sides.find(s=>s.seat===seat);
          const source = draft.cards.get(entry.candidate.sourceId);
          const card = printedPersonal(use.executionId ?? source.definitionId);
          const effective = use.effectiveUse ?? card;
          const target = entry.selection?.target;
          if (leads(side,'c000005') && !source.public && draft.duel.sides.some(s=>s.seat===target)
            && (!entry.selection.clear || entry.selection.clear === target) && (card?.kind==='attack'
              || effective?.attribute==='热忱' || effective?.category?.startsWith('道具/') && hasTag(effective,'侵略'))) {
            trigger('yui-exile',seat,'c000005','小野一刀流:发动',{target,unit:entry.id});
          }
          if (leads(side,'c000022') && card && card.attribute !== '无序' && card.category?.startsWith('道具/')
            && ['战术','移动'].includes(card.tag)) {
            setRoleUses(seat, [...roleUses(seat), {useId: use.useId, conversion: true}]);
            draft.duel = frozen({...draft.duel,sides:updateSide(draft.duel,seat,{conversionTurn:draft.duel.turn})});
          }
        }
        event('chainCommitted', {windowId: op.windowId, entryId: entry.id, order, candidateId: op.candidate.id, seat: op.candidate.seat,
          ...(op.trigger ? {trigger: op.trigger} : {})});
      } else if (op.type === 'costOffer' || op.type === 'costClose') {
        const duel = currentTask(op);
        if (op.type === 'costOffer') {
          requireRule(this.#hasF2 && !draft.costs.has(op.id) && sameReceipt(draft.cards.get(op.receipt.id), op.receipt)
            && op.seat === op.receipt.seat && ['deck-top', 'send'].includes(op.kind), '代价机会归属失效');
          map('costs').set(op.id, frozen({id: op.id, taskId: op.taskId, turn: duel.turn, seat: op.seat,
            kind: op.kind, receipt: op.receipt, blocked: false}));
          event('costOffered', {id: op.id, seat: op.seat, kind: op.kind});
        } else {
          requireRule(draft.costs.get(op.id)?.taskId === op.taskId, '代价收尾归属失效');
          map('costs').delete(op.id);
        }
      } else if (op.type === 'activationNegate') {
        const duel = currentTask(op), chain = draft.chains.get(op.windowId);
        const entry = chain?.entries.find(row => row.id === op.entryId);
        const card = draft.cards.get(entry?.candidate.sourceId), use = card?.use;
        const receipt = draft.activationReceipts.get(use?.useId);
        requireRule(entry?.state === 'pending' && !entry.outcome && use?.entryId === entry.id
          && receipt?.taskId === op.taskId && receipt.after, '发动无效只适用于本任务仍待结算的发动');
        const {before, after} = receipt;
        const updated = reverseFacts(card, before.card, after.card);
        if (card.stay && card.stay.id === before.stayId && before.stayId === after.stayId) {
          updated.stay = reverseFacts(card.stay, before.stay, after.stay);
        }
        map('cards').set(card.id, frozen(updated));
        const {useReceipts, sides} = duel;
        const items = roleUses(card.seat), removed = items.find(item => item.useId === use.useId);
        const remaining = items.filter(item => item !== removed);
        if (removed) setRoleUses(card.seat, remaining);
        const nextSides = sides.map(side => {
          if (side.seat !== card.seat) return side;
          const updatedSide = reverseFacts(side, before.side, after.side);
          if (removed?.conversion) {
            if (!remaining.some(item => item.conversion)) delete updatedSide.conversionTurn;
          } else if (removed) {
            if (remaining.length) updatedSide.edwardFees = {...side.edwardFees, fee: remaining.at(-1).fee};
            else delete updatedSide.edwardFees;
          }
          return updatedSide;
        });
        // 后一环再被作废时，不能把刚撤销的环恢复成「上一张」。
        for (const [id, next] of draft.activationReceipts) {
          if (next.before.last?.useId === use.useId)
            map('activationReceipts').set(id, {...next, before: {...next.before, last: before.last}});
        }
        const history = useReceipts ? {seats: reverseFacts(useReceipts.seats, {[card.seat]: before.last}, {[card.seat]: after.last}),
          instances: reverseFacts(useReceipts.instances, {[card.id]: before.instance}, {[card.id]: after.instance})} : {};
        const modifiers = duel.modifiers.filter(m => !(m.kind === 'attackPierce' && m.entryId === entry.id));
        // 结衣的指定候选由该次使用产生。仅撤销本环，收尾的真实离区仍另行登记。
        const queue = duel.queue.flatMap(step => {
          if (step.kind !== 'trigger-batch') return [step];
          const offers = step.offers.filter(o => o.id !== 'yui-exile' || o.unit !== entry.id);
          return offers.length ? [{...step, offers}] : [];
        });
        draft.duel = frozen({...duel, queue, sides: nextSides, modifiers, ...(useReceipts ? {useReceipts: history} : {})});
        map('chains').set(op.windowId, Object.freeze({...chain, entries: Object.freeze(chain.entries.map(row => row === entry
          ? Object.freeze({...row, outcome: 'activation-negated'}) : row))}));
        if (entry.receipt !== null) {
          const claim = draft.claims.get(entry.receipt);
          requireRule(claim?.state === 'committed', '发动无效次数凭据不符');
          map('held').delete(claim.key);
          map('claims').set(claim.id, frozen({...claim, state: 'released'}));
          event('release', {...claim, state: 'released', reason: 'activation-negated'});
        }
        event('cardActivationVoided', {cardId: card.id, useId: use.useId, entryId: entry.id});
      } else if (op.type === 'activationNegatedFinish') {
        const card = draft.cards.get(op.cardId), use = card?.use;
        const entry = draft.chains.get(use?.windowId)?.entries.find(row => row.id === use.entryId);
        requireRule(use?.useId === op.useId && entry?.outcome === 'activation-negated', '发动无效收尾归属不符');
        const to = card.public ? 'publicGraveyard' : 'graveyard';
        if (card.zone === 'destroyed') map('cards').delete(card.id);
        else if (card.zone === 'inUse') move({seat: card.seat, cardId: card.id, from: 'inUse', to, binding: null, reason: 'activation-failed'});
        else {
          const {use: _finished, ...updated} = card;
          if (card.exile?.to === 'inUse') updated.exile = {...card.exile, to};
          map('cards').set(card.id, frozen(updated));
        }
        refill(card.seat);
        map('activationReceipts').delete(op.useId);
      } else if (op.type === 'counterApply') {
        const duel = currentTask(op), {kind, target} = op;
        const source = draft.cards.get(op.sourceId), use = source?.use, origin = draft.chains.get(use?.windowId);
        requireRule((use?.effectiveUse?.definitionId ?? use?.executionId ?? source?.definitionId) === (kind === 'utopia' ? 'c000128' : 'c000136') && use?.useId === op.useId
          && use.entryId === op.entryId && origin?.entries.some(entry => entry.id === use.entryId && entry.state === 'running'),
        '反制来源归属失效');
        const negate = (chainId, id, exact = false) => {
          const chain = draft.chains.get(chainId), entry = chain?.entries.find(item => item.id === id);
          if (!entry || entry.state !== 'pending' || entry.outcome || exact && !entry.counterable) return false;
          map('chains').set(chainId, Object.freeze({...chain, entries: Object.freeze(chain.entries.map(item => item === entry
            ? Object.freeze({...item, outcome: 'effect-negated'}) : item))}));
          event('effectNegated', {entryId: id, by: op.entryId});
          return true;
        };
        if (kind === 'utopia' && target.kind === 'cost') {
          const cost = draft.costs.get(target.id);
          if (cost?.taskId !== op.taskId || cost.blocked || use.windowId !== cost.id
            || !sameReceipt(draft.cards.get(cost.receipt.id), cost.receipt)) continue;
          map('costs').set(cost.id, frozen({...cost, blocked: true}));
          event('costNegated', {id: cost.id, seat: cost.seat, by: op.entryId});
        } else if (kind === 'utopia' && target.kind === 'effect') {
          if (target.chainId === use.windowId) negate(target.chainId, target.id, true);
        } else if (kind === 'coffin' && target.kind === 'card') {
          const picked = draft.cards.get(target.id);
          if (!counterField(picked) || !sameReceipt(picked, target.card) || !sourceEffectActive(duel, picked)) continue;
          // 对象仍有效且封印确实生效，才推进选发「时」的最后处理。
          occurred(undefined, '封印');
          if (activePermanent(duel, picked)) ringCap(picked, picked.seat, -2);
          map('cards').set(picked.id, frozen({...picked, seal: {turn: duel.turn}}));
          if (picked.use) negate(picked.use.windowId, picked.use.entryId);
          event('cardSealed', {cardId: picked.id, definitionId: picked.definitionId, untilTurnEnd: duel.turn, by: op.entryId});
        }
      } else if (op.type === 'chainStart') {
        const chain = draft.chains.get(op.windowId) ?? {started: false, entries: Object.freeze([])};
        requireRule(!chain.started, '同一链不能重复执行');
        if (chain.entries.some(entry => entry.realLink)) {
          requireRule(!draft.settlingChain, '连锁结算期间不能另开链');
          draft.settlingChain = op.windowId;
          event('realChainStarted', {windowId: op.windowId});
        }
        map('chains').set(op.windowId, Object.freeze({...chain, started: true}));
      } else if (op.type === 'chainEnd') {
        requireRule(draft.settlingChain === op.windowId && draft.chains.get(op.windowId)?.entries.every(e => e.state === 'resolved'),
          '连锁尚未完整收尾');
        if (draft.duel?.queue.some(s => s.offers?.some(o => o.when !== undefined))) {
          const seen = new Set(), pending = draft.duel.queue.flatMap(s=>s.offers ?? []);
          const queue = draft.duel.queue.map(step => !step.offers ? step : {...step, offers: step.offers.flatMap(o => {
            if (o.when === undefined) return [o];
            const {when, ...offer} = o;
            if (when === (draft.roleMoment ?? 0)) return [offer];
            const key = o.seat + ':' + o.id;
            const eligible = !seen.has(key) && triggerEligible(this.view(),o,printedPersonal);
            const retained = pending.some(p=>p.seat===o.seat && p.id===o.id && p.when===(draft.roleMoment ?? 0));
            event('missedTiming', {seat: o.seat, ability: o.id, windowId: op.windowId,
              ...(eligible ? {notice:true, retained, cause:draft.roleCause} : {})});
            seen.add(key);
            return [];
          })});
          draft.duel = frozen({...draft.duel, queue});
        }
        draft.settlingChain = undefined;
        event('realChainFinished', {windowId: op.windowId});
      } else if (op.type === 'responseArm') {
        currentTask(op);
        const chain = draft.chains.get(draft.settlingChain), entry = chain?.entries.find(e => e.id === op.entryId);
        requireRule(entry?.state === 'running' && entry.response && !entry.outcome && !entry.response.armed, '前置响应不能重复建立');
        updateResponse(chain, entry, {armed: true, value: op.value});
      } else if (op.type === 'responseExpire') {
        currentTask(op);
        const chain = draft.chains.get(draft.settlingChain);
        requireRule(chain?.entries.some(row => row.id === op.entryId && row.state === 'running'), '前置响应收尾归属失效');
        const entries = chain.entries.map(row => row.response?.entryId === op.entryId && row.response.action.kind === op.kind
          && row.response.action.target === op.target && !row.response.spent
          ? Object.freeze({...row, response: Object.freeze({...row.response, spent: true})}) : row);
        map('chains').set(draft.settlingChain, Object.freeze({...chain, entries: Object.freeze(entries)}));
      } else if (op.type === 'chainEntry') {
        const chain = draft.chains.get(op.windowId), entry = chain?.entries.find(e => e.id === op.entryId);
        requireRule(entry && (op.state === 'running' ? entry.state === 'pending' : entry.state === 'running'), '链环生命周期不符');
        // 目标链环被无效或未实际造成伤害时也要释放等待中的本卡。
        if (op.state === 'resolved') for (const row of chain.entries) {
          if (row.response?.entryId === entry.id) finishJustice(row);
        }
        map('chains').set(op.windowId, Object.freeze({...chain, entries: Object.freeze(chain.entries.map(e =>
          e.id === op.entryId ? Object.freeze({...e, state: op.state}) : e))}));
        event(op.state === 'running' ? 'effectStarted' : 'effectCompleted',
          {windowId: op.windowId, entryId: entry.id, order: entry.order, seat: entry.candidate.seat,
            ...(this.#localChain && op.state === 'resolved' && draft.duel?.queue.some(s => s.kind === 'yu-blue' && s.afterEntry === entry.id)
              ? {continuing: true} : {})});
        // 最后一环处理完后按提交顺序编曲。仅发动无效会抹去该次使用。
        if (op.state === 'resolved' && entry.order === 1 && draft.duel?.status === 'playing') {
          for (const note of chain.entries) {
            if (note.required === undefined || note.outcome === 'activation-negated') continue;
            const duel = draft.duel, {seat} = note.candidate, side = duel.sides.find(s => s.seat === seat);
            if (!leads(side, 'c000004')) continue;
            const {values, song} = nextMelody(side.melody ?? [], note.required);
            const queue = song ? [...duel.queue, {kind: 'melody', seat, song}] : duel.queue;
            draft.duel = frozen({...duel, sides: updateSide(duel, seat, {melody: values}), queue});
            event('melodyCounted', {seat, entryId: note.id, required: note.required, values, song: song ?? null});
          }
        }
        if (op.state === 'resolved' && entry.outcome === 'activation-negated') continue;
        // 只要发动成立就承担回合末义务，乌托邦无效效果也不免除。
        if (op.state === 'resolved' && entry.trigger?.ability === 'yu-prepare') {
          const duel = draft.duel;
          draft.duel = frozen({...duel, sides: updateSide(duel, entry.candidate.seat, {yuTurn: duel.turn})});
        }
        if(op.state==='resolved'&&entry.irohaUse&&entry.outcome!=='activation-negated'){
          const seat=entry.candidate.seat,side=draft.duel.sides.find(s=>s.seat===seat);
          if(leads(side,'c000171')&&entry.irohaUse.paid!==entry.irohaUse.fee)
            trigger('iroha-fee',seat,'c000171','伊吕波① · 送墓手卡放置发令卡');
          if(!entry.irohaUse.paid&&hasSpecial(side.team,'c000171'))
            trigger('iroha-free',seat,'c000171','伊吕波 SP · 降低1防御',{unit:entry.id});
        }
        if (this.#localChain && op.state === 'resolved' && (entry.summerUse || entry.effectiveUse)) {
          afterUse(entry.id, entry.candidate.seat, entry.summerUse, entry.effectiveUse);
        }
        if (!this.#localChain && op.state === 'resolved' && entry.summerUse && draft.duel.status === 'playing') {
          const duel = draft.duel, step = {kind: 'summer-use', seat: entry.candidate.seat, ...entry.summerUse};
          draft.duel = frozen({...duel, queue: [...duel.queue, step]});
        }
        if (!this.#localChain && op.state === 'resolved' && entry.effectiveUse && draft.duel.status === 'playing') {
          const duel = draft.duel, step = {kind: 'yu-use', seat: entry.candidate.seat, effectiveUse: entry.effectiveUse};
          draft.duel = frozen({...duel, queue: [...duel.queue, step]});
        }

      } else if (op.type === 'chainAbort') {
        if (draft.settlingChain === op.windowId) draft.settlingChain = undefined;
        const chain = draft.chains.get(op.windowId);
        if (chain) chain.entries.forEach(finishJustice);
        if (chain) map('chains').set(op.windowId, Object.freeze({...chain, entries: Object.freeze(chain.entries.map(e =>
          e.state === 'resolved' ? e : Object.freeze({...e, state: 'cancelled'})))}));
      } else if (op.type === 'random' || op.type === 'judge') {
        const result = random(op.bound, op.identity);
        if (op.type === 'judge') {
          requireRule(this.#real && Number.isInteger(op.minimum) && op.minimum >= 1 && op.minimum <= op.bound, '普通判定阈值无效');
          const value = frozen({...op.identity, key: op.key, faces: op.bound, face: result + 1, success: result + 1 >= op.minimum});
          draft.judgements = Object.freeze([...draft.judgements, value]); event('judged', value);
        }
      } else if (op.type === 'record') {
        const value = frozen(op.value); draft.records = Object.freeze([...draft.records, value]); event('effectRecord', value);
      } else throw new Error('未知状态操作');
    }
    if (this.#real) for (const card of draft.cards.values()) {
      if (!card.use) { requireRule(card.zone !== 'inUse', '处理区来源缺少链环'); continue; }
      const entry = draft.chains.get(card.use.windowId)?.entries.find(e => e.id === card.use.entryId);
      const waiting = entry?.state === 'resolved' && entry.response?.armed && card.definitionId === 'c000166'
        && draft.settlingChain === card.use.windowId && draft.chains.get(card.use.windowId).entries
          .some(e => e.id === entry.response.entryId && ['pending', 'running'].includes(e.state));
      requireRule(entry && entry.candidate.sourceId === card.id && (waiting || ['pending', 'running'].includes(entry.state)), '来源与链环必须同时提交');
    }
    this.#data = draft;
    for (const [type, detail] of events) this.#emit(type, detail);
    return Object.freeze(events.map(([type, detail]) => frozen({type, ...detail})));
  }
}
