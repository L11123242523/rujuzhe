const prefix = 'rj-pve-kernel-reward:';
const ownerKey = owner => JSON.stringify([owner.mode, owner.id]);

function terminal(result, seat) {
  if (!result || !Array.isArray(result.winners)) throw Error('单机终态无效');
  if (result.kind === 'draw' && result.reason !== 'surrender') return {terminal: 'draw', outcome: 'abandoned'};
  if (result.kind !== 'win' || result.winners.length !== 1 || !['a', 'b'].includes(result.winners[0])) throw Error('单机胜负无效');
  const winner = result.winners[0];
  if (result.reason === 'surrender') return {terminal: 'surrender', winner, outcome: 'abandoned'};
  return {terminal: winner === seat ? 'win' : 'loss', winner, outcome: winner === seat ? 'win' : 'loss'};
}

export function createPveRewards({economy, storage, locks}) {
  if (!locks?.request) throw Error('当前浏览器缺少单机奖励跨标签页互斥');
  const id = game => 'pve-kernel:' + game.gameId;
  const key = matchId => prefix + matchId;
  const read = matchId => JSON.parse(storage.getItem(key(matchId)) ?? 'null');
  const write = (matchId, row) => storage.setItem(key(matchId), JSON.stringify(row));
  const transact = (matchId, apply) => locks.request(key(matchId), {mode: 'exclusive'}, () => apply(read(matchId)));
  async function open(game, input) {
    const matchId = id(game);
    await transact(matchId, old => {
      if (old) throw Error('单机对局编号已占用');
      write(matchId, {matchId, owner: game.owner, game, input, status: 'playing'});
    });
    return Object.freeze({
      async record(result) {
        const recorded = terminal(result, game.seat);
        await transact(matchId, row => {
          if (!row || ownerKey(row.owner) !== ownerKey(game.owner)) throw Error('单机开局凭据无效');
          if (row.result && JSON.stringify(row.result) !== JSON.stringify(recorded)) throw Error('单机对局已有终态');
          if (!row.result) write(matchId, {...row, status: 'pending', result: recorded});
        });
        return () => settle(matchId);
      },
      abort() {
        return transact(matchId, row => {
          if (row?.status === 'playing') storage.removeItem(key(matchId));
        });
      }
    });
  }
  function settle(matchId) {
    return transact(matchId, async row => {
      if (!row?.result) throw Error('单机尚无已保存终态');
      if (ownerKey(economy.pveOwner()) !== ownerKey(row.owner)) throw Error('请切回原账号或游客档领取对局奖励');
      if (row.receipt) return row.receipt;
      const value = await economy.claimPve(row.owner, row.matchId, row.result.outcome);
      const receipt = value.result?.receipt ?? value.receipt;
      if (!receipt || receipt.matchId !== matchId || receipt.mode !== 'pve' || receipt.outcome !== row.result.outcome) {
        throw Error('单机奖励收据与原对局不符');
      }
      write(matchId, {...row, status: 'settled', receipt});
      return receipt;
    });
  }
  async function retry() {
    const owner = economy.pveOwner(), pending = [];
    for (let i = 0; i < storage.length; i++) {
      const current = storage.key(i);
      if (!current?.startsWith(prefix)) continue;
      const match = current.slice(prefix.length), row = read(match);
      if (row?.status === 'pending' && ownerKey(row.owner) === ownerKey(owner)) pending.push(match);
    }
    return Promise.allSettled(pending.map(settle));
  }
  return Object.freeze({open, retry, receipt: matchId => read(matchId)?.receipt ?? null});
}

const stores = new WeakMap();
export function pveRewards(economy) {
  if (!stores.has(economy)) {
    const service = createPveRewards({economy, storage: localStorage, locks: navigator.locks});
    let queued = false, running = false;
    const resume = () => {
      if (queued || running) return;
      queued = true;
      queueMicrotask(async () => {
        queued = false;
        running = true;
        try { await service.retry(); }
        catch (error) { console.warn('单机奖励待重试', error.message); }
        finally { running = false; }
      });
    };
    economy.subscribe(resume);
    addEventListener('online', resume);
    addEventListener('storage', event => { if (event.key?.startsWith(prefix)) resume(); });
    stores.set(economy, service);
    resume();
  }
  return stores.get(economy);
}
