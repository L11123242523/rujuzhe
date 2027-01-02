import {createLocalPveDuel, createMatchedDuel, localPveRules} from './rules-kernel/index.js';
import {atBoundary,decodeAnswer,encodeAnswer} from './friendly-journal.mjs';
import {tiles, anchors, edges} from './rules-kernel/board-data.js';
import {createView} from './pve-view.mjs';
import {openMatch} from './match-assets.mjs';
import {connectAI} from './pve-ai.mjs';
import {pveRewards} from './pve-rewards.mjs';

const version = 'local-pve-1';
const $ = id => document.getElementById(id);
let active, launching = false;

function publicRequest(request, prefix) {
  return prefix && request ? Object.freeze({...request,id:`${prefix}:${request.seat}:${request.id}`}) : request;
}

function seatPort(duel, seat, prefix) {
  return Object.freeze({view: () => {
    const view = duel.view(seat);
    return prefix && view.decision ? Object.freeze({...view,decision:publicRequest(view.decision,prefix)}) : view;
  }, actions: () => duel.legalActions(seat), cardBlocks: () => duel.cardBlocks(seat),
    request: () => publicRequest(duel.pendingDecision(seat),prefix), context: () => duel.promptContext(seat), barrier: () => duel.promptBarrier(seat),
    panels: () => duel.scenePanels(seat),
    events: cursor => duel.events(seat, cursor),
    subscribe: fn => duel.subscribe(seat, fn),
    dispatch: action => duel.dispatch({...action, seat}), answer: answer => duel.answer({...answer, seat})});
}

function confirmSurrender(accept) {
  const dialog = document.createElement('div');
  dialog.className = 'card-modal-overlay active';
  dialog.id = 'localPveSurrender';
  dialog.setAttribute('role', 'alertdialog');
  dialog.setAttribute('aria-label', '确认投降');
  dialog.style.zIndex = '12000';
  dialog.innerHTML = '<div class="card-modal"><h3>确认投降？</h3><div class="modal-buttons">'
    + '<button type="button" class="modal-btn modal-btn-cancel">继续对战</button>'
    + '<button type="button" class="modal-btn modal-btn-confirm">确认投降</button></div></div>';
  const [resume, surrender] = dialog.querySelectorAll('button');
  const previous = document.activeElement;
  const dismiss = () => { dialog.remove(); if (previous?.isConnected) previous.focus(); };
  resume.onclick = dismiss;
  surrender.onclick = () => { dismiss(); accept(); };
  dialog.onkeydown = event => {
    if (event.key === 'Escape') { event.stopPropagation(); dismiss(); }
    if (event.key === 'Tab') { event.preventDefault(); (document.activeElement === resume ? surrender : resume).focus(); }
  };
  document.body.append(dialog);
  resume.focus();
  return dismiss;
}

