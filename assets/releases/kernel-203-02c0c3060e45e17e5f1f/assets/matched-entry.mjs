import {connectFriendly,digest,savedFriendly} from './friendly-room.mjs';
import {startLocalDuel} from './pve-entry.mjs';
import {assertMatchedDeck,localPveRules} from './rules-kernel/index.js';
import {tiles,anchors,edges} from './rules-kernel/board-data.js';

const protocol='matched-kernel-1';
const split=cards=>({version:1,chars:cards.slice(0,3),items:cards.slice(3,11),carries:cards.slice(11)});
const flatten=data=>[...data.chars,...data.items,...data.carries];
const botKey=(owner,id)=>'rj-matched-bot:'+owner+':'+id;
export async function localMatchBinding(catalog) {
  const local=globalThis.RUJUZHE_MATCHED_LOCAL, host=location.hostname;
  if (!local || !['localhost','127.0.0.1','[::1]'].includes(host)) return null;
  const relay=new URL(local.relay);
  if (relay.protocol!=='ws:' || !['localhost','127.0.0.1','[::1]'].includes(relay.hostname)) throw Error('匹配中继须使用本机地址');
  return {protocol,rules:localPveRules,fingerprint:await digest([protocol,localPveRules,tiles,anchors,edges,catalog])};
}

export async function enterKernelMatch({match,data,cloud,catalog,online,owner,transport,rewards,status,onLeave,valid,botDeck,runtime}) {
  const binding=runtime?{protocol:runtime.protocol,rules:runtime.rules,fingerprint:runtime.content,release:runtime.release}:await localMatchBinding(catalog);
  if (!binding || JSON.stringify(binding)!==JSON.stringify(match.binding)) throw Error('匹配内容已锁定，请恢复原运行环境');
  assertMatchedDeck(flatten(data));
  rewards.track(owner,match.matchId);
  if (match.status==='matched') {
    const room=await RJOnlineAccess.kernelMatch(online,match,data);
    if (!valid() || room.account!==owner) throw Error('匹配账号已切换');
    const saved=savedFriendly(owner,true);
    const resume=saved?.gameId===match.matchId.slice(8)?saved:match.startedAt?{gameId:match.matchId.slice(8),inviteId:match.matchId.slice(8)}:undefined;
    return connectFriendly({...room,match,runtime,relay:saved?.relay??globalThis.RUJUZHE_BATTLE_RUNTIME?.relay,roomCode:match.roomCode,role:match.role,codec:cloud.codec,catalog,
      status,onLeave,resume,confirmed:id=>{
        void rewards.confirm(owner,id).catch(error=>status(error.message));
        return rewards.receipt(id).catch(error=>{status(error.message);return null;});
      }});
  }
  const key=botKey(owner,match.matchId), memory=JSON.parse(sessionStorage.getItem(key)??'null');
  let opening=memory?.opening;
  if (match.startedAt && !opening) {
    const confirmed=await rewards.receipt(match.matchId);
    if (confirmed.opening) throw Error('本机缺少这场人机的对局记录，请使用原浏览器会话继续');
  }
  if (!opening) {
    const local=globalThis.RUJUZHE_MATCHED_LOCAL;
    const seed=Number.isInteger(local?.seed)?local.seed:crypto.getRandomValues(new Uint32Array(1))[0];
    opening={seed,cards:botDeck()};
  }
  const state={opening,commands:memory?.commands??[]};
  const save=()=>sessionStorage.setItem(key,JSON.stringify(state));
  const bot=split(opening.cards);
  assertMatchedDeck(opening.cards);
  save();
  const response=await transport().request('/match/progress','POST',{queueId:match.queueId,action:'start',binding,opening});
  if (!valid()) throw Error('匹配账号已切换');
  if (response.confirmation?.outcome) {
    await rewards.confirm(owner,match.matchId);
    onLeave();
    return;
  }
  const scene=await startLocalDuel([data,bot],cloud.codec,catalog,{id:match.matchId.slice(8),fingerprint:binding.fingerprint,
    seed:opening.seed,commands:state.commands.slice(),record(command) { state.commands.push(command); save(); },
    finish(result) {
      if (!valid()) return Promise.reject(Error('匹配账号已切换'));
      return rewards.endBot(owner,match.matchId,{queueId:match.queueId,action:'end',binding,
        result:{kind:result.kind,winner:result.winners[0]??null,reason:result.reason??'natural'}});
    },onLeave() { if (valid()) onLeave(); }});
  if (!valid()) { scene.stop(); throw Error('匹配账号已切换'); }
  return {stop:scene.stop,connected:true};
}

