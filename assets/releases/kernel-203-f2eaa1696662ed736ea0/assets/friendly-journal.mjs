const request = operation => new Promise((resolve, reject) => {
  operation.onsuccess = () => resolve(operation.result);
  operation.onerror = () => reject(operation.error);
});
const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export async function openJournal(account, gameId) {
  const opening = indexedDB.open('rj-friendly-kernel-1', 1);
  opening.onupgradeneeded = () => opening.result.createObjectStore('games');
  const db = await request(opening), key = [account, gameId];
  async function write(keyPart, value) {
    const tx = db.transaction('games', 'readwrite', {durability:'strict'});
    const done = new Promise((resolve,reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error ?? Error('本机恢复记录没有保存'));
    });
    tx.objectStore('games').put(value, [...key,keyPart]);
    await done;
  }
  const read = keyPart => request(db.transaction('games').objectStore('games').get([...key,keyPart]));
  return Object.freeze({
    readOpening: () => read('opening'),
    putOpening: value => write('opening', value),
    putEntry: entry => write(entry.seq, entry),
    putBoundary: (frontier, boundary) => write('boundary-' + frontier.mark, boundary),
    readBoundary: frontier => read('boundary-' + frontier.mark),
    async entries(frontier) {
      const values = await request(db.transaction('games').objectStore('games').getAll(
        IDBKeyRange.bound([...key,1], [...key,frontier.seq || 1])));
      return frontier.seq ? values : [];
    },
    close: () => db.close()
  });
}

export function verifyPrefix(opening, entries, frontier) {
  if (!opening || entries.length !== frontier.seq) throw Error('本机缺少原局恢复记录');
  let previous = opening.mark;
  for (const [index, entry] of entries.entries()) {
    if (entry.previous !== previous || entry.seq !== index + 1) throw Error('本机恢复记录不连续');
    previous = entry.mark;
  }
  if (frontier.mark !== previous) throw Error('本机记录与中继确认不一致');
}

export function describeBoundary(duel) {
  for (const seat of ['a','b']) {
    const request = duel.pendingDecision(seat);
    if (request) {
      const {id, windowId, options, ...context} = request;
      return {seat, context, options: options?.map(({id,...option}) => option)};
    }
  }
  const {clock} = duel.view('a');
  if (clock.result && !clock.task) return {result:clock.result};
  return clock.task ? null : {status:clock.status, turn:clock.turn, phase:clock.phase, seat:clock.seat,
    ...(clock.kickRoll ? {kickRoll:clock.kickRoll} : {}),
    ...(clock.phase==='roll' && clock.rollStage ? {rollStage:clock.rollStage.index} : {})};
}

// 旧记录包含本机临时会话号。只在重放时替换这一段，保留座位、请求序号及选项顺序。
function comparable(boundary, actual) {
  const ids = boundary?.context?.candidateIds;
  if (!Array.isArray(ids) || !ids.length || ids.length !== boundary.options?.length) return boundary;
  const prefix = id => typeof id === 'string' && id.match(/^session-[1-9]\d*:/)?.[0];
  const from = prefix(ids[0]), to = prefix(actual?.context?.candidateIds?.[0]);
  if (!from || !to || !ids.every(id => typeof id === 'string' && id.startsWith(from))) return boundary;
  return {...boundary, context:{...boundary.context, candidateIds:ids.map(id => to + id.slice(from.length))}};
}

export function assertBoundary(actual, expected) {
  if (expected && !equal(actual, comparable(expected, actual))) throw Error('本机重放与已发布询问不一致');
}

export async function traceDigest(duel) {
  const events = new TextEncoder().encode(JSON.stringify(duel.trace()));
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256',events));
  return Array.from(bytes,value=>value.toString(16).padStart(2,'0')).join('');
}

export function atBoundary(duel) {
  return new Promise(resolve => {
    const check = () => {
      const value = describeBoundary(duel);
      if (value) { for (const release of off) release(); resolve(value); }
    };
    const off = ['a','b'].map(seat => duel.subscribe(seat,check));
    check();
  });
}

export function encodeAnswer(current, value) {
  if (!current || current.id !== value?.requestId) return null;
  const {requestId, ...canonical} = value;
  const index = id => current.options?.findIndex(option => option.id === id) ?? -1;
  if (canonical.kind === 'select') {
    canonical.candidateId = index(canonical.candidateId);
    if (canonical.candidateId < 0) return null;
  } else if (canonical.kind === 'choose') {
    if (!Array.isArray(canonical.choices)) return null;
    canonical.choices = canonical.choices.map(index);
    if (canonical.choices.includes(-1)) return null;
  }
  return canonical;
}

export function decodeAnswer(current, value) {
  if (!current) throw Error('重放时缺少当前询问');
  const answer = {...value, requestId:current.id};
  const option = index => {
    const target = current.options?.[index];
    if (!Number.isSafeInteger(index) || !target) throw Error('重放选项已失效');
    return target.id;
  };
  if (answer.kind === 'select') answer.candidateId = option(answer.candidateId);
  if (answer.kind === 'choose') answer.choices = answer.choices.map(option);
  return answer;
}