export async function startLocalDuel(decks, codec, catalog, match, official) {
  const accessOwner=globalThis.RJGameAccess?.requireOnline();
  if (launching || active) throw Error('本地对局已经启动');
  launching = true;
  let reward, duel;
  try {
    const index = new Map(catalog.map(card => [card._category + '\n' + card.name, card]));
    const known = new Map(codec.records().map(record => [record.id, index.get(record.category + '\n' + record.name)]));
    const players = decks.map((config, index) => {
      const seat = index ? 'b' : 'a';
      const data = codec.validate(config), decoded = codec.decode(data, catalog);
      for (const key of ['chars', 'items', 'carries']) data[key].forEach((id, index) => { if (id) known.set(id, decoded[key][index]); });
      if ([...data.chars, ...data.items, ...data.carries].includes(null)) {
        throw Error(`${seat === 'a' ? '我方' : '对手'}须编入 3 角色、8 道具、4 携带`);
      }
      return {id: seat, seat, controller: {id: seat, kind: 'script'}, team: data.chars, deck: [...data.items, ...data.carries]};
    });
    const seedParam = new URLSearchParams(location.search).get('localPveSeed');
    const seed = seedParam === null || official && official.runtime.release !== 'local-isolation'
      ? crypto.getRandomValues(new Uint32Array(1))[0] : Number(seedParam);
    const content = new TextEncoder().encode(JSON.stringify([version, localPveRules, tiles, anchors, edges, catalog]));
    const fingerprint = [...new Uint8Array(await crypto.subtle.digest('SHA-256', content))]
      .map(byte => byte.toString(16).padStart(2, '0')).join('');
    const id = match?.id ?? crypto.randomUUID();
    const runtime = official?.runtime, owner = official?.economy.pveOwner();
    if (official && (runtime.rules !== localPveRules || runtime.protocol !== 'pve-kernel-1'
      || (owner.mode === 'account' ? owner.id : null) !== official.accountId)) throw Error('单机规则或卡组账号已改变，请重新进入');
    const binding = Object.freeze(match ? {id,version:localPveRules,fingerprint:match.fingerprint}
      : runtime ? {...runtime, id, gameId:id, seat:'a', owner, version:localPveRules, fingerprint}
        : {id, version, fingerprint});
    const input = {seed:match?.seed??seed, duelId: binding.id, players};
    let consumed;
    let replayError;
    duel = match ? createMatchedDuel(input,seat=>{consumed=seat;}) : createLocalPveDuel(input);
    if (official) reward = await pveRewards(official.economy).open(binding, input);
    if (match) for (const command of match.commands) {
      await atBoundary(duel);
      if (replayError) throw replayError;
      const {seat,kind,value}=command;
      if (kind==='action') {
        if (duel.dispatch({...value,seat}).kind!=='started') throw Error('补位原动作不能恢复');
      } else {
        consumed=null;
        const done=duel.answer({...decodeAnswer(duel.pendingDecision(seat),value),seat});
        if (consumed!==seat) throw Error('补位原答复不能恢复');
        // 发动可能还在等同一环的选目标。输入已消费后，下一笔按新询问继续。
        void done.catch(error => {
          replayError=error;
          if (active?.duel===duel) { active.stop(); presentToast(error.message,'warn'); }
        });
      }
    }
    if (match?.commands.length) await atBoundary(duel);
    if (replayError) throw replayError;
    globalThis.RJGameAccess?.requireOnline(accessOwner);
    active = createScene(binding, duel, known, input, match, ()=>consumed, ()=>{consumed=null;}, reward);
    return active;
  } catch (error) {
    await reward?.abort();
    await duel?.close();
    throw error;
  } finally { launching = false; }
}

