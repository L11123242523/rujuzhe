import {selectRuntime, runtimeUrl, sameRuntime} from './battle-runtime.mjs';
import {connectFriendly} from './friendly-room.mjs';

const sessionKey='rj-manual-kernel-room', receiptPrefix='rj-manual-reward:';
const byId=id=>document.getElementById(id);
const legacy={create:'createRoom',join:'joinRoom',ready:'ready',copy:'copyRoomId',leave:'leave'};
let room, loading=false, ready=false;

const report=error=>{byId('olStatus').textContent=error.message;presentToast(error.message,'warn');};
function status(message, enabled=false){
  ready=enabled;
  byId('olStatus').textContent=message;
  byId('olReadyBtn').disabled=!enabled;
}

async function claim(economy, account, gameId){
  const value=await economy.claimManual(account,gameId);
  if(!value.pending)localStorage.removeItem(receiptPrefix+account+':'+gameId);
  return value;
}

export async function retryManual(){
  const store=await RJPackApp.getEconomy(), account=store.getState().accountId;
  if(!account || store.getState().phase!=='ready')return;
  const prefix=receiptPrefix+account+':';
  await Promise.allSettled(Object.keys(localStorage).filter(key=>key.startsWith(prefix)).map(key=>claim(store,account,key.slice(prefix.length))));
  const saved=JSON.parse(sessionStorage.getItem(sessionKey)??'null'), continueButton=byId('olKernelResume');
  if(continueButton)continueButton.hidden=saved?.account!==account;
}

export async function startManual(runtime, action, saved, controls){
  const entry=await RJOnlineAccess.kernelManual(action,runtime,saved);
  if(!sameRuntime(entry.auth.runtime,runtime))throw Error('服务签发了另一发行版的手填房');
  const cloud=await RJCloudDecks.boot(), economy=await RJPackApp.getEconomy();
  const {auth,account}=entry, relay=saved?.relay??globalThis.RUJUZHE_BATTLE_RUNTIME?.relay;
  const connected=await connectFriendly({...entry,runtime,relay,roomCode:auth.roomCode,role:auth.role,resume:saved,catalog:allCards,codec:cloud.codec,
    status:controls.status,
    opened(gameId){localStorage.setItem(receiptPrefix+account+':'+gameId,'1');},
    confirmed:gameId=>claim(economy,account,gameId),
    onLeave(reason,started){
      if(!reason&&!started)RJAccount.client().request('/online/manual/leave','POST',{gameId:auth.gameId}).catch(report);
      void retryManual();
      controls.left(reason);
    }});
  return {connected,roomCode:auth.roomCode};
}

export async function runManual(action){
  try {
    if(action==='back'){
      if(room)room.connected.leave();else if(Online.connected||Online.active)Online.leave();
      presentScreen('mainMenu');
      return;
    }
    if(room){
      if(action==='ready'&&ready){status('提交准备中…');room.connected.ready();}
      else if(action==='copy')await navigator.clipboard.writeText(room.roomCode);
      else if(action==='leave')room.connected.leave();
      return;
    }
    if(loading)return;
    if(!['create','join','resume'].includes(action)||Online.connected||Online.active)return Online[legacy[action]]?.();
    if(RJMatchmaking.locked()||RJFriends.localActive()||Online._entryPending)throw Error('请先结束当前匹配或退出房间');
    const saved=action==='resume'?JSON.parse(sessionStorage.getItem(sessionKey)??'null'):null;
    if(action==='resume'&&!saved)throw Error('本机没有属于当前账号的手填房');
    loading=true;
    const runtime=await selectRuntime('manual',saved?.runtime);
    if(!runtime)return Online[legacy[action]]?.();
    Online._entryPending=true;
    try {
      const module=await import(runtimeUrl(runtime));
      room=await module.startManual(runtime,action,saved,{
        status,left(reason){room=null;Online._entryPending=false;presentScreen('onlineLobby');status(reason?'连接中断，可继续原对局':'已离开房间');}
      });
      byId('olRoomId').value=room.roomCode;
      byId('olKernelResume').hidden=true;
    } catch(error){Online._entryPending=false;throw error;}
  }catch(error){report(error);}
  finally{loading=false;}
}

if (typeof document!=='undefined') {
  addEventListener('online',()=>retryManual().catch(report));
  if (globalThis.RUJUZHE_BATTLE_RUNTIME?.modes?.manual || sessionStorage.getItem(sessionKey)) {
    RJPackApp.getEconomy().then(store=>{
      let scheduled=false;
      const retry=()=>{
        if(scheduled)return;
        scheduled=true;
        retryManual().catch(report).finally(()=>{scheduled=false;});
      };
      store.subscribe(retry);
      retry();
    }).catch(report);
  }
}
