import {createFriendlyDuel, createMatchedDuel} from './rules-kernel/index.js';
import {approvedOpening, localProfile} from './rules-kernel/profile-local-duel.js';
import {createBattleSession} from './rules-kernel/battle-session.js';
import {assertBoundary, atBoundary, decodeAnswer, describeBoundary, encodeAnswer, traceDigest, verifyPrefix} from './friendly-journal.mjs';

const seats = ['a','b'];
const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const object = (value, keys) => value && Object.getPrototypeOf(value) === Object.prototype
  && Object.keys(value).every(key => keys.includes(key));
const actionFields = ['kind','instanceId','free','rollStage'];
const answerFields = ['kind','requestId','choices','candidateId','targetId','rollId','revision','values'];
const commandId = id => typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id);

function manualDuel(config, observeInput) {
  // 与旧版手填房共享种子硬币相同，并独立于本局发牌和骰子的随机流。
  let hash = 2166136261;
  for (const digit of String(config.seed)) hash = Math.imul(hash ^ digit.charCodeAt(0), 16777619) >>> 0;
  const firstSeat = hash % 2 === 0 ? 'a' : 'b';
  const profile = localProfile(config, {...approvedOpening, fixedFirst:true});
  return createBattleSession({...profile, firstSeat}, true, observeInput);
}

function runner({config, matched, runtime}) {
  let consumed;
  const create = runtime?.mode === 'manual' ? manualDuel : matched ? createMatchedDuel : createFriendlyDuel;
  const duel = create(config, seat => { consumed = seat; });
  return {
    duel,
    submit(seat, kind, value) {
      if (kind === 'action') return duel.dispatch({...value,seat}).kind === 'started';
      consumed = undefined;
      const reply = decodeAnswer(duel.pendingDecision(seat), value);
      const complete = duel.answer({...reply,seat});
      return {consumed:consumed === seat, complete};
    }
  };
}

export async function restoreFriendly(opening, records, frontier, expected) {
  verifyPrefix(opening,records,frontier);
  const execution = runner(opening);
  for (const entry of records) {
    const current = await atBoundary(execution.duel);
    assertBoundary(current,entry.boundary);
    const result = execution.submit(entry.seat,entry.kind,entry.value);
    if (entry.kind === 'action' ? !result : !result.consumed) throw Error('已确认的输入未能重放');
    if (entry.kind === 'answer') void result.complete.catch(() => execution.duel.close());
  }
  assertBoundary(await atBoundary(execution.duel),expected?.boundary);
  if (expected && await traceDigest(execution.duel) !== expected.trace) throw Error('本机重放的状态或随机轨迹与交付记录不一致');
  return execution;
}

export function newFriendly(opening) { return runner(opening); }

