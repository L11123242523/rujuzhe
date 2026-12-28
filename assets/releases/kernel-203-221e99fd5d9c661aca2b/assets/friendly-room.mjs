import {localPveRules} from './rules-kernel/index.js';
import {tiles, anchors, edges} from './rules-kernel/board-data.js';
import {hostFriendly, newFriendly, restoreFriendly} from './friendly-host.mjs';
import {openJournal} from './friendly-journal.mjs';
import {friendlySeat} from './friendly-seat.mjs';
import {relayEndpoint, sameRuntime} from './battle-runtime.mjs';

const protocol = 'friendly-kernel-1';
const savedKey = 'rj-friendly-kernel-room';
export function savedFriendly(account, match = false) {
  const saved = JSON.parse(sessionStorage.getItem(match?'rj-matched-kernel-room':savedKey) ?? 'null');
  return saved?.account === account ? saved : null;
}

export const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(JSON.stringify(value)))),byte => byte.toString(16).padStart(2,'0')).join('');
const split = ids => ({chars:ids.slice(0,3),items:ids.slice(3,11),carries:ids.slice(11)});
const deckDigest = ids => digest(split(ids));
const proofBytes = (nonce, gameId, {seq,mark}) => new TextEncoder().encode(JSON.stringify([nonce,gameId,seq,mark]));
const player = (ids, seat) => ({id:seat, seat, controller:{id:seat,kind:'script'}, team:ids.slice(0,3), deck:ids.slice(3)});