function createScene(binding, duel, known, input, match, consumed, clear, reward) {
  // 补位刷新沿用原局记录，本次呈现另签公开请求身份。
  const prefix = match ? crypto.randomUUID() : null;
  const human = Object.freeze({...seatPort(duel, 'a', prefix), ownDeck: () => duel.ownDeck('a')});
  const opponent = seatPort(duel, 'b', prefix);
  const exit = document.querySelector('#battleScreen .battle-exit-btn'), back = $('resultOverlay').querySelector('.rb-btn');
  const oldExit = exit.onclick, oldBack = back.onclick;
  let alive = true, finished = false, terminal = false, submitted = false, saved = false, dismiss, screen, ai, scheduled = false;
  const access = globalThis.RJGameAccess, owner = access?.requireOnline();
  const playable = () => !access || access.allows(owner);
  let detachAccess, opening;
  const report = error => presentToast(error.message, 'warn');
  const stop = (destination = 'mainMenu') => {
    alive = false;
    dismiss?.();
    ai?.dispose();
    opening?.close();
    screen?.dispose();
    unsubscribe();
    detachAccess?.();
    exit.onclick = oldExit;
    back.onclick = oldBack;
    $('resultOverlay').classList.remove('active');
    $('battleScreen').classList.remove('local-pve');
    delete $('battleScreen').dataset.localDuel;
    duel.close().catch(report);
    active = undefined;
    presentScreen(destination);
  };
  const update = () => {
    if (!alive || finished || !playable() || !opening?.ready) return;
    screen.render();
    const view = human.view(), result = view.clock.result;
    if (result) {
      if (!terminal) { terminal = true; dismiss?.(); ai?.dispose(); }
      if (match && !view.clock.task && !submitted) {
        submitted=true;
        match.finish(result).catch(report);
      }
      if (reward && !view.clock.task && !submitted) {
        submitted = true;
        reward.record(result).then(settle => {
          saved = true;
          schedule();
          return settle();
        }).catch(report);
      }
      if (reward && !saved) return;
      if (result.reason !== 'surrender' && (view.clock.task || !screen.idle())) return;
      finished = true;
      screen.finish();
      const win = result.winners.includes('a');
      const title = result.kind === 'draw' ? '平局' : win ? '胜利' : '失败';
      const why = result.reason === 'surrender' ? '投降 · 对方获胜' : '对战结束';
      const stats = [{v: view.clock.turn, k: '回合数'}, {v: view.sides.a.sync, k: '剩余同步'}, {v: view.sides.a.fascination, k: '入迷'}];
      presentBattleResult(win, title, why, stats);
    }
  };
  const schedule = () => {
    if (scheduled || !alive) return;
    scheduled = true;
    queueMicrotask(() => { scheduled = false; if(playable()){update();ai?.step();} });
  };
  const unsubscribe = human.subscribe(schedule);
  function dispatch(port, action) {
    if (!playable()) return {kind:'rejected',reason:'account-offline'};
    if (!alive || terminal || human.view().clock.result) return {kind: 'rejected', reason: '已离开对局'};
    if (!opening?.ready) return {kind:'rejected',reason:'presentation-busy'};
    if (action.kind !== 'surrender' && !screen.idle()) return {kind: 'rejected', reason: 'presentation-busy'};
    const submission = port.dispatch(action);
    if (submission.kind === 'started') {
      match?.record({seat:port===human?'a':'b',kind:'action',value:action});
      submission.done.then(result => {
      if (alive && result.reason === 'failed') report(Error(result.error ?? '动作结算失败'));
      schedule();
      }, report);
    }
    else report(Error('动作当前不可用'));
    schedule();
    return submission;
  }
  function answer(port, reply) {
    if (!playable()) return Promise.resolve({kind:'rejected',reason:'account-offline'});
    if (!alive || terminal || human.view().clock.result) return Promise.resolve({kind: 'rejected', reason: '已离开对局'});
    if (!opening?.ready) return Promise.resolve({kind:'rejected',reason:'presentation-busy'});
    if (port === human && screen.visibleRequest()?.id !== reply?.requestId) return Promise.resolve({kind: 'rejected', reason: 'presentation-request'});
    if (!match) return port.answer(reply).finally(schedule);
    const seat = port === human ? 'a' : port === opponent ? 'b' : null;
    const request = seat && duel.pendingDecision(seat);
    if (!request || request.seat !== seat || publicRequest(request,prefix).id !== reply?.requestId
      || reply.seat !== undefined && reply.seat !== seat) return Promise.resolve({kind: 'rejected', reason: 'presentation-request'});
    const internal = {...reply,requestId:request.id};
    const value = encodeAnswer(request,internal);
    if (!value) return Promise.resolve({kind: 'rejected', reason: 'invalid-answer'});
    clear();
    const done=port.answer(internal);
    if (consumed()===seat) match.record({seat,kind:'answer',value});
    return done.then(result => Object.freeze({...result,
      ...(result.requestId !== undefined ? {requestId:reply.requestId} : {}),
      ...(result.request ? {request:publicRequest(result.request,prefix)} : {})
    })).finally(schedule);
  }
  exit.onclick = () => {
    if (opening?.ready && !terminal && !$('localPveSurrender')) dismiss = confirmSurrender(() => {
      dispatch(human, {kind: 'surrender'});
    });
  };
  back.onclick = () => { stop(); match?.onLeave(); };
  try {
    $('battleScreen').classList.add('local-pve');
    $('battleScreen').dataset.localDuel = binding.id;
    presentScreen('battleScreen');
    const restored = match?.commands.length ? human.events(0) : null;
    screen = createView(human, known, input.players[0].deck, action => dispatch(human, action), reply => answer(human, reply),
      schedule, restored?.cursor, 'a', restored?.events);
    opening = openMatch({resources:screen.openingResources, paint:()=>screen.render(true), onReady:schedule,
      restored:!!match?.commands.length});
    const aiPort = {...opponent, actions: () => screen.idle() ? opponent.actions() : []};
    ai = connectAI(aiPort, {id: binding.id, active: () => alive && !terminal && playable() && opening.ready,
      dispatch: action => dispatch(opponent, action), answer: reply => answer(opponent, reply), error: report});
    detachAccess=access?.subscribe(state=>{
      if((state.phase==='ready'||state.phase==='login'&&!state.accountId)&&state.accountId!==owner){stop();return;}
      if(!playable()){dismiss?.();ai.invalidate();return;}
      schedule();
    });
    update();
    ai.step();
  } catch (error) {
    stop('casualScreen');
    throw error;
  }
  return {binding, human, opponent, known, duel, input, stop, dispatch, answer};
}
