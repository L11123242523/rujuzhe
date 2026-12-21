const prefix = 'rj-matched-rewards:';
const retryable = error => !error.status || error.code==='ECONOMY_CONFLICT' || error.status === 429 || error.status >= 500;

export function matchRewards({store,transport,account,notify}) {
  const active = new Map();
  const key = owner => prefix+owner;
  const load = owner => JSON.parse(localStorage.getItem(key(owner)) ?? '{}');
  function write(owner, matchId, input) {
    const records=load(owner);
    if (input===false) delete records[matchId];
    else records[matchId]=input;
    localStorage.setItem(key(owner),JSON.stringify(records));
  }
  const ownerCheck = owner => account()===owner && store.getState().phase==='ready';
  const receipt = matchId => transport().request('/match/receipt?matchId='+encodeURIComponent(matchId));
  function interval(owner,matchId,entry) {
    if (entry.timer) return;
    entry.timer=setTimeout(() => {
      entry.timer=null;
      if (ownerCheck(owner)) void run(owner,matchId).catch(error=>notify(matchId,error.message));
    },1800);
  }
  function run(owner,matchId) {
    if (!ownerCheck(owner)) return Promise.resolve(null);
    const key=JSON.stringify([owner,matchId]);
    const entry=active.get(key) ?? {};
    active.set(key,entry);
    if (entry.job) return entry.job;
    const job=(async()=>{
      const remembered=load(owner)[matchId];
      if (remembered?.end) await transport().request('/match/progress','POST',remembered.end);
      if (!ownerCheck(owner)) return null;
      const current=await receipt(matchId);
      if (!ownerCheck(owner)) return null;
      if (!current.outcome) { interval(owner,matchId,entry); return current; }
      if (['draw','abandoned'].includes(current.outcome)) {
        notify(matchId,current.outcome==='draw'?'平局 · 无奖励':'对局已放弃 · 无奖励');
      } else if (current.reward) {
        notify(matchId,'本局奖励已入账 · '+current.reward.tickets+' 张票券');
      } else {
        await store.beginMatch(matchId,'online');
        if (!ownerCheck(owner)) return null;
        const claimed=await store.settleMatch(matchId,current.outcome);
        if (!ownerCheck(owner)) return null;
        notify(matchId,'本局奖励已入账 · '+(claimed.result?.awardedTickets??claimed.awardedTickets)+' 张票券');
      }
      write(owner,matchId,false);
      return current;
    })().catch(error=>{
      if (retryable(error) && ownerCheck(owner)) interval(owner,matchId,entry);
      throw error;
    }).finally(()=>{
      entry.job=null;
      if (!entry.timer) active.delete(key);
    });
    entry.job=job;
    return job;
  }
  return Object.freeze({
    receipt,
    track(owner,matchId) {
      if (!load(owner)[matchId]) write(owner,matchId,{});
    },
    endBot(owner,matchId,end) {
      write(owner,matchId,{end});
      return run(owner,matchId);
    },
    confirm:run,
    resume(owner) {
      if (owner) for (const matchId of Object.keys(load(owner))) {
        void run(owner,matchId).catch(error=>notify(matchId,error.message));
      }
    }
  });
}