export async function connectFriendly(options) {
  const {roomCode, role, account, codec, catalog, status, onLeave} = options;
  const auth = options.auth, ownCards = options.cards;
  const match = options.match, runtime = options.runtime, wireProtocol = runtime?.protocol ?? match?.binding.protocol ?? protocol;
  const manual = runtime?.mode === 'manual';
  const recordKey = manual ? 'rj-manual-kernel-room' : match ? 'rj-matched-kernel-room' : savedKey;
  const local = match ? globalThis.RUJUZHE_MATCHED_LOCAL : globalThis.RUJUZHE_FRIENDLY_LOCAL;
  const endpoint = runtime ? relayEndpoint(options.relay) : new URL(local?.relay);
  if (!runtime && (!['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname) || endpoint.protocol !== 'ws:')) {
    throw Error('好友房中继须使用本机地址');
  }
  endpoint.searchParams.set('r',roomCode);
  endpoint.searchParams.set('protocol',wireProtocol);
  if(manual)endpoint.searchParams.set('game',auth.gameId);
  if (runtime && runtime.rules !== localPveRules) throw Error('房间规则与运行包不同');
  const fingerprint = runtime?.content ?? await digest([wireProtocol,localPveRules,tiles,anchors,edges,catalog]);
  if (match && fingerprint!==match.binding.fingerprint) throw Error('本机内容与匹配锁定指纹不同');
  const lookup = new Map(catalog.map(card => [card._category + '\n' + card.name,card]));
  const book = new Map(codec.records().map(row => [row.id,lookup.get(row.category + '\n' + row.name)]));
  const seat = role === 'host' ? 'a' : 'b', ws = new WebSocket(endpoint);
  let binding, authority, journal, pending, scene, restored, alive = true, hostOnline = true;
  let heartbeat, retryTerminal, inbox = Promise.resolve();
  function raw(message) {
    if (!alive || ws.readyState !== WebSocket.OPEN) throw Error('好友房连接已断开');
    ws.send(JSON.stringify(message));
  }
  const send = payload => {
    const message={...payload,gameId:binding.gameId,generation:binding.generation};
    if ((match||manual) && payload.type==='terminal' && !retryTerminal) retryTerminal=setInterval(()=>{
      if (alive && ws.readyState===WebSocket.OPEN) raw(message);
    },1500);
    raw(message);
  };
  function stop(clear = false) {
    alive = false;
    clearInterval(heartbeat);
    clearInterval(retryTerminal);
    authority?.stop();
    journal?.close();
    pending?.reject(Error('确认前连接已关闭'));
    pending = undefined;
    if (clear) sessionStorage.removeItem(recordKey);
    scene?.close();
    if (ws.readyState < WebSocket.CLOSING) ws.close();
  }
  function leave() {
    if (alive && ws.readyState === WebSocket.OPEN && !scene && !match) raw({type:'leave'});
    stop(true);
    onLeave(undefined, !!binding);
  }
  function error(e) {
    if (alive) {
      status(e.message);
      scene?.status(e.message,true);
      presentToast(e.message,'warn');
    }
  }
  function commit({seq, mark, previous, publicKey}) {
    return new Promise((resolve,reject) => {
      pending = {seq, mark, resolve, reject};
      try { send({type:'commit', seq, mark, previous, ...(publicKey ? {publicKey} : {})}); }
      catch (e) { pending = undefined; reject(e); }
    });
  }
  function submit(kind,value,id = crypto.randomUUID()) {
    if (!alive || !binding || !hostOnline) return {kind:'rejected',reason:'好友房正在恢复'};
    if (kind === 'emote' && ws.readyState !== WebSocket.OPEN) return {kind:'rejected',reason:'对局连接尚未就绪'};
    const payload = {kind,value,id};
    if (authority) void authority.input(seat,binding.generation,payload);
    else if (role === 'guest') send({type:'intent',payload});
    else return {kind:'rejected',reason:'房主正在恢复'};
    return {kind:'sent',id};
  }
  function deliver({type,payload}) {
    if (type === 'receipt') {
      if (payload.kind === 'emote') return scene?.emote(payload.id,payload.value);
      if (payload.kind === 'rejected') presentToast(payload.reason,'warn');
      return;
    }
    scene ??= friendlySeat({seat,gameId:binding.gameId,deck:ownCards.slice(3),book,submit,leave,matched:!!match,manual});
    scene.refresh(payload);
  }
  function remember() {
    sessionStorage.setItem(recordKey, JSON.stringify({roomCode, role, account, cards:ownCards,
      gameId:binding.gameId, inviteId:binding.inviteId, fingerprint,...(runtime?{runtime,relay:options.relay}:{})}));
    if(manual)options.opened?.(binding.gameId);
    heartbeat ??= setInterval(() => { if (alive && ws.readyState === WebSocket.OPEN) send({type:'heartbeat'}); },20000);
  }
  function host(opening, execution, records, frontier, resume) {
    authority = hostFriendly({execution,records,journal,frontier,binding,commit,send,publishOwn:deliver,fail:error});
    authority.start(resume);
  }
  function check(binding) {
    if (binding.account !== account || binding.role !== role || binding.fingerprint !== fingerprint
      || options.resume && (options.resume.gameId !== binding.gameId || options.resume.inviteId !== binding.inviteId)) {
      throw Error('房间账号、局身份或内容指纹不一致');
    }
    if (runtime && !sameRuntime(runtime,binding.runtime)) throw Error('房间发行绑定不同');
    if (manual && (binding.gameId!==auth.gameId || !binding.manual)) throw Error('手填房身份不匹配');
    if (match && (binding.matchId!==match.matchId || binding.rules!==match.binding.rules)) throw Error('配对身份与锁定规则不同');
  }
  async function receive(message) {
    if (!alive) return;
    if (manual && message.type==='manual-confirmed'){
      if(message.gameId!==auth.gameId)throw Error('终局回执不属于本局');
      clearInterval(retryTerminal);
      const value=await options.confirmed(message.gameId);
      if(alive&&value.outcome==='abandoned'){authority?.stop();scene?.abandon();}
      return;
    }
    if (match && message.type==='matched-confirmed') {
      if (message.matchId!==match.matchId) throw Error('终局回执不属于本局');
      const confirmation=await options.confirmed(message.matchId);
      if (confirmation?.outcome) clearInterval(retryTerminal);
      if (alive && confirmation?.outcome==='abandoned') {
        authority?.stop();
        scene?.abandon();
      }
      return;
    }
    if (message.type === 'error') {
      if (match && !binding && ['ROOM_ENTRY','ROOM_RESUME'].includes(message.code) && options.resume && !restored && !triedOpening) {
        triedOpening=true;
        raw({type:'join',role,pass:auth.pass,fingerprint});
        return;
      }
      if (binding && ['ROOM_GENERATION','ROOM_MESSAGE','ROOM_OPENING'].includes(message.code)) {
        presentToast(message.message,'warn');
        return;
      }
      if (pending && message.code === 'ROOM_FRONTIER') {
        pending.reject(Error(message.message)); pending = undefined;
      }
      error(Error(message.message));
      return;
    }
    if (message.type === 'lobby') {
      status(message.ready ? '已准备，等待好友' : message.peerReady ? '好友已准备' : '好友房已连接', !message.ready);
      if (match && !message.ready && !readySent) {
        readySent=true;
        raw({type:'ready',cards:ownCards});
      }
      return;
    }
    if (message.type === 'committed') {
      if (pending?.seq === message.seq && pending.mark === message.mark) {
        const {resolve} = pending; pending = undefined; resolve({seq:message.seq,mark:message.mark});
      }
      return;
    }
    if (message.type === 'start') {
      check(message.binding); binding = message.binding;
      if (await deckDigest(ownCards) !== binding.deckHash) throw Error('本座卡组与开局锁组不同');
      if (role === 'host') {
        if (await deckDigest(message.guestCards) !== binding.otherDeckHash) throw Error('客人卡组与开局锁组不同');
        journal = await openJournal(account,binding.gameId);
        const keys = await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},false,['sign','verify']);
        const publicKey = await crypto.subtle.exportKey('jwk',keys.publicKey);
        const testSeed = local?.seed;
        const seed = manual ? binding.seed : Number.isInteger(testSeed) ? testSeed : crypto.getRandomValues(new Uint32Array(1))[0];
        const opening = {mark:crypto.randomUUID(), config:{seed, duelId:binding.gameId,
          players:[player(ownCards,'a'),player(message.guestCards,'b')]},
          fingerprint, account, roomCode, inviteId:binding.inviteId, deckHash:binding.deckHash, otherDeckHash:binding.otherDeckHash,
          recoveryKey:keys.privateKey,...(runtime?{runtime}:{}),...(match?{matched:true}:{})};
        const execution = newFriendly(opening);
        await journal.putOpening(opening);
        if (match) remember();
        const frontier = await commit({seq:0,mark:opening.mark,previous:null,publicKey});
        if (!alive) return;
        host(opening,execution,[],frontier,false);
      }
      remember();
      return;
    }
    if (message.type === 'inspected') {
      check(message.binding);
      if (role === 'host') {
        const info = message.binding, frontier = message.frontier;
        journal = await openJournal(account,info.gameId);
        const opening = await journal.readOpening();
        if (!opening || opening.fingerprint !== fingerprint || opening.roomCode !== roomCode
          || opening.inviteId !== info.inviteId || opening.account !== account
          || opening.deckHash !== info.deckHash || opening.otherDeckHash !== info.otherDeckHash || !opening.recoveryKey
          || runtime && !sameRuntime(opening.runtime,info.runtime)) {
          throw Error('当前浏览器没有匹配的房主恢复材料');
        }
        const [hostDeck,guestDeck] = await Promise.all(opening.config.players.map(row => deckDigest([...row.team,...row.deck])));
        if (opening.config.duelId !== info.gameId || hostDeck !== info.deckHash || guestDeck !== info.otherDeckHash) {
          throw Error('本机原局构筑校验失败');
        }
        const records = await journal.entries(frontier);
        const execution = await restoreFriendly(opening,records,frontier,await journal.readBoundary(frontier));
        restored = {opening,records,execution,frontier};
        const signed = await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},opening.recoveryKey,
          proofBytes(message.nonce,info.gameId,frontier));
        const proof = btoa(String.fromCharCode(...new Uint8Array(signed)));
        if (alive) raw({type:'claim',nonce:message.nonce,...frontier,proof});
      } else {
        if (await deckDigest(ownCards) !== message.binding.deckHash) throw Error('客座恢复资料与锁组不同');
        if (alive) raw({type:'claim',nonce:message.nonce});
      }
      return;
    }
    if (message.type === 'resumed') {
      check(message.binding); binding = message.binding; remember();
      if (restored) host(restored.opening,restored.execution,restored.records,restored.frontier,true);
      return;
    }
    if (!binding) return;
    if (message.type === 'peer') {
      if (role === 'host' && message.online) {
        if (match) binding.guestGeneration=message.generation;
        authority?.guest(message.generation);
      }
      if (role === 'guest') {
        binding.hostGeneration = message.generation;
        hostOnline = message.online;
      }
      scene?.status(message.online ? '对手已接回，正在同步' : '对手暂时掉线',role === 'guest',message.online);
      return;
    }
    if (message.type === 'intent' && authority) {
      void authority.input('b',message.generation,message.payload);
    } else if (role === 'guest' && message.target === binding.generation && message.hostGeneration === binding.hostGeneration) {
      hostOnline = true;
      deliver(message);
    }
  }
  let readySent=false,triedOpening=false;
  ws.addEventListener('open', () => raw({type:options.resume ? 'inspect' : 'join',role,pass:auth.pass,fingerprint}));
  ws.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    // 提交回执负责结束 start 的持久化等待。
    if (message.type === 'committed' || message.type === 'error') void receive(message).catch(error);
    else inbox = inbox.then(() => receive(message)).catch(e => { error(e); ws.close(); });
  });
  ws.addEventListener('close', () => {
    if (!alive) return;
    error(Error('好友房连接已断开，请继续原对局'));
    stop();
    onLeave('恢复');
  });
  return Object.freeze({
    ready: () => raw({type:'ready',cards:ownCards}), leave, stop,
    get connected() { return alive; }
  });
}
