import {requireRule, textId, frozen} from './player.js';
import {card, effect} from './card-c000120.js';
import {breakReceipt, canUseProcessingSlot, cardAttributes, contestLocked, counterField, explicitlyPublic, previousCard, purgeTargets, samePermanentStay, echoTargets, fieldTargets, hasTag, personalSearch, phoneCredits, sameReceipt, selectableHand, validateRecord} from './effects.js';
import {card as responseCard, effect as responseEffect} from './card-c000118.js';
import {carriedCards} from './cards-carried.js';
import {orderCards,councilCosts,orderProhibition,targetLocked} from './cards-orders.js';
import {itemCards} from './cards-items.js';
import {eventCards, useEvent} from './cards-events.js';
import {musicCards, useMusic} from './cards-music.js';
import {activeModifiers, rhythmRoom, sourceEffectActive, activePermanent} from './modifiers.js';
import {resource} from './effects.js';
import {hasSpecial, lyrKinds, isRationalMoveItem, leads, yuConvertible} from './cards-characters.js';
import {rerollable} from './judgments.js';
import {walkRoute} from './board.js';
import {runTrigger, triggerEligible, aoiPool} from './triggers.js';

const definitions = new Map([[card.id, {card, effect}], [responseCard.id, {card: responseCard, effect: responseEffect}]]);
const publicDefinitions = (cards, run, handEvent = false) => Object.entries(cards).map(([id, info]) => [id, {card: {id, name: info.name, cost: 0,
  gold: id === 'c000156' ? 500 : 0, ownOnly: true, phases: ['main1', 'main2'], ...(handEvent ? {handEvent} : {})}, effect: {run: ctx => run(ctx, id)}}]);
const duelDefinitions = new Map([...definitions, ...Object.entries(carriedCards), ...Object.entries(itemCards), ...Object.entries(orderCards),
  ...publicDefinitions(eventCards, useEvent, true), ...publicDefinitions(musicCards, useMusic)]);
const mixedDraw = new Set(['c000029', 'c000093', 'c000129', 'c000130']);
const ownMain = (view, seat) => view.duel.seat === seat && ['main1', 'main2'].includes(view.duel.phase);
export function realConfiguration(config) {
  if (config.runtime === undefined) return false;
  requireRule(['first-real-card-c000120-v1', 'judgment-response-v1'].includes(config.runtime), '不支持的运行版本');
  requireRule(Object.keys(config).every(k => ['runtime', 'owner', 'phase', 'seed', 'firstSeat', 'players', 'initialState'].includes(k)), '不支持的真实规则配置');
  validateRecord(config);
  requireRule(config.runtime !== 'judgment-response-v1' || config.players?.length === 2, '未支持普通判定域的多人扩展');
  textId(config.owner, '规则owner');
  requireRule(['main1', 'main2'].includes(config.phase ?? 'main1'), '不支持的真实阶段');
  const state = config.initialState ?? {};
  requireRule(Object.keys(state).every(k => ['cards', 'rhythm'].includes(k)), '不支持的真实初始状态');
  for (const item of state.cards ?? []) {
    requireRule(Object.keys(item).every(k => ['id', 'definitionId', 'seat', 'ownerId', 'zone'].includes(k)), '不支持的实例修正');
    requireRule(item.definitionId === 'material' || definitions.has(item.definitionId)
      && (config.runtime === 'judgment-response-v1' || !definitions.get(item.definitionId).card.trigger), '不支持的真实卡定义');
  }
  for (const value of Object.values(state.rhythm ?? {})) requireRule(value && Object.keys(value).every(k => ['value', 'cap'].includes(k)), '不支持的音韵修正');
  return true;
}

// 私有签发映射只承载发动身份，不拥有状态、请求或任务完成权。
import {acceptsAction, declaredAction, isActorSkill, wholeDamage} from './chain-responses.js';