export function hostFriendly({execution, records, journal, frontier:initial, binding, commit, send, publishOwn, fail}) {
  const {duel} = execution, generations = {a:binding.hostGeneration, b:binding.guestGeneration};
  const sent = {}, feed = {}, occurrences = {}, receipts = {a:new Map(), b:new Map()};
  const restoreSeat = new Set();
  let frontier = initial, alive = true, busy = false, scheduled = false, terminal = false, boundaryStored;
  for (const entry of records) receipts[entry.seat].set(entry.id, entry);
  const requestId = (seat, native) => {
    if (occurrences[seat]?.native !== native.id) {
      const occurrence = (occurrences[seat]?.occurrence ?? 0) + 1;
      occurrences[seat] = {native:native.id, occurrence};
    }
    return [binding.gameId, generations.a, generations[seat], seat, occurrences[seat].occurrence].join(':');
  };

  function receipt(seat, id, result) {
    const payload = {id,...result};
    if (seat === 'a') publishOwn({type:'receipt', payload});
    else send({type:'receipt', target:generations.b, payload});
  }

  function project(seat, restored) {
    const view = duel.view(seat), native = duel.pendingDecision(seat);
    const {status,firstSeat,seat:turnSeat,phase,turn,round,task,result} = view.clock;
    const clock = {status,firstSeat,seat:turnSeat,phase,turn,round,result,
      task:task ? {kind:task.kind,seat:task.seat,turn:task.turn,phase:task.phase} : null};
    // 两座只需要公开的阶段来源、顺序及去向，不发送内部效果队列。
    for (const key of ['rollQueue','rollStage','rollExit','rollHistory','kickRoll']) if (view.clock[key] !== undefined) clock[key] = view.clock[key];
    const {windowId, taskId:requestTask, ...fields} = native ?? {};
    const question = native ? {...fields, id:requestId(seat,native)} : null;
    const {cursor, events} = duel.events(seat, restored ? 0 : (feed[seat] ?? 0));
    const actions = duel.legalActions(seat);
    // 仅公开当前轮到对方处理，不传询问内容、候选、类型或牌名。
    const peerChoosing = !native && !!duel.pendingDecision(seat === 'a' ? 'b' : 'a');
    return {cursor, events, restored, peerChoosing, view:{...view,clock,decision:question}, ownDeck:duel.ownDeck(seat),
      request:question, actions, cardBlocks:duel.cardBlocks(seat,actions), context:duel.promptContext(seat),
      barrier:duel.promptBarrier(seat) ?? 0, panels:duel.scenePanels(seat)};
  }

  async function publish() {
    if (!alive || busy || !frontier) return;
    const boundary = describeBoundary(duel);
    if (boundary) {
      const check = JSON.stringify([frontier, boundary]);
      if (check !== boundaryStored) {
        const at = frontier;
        const trace = await traceDigest(duel);
        if (!alive || busy || at !== frontier || !equal(boundary,describeBoundary(duel))) return;
        await journal.putBoundary(at,{boundary,trace});
        if (!alive || busy || at !== frontier || !equal(boundary,describeBoundary(duel))) return;
        boundaryStored = check;
      }
    }
    for (const seat of seats) {
      const restored = restoreSeat.delete(seat), snapshot = project(seat,restored);
      const stamp = JSON.stringify({...snapshot,events:[],restored:false});
      if (!restored && stamp === sent[seat]) continue;
      sent[seat] = stamp;
      feed[seat] = snapshot.cursor;
      if (seat === 'a') publishOwn({type:'frame',payload:snapshot});
      else send({type:'frame',target:generations.b,payload:snapshot});
    }
    if (!terminal && boundary?.result) {
      terminal = true;
      const result=duel.view('a').clock.result;
      send({type:'terminal', mark:frontier.mark,...(binding.matchId||binding.manual?{seq:frontier.seq,
        result:{kind:result.kind,winner:result.kind==='win'?result.winners[0]:null,reason:result.reason??'natural'}}:{})});
    }
  }

  const stop = () => {
    if (!alive) return;
    alive = false;
    for (const release of unsubscribe) release();
    void duel.close();
  };
  const failed = error => { stop(); fail(error); };
  function wake() {
    if (scheduled || busy || !alive) return;
    scheduled = true;
    queueMicrotask(() => {
      scheduled = false;
      void publish().catch(failed);
    });
  }
  const unsubscribe = seats.map(seat => duel.subscribe(seat,wake));

  async function input(seat, generation, payload) {
    if (!alive || !seats.includes(seat) || generation !== generations[seat] || !commandId(payload?.id)) return;
    const {id, kind, value} = payload, prior = receipts[seat].get(id);
    // 表情经现有分座通道即时送达，不提交内核、不写日志和恢复记录。
    if (kind === 'emote') {
      if (!prior && !terminal && frontier && !duel.view(seat).clock.result &&
          Number.isInteger(value) && value >= 0 && value < globalThis.cardData?.emojis?.length) {
        receipt(seat === 'a' ? 'b' : 'a', id, {kind, value});
      }
      return;
    }
    const reject = reason => receipt(seat,id,{kind:'rejected',reason});
    if (kind === 'receipt') return prior ? receipt(seat,id,{kind:'accepted'}) : reject('提交未确认');
    if (prior) return reject('重复提交，请查询原收据');
    if (terminal || !frontier || busy) return reject('当前不能提交');
    const boundary = describeBoundary(duel);
    let canonical, submission;
    if (kind === 'action' && object(value,actionFields)) {
      canonical = value.kind === 'surrender' && Object.keys(value).length === 1 ? value
        : duel.legalActions(seat).find(action => Object.keys(value).length === Object.keys(action).length
          && Object.entries(action).every(([key,expected]) => value[key] === expected));
    } else if (kind === 'answer' && object(value,answerFields)) {
      const current = duel.pendingDecision(seat);
      if (current && value.requestId === requestId(seat,current)) {
        canonical = encodeAnswer(current,{...value,requestId:current.id});
      }
    }
    if (!canonical) return reject('动作或答复当前无效');
    busy = true;
    try {
      submission = execution.submit(seat,kind,canonical);
      if (kind === 'answer') void submission.complete.catch(failed);
      if (kind === 'answer' ? !submission.consumed : !submission) return reject('规则未接受当前提交');
      const entry = {seq:frontier.seq + 1, previous:frontier.mark, mark:crypto.randomUUID(),
        id, seat, kind, value:canonical, boundary};
      await journal.putEntry(entry);
      if (!alive) return;
      frontier = await commit(entry);
      if (!alive) return;
      receipts[seat].set(id,entry);
      receipt(seat,id,{kind:'accepted'});
    } catch (error) {
      failed(error);
    } finally { busy = false; wake(); }
  }

  return Object.freeze({
    input, stop,
    start(restored = false) {
      if (restored) for (const seat of seats) restoreSeat.add(seat);
      wake();
    },
    guest(generation) {
      generations.b = generation;
      restoreSeat.add('b');
      wake();
    }
  });
}
