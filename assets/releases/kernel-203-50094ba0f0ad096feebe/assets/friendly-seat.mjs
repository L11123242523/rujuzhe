import {createView} from './pve-view.mjs';
import {openMatch} from './match-assets.mjs';

const box = id => document.getElementById(id);

function askSurrender(accept) {
  const dialog = document.createElement('div');
  dialog.className = 'card-modal-overlay active';
  dialog.style.zIndex = '12000';
  dialog.setAttribute('role','alertdialog');
  dialog.innerHTML = '<div class="card-modal"><h3>确认投降？</h3><div class="modal-buttons">'
    + '<button class="modal-btn modal-btn-cancel">继续对战</button><button class="modal-btn modal-btn-confirm">确认投降</button></div></div>';
  const [keep, confirm] = dialog.querySelectorAll('button');
  const dismiss = () => dialog.remove();
  keep.onclick = dismiss;
  confirm.onclick = () => { dismiss(); accept(); };
  dialog.onkeydown = event => {
    if (event.key === 'Escape') dismiss();
    if (event.key === 'Tab') { event.preventDefault(); (document.activeElement === keep ? confirm : keep).focus(); }
  };
  document.body.append(dialog);
  keep.focus();
  return dismiss;
}

export function friendlySeat({seat, gameId, deck, book, submit, leave, matched, manual}) {
  const battle = box('battleScreen'), exit = battle.querySelector('.battle-exit-btn');
  const overlay = box('resultOverlay'), back = overlay.querySelector('.rb-btn');
  const previousExit = exit.onclick, previousBack = back.onclick;
  const connection = document.createElement('p');
  connection.id = 'friendlyConnection';
  connection.setAttribute('role','status');
  const compact = matchMedia('(max-width:768px)');
  const placeHint = () => battle.querySelector(compact.matches ? '.battle-bottom-bar' : '.duel-center').prepend(connection);
  placeHint();
  compact.addEventListener('change',placeHint);
  let peerOnline = true, notice = '', lastSent = -Infinity;
  const seen = new Set();
  function hint() {
    const {clock} = frame.view;
    const text = notice || (clock.result || frame.request ? '' :
      !scene.idle() ? '正在结算' : frame.peerChoosing ? '对手正在确认' :
      clock.task ? '正在处理效果' : clock.seat !== seat ? '对手正在行动' : '');
    if (connection.textContent !== text) connection.textContent = text;
    connection.classList.toggle('is-link', !!notice);
  }
  let alive = true, ready = false, finished = false, scene, frame, events = [], dismiss, opening;
  const port = {
    sendEmote(index) {
      if (!peerOnline || !ready || !alive || finished || !opening?.ready) return '对局连接尚未就绪';
      const now = performance.now();
      if (now - lastSent < 800) return '表情发送太快啦';
      const result = submit('emote',index);
      if (result.kind === 'rejected') return result.reason;
      lastSent = now;
    },
    view: () => frame.view, actions: () => ready ? frame.actions : [],
    cardBlocks: () => ready ? frame.cardBlocks : null,
    ownDeck: () => frame.ownDeck,
    request: () => ready ? frame.request : null, barrier: () => frame.barrier,
    panels: () => frame.panels, context: () => frame.context,
    events: cursor => ({cursor:frame.cursor,events:events.slice(cursor)})
  };
  function receive(kind, value) {
    if (!alive || !ready || finished || !opening?.ready) return {kind:'rejected',reason:'正在同步好友对局'};
    if (kind === 'answer' && scene.visibleRequest()?.id !== value.requestId) return {kind:'rejected',reason:'旧询问'};
    if (kind === 'action' && value.kind !== 'surrender' && !scene.idle()) return {kind:'rejected',reason:'正在呈现效果'};
    return submit(kind,value);
  }
  function render() {
    if (!alive || !scene || finished || !opening?.ready) return;
    scene.render();
    hint();
    const {clock,sides} = frame.view, result = clock.result;
    if (!result || result.reason !== 'surrender' && (clock.task || !scene.idle())) return;
    finished = true;
    dismiss?.();
    scene.finish();
    const win = result.winners.includes(seat), self = sides[seat];
    presentBattleResult(win,result.kind === 'draw' ? '平局' : win ? '胜利' : '失败',
      result.reason === 'surrender' ? '投降结算' : matched?'匹配对战结束':manual?'联机对战结束':'好友对战结束',
      [{v:clock.turn,k:'回合数'}, {v:self.sync,k:'剩余同步'}, {v:self.fascination,k:'入迷'}]);
  }
  exit.onclick = () => { if (ready && opening?.ready && !finished) { dismiss?.(); dismiss = askSurrender(() => receive('action',{kind:'surrender'})); } };
  back.onclick = leave;
  battle.classList.add('local-pve');
  battle.dataset.friendlyDuel = gameId;
  presentScreen('battleScreen');
  return Object.freeze({
    refresh(snapshot) {
      if (!alive || finished) return;
      ready = true;
      if (peerOnline) notice = '';
      frame = snapshot;
      if (snapshot.restored) {
        events = []; opening?.close(); scene?.dispose(); scene = opening = undefined;
      }
      events.push(...snapshot.events);
      scene ??= createView(port,book,deck,value => receive('action',value),value => receive('answer',value),
        render,snapshot.restored ? snapshot.cursor : 0,seat,snapshot.restored ? events : []);
      opening ??= openMatch({resources:scene.openingResources, paint:()=>scene.render(true), onReady:render,
        restored:snapshot.restored});
      render();
    },
    emote(id, index) {
      if (!alive || !peerOnline || !ready || finished || !opening?.ready || frame.view.clock.result ||
          typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id) || seen.has(id)) return;
      seen.add(id);
      if (seen.size > 64) seen.delete(seen.values().next().value);
      scene.emote(index, true);
    },
    status(message, block = false, online = peerOnline) {
      peerOnline = online;
      if (block) ready = false;
      notice = online && !block ? '' : message;
      connection.textContent = notice;
      render();
    },
    abandon() {
      if ((!matched&&!manual) || !alive || finished) return;
      ready=false; finished=true;
      opening?.close();
      dismiss?.(); scene?.finish();
      presentBattleResult(false,'对局已结束','重连宽限已结束，本局无奖励',[]);
    },
    close() {
      alive = false;
      opening?.close();
      dismiss?.();
      scene?.dispose();
      exit.onclick = previousExit;
      back.onclick = previousBack;
      overlay.classList.remove('active');
      battle.classList.remove('local-pve');
      delete battle.dataset.friendlyDuel;
      compact.removeEventListener('change',placeHint);
      connection.remove();
    }
  });
}