export class CardRuntime {
  #host; #uses = new WeakMap(); #serial = 0;
  constructor(host) { this.#host = host; }
  #definition(id) { return (this.#host.duel ? duelDefinitions : definitions).get(id); }
  #request(input) {
    requireRule(input && Object.keys(input).every(k => ['owner', 'seat', 'instanceId'].includes(k) || this.#host.duel && k === 'free'), '不支持的真实用卡参数');
    validateRecord(input);
    requireRule(input.owner === this.#host.owner, '规则owner冲突');
    this.#host.players.at(input.seat); textId(input.instanceId, '来源实例ID');
    requireRule(input.free === undefined || typeof input.free === 'boolean', '免费使用参数无效');
  }
  #valid(use, blocked) {
    if (use.system) {
      const clock = this.#host.state.duel();
      if (use.trigger) return clock.task?.id === use.taskId
        && triggerEligible(this.#host.state.view(), use.trigger.offer, id => this.printed(id));
      if (use.response) return clock.status === 'playing' && clock.task?.id === use.taskId && use.scope.open()
        && use.eligible(this.#host.state.view());
      if (use.taskId) return clock.status === 'playing' && clock.task?.id === use.taskId;
      return clock.status === 'playing' && clock.task?.abilityId === use.useId && (clock.seat === use.seat || clock.task.kind==='kanon' || lyrKinds.includes(clock.task.kind))
        && clock.turn === use.turn && clock.phase === use.phase;
    }
    const view = this.#host.state.view(), source = view.cards.find(c => c.id === use.sourceId);
    if (this.#host.duel) return !this.#host.state.settlingChain && this.#duelLegal(view, source, use, blocked);
    const definition = definitions.get(use.definitionId)?.card;
    const common = definition && source?.definitionId === use.definitionId && source.seat === use.seat && source.zone === 'hand'
      && view.rhythm[use.seat].value >= definition.cost;
    return !!(common && (use.scope ? definition.trigger === 'judgment-response' && this.#host.responses && use.scope.open()
      && this.#host.state.roll(use.scope.rollId)?.state === 'responding'
      : !definition.trigger && this.#host.firstSeat() === use.seat && definition.phases.includes(this.#host.phase())
        && view.zones[use.seat].deck.length >= definition.requiredDeck));
  }
  #variantOptions(view, use, source) {
    const zones = {wolf: ['graveyard'], blueprint: ['hand', 'graveyard'], 'lily-use': ['deck']}[use.mode];
    return view.cards.filter(template => template.seat === use.seat && template.id !== (use.mode === 'lily-use' ? null : source.id)
      && zones.includes(template.zone) && !template.use && !contestLocked(view.duel, template.id)
      && (use.mode !== 'lily-use' || sameReceipt(template, use.scope.receipt))
      && this.#variantLegal(view, use, source, template));
  }
  #variantLegal(view, use, source, template, selection) {
    const {seat, mode} = use, def = this.#definition(template.definitionId);
    const card = def?.card, side = view.duel.sides.find(s => s.seat === seat);
    if (mode === 'blueprint') return !template.public && !template.blueprint && card?.category === '道具/单次' && card.id !== 'c000106';
    if (!card || card.category !== '道具/单次' || card.id === 'c000106' || card.counter === 'utopia' || card.trigger || !def.effect?.run
      || mode === 'wolf' && !hasTag(card, '侵略') || card.rollBranches && !card.rollBranches(view, seat, false).length) return false;
    if (card.counter && !this.#counterTargets(card.counter, {...use, scope: null}, view)
      .some(target => !selection || this.#sameCounter(target, selection.counterTarget))) return false;
    if (def.effect.prepare?.hasTarget?.(view,seat,false) === false) return false;
    const price = this.#pricedCard(card, source, view).cost + Number(mode === 'wolf');
    const deck = view.zones[seat].deck, grave = view.zones[seat].graveyard;
    const deckCount = deck.length - Number(mode === 'lily-use');
    return (mode === 'lily-use' || price <= (mode === 'wolf' ? view.rhythm[seat].value : rhythmRoom(view.duel, seat, view.rhythm[seat].value)))
      && deckCount >= (card.requiredDeck ?? 0) && grave.length >= (card.requiredGrave ?? 0)
      && side.sync > (card.syncCost ?? -1) && side.gold >= (card.gold ?? 0)
      && (card.available?.(view, seat, source.id, id => this.printed(id)) ?? true)
      && (!selection || (!card.variableCost || this.#declarations(use, card).includes(selection.declared))
        && (!card.recheck || card.recheck(view, seat, source.id, selection, id => this.printed(id))));
  }
  #mode(source, scope) {
    if (scope?.kind === 'lily-use' || scope?.kind === 'toma-force') return scope.kind;
    if (source?.zone === 'permanent' && source.definitionId === 'c000089') return 'wolf';
    if (source?.definitionId === 'c000106') return 'blueprint';
  }
  #duelLegal(view, source, use, blocked = () => false) {
    const {seat, scope, free} = use, definition = this.#definition(use.definitionId);
    const def = definition && this.#pricedCard(definition.card, source, view);
    if (view.duel.status !== 'playing' || !def || source?.seat !== seat || source.definitionId !== use.definitionId || source.zone !== use.zone || source.use || contestLocked(view.duel, source.id)) return false;
    if (orderProhibition(view,source,def,seat)) return blocked('sealed');
    if (def.order && (scope || source.zone!=='hand'||!ownMain(view,seat))) return blocked('timing');
    if (!sourceEffectActive(view.duel, source)) return blocked('sealed');
    if (view.duel.modifiers.some(m=>m.kind==='yuGrey') && (['hand','faceDown','deck'].includes(source.zone)
      ? ['c000068','c000102','c000106','c000111','c000120','c000131'].includes(def.id)
      : source.zone==='graveyard' && ['c000053','c000088','c000131'].includes(def.id))) return blocked('sealed');
    if (def.attribute==='混沌' && activeModifiers(view,seat,'yuChaos').length && ['hand','faceDown'].includes(source.zone)) return blocked('sealed');
    if (!def.order && !canUseProcessingSlot(view.cards, source)) return blocked('slots');
    const bound = scope?.binding;
    if (this.#host.state.localChain && (wholeDamage(use.definitionId) || use.definitionId === 'c000166' && scope?.kind !== 'damage')
      && (!bound || bound.entryId !== this.#lastReal(scope)?.id)) return blocked('timing');
    if (bound) {
      const target = this.#host.state.entries(scope.counterChainId).find(entry => entry.id === bound.entryId);
      if (!scope.open() || target?.state !== 'pending' || target.outcome || target.intent !== bound.action
        || !acceptsAction(view, source, bound.action)) return false;
      if (source.zone === 'graveyard') return !free && !!definition.damageEffect;
    }
    if (def.counter) {
      const side = view.duel.sides.find(s => s.seat === seat);
      if (source.zone !== 'hand' || !(scope ? scope.open() : def.counter === 'coffin' && ownMain(view, seat))) return blocked('timing');
      const payable = free ? side.freeUses > 0 : rhythmRoom(view.duel, seat, view.rhythm[seat].value) >= def.cost;
      if (!payable) return blocked(free ? 'free-use' : 'rhythm');
      return this.#counterTargets(def.counter, use, view).length > 0 || blocked('target');
    }
    const mode = use.mode ?? this.#mode(source, scope);
    if (mode && mode !== 'toma-force') {
      if (free || mode !== 'lily-use' && scope) return false;
      if (mode === 'lily-use' ? !scope.open() || source.zone !== 'deck' : !ownMain(view, seat)) return false;
      if (mode === 'wolf' && (source.stay?.id !== use.stayId || source.stay.wolfTurn === view.duel.turn)) return false;
      if (mode === 'blueprint') {
        if (source.zone !== 'hand') return false;
        if (rhythmRoom(view.duel, seat, view.rhythm[seat].value) < def.cost) return blocked('rhythm');
      }
      return this.#variantOptions(view, {...use, mode}, source).length > 0;
    }
    if (mode === 'toma-force' && (!scope.open() || !source.revealed || !sameReceipt(source, scope.receipt)
      || scope.turn !== view.duel.turn || scope.phase !== view.duel.phase)) return false;
    if (source.zone === 'permanent') {
      if (!definition.permanentEffect || free || source.stay?.id !== use.stayId) return false;
      const ability = definition.permanentEffect;
      if (def.active === 'ravens') return !scope && ownMain(view, seat) && !view.duel.sides.find(s => s.seat === seat).ravensUsed
        && ability.available(view, seat, source.id, id => this.printed(id));
      if (def.active === 'phone') return !scope && ownMain(view, seat) && phoneCredits(source.stay, view.duel.turn) > 0
        && ability.available(view, seat);
      if (def.active === 'concert') return scope?.kind === 'concert' && scope.open()
        && view.duel.seat === seat && view.duel.turn === scope.turn && source.stay.id === scope.stayId
        && source.stay.concertTurn === scope.turn && source.stay.concertCount >= 3 * scope.threshold
        && (source.stay.concertUsed ?? 0) < scope.threshold;
      if (def.active) {
        if (source.activeTurn === view.duel.turn) return false;
        if (def.active === 'coin') return !scope && ownMain(view, seat);
        const top = view.zones[seat].deck[0];
        if (!top || view.cards.find(c => c.id === top)?.use) return false;
        if (!scope) return ownMain(view, seat);
        const roll = scope.rollId && this.#host.state.roll(scope.rollId);
        return scope.open() && (scope.kind === 'window' || roll?.state === 'responding' && roll.spec.kind !== 'transport');
      }
      return !scope && ownMain(view, seat) && source.stay.usedTurn !== view.duel.turn && view.rhythm[seat].value > 0;
    }
    if (!scope && source.zone === 'graveyard') {
      const {graveEffect} = definition;
      return !!graveEffect && !free && ownMain(view, seat)
        && view.duel.sides.find(s => s.seat === seat).sync > (graveEffect.syncCost ?? -1)
        && (graveEffect.available?.(view, seat, id => this.printed(id), source.id) ?? true);
    }
    const damage = scope?.kind === 'damage' ? this.#host.state.damage(scope.damageId) : null;
    if (scope?.kind === 'damage') {
      if (!scope.open() || !damage || damage.counter || damage.spec.immune
        || damage.spec.target !== seat && !def.reduceDamage && !def.protectAny || def.reduceDamage && damage.reduction) return false;
      if (source.zone === 'graveyard') return !!definition.damageEffect && !free && damage.preview > 0
        && (definition.damageEffect.eligible?.(damage.spec, scope.attacks) ?? true);
      if ((!def.watchDamage && def.trigger !== 'damage-response') || damage.spec.amount <= 0) return false;
    }
    const covered = source.zone === 'faceDown';
    const ownMainCover = covered && def.effectCover === 'own-main';
    // 雷閃的本次盖伏仅跨到下一次自己的主要阶段 1。对手回合盖伏也按座次计算。
    if (ownMainCover && (scope || view.duel.seat !== seat || view.duel.phase !== 'main1'
      || view.duel.turn - source.setTurn > view.duel.sides.length)) return false;
    if (covered ? !def.cover && !ownMainCover || !Number.isSafeInteger(source.setTurn) || source.setTurn !== use.setTurn
      || source.setTurn >= view.duel.turn : source.zone !== 'hand') return false;
    if (covered && source.revealed && mode !== 'toma-force') return false;
    if (hasTag(def, '侵略') && activeModifiers(view, seat, 'disarm').length) return blocked('disarm');
    const side = view.duel.sides.find(s => s.seat === seat), own = view.duel.seat === seat;
    if (use.mask && (view.duel.task?.id !== use.mask.taskId || source.zone !== 'hand' || def.kind !== 'attack')) return false;
    if (def.fixedRhythm !== undefined && (free || view.rhythm[seat].value < def.cost)) return blocked(free ? 'free-use' : 'rhythm');
    if (!use.mask && (free ? side.freeUses < 1 : rhythmRoom(view.duel, seat, view.rhythm[seat].value) < def.cost)) return blocked(free ? 'free-use' : 'rhythm');
    if (def.syncCost && side.sync <= def.syncCost) return blocked('sync');
    if (side.gold < (def.gold ?? 0)) return blocked('gold');
    if (side.cannotTarget?.turn===view.duel.turn && definition.effect?.prepare?.hasTarget?.(view,seat,!!use.mask)===false)
      return blocked('target-lock');
    if (def.available && !def.available(view, seat, source.id, id => this.printed(id), !!use.mask)) return blocked(def.availableReason ?? 'condition');
    if (def.rollBranches && !def.rollBranches(view, seat, this.#resultOpen(scope)).length) return false;
    if (def.handEvent) {
      if (!source.public || covered || bound) return false;
      if (!scope) return own;
      if (!scope.open()) return false;
      if (scope.rollId) return this.#resultOpen(scope);
      if (scope.kind !== 'movement-interrupt') return scope.kind === 'window';
      const walk = this.#host.state.walk(scope.walkId);
      return !!walk && !walk.stopped && walk.timing === scope.timing && (def.id !== 'c000153' || scope.allowStop);
    }
    if (bound) return true;
    if (damage) return def.watchDamage || covered || !def.ownOnly || own;
    if (scope) {
      if (!scope.open()) return false;
      if (scope.kind === 'negative') return def.dispel && scope.targetSeat === seat
        && activeModifiers(view, seat).some(m => m.id === scope.modifierId);
      if (scope.rollId) {
        const roll = this.#host.state.roll(scope.rollId);
        if (def.rollBranches) return (own || covered) && this.#resultOpen(scope);
        return def.reroll ? (own || covered) && rerollable(roll)
          : def.trigger === 'judgment-response' && roll?.state === 'responding';
      }
      if (scope.kind === 'movement-interrupt') {
        const walk = this.#host.state.walk(scope.walkId);
        if (!walk || walk.stopped || walk.timing !== scope.timing) return false;
        if (def.cover === 'movement') return scope.timing === 'starting' && (covered || own)
          && !!walkRoute(view, walk.seat, walk.steps, walk.distance)?.path.length;
        if (def.trigger === 'walk-adjust') return covered || own;
        if (def.moveWindow) return covered;
        return scope.allowStop && def.trigger === 'movement-interrupt' && (covered || own) && (!def.ownMove || own && seat === walk.seat);
      }
      if (!covered && !def.fullTiming && !(mode === 'toma-force' && own)) return false;
      if (def.watchDamage) return true;
    }
    if (covered && !ownMainCover) return def.cover === 'full' && !def.trigger;
    if (def.trigger) return blocked('response');
    if ((def.ownOnly ?? true) && !own || !def.phases.includes(view.duel.phase)) return blocked('timing');
    if (view.zones[seat].deck.length < (def.requiredDeck ?? 0)) return blocked('deck');
    return view.zones[seat].graveyard.length >= (def.requiredGrave ?? 0) || blocked('grave');
  }
  #resultOpen(scope) {
    const roll = scope?.rollId && this.#host.state.roll(scope.rollId);
    return !!(roll?.state === 'responding' && roll.spec.kind !== 'transport' && scope.open());
  }
  canBindRoll(entry) { return this.#resultOpen(this.#uses.get(entry.candidate)?.scope); }
  status(input) {
    this.#request(input);
    const source = this.#host.state.view().cards.find(c => c.id === input.instanceId);
    const legal = this.#host.idle() && this.#valid({seat: input.seat, ...this.#origin(source), free: input.free});
    return frozen({kind: legal ? 'legal' : 'rejected', ...(legal ? {} : {reason: 'unavailable-card-action'})});
  }
  handBlock(input) {
    this.#request(input);
    const {seat, instanceId} = input;
    const source = this.#host.state.view().cards.find(card => card.id === instanceId && card.seat === seat && card.zone === 'hand');
    if (!source) return null;
    if (!this.#host.idle()) return 'waiting';
    let reason = 'condition';
    const legal = this.#valid({seat, ...this.#origin(source), free: false}, code => { reason = code; return false; });
    return legal ? null : reason;
  }
  create(input) {
    requireRule(this.status(input).kind === 'legal', '真实用卡当前不合法');
    const source = this.#host.state.view().cards.find(c => c.id === input.instanceId);
    return this.#issue(source, undefined, input.free);
  }
  #origin(source) {
    return {sourceId: source?.id, definitionId: source?.definitionId, zone: source?.zone, setTurn: source?.setTurn, stayId: source?.stay?.id};
  }
  printed(id) {
    const card = this.#definition(id)?.card;
    return card && frozen({cost: card.cost, attribute: card.attribute ?? null, category: card.category ?? null,
      tag: card.tag ?? null, ...(card.additionalTags ? {additionalTags: card.additionalTags} : {}),
      ...(card.alternateAttributes ? {alternateAttributes: card.alternateAttributes} : {}), kind: card.kind ?? null});
  }
  #pricedCard(card, source, view) {
    const side = view.duel?.sides.find(s => s.seat === source?.seat);
    if (!side) return card;
    const rain = source.effectHand && hasSpecial(side.team, 'c000024');
    const pen = card.kind && view.cards.some(c => c.seat === side.seat && activePermanent(view.duel, c) && c.definitionId === 'c000079');
    const levelCost = card.costAtLevel?.(side.level) ?? card.levelCosts?.[Math.min(3, Math.floor((side.level - 1) / 3))];
    const lyr = card.kind === 'skill' && activeModifiers(view, side.seat, 'lyrSkill')[0];
    const ravens = hasTag(card, '侵略') && view.cards.some(c => c.seat === side.seat && c.definitionId === 'c000078' && activePermanent(view.duel, c));
    const cost = Math.max(0, (levelCost ?? (side.level >= 7 ? card.level7Cost ?? card.cost : card.cost))
      + (card.escalating ? source.damageUses ?? 0 : 0) + (activeModifiers(view, side.seat, 'nextRequiredUp')[0]?.value ?? 0)
      - Number(!!(rain || pen || this.#aoiFirst(source) || lyr)) - Number(ravens) - Number(source.huiDiscount ?? 0));
    return cost === card.cost ? card : {...card, cost};
  }
  #aoiFirst(source) {
    return source.aoiOpening && !source.aoiUsed;
  }
  handRhythmCost(source, view) {
    const printed = this.#definition(source.definitionId)?.card;
    if (!printed || printed.variableCost) return null;
    const card = this.#pricedCard(printed, source, view);
    return {required: card.cost, paid: this.#basePayment({seat: source.seat}, view, card, source)};
  }
  requiredFee(instanceId, seat, effectEntry = false) {
    const view = this.#host.state.view(), source = view.cards.find(c => c.id === instanceId && c.seat === seat);
    const definition = this.#definition(source?.definitionId);
    if (!definition) return;
    const card = this.#pricedCard(definition.card, effectEntry ? {...source, effectHand: true} : source, view);
    return card.minimumRequiredFee ?? Math.min(card.cost, card.level7Cost ?? card.cost);
  }
  #effect(definition, use) {
    if (use.effect) return use.effect;
    if (use.scope?.rollId && definition.rerollEffect) return definition.rerollEffect;
    if (use.zone === 'permanent') return definition.permanentEffect;
    if (use.zone !== 'graveyard') return definition.effect;
    return use.scope?.kind === 'damage' || use.scope?.binding?.action.kind === 'damage' ? definition.damageEffect : definition.graveEffect;
  }
  #variantEffect(use) {
    const effectFor = ({card, effect}) => card.counter ? this.#counterEffect({card, effect}, {...use, scope: null}) : effect;
    const template = selection => effectFor(this.#definition(selection.variant.definitionId));
    return Object.freeze({prepare: async ctx => {
      const options = this.#variantOptions(ctx.view(), use, ctx.view().cards.find(c => c.id === use.sourceId));
      if (!options.length) return {kind: 'invalid'};
      const [id] = use.mode === 'lily-use' ? [options[0].id] : await ctx.prepareChoice({
        key: use.mode === 'wolf' ? '狼牙:墓地模板' : '魔法蓝图:复制模板',
        options: options.map(c => ({id: c.id, definitionId: c.definitionId, zone: c.zone}))});
      const picked = options.find(c => c.id === id), def = this.#definition(picked.definitionId), {card} = def;
      if (!ctx.view().cards.some(c => sameReceipt(c, breakReceipt(picked)))) return {kind: 'invalid'};
      // 宣告只锁定牌名，复制牌的选择、费用和响应属于下一次使用。
      if (use.mode === 'blueprint') return {kind: 'ready', selection: {
        blueprint: {definitionId: card.id, receipt: breakReceipt(picked)}}};
      const prepared = await effectFor(def).prepare?.({...ctx, declarations: () => this.#declarations(use, card), canBindRoll: () => false,
        extraPaymentLimit: maximum => {
          const view = ctx.view(), source = view.cards.find(c => c.id === use.sourceId);
          const room = rhythmRoom(view.duel, use.seat, view.rhythm[use.seat].value);
          return Math.max(0, Math.min(maximum, room - this.#basePayment(use, view, this.#pricedCard(card, source, view), source)));
        }});
      if (prepared === false || ['cancel', 'invalid'].includes(prepared?.kind)) return prepared;
      const attributes = cardAttributes(card);
      const [attribute] = attributes.length > 1 ? await ctx.prepareChoice({key: '艺术:使用属性',
        options: attributes.map(id => ({id}))}) : [];
      return {kind: 'ready', selection: {...prepared?.selection, ...(attribute ? {attribute} : {}),
        variant: {definitionId: card.id, receipt: breakReceipt(picked)}}};
    }, run: ctx => use.mode === 'blueprint'
      ? ctx.duelCommit([{type: 'blueprintReady', cardId: ctx.sourceId}]) : template(ctx.selection).run(ctx)});
  }
  issueF1(step, open) {
    const source = this.#host.state.view().cards.find(card => sameReceipt(card, step.receipt));
    const scope = {...step, open};
    if (!source || !this.#valid({...this.#origin(source), seat: step.seat, scope})) return null;
    return this.#issue(source, scope);
  }
  #issue(source, scope, free = false, mask = null) {
    const definition = this.#definition(source.definitionId);
    if (definition.card.counter === 'utopia' && this.#host.state.localChain) scope = {...scope, counterEntryId: this.#lastReal(scope)?.id};
    const {seat, zone} = source, mode = this.#mode(source, scope);
    const origin = {useId: 'use-' + (++this.#serial), seat, ...this.#origin(source), scope, free, ...(mode ? {mode} : {})};
    const team = this.#host.state.duel()?.sides.find(s => s.seat === seat).team;
    const base = this.#effect(definition, origin);
    const attributes = ['hand', 'faceDown'].includes(zone) ? cardAttributes(definition.card) : [];
    const effect = attributes.length > 1 ? Object.freeze({...base, async prepare(ctx) {
      const [attribute] = await ctx.prepareChoice({key: '艺术:使用属性',
        options: [...attributes.map(id => ({id})), {id: 'skip', label: '放弃发动'}]});
      return attribute === 'skip' ? {kind: 'cancel'} : {kind: 'ready', selection: {attribute}};
    }}) : team?.[0] === 'c000022' && this.#host.state.duel().sides.find(s=>s.seat===seat).conversionTurn !== this.#host.state.duel().turn && ['hand', 'faceDown'].includes(zone) && yuConvertible(definition.card)
      ? Object.freeze({...base, async prepare(ctx) {
        const prepared = await base.prepare?.(ctx);
        if (prepared === false || ['cancel', 'invalid'].includes(prepared?.kind)) return prepared;
        const [choice] = await ctx.prepareChoice({key: '予:道具视为理智移动', options: [{id: 'yes'}, {id: 'no'}]});
        return {kind: 'ready', selection: {...prepared?.selection, rationalMove: choice === 'yes'}};
      }}) : base;
    const bound = scope?.kind === 'concert' && scope.confirmed ? Object.freeze({run: effect.run})
      : mode === 'toma-force' ? Object.freeze({...effect, async prepare(ctx) {
      await ctx.prepareChoice({key: '冬马:强制使用', options: [{id: source.id, definitionId: source.definitionId, zone}]});
      return effect.prepare?.({...ctx, prepareChoice: spec => ctx.prepareChoice({
        ...spec, options: spec.options.filter(option => option.id !== 'skip')})});
    }}) : mode ? this.#variantEffect(origin) : effect;
    const use = Object.freeze({...origin, effect: definition.card.counter ? this.#counterEffect(definition, origin) : bound,
      ...(mask ? {mask} : {})});
    const recheck = definition.card.counter ? (view, _seat, _id, selection) =>
      this.#counterTargets(definition.card.counter, use, view).some(target => this.#sameCounter(target, selection?.counterTarget))
      : mode && mode !== 'toma-force' ? (view, _seat, _id, selection) => {
      const carrier = view.cards.find(c => c.id === source.id);
      const template = this.#variantOptions(view, use, carrier).find(c => sameReceipt(c, (selection?.blueprint ?? selection?.variant)?.receipt));
      return !!template && this.#variantLegal(view, use, carrier, template, selection);
    } : use.zone === 'graveyard' && definition.graveEffect?.recheck ? definition.graveEffect.recheck
      : use.zone === 'permanent' && definition.permanentEffect.recheck ? definition.permanentEffect.recheck
      : attributes.length > 1 ? (_view, _seat, _id, selection) => attributes.includes(selection?.attribute)
      : use.zone === 'permanent' && !definition.card.active ? (view, seat, _id, selection) =>
      Number.isSafeInteger(selection?.amount) && selection.amount > 0 && selection.amount <= view.rhythm[seat].value
      : definition.card.variableCost ? (_view, _seat, _id, selection) => this.#declarations(use).includes(selection?.declared)
      : definition.card.rollBranches ? (view, seat, _id, selection) =>
        definition.card.rollBranches(view, seat, this.#resultOpen(scope)).some(option => option.id === selection?.branch)
      : definition.card.recheck;
    const candidate = Object.freeze({seat: use.seat, sourceId: use.sourceId, abilityId: use.useId,
      effect: this.#effect(definition, use), ...(free || mask ? {free: true} : {}), isLegal: () => this.#valid(use),
      validateTargets: (view, _targets, selection) =>
        !targetLocked(view,use.seat,selection?.target) && (!recheck || recheck(view, use.seat, source.id, selection, id => this.printed(id), !!mask))});
    this.#uses.set(candidate, use); return candidate;
  }
  #sameCounter(target, receipt) {
    return target.kind === receipt?.kind && target.id === receipt.id
      && (!target.card || Object.entries(target.card).every(([key, value]) => value === receipt.card?.[key]));
  }
  #lastReal(scope) {
    return this.#host.state.entries(scope?.counterChainId).findLast(entry => entry.realLink);
  }
  #counterTargets(kind, use, view) {
    const scope = use.scope;
    const adjacent = kind === 'utopia' && this.#host.state.localChain;
    if (scope?.kind === 'cost' && !adjacent) {
      const price = this.#host.state.costOffer(scope.costId);
      return kind === 'utopia' && !!price && !price.blocked ? [{kind: 'cost', id: price.id, label: '阻止发动代价送墓'}] : [];
    }
    const chainId = scope?.counterChainId;
    const pool = adjacent ? [this.#lastReal(scope)] : this.#host.state.entries(chainId);
    const pending = pool.filter(entry => entry?.state === 'pending' && !entry.outcome
      && (!scope?.counterEntryId || entry.id === scope.counterEntryId));
    if (kind === 'utopia') return pending.filter(entry => entry.counterable && this.effectCounterable(entry.candidate, entry.selection))
      .map(entry => ({kind: 'effect', id: entry.id, chainId, label: '无效 C' + entry.order + ' 的效果',
        definitionId: entry.trigger?.definitionId ?? entry.selection?.variant?.definitionId ?? this.#uses.get(entry.candidate)?.definitionId
            ?? ({'system:rena':'c000170','system:purge':'c000014','system:edwardBreak':'c000012','system:artisan':'c000090'}[entry.candidate.sourceId])
            ?? (entry.candidate.sourceId === 'system:recoverPermanent' ? 'c000019'
              : entry.candidate.sourceId.startsWith('system:lyr') ? 'c000007' : undefined)}));
    const fieldWindow = !scope || scope.rollId || ['window', 'damage', 'movement-interrupt'].includes(scope.kind);
    return view.cards.filter(card => counterField(card) && sourceEffectActive(view.duel, card)
      && (fieldWindow || pending.some(entry => entry.id === card.use?.entryId)))
      .map(card => ({kind: 'card', id: card.id, card: breakReceipt(card), definitionId: card.definitionId}));
  }
  #counterEffect(definition, use) {
    return Object.freeze({...definition.effect, prepare: async ctx => {
      const targets = this.#counterTargets(definition.card.counter, use, ctx.view());
      if (!targets.length) return false;
      if (definition.card.counter === 'utopia' && this.#host.state.localChain)
        return {kind: 'ready', selection: {counterTarget: targets[0]}};
      const [id] = await ctx.prepareChoice({key: definition.card.counter === 'utopia' ? '乌托邦:反制对象' : '永眠之棺:封印对象',
        options: targets.map(({id, definitionId, label}) => ({id, ...(definitionId ? {definitionId} : {}), ...(label ? {label} : {})}))});
      return {kind: 'ready', selection: {counterTarget: targets.find(target => target.id === id)}};
    }});
  }
  effectCounterable(candidate, selection) {
    if (!this.#host.state.hasF2) return false;
    const use = this.#uses.get(candidate);
    // 反制资格只看公开技能分支，不读将被送墓的暗牌或下一张事件。
    if (use?.system && ['system:lyrExchange', 'system:lyrAwaken', 'system:lyrEvent', 'system:lyrReturn'].includes(use.sourceId)) return true;
    if (!use) return false;
    const view = this.#host.state.view(), {seat, sourceId} = use;
    const id = selection?.variant?.definitionId ?? use.definitionId, printed = id => this.printed(id);
    const zone = player => view.zones[player];
    const canDraw = (player, n = 1) => zone(player).deck.length + zone(player).graveyard.length >= n;
    // 暗手牌、暗盖只能按可能性判断，不能让反制提示泄露牌种。
    const possible = c => c.public || (c.zone === 'hand' || c.zone === 'faceDown') && !explicitlyPublic(view, c)
      || printed(c.definitionId)?.category?.startsWith('道具/');
    const qualifying = (card, filter) => !card.use && card.id !== sourceId && !contestLocked(view.duel, card.id) && possible(card)
      && (!filter || filter(printed(card.definitionId)));
    const has = (zones, filter, player = seat) => view.cards.some(c => c.seat === player && zones.includes(c.zone) && qualifying(c, filter));
    const field = (mode, player) => fieldTargets(view, printed, mode, player).some(possible);
    const handOpen = !view.duel?.modifiers?.some(m => m.kind === 'yuGrey');
    if (use.system && !use.trigger) {
      switch (sourceId) {
        case 'system:rena': return zone(seat).deck.length>0;
        case 'system:recoverPermanent': return handOpen && field('halloween', seat);
        // 回洗本身就能提供抽牌来源，不能预读抽到的牌。
        case 'system:purge': return handOpen && purgeTargets(view, seat, printed).length > 0;
        case 'system:edwardBreak': return field('break');
        case 'system:artisan': return handOpen && selectableHand(view, seat).some(c => !c.public)
          && view.cards.some(c => c.seat === seat && c.zone === 'removed' && !c.use && (c.exile?.hidden || possible(c)));
        case 'system:lyrInspect': {
          const target = view.duel.sides.find(s => s.seat !== seat)?.seat;
          // 暗牌不检查种类和费用。仅已公开手牌按侦察的费用条件筛选。
          return !!target && selectableHand(view, target).some(c => !explicitlyPublic(view, c)
            || possible(c) && printed(c.definitionId)?.cost >= zone(seat).hand.length);
        }
        default: return false;
      }
    }
    // 仅使用公开事实。暗手牌一律按可能为无序计算，同数时仍能选灰色。
    const greyPossible = () => {
      let grey = 0;
      const counts = new Map();
      for (const c of view.cards) {
        if (c.zone !== 'hand' || c.seat !== seat || c.public) continue;
        if (!explicitlyPublic(view, c)) { grey++; continue; }
        const colors = cardAttributes(printed(c.definitionId));
        if (colors.includes('无序')) grey++;
        else if (colors.length === 1) counts.set(colors[0], (counts.get(colors[0]) ?? 0) + 1);
      }
      return grey > 0 && grey >= Math.max(0, ...counts.values());
    };
    // 真实触发也按紧邻前环判断。只看公开可行的分支，不检查牌顶或暗盖内容。
    if (use.trigger) {
      const {offer} = use.trigger;
      switch (offer.id) {
        case 'iroha-fee': return handOpen;
        case 'iroha-sync': return handOpen && canDraw(seat);
        case 'summer-draw': case 'halloween': case 'pen-sent': case 'overload-sent': case 'ruri-special': return zone(seat).deck.length > 0;
        case 'spring-draw': case 'justice-removed': case 'iori-draw': return canDraw(seat);
        case 'aoi-recover': return aoiPool(view,offer.roller,printed).length>0;
        case 'kaede-eight': return handOpen;
        case 'kaede-insight': return handOpen && canDraw(seat);
        case 'yu-rhythm': return has(['hand']);
        case 'rio-sacrifice-sp': {
          const top = zone(seat).deck[0];
          if (!top) return false;
          const card = view.cards.find(c => c.id === top);
          return !card || !explicitlyPublic(view, card) || possible(card);
        }
        case 'yu-prepare': return greyPossible() && (handOpen && canDraw(seat) || has(['hand']));
        default: return false;
      }
    }
    if (use.zone === 'permanent' && !selection?.variant) return id === 'c000078'
      ? has(['graveyard', 'removed'], c => hasTag(c, '侵略')) : id === 'c000094' ? zone(seat).deck.length > 0 : id === 'c000084' && selection?.branch === 'damage' && has(['hand']);
    if (use.zone === 'graveyard' && !selection?.variant) return id === 'c000053'
      ? has(['deck'], c => c.category === '道具/永续') : id === 'c000131' ? has(['removed']) : id === 'c000088' && canDraw(seat);
    if (mixedDraw.has(id)) return canDraw(seat);
    // 发令卡本身不属于乌托邦列出的卡种。仅按公开分支判断抽牌、检索与送墓的可能性。
    if(id==='c000172')return handOpen && canDraw(seat);
    if(id==='c000174')return view.duel.sides.some(s=>handOpen && zone(s.seat).deck.length || has(['hand'],null,s.seat));
    if(id==='c000175'){
      const t=selection?.target;
      return !!t && (handOpen && zone(t).graveyard.length>0 && (zone(t).deck.length || zone(t).graveyard.length>1)
        || (t===seat?handOpen && (has(['removed']) || has(['graveyard'])):has(['hand'],null,t)));
    }
    if(id==='c000177')return zone(seat).deck.length>=3;
    switch (id) {
      case 'c000031': {
        if (!selection?.target) return false;
        const hands = [seat, selection.target].map(s => selectableHand(view, s).filter(c => c.id !== sourceId));
        return hands.every(hand => hand.length) && hands.some(hand => hand.some(possible));
      }
      // 本卡能送自身，但宣告时已知它是攻击卡，不能按未知道具计算反制资格。
      case 'c000166': return view.cards.some(c => c.seat === seat && c.id !== sourceId && !contestLocked(view.duel, c.id)
        && (c.zone === 'hand' && !c.use || ['inUse', 'permanent', 'faceDown'].includes(c.zone)) && possible(c));
      case 'c000042': {
        const prior = previousCard(view, seat, selection?.caseReceipt);
        return handOpen && !!prior && possible(prior);
      }
      case 'c000058': return has(['graveyard'], c => hasTag(c, '侵略'));
      case 'c000059': {
        const level = view.duel.sides.find(s => s.seat === seat).level;
        return handOpen && (level >= 4 && canDraw(seat) || level >= 7 && !!selection?.target && canDraw(selection.target));
      }
      case 'c000065': return !!selection?.target && field('break', selection.target);
      case 'c000068': return !!selection?.target && canDraw(selection.target);
      case 'c000071': return has(['deck'], c => c.attribute !== '无序' && ['战术', '移动'].includes(c.tag));
      case 'c000072': {
        const path = walkRoute(view, seat, 3)?.path ?? [];
        const {level} = view.duel.sides.find(s => s.seat === seat);
        const encounters = level >= 7 ? path : path.slice(-1);
        return view.duel.sides.some(s => s.seat !== seat && encounters.some(pos => pos.kind === s.position.kind && pos.id === s.position.id)
          && (field('break', s.seat) || has(['hand'], null, s.seat)));
      }
      case 'c000167': return has(['deck'], c => cardAttributes(c).includes('理智') && !hasTag(c, '侵略'));
      case 'c000073': return has(['deck', 'graveyard', 'removed'], c => ['丰沛', '投掷', '侵略', '声乐'].some(tag => hasTag(c, tag)));
      case 'c000075': return canDraw(seat, 3) && view.cards.filter(c => c.seat === seat && c.zone === 'hand'
        && !c.public && !c.use && c.id !== sourceId).length >= 3;
      case 'c000079': return view.cards.some(c => c.seat === seat && c.id !== sourceId && ['deck', 'graveyard', 'removed'].includes(c.zone)
        && ['attack', 'skill'].includes(printed(c.definitionId)?.kind)) && (canDraw(seat) || has(['hand']));
      case 'c000081': return has(['deck']);
      case 'c000086': return field('break');
      case 'c000088': return canDraw(seat) || field('send', seat) || has(['hand']);
      case 'c000089':
        // 回收道具本身符合反制条件。回收携带后也可送墓刚回手的牌，空组回填后仍能混抽。
        return personalSearch(view, seat, id => hasTag(printed(id), '侵略'), ['graveyard'])
          .some(card => !contestLocked(view.duel, card.id));
      case 'c000090': return view.cards.some(c => c.seat === seat && c.zone === 'hand' && c.id !== sourceId && !c.public && !c.use);
      case 'c000097': return canDraw(seat, 2);
      case 'c000102': return has(['graveyard']);
      case 'c000107': return !!selection?.target && has(['hand'], null, selection.target);
      case 'c000109': return selection?.branch === 'draw' ? view.duel.sides.some(s => zone(s.seat).deck.length)
        : selection?.branch === 'area' ? field('break', seat) : has(['hand', 'graveyard']);
      case 'c000111': return has(['deck', 'graveyard', 'removed'], c => c.cost <= 2);
      case 'c000113': return field('break') || use.zone === 'hand' || use.zone === 'faceDown';
      case 'c000115': return selection?.branch === 'search' && has(['deck']);
      case 'c000120': return zone(seat).deck.length >= 2;
      case 'c000131': return has(['deck'], c => cardAttributes(c).includes('混沌'));
      case 'c000151': return echoTargets(view, sourceId).some(possible);
      default: return false;
    }
  }
  costOffer(candidate, costs) {
    if (!this.#host.duel || !this.#host.state.hasF2 || this.#host.state.localChain) return null;
    const op = costs.find(row => row.type === 'useStart');
    if (!op || op.definitionId === 'c000128') return null;
    const view = this.#host.state.view();
    const zone = view.zones[candidate.seat];
    const id = op.watermelonCost ?? (op.sendSource ? op.cardId : null);
    const price = view.cards.find(card => card.id === id && !card.use);
    if (!price || !(this.printed(price.definitionId)?.category?.startsWith('道具/') || price.public)) return null;
    return {kind: 'send', seat: candidate.seat, receipt: breakReceipt(price)};
  }
  applyCounter(entry) {
    const use = this.#uses.get(entry.candidate);
    const kind = this.#definition(entry.selection?.variant?.definitionId ?? use?.definitionId)?.card.counter;
    const target = entry.selection?.counterTarget;
    requireRule(kind && target, '反制环缺少签发凭据');
    return {type: 'counterApply', kind, target, entryId: entry.id, sourceId: use.sourceId, useId: use.useId};
  }
  issueConcert(step, open, confirmed = false) {
    const view = this.#host.state.view(), source = view.cards.find(card => card.id === step.cardId);
    const scope = {kind: 'concert', turn: step.turn, stayId: step.stayId, threshold: step.threshold, open, confirmed, fact: step.fromFact};
    if (!source || source.definitionId !== 'c000088' || !this.#valid({...this.#origin(source), seat: step.seat, scope})) return null;
    return this.#issue(source, scope);
  }
  issueSystem(seat, kind, action, scope) {
    const clock = this.#host.state.duel();
    requireRule(this.#host.duel && (scope ? ['kanon','rioForce', 'graveTop', ...lyrKinds].includes(kind) && scope.kind === 'window' && clock.task && scope.open()
      : this.#host.idle() && (clock.seat === seat || kind==='kanon' || lyrKinds.includes(kind))), '无法签发系统动作');
    const useId = 'use-' + (++this.#serial), sourceId = 'system:' + kind;
    const effect = Object.freeze({run: action.run, prepare: action.prepare});
    const use = Object.freeze({system: true, useId, sourceId, seat, turn: clock.turn, phase: clock.phase,
      costs: frozen(action.costs ?? []), effect,
      ...(scope ? {response: true, scope, taskId: clock.task.id, eligible: action.eligible} : {})});
    const candidate = Object.freeze({seat, sourceId, abilityId: useId, effect, isLegal: () => this.#valid(use),
      ...(action.recheck ? {validateTargets: action.recheck} : {})});
    this.#uses.set(candidate, use); return candidate;
  }
  #systemEntry(use, entryId) {
    const task = this.#host.state.duel()?.task;
    if (use.trigger) {
      requireRule(task?.id === use.taskId && entryId.startsWith(use.chainId + ':C'), '触发链环归属冲突');
      return;
    }
    if (use.response) {
      requireRule(task?.id === use.taskId && entryId?.startsWith(task.id + ':'), '角色响应归属冲突');
      return;
    }
    if (use.taskId) {
      requireRule(task?.id === use.taskId && use.entryId === entryId, '派生步骤归属冲突'); return;
    }
    requireRule(task && task.seat === use.seat && task.abilityId === use.useId && task.id + ':C1' === entryId, '系统动作任务归属冲突');
  }
  issueStep(seat, taskId, entryId, run) {
    const effect = Object.freeze({run}), useId = 'use-' + (++this.#serial), sourceId = 'system:deferred';
    const use = Object.freeze({system: true, seat, taskId, entryId, useId, sourceId, effect, costs: []});
    const candidate = Object.freeze({seat, sourceId, abilityId: useId, effect, isLegal: () => this.#valid(use)});
    this.#uses.set(candidate, use); return candidate;
  }
  issueTrigger(taskId, chainId, fact, offer) {
    const {seat, definitionId} = offer, sourceId = 'system:trigger', useId = 'use-' + (++this.#serial);
    const costs = councilCosts(offer) ?? (offer.id === 'kick-return' ? [{type:'move',seat,cardId:offer.origin.id,from:'graveyard',to:'hand',graveEntry:offer.graveEntry,reason:'role-cost',cost:true}]
      : offer.id === 'aoi-recover' ? [{type:'aoiClaim',holder:seat,seat:offer.roller,turn:offer.turn,round:offer.round}]
      : offer.id === 'rio-sacrifice' ? [{type:'rioSacrificeClaim', actor:seat}]
      : offer.id === 'crown-follow' ? [{type:'crownUse', seat, cardId:offer.damage.crown.id, stayId:offer.damage.crown.stayId}]
      : offer.id === 'ruri-passive' ? [{type:'ruriClaim',seat}]
      : offer.id === 'summer-use-damage' ? [{type:'summerTurn',seat,field:'summerCarryTurn'},
        {type:'move',seat,cardId:offer.payment,from:'hand',to:'graveyard',reason:'role-cost',cost:true}]
      : offer.id === 'origin-attack' ? [{type:'summerTurn',seat,field:'originAttackTurn'}]
      : offer.id === 'light-sacrifice' ? [resource(seat,'gold',-200,true)]
      : offer.id === 'rio-threshold' ? [{type:'rhythm',seat,delta:-offer.paid,cost:true}]
      : offer.id === 'xhz-pay' ? [{type:'rhythm',seat,delta:-offer.paid,cost:true}]
      : offer.id === 'toma' ? [{type: 'tomaClaim', seat, turn: offer.turn, serial: offer.serial}]
      : offer.id === 'pen-sent' ? [{type: 'penClaim', seat, cardId: offer.cardId, stayId: offer.stayId}]
      : offer.id === 'halloween' ? [{type: 'halloweenClaim', seat, turn: offer.turn}]
      : offer.id === 'past-grave' ? [{type: 'e3Start', seat, ability: 'past-grave'}]
      : offer.id === 'summer-draw' ? [{type: 'summerTurn', seat, field: 'summerDrawTurn'}]
      : offer.id === 'yuna-move-damage' ? [{type:'summerTurn',seat,field:'yunaMoveTurn'}]
      : offer.id === 'summer-damage' ? [{type: 'summerTurn', seat, field: 'summerDamageTurn'}] : []);
    const effect = Object.freeze({run: ctx => runTrigger(ctx, offer)});
    const use = Object.freeze({system: true, seat, taskId, chainId, useId, sourceId, effect, costs,
      trigger: frozen({fact, definitionId, offer})});
    const candidate = Object.freeze({seat, sourceId, abilityId: useId, effect, isLegal: () => this.#valid(use)});
    this.#uses.set(candidate, use); return candidate;
  }
  system(entry) {
    const use = this.#uses.get(entry.candidate);
    requireRule(use?.system, '只有签发系统动作可提交系统操作');
    this.#systemEntry(use, entry.id);
  }
  response(sourceId, scope) {
    const source = this.#host.state.view().cards.find(c => c.id === sourceId);
    if (!source || !this.#valid({...this.#origin(source), seat: source.seat, scope})) return null;
    return this.#issue(source, scope);
  }
  responses(sourceId, scope) {
    const source = this.#host.state.view().cards.find(c => c.id === sourceId);
    if (!source) return [];
    return [false, true].filter(free => this.#valid({...this.#origin(source), seat: source.seat, scope, free}))
      .map(free => this.#issue(source, scope, free));
  }
  chainOffers(sourceId, scope) {
    const regular = this.responses(sourceId, scope).map(candidate => ({candidate, key: this.#uses.get(candidate).scope?.counterEntryId ?? ''}));
    if (!this.#host.state.localChain || this.#host.state.settlingChain) return regular;
    const entries = wholeDamage(this.#host.state.card(sourceId)?.definitionId) || this.#host.state.card(sourceId)?.definitionId === 'c000166' ? [this.#lastReal(scope)]
      : this.#host.state.entries(scope.counterChainId).slice().reverse();
    for (const entry of entries) {
      if (!entry?.intent || entry.outcome) continue;
      const binding = {entryId: entry.id, action: entry.intent};
      regular.push(...this.responses(sourceId, {...scope, binding}).map(candidate => ({candidate, key: entry.id})));
    }
    return regular;
  }
  chainFacts(candidate, selection) {
    const use = this.#uses.get(candidate), {binding} = use.scope ?? {};
    if (use.trigger) {
      const {fact, definitionId, offer} = use.trigger;
      const sourceId = offer.origin?.id ?? (offer.sent?.definitionId === definitionId ? offer.sent.cardId : `${offer.seat}:${definitionId}`);
      const sourceZone = ['clover-enter', 'pen-sent', 'card-sent', 'box-sent', 'overload-sent', 'justice-removed',
        'mobilize','research-return', 'thunder-sent'].includes(offer.id) ? this.#host.state.card(sourceId)?.zone : offer.id==='kick-return' ? 'graveyard' : definitionId === 'c000114' ? 'graveyard'
        : ['c000086', 'c000092'].includes(definitionId) ? 'permanent' : definitionId === 'c000038' ? undefined : 'character';
      const target = (offer.boxBranch === 'damage' || offer.id==='kick-return') && this.#host.state.duel().sides.length === 2
        ? this.#host.state.duel().sides.find(s => s.seat !== offer.seat).seat
        : ['toma', 'thunder-sent', 'summer-use-damage', 'yuna-move-damage', 'yu-coin','rio-threshold','ruri-passive','sena-walk'].includes(offer.id) || offer.branch === 'damage'
        ? offer.target : offer.id === 'kaede-follow' ? offer.damage.target : null;
      const intent = target ? frozen({kind: 'damage', definitionId, target, seat: offer.seat})
        : undefined;
      return {realLink: true, intent, trigger: {fact, definitionId, sourceId, sourceZone, ability: offer.id, mandatory: offer.mandatory, ...(offer.id==='yui-exile'?{subject:offer.target}:{}), ...(offer.declaredBranch ? {declaredBranch:offer.declaredBranch} : {}), ...(offer.boxBranch ? {boxBranch:offer.boxBranch} : {}), ...(offer.object?{object:offer.object.id}:{})}};
    }
    const realLink = !use.system || isActorSkill(candidate.sourceId);
    if (binding) return {realLink, response: Object.freeze({...binding, definitionId: use.definitionId,
      seat: use.seat, sourceId: use.sourceId})};
    // 进行曲仍由在场卡发动，保留其原有意图、在场校验和收尾，只给链记录补上触发出处。
    const origin = use.scope?.kind === 'concert' && use.scope.fact ? {trigger: {
      fact: use.scope.fact, definitionId: use.definitionId, sourceId: use.sourceId, sourceZone: 'permanent',
      ability: 'concert-threshold', mandatory: false}} : {};
    return {realLink, ...origin, intent: use.system ? undefined : frozen(declaredAction(this.#host.state.view(), use, selection))};
  }
  canRespond(source, scope) {
    return [false, true].some(free => this.#valid({...this.#origin(source), seat: source.seat, scope, free}));
  }
  maskOffers(entry, chosen) {
    const source = this.running(entry), view = this.#host.state.view();
    requireRule(source?.definitionId === 'c000083' && activePermanent(this.#host.state.duel(), source), '免费攻击缺少在场面具来源');
    const mask = {taskId: view.duel.task.id};
    const options = view.cards.filter(card => card.zone === 'hand'
      && this.#duelLegal(view, card, {...this.#origin(card), seat: source.seat, mask}));
    if (chosen === undefined) return options.map(card => ({id: card.id, definitionId: card.definitionId}));
    const card = options.find(c => c.id === chosen);
    if (card) this.#host.state.commit([{type: 'duelEnqueue', taskId: mask.taskId,
      step: {kind: 'mask-attack', seat: source.seat, sourceId: card.id, visit: card.zoneVisit ?? 0, mask}}]);
  }
  issueMask(step) {
    const source = this.#host.state.view().cards.find(c => c.id === step.sourceId);
    if (source?.zone === 'hand' && (source.zoneVisit ?? 0) === step.visit
      && this.#valid({...this.#origin(source), seat: step.seat, mask: step.mask})) return this.#issue(source, undefined, false, step.mask);
  }
  ignoreAttackRange(entry) { return !!this.#uses.get(entry.candidate)?.mask; }
  #declarations(use, card = this.#definition(use.definitionId).card) {
    if (use.free) return [1];
    const view = this.#host.state.view(), source = view.cards.find(c => c.id === use.sourceId);
    return Array.from({length: card.variableCost}, (_, i) => i + 1)
      .filter(cost => use.mode === 'lily-use' || this.#pricedCard({...card, cost}, source, view).cost + Number(use.mode === 'wolf')
        <= (use.mode === 'wolf' ? view.rhythm[use.seat].value : rhythmRoom(view.duel, use.seat, view.rhythm[use.seat].value)));
  }
  declarations(entry) {
    const use = this.#uses.get(entry.candidate);
    requireRule(this.#definition(use?.definitionId)?.card.variableCost, '发动不支持宣告费用');
    return this.#declarations(use);
  }
  scopeTarget(entry) { return this.#uses.get(entry.candidate)?.scope?.targetSeat ?? null; }
  responseOption(candidateId, candidates) {
    const candidate = candidates.find(c => c.id === candidateId);
    const use = candidate && this.#uses.get(candidate), binding = use?.scope?.binding;
    const counter = use?.scope?.counterEntryId && this.#host.state.entries(use.scope.counterChainId)
      .find(entry => entry.id === use.scope.counterEntryId);
    if (counter) return {kind: 'effect', order: counter.order};
    if (!binding) return null;
    return {kind: binding.action.kind, seat: binding.action.target,
      order: this.#host.state.entries(use.scope.counterChainId).find(e => e.id === binding.entryId)?.order};
  }
  cardEffect(entry) { return !this.#uses.get(entry.candidate)?.system; }
  extraPaymentLimit(candidate, maximum) {
    const use = this.#uses.get(candidate), view = this.#host.state.view();
    requireRule(use && this.#valid(use) && this.#definition(use.definitionId).card.extraPayment === maximum, '额外费用报价无效');
    if (use.free || use.mask) return 0;
    const source = view.cards.find(c => c.id === use.sourceId);
    const card = this.#pricedCard(this.#definition(use.definitionId).card, source, view);
    return Math.min(maximum, rhythmRoom(view.duel, use.seat, view.rhythm[use.seat].value) - this.#basePayment(use, view, card, source));
  }
  attackSource(entry, seat, definitionId) {
    const use = this.#uses.get(entry.candidate);
    return use?.seat === seat && use.zone !== 'graveyard' && use.definitionId === definitionId
      && this.#definition(definitionId)?.card.kind === 'attack';
  }
  damageCardIdentity(entry, seat, sourceId) {
    const use = this.#uses.get(entry.candidate);
    if (use?.system || use?.seat !== seat || use.sourceId !== sourceId) return null;
    const source = this.running(entry), printed = this.#definition(use.definitionId)?.card;
    const execution = this.#definition(source.use.executionId)?.card;
    const identity = source.use.effectiveUse ?? execution ?? printed;
    // 只认本链环实际使用的有效身份。在场发动和离区效果不再使用一次卡。
    const used = use.mode === 'lily-use' || ['hand', 'faceDown'].includes(use.zone);
    return {attribute: identity?.attribute ?? execution?.attribute ?? printed?.attribute,
      usedId: used ? identity?.definitionId ?? execution?.id ?? printed?.id : null,
      aggressiveItem: !!identity?.category?.startsWith('道具/') && hasTag(identity, '侵略')};
  }
  damageOrigin(entry, seat, sourceId) {
    const use = this.#uses.get(entry.candidate);
    if (use?.system || use?.seat !== seat || use.sourceId !== sourceId || !['hand', 'faceDown'].includes(use.zone)) return null;
    const source = this.running(entry);
    return {borrowed: source.borrowed === true, mask: source.use.mask === true};
  }
  damageCardCost(entry, seat, definitionId) {
    const use = this.#uses.get(entry.candidate);
    if (use?.seat !== seat || use.system || use.mode !== 'lily-use' && !['hand', 'faceDown'].includes(use.zone)) return null;
    const source = this.running(entry), identifier = source.use.effectiveUse?.definitionId ?? use.definitionId;
    return identifier === definitionId ? this.#definition(identifier).card.cost : null;
  }
  adopt(input, normalized) {
    const use = this.#uses.get(input); requireRule(use, '真实发动必须由当前对局签发');
    const definition = use.system ? use : this.#definition(use.definitionId);
    const effect = this.#effect(definition, use);
    requireRule(normalized.sourceId === use.sourceId && normalized.seat === use.seat
      && normalized.abilityId === use.useId && normalized.effect.run === effect.run
      && (!this.#host.duel || normalized.effect.prepare === effect.prepare), '真实发动签发内容不符');
    this.#uses.set(normalized, use); return normalized;
  }
  costs(candidate, windowId, entryId, selection) {
    const use = this.#uses.get(candidate); requireRule(use && this.#valid(use), '真实提交资格已经失效');
    if (use.system) {
      this.#systemEntry(use, entryId);
      const operations = typeof use.costs === 'function' ? use.costs(selection) : use.costs;
      return operations.map(op => ({...op, ...(op.type === 'swordUse' ? {entryId} : {}), taskId: this.#host.state.duel().task.id}));
    }
    if (this.#host.duel) return this.#duelCosts(use, windowId, entryId, selection);
    return [{type: 'rhythm', seat: use.seat, delta: -definitions.get(use.definitionId).card.cost, cost: true},
      {type: 'useStart', cardId: use.sourceId, seat: use.seat, definitionId: use.definitionId, useId: use.useId, windowId, entryId,
        ...(use.scope ? {rollId: use.scope.rollId, version: this.#host.state.roll(use.scope.rollId).revision} : {})}];
  }
  #duelCosts(use, windowId, entryId, selection) {
    const view = this.#host.state.view(), {seat, sourceId, definitionId, scope, free} = use;
    const source = view.cards.find(c => c.id === sourceId);
    const variant = selection?.variant, mode = use.mode;
    const printed = this.#definition(variant?.definitionId ?? definitionId).card, taskId = view.duel.task.id;
    const declared = printed.variableCost ? selection.declared : null;
    const card = this.#pricedCard(declared === null ? printed : {...printed, cost: declared}, source, view);
    const team = view.duel.sides.find(s => s.seat === seat).team;
    const start = {type: 'useStart', cardId: sourceId, seat, definitionId, useId: use.useId, windowId, entryId,
      ...(definitionId === 'c000042' ? {caseReceipt: selection.caseReceipt} : {}),
      ...(mode === 'blueprint' ? {mode, templateReceipt: selection.blueprint.receipt,
        copyDefinitionId: selection.blueprint.definitionId} : mode === 'toma-force' ? {mode} : {}),
      ...(!card.counter && scope?.walkId ? {walkId: scope.walkId, ...(card.walkQuantity ? {walkRevision: this.#host.state.walk(scope.walkId).revision} : {})} : {}),
      ...(!card.counter && scope?.damageId && !card.watchDamage ? {damageId: scope.damageId, escalating: !!card.escalating} : {}),
      ...(scope?.binding && card.escalating ? {escalating: true} : {}),
      ...(!card.counter && scope?.modifierId ? {negativeId: scope.modifierId} : {}),
      ...(source.blueprint ? {executionId: definitionId} : {}),
      ...(card.sendSource ? {sendSource: true} : {}), ...(card.snapshotGrave ? {snapshotGrave: true} : {})};
    const extras = [...(card.syncCost ? [{...resource(seat, 'sync', -card.syncCost, true), taskId}] : []),
      ...(card.gold ? [{...resource(seat, 'gold', -card.gold, true), taskId}] : [])];
    const identity = {definitionId: printed.id, attribute: selection?.attribute ?? printed.attribute,
      tag: printed.tag ?? null, category: printed.category};
    if (mode === 'wolf' || mode === 'lily-use') {
      const paid = mode === 'wolf' ? card.cost + 1 : 0;
      return [{type: 'rhythm', seat, delta: mode === 'wolf' ? -paid : 1, cost: mode === 'wolf', taskId}, ...extras,
        {...start, mode, paid, required: mode === 'wolf' ? paid : card.cost, free: mode === 'lily-use', taskId,
          ...(declared !== null ? {declared} : {}),
          ...(mode === 'wolf' ? {permanentSkill: true, active: 'wolf', stayId: use.stayId, templateReceipt: variant.receipt, executionId: printed.id}
            : {effectiveUse: identity, templateReceipt: variant.receipt})}];
    }
    if (use.zone === 'permanent') {
      const amount = card.active ? 0 : selection.amount;
      return [...(amount ? [{type: 'rhythm', seat, delta: -amount, cost: true, taskId}] : []),
        {...start, permanentSkill: true, stayId: use.stayId, taskId, paid: card.active === 'ravens' ? 3 : amount, free: false,
          ...(card.active ? {active: card.active, activeScope: scope?.rollId ? 'judgment' : scope?.kind ?? 'main',
            activeRollId: scope?.rollId ?? null,
            ...(scope?.kind === 'concert' ? {concert: {turn: scope.turn, threshold: scope.threshold}} : {})} : {})}];
    }
    if (use.zone === 'graveyard') {
      const syncCost = !scope && this.#definition(definitionId).graveEffect.syncCost;
      return [...(syncCost ? [{...resource(seat, 'sync', -syncCost, true), taskId}] : []),
        {...start, ...(!scope || scope.binding ? {graveEffect: true} : {}), from: 'graveyard', paid: 0, free: false,
          ...(definitionId === 'c000074' ? {watermelonCost: selection.price, taskId} : {})}];
    }
    const discount = activeModifiers(view, seat, 'useDiscount')[0];
    const requiredUp = activeModifiers(view, seat, 'nextRequiredUp')[0];
    const lyr = card.kind === 'skill' && activeModifiers(view, seat, 'lyrSkill')[0];
    const extra = selection?.extra ?? 0;
    requireRule(Number.isSafeInteger(extra) && extra >= 0 && extra <= (free || use.mask ? 0 : card.extraPayment ?? 0), '额外支付无效');
    const paid = this.#basePayment(use, view, card, source, selection) + extra;
    const rational = !!selection?.rationalMove;
    requireRule(!rational || team[0] === 'c000022' && yuConvertible(card), '理智移动道具身份失效');
    const effective = rational || card.asMovementItem
      ? {attribute: '理智', category: rational ? card.category : '道具/单次', tag: '移动'}
      : card.alternateAttributes ? {...card, attribute: selection.attribute} : card;
    const yuAfter = (team[0] === 'c000022' && effective.attribute === '理智')
      || (hasSpecial(team, 'c000022') && isRationalMoveItem(effective));
    return [{type: 'rhythm', seat, delta: -paid, cost: true, ...(view.duel.modifiers.some(m => m.kind === 'overclock' && m.seat === seat) ? {cardPayment: true, taskId} : {})},
      ...(card.syncCost ? [{...resource(seat, 'sync', -card.syncCost, true), taskId}] : []),
      ...(free ? [{...resource(seat, 'freeUses', -1, true), taskId}] : []),
      ...(card.gold ? [{...resource(seat, 'gold', -card.gold, true), taskId}] : []),
      ...(discount ? [{type: 'modifierRemove', id: discount.id, taskId}] : []),
      ...(requiredUp ? [{type: 'modifierRemove', id: requiredUp.id, taskId}] : []),
      ...(lyr ? [{type: 'modifierRemove', id: lyr.id, taskId}] : []),
      {...start, paid, free: free || !!use.mask, ...(use.mask ? {mask: true} : {}),
        ...(this.#aoiFirst(source) ? {aoiFirst: true} : {}),
        ...(declared !== null ? {declared} : {}), ...(declared !== null || team[0] === 'c000004' || printed.syncCost || card.id === 'c000055' || lyr ? {required: card.cost} : {}),
        ...(card.kind === 'attack' ? {attack: true} : {}),
        // 复制牌离区即复原，但本次用卡的属性和标签仍供结算及用后触发读取。
        ...(source.blueprint || yuAfter || effective !== card ? {effectiveUse: {attribute: effective.attribute, tag: effective.tag ?? null,
          category: effective.category ?? null, ...(yuAfter ? {yuAfter: true} : {})}} : {}),
        ...(team[0] === 'c000011' || team[0] === 'c000007' && view.duel.sides.find(s=>s.seat===seat).lyrOrigin ? {summerUse: {
          attribute: effective.attribute, carry: team[0]==='c000011' && !!card.kind && !card.asMovementItem,
          item: team[0]==='c000011' && !!effective.category?.startsWith('道具/'),
          origin:team[0]==='c000007' && !!card.kind && !card.asMovementItem}} : {}),
        ...(use.zone === 'faceDown' ? {from: 'faceDown', setTurn: use.setTurn} : {}),
        ...(!card.counter && scope?.rollId && !scope.binding && (!card.rollBranches || selection?.branch === 'points')
          ? {rollId: scope.rollId, version: this.#host.state.roll(scope.rollId).revision} : {})}];
  }
  #basePayment(use, view, card, source, selection) {
    const {seat, free} = use, team = view.duel.sides.find(s => s.seat === seat).team;
    const discount = activeModifiers(view, seat, 'useDiscount')[0];
    const study = Number(source.studySeat === seat && team.includes('c000024'));
    if (card.fixedRhythm !== undefined) return card.fixedRhythm;
    if (free || use.mask || card.waive?.(selection)) return 0;
    const cheer = card.id === 'c000055' ? source.cheerUses ?? 0 : 0;
    const floor = cheer && !view.duel.sides.some(side => side.team.includes('c000021')) ? 1 : 0;
    const sameLayer = Math.max(discount?.value ?? 0, study, cheer, Number(!!source.blueprint));
    return Math.min(card.cost, Math.max(floor, card.cost - sameLayer - (card.discount?.(team) ?? 0)));
  }
  target(entry) {
    const use = this.#uses.get(entry.candidate), source = this.#host.state.view().cards.find(c => c.id === use?.sourceId);
    requireRule(use?.scope && source?.use?.useId === use.useId, '响应来源已经失效');
    return frozen({rollId: source.use.rollId, version: source.use.version});
  }
  targetValid(entry) {
    const target = this.target(entry), roll = this.#host.state.roll(target.rollId);
    return roll?.state === 'responding' && roll.revision === target.version;
  }
  reroll(entry) {
    const target = this.target(entry), use = this.#uses.get(entry.candidate);
    requireRule(use?.definitionId === 'c000096' && use.scope?.rollId, '当前环无重判权限');
    return {type: 'rollRedo', ...target, entryId: entry.id, cardId: use.sourceId};
  }
  damageCancellation(entry) {
    const use = this.#uses.get(entry.candidate);
    requireRule(use?.scope?.damageId, '当前链环没有绑定伤害段');
    const card = this.#definition(use.definitionId).card;
    return {type: 'damageCancel', damageId: use.scope.damageId, cardId: use.sourceId, entryId: entry.id,
      counter: use.zone === 'graveyard' && card.id === 'c000038' ? 'punch-sp' : card.id, attachments: !!card.cancelsAttachments};
  }
  damageReduction(entry) {
    const use = this.#uses.get(entry.candidate);
    requireRule(use?.scope?.damageId && this.#definition(use.definitionId)?.card.reduceDamage, '当前链环无伤害减免权');
    return {type: 'damageReduce', damageId: use.scope.damageId, cardId: use.sourceId, entryId: entry.id};
  }
  walkCancellation(entry) {
    const use = this.#uses.get(entry.candidate);
    requireRule(use?.scope?.walkId, '当前链环未绑定移动意图');
    return {type: 'walkStop', walkId: use.scope.walkId, cardId: use.sourceId, entryId: entry.id};
  }
  walkQuantity(entry) {
    const use = this.#uses.get(entry.candidate);
    const bound = this.#host.state.view().cards.find(c => c.id === use?.sourceId)?.use;
    const walk = this.#host.state.walk(bound?.walkId);
    return walk && !walk.stopped && walk.revision === bound.walkRevision ? walk.distance : null;
  }
  finish(entry) {
    const use = this.#uses.get(entry.candidate); requireRule(use, '真实链环缺少签发身份');
    if (use.system) { this.#systemEntry(use, entry.id); return []; }
    const chainId = entry.id.slice(0, entry.id.lastIndexOf(':C'));
    if (this.#host.state.entries(chainId).some(e => e.id === entry.id && e.state === 'resolved')) return [];
    const source = this.#host.state.view().cards.find(c => c.id === use.sourceId);
    requireRule(source?.use?.entryId === entry.id && source.use.windowId === chainId && source.use.useId === use.useId, '真实收尾来源归属冲突');
    const effective = source.use.effectiveUse;
    const {card} = this.#definition(effective?.definitionId ?? use.definitionId);
    if (entry.outcome === 'activation-negated') return [{type: 'activationNegatedFinish', cardId: use.sourceId, ...source.use}];
    return [{type: 'useFinish', cardId: use.sourceId, ...use, ...source.use, ...(source.returnToDeck ? {destination: 'deck'} : {}),
      ...(card.destroySource && use.mode !== 'lily-use' ? {destroySource: true} : {}), movementItem: !source.use.graveEffect && !source.use.permanentSkill
        && (effective ?? card).tag === '移动' && !!(effective ?? card).category?.startsWith('道具/')}];
  }
  running(entry) {
    const use = this.#uses.get(entry.candidate);
    if (use?.system) { this.#systemEntry(use, entry.id); return; }
    const source = this.#host.state.view().cards.find(c => c.id === use?.sourceId);
    requireRule(use && source?.use?.entryId === entry.id && source.use.useId === use.useId, '真实执行来源已经失效');
    return source;
  }
  canRun(entry, taskId, unavailable = () => false) {
    const source = this.running(entry);
    if (!source) return !entry.outcome;
    const use = this.#uses.get(entry.candidate), definition = this.#definition(use.definitionId);
    if (entry.outcome === 'activation-negated') return false;
    // 永续能力绑定发动时的在场实例，离场后再入场也不能续用旧效果。
    if (use.zone === 'permanent' && !samePermanentStay(source, use)) return unavailable('left');
    if (definition.card.category === '道具/永续' && (['hand', 'faceDown'].includes(use.zone) || use.mode === 'lily-use')
      && source.zone !== 'inUse') return unavailable('left');
    if (use.mode === 'wolf' && !this.#host.state.view().cards.some(card => sameReceipt(card, source.use.templateReceipt))) return unavailable('target');
    const enters = source.zone === 'inUse' && definition.card.category === '道具/永续';
    if (enters) {
      this.#host.state.commit([{type: 'permanentEnter', cardId: source.id, entryId: entry.id, taskId}]);
    }
    const required = this.#effect(definition, use).requiredSourceZone;
    if (entry.outcome) return false;
    if (!sourceEffectActive(this.#host.state.duel(), source)) return unavailable('sealed');
    return !required || required === (enters ? 'permanent' : source.zone) || unavailable('zone');
  }
}
