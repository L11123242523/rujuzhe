const base = new URL('../', import.meta.url);
const thumbPath = 'assets/images/card-thumbs/';
export const cardBack = 'assets/images/ui2/cardback_carry.webp?v=1';
const decoded = new Map(), broken = new Set(), artVersion = new WeakMap();
const listeners = new Set();
const preparedArt = new Map(), failedArt = new Set(), menuListeners = new Set();
let preparedBytes=0, menuBytes=0;
let list, pool, menuPool, done = 0, total = 0, menuTotal = 0;

const artKey = path => path?.split('?')[0];
const artSource = path => preparedArt.get(artKey(path)) ?? path;
globalThis.RJCachedCardArt = artSource;

export function thumbnail(card) {
  const path = card?.image_url?.split('?')[0];
  return path?.startsWith('assets/images/') ? path.replace('assets/images/', thumbPath) : null;
}

function decode(path, retry = false) {
  const url = artSource(path);
  if (retry && broken.delete(url)) decoded.delete(url);
  if (!decoded.has(url)) {
    const image = new Image();
    image.src = url;
    decoded.set(url, image.decode().then(() => true, () => { broken.add(url); return false; }));
  }
  return decoded.get(url);
}

function upgradeCard(image, source, version) {
  if (source) void decode(source).then(ok => {
    if (ok && artVersion.get(image) === version) image.src = artSource(source);
  });
}

export function paintCard(image, card, detail = false) {
  const thumb = thumbnail(card), version = {};
  const source = card?.image_url || card?.avatar_url;
  artVersion.set(image, version);
  image.alt = card?.name ?? '牌背';
  image.onerror = () => { image.onerror = null; image.src = cardBack; };
  const ready = detail && artSource(source) !== source;
  image.src = artSource(ready ? source : thumb && !broken.has(thumb) ? thumb : cardBack);
  if (detail && !ready) upgradeCard(image, source, version);
  return image;
}

export async function prepareCard(image, card, detail = false) {
  const source = card?.image_url, ready = detail && artSource(source) !== source;
  paintCard(image, card, ready);
  const version = artVersion.get(image);
  try { await image.decode(); }
  catch { image.onerror = null; image.src = cardBack; await image.decode(); }
  if (detail && !ready) upgradeCard(image, source, version);
  return image;
}

async function publicArt() {
  const book = JSON.parse(document.getElementById('cardData').textContent);
  const paths = [...new Set(Object.entries(book).filter(([key,value]) => key !== 'emojis' && Array.isArray(value))
    .flatMap(([,rows]) => rows.flatMap(card => thumbnail(card) ? [thumbnail(card), card.image_url] : [])))];
  const release = base.pathname.match(/\/assets\/releases\/([^/]+)\/$/)?.[1];
  if (release) {
    const response = await fetch(new URL('release.json', base));
    if (!response.ok) throw Error('卡图清单未就绪');
    const manifest = await response.json();
    if (manifest.release !== release) throw Error('卡图清单版本不符');
    if (paths.some(path => !Object.hasOwn(manifest.files, artKey(path)))) throw Error('卡图清单不全');
    menuBytes=paths.reduce((sum,path)=>sum+manifest.files[artKey(path)].bytes,0);
  }
  return paths;
}

const publicPaths = () => list ??= publicArt().catch(error => { list = undefined; throw error; });

async function loadArt(paths, load) {
  let next = 0;
  await Promise.all(Array.from({length:6}, async () => {
    while (next < paths.length) await load(paths[next++]);
  }));
}

async function cacheArt(path) {
  const key = artKey(path);
  if (preparedArt.has(key)) return;
  const blob = await fetch(new URL(path, base), {cache:failedArt.has(key) ? 'reload' : 'default'})
    .then(response => response.ok ? response.blob() : null).catch(() => null);
  failedArt.add(key);
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  if (await decode(url)) { preparedArt.set(key, url); preparedBytes+=blob.size; failedArt.delete(key); }
  else { URL.revokeObjectURL(url); decoded.delete(url); broken.delete(url); }
}

export function warmMenuArt(progress) {
  if (progress) { menuListeners.add(progress); progress(preparedArt.size, menuTotal, preparedBytes, menuBytes, failedArt.size); }
  const publish = () => menuListeners.forEach(update => update(preparedArt.size, menuTotal, preparedBytes, menuBytes, failedArt.size));
  menuPool ??= publicPaths().then(async paths => {
    if (!paths.length) throw Error('卡图清单为空');
    menuTotal = paths.length; publish();
    await loadArt(paths.filter(path => !preparedArt.has(artKey(path))), async path => { await cacheArt(path); publish(); });
    if (preparedArt.size !== menuTotal) throw Error(`部分卡图加载失败（${preparedArt.size} / ${menuTotal}），重试仅补 ${menuTotal-preparedArt.size} 张`);
  }).catch(error => { menuPool = undefined; throw error; });
  return progress ? menuPool.finally(() => menuListeners.delete(progress)) : menuPool;
}

export function warmCards(progress) {
  if (progress) { listeners.add(progress); progress(done, total); }
  const publish = () => listeners.forEach(update => update(done, total));
  pool ??= publicPaths().then(async files => {
    const paths = files.filter(path => path.startsWith(thumbPath));
    if (!paths.length) throw Error('卡图清单为空');
    done = 0; total = paths.length; publish();
    await loadArt(paths, async path => { await decode(path); done++; publish(); });
  }).catch(error => { pool = undefined; throw error; });
  return progress ? pool.finally(() => listeners.delete(progress)) : pool;
}

export function openMatch({resources, paint, onReady, restored = false}) {
  const panel = document.getElementById('matchLoading'), battle = document.getElementById('battleScreen');
  if (!panel) return {ready:true, close() {}};
  const status = panel.querySelector('[role=status]'), meter = panel.querySelector('progress');
  const retry = panel.querySelector('button');
  const percent = panel.querySelector('.rj-percent');
  let closed = false, ready = false, round;
  function update(batch) {
    if (closed || batch !== round) return;
    const value = Math.floor(batch.art + batch.map + batch.avatars + batch.cards);
    meter.value = Math.max(meter.value, value);
    percent.textContent = meter.value + '%';
    status.textContent = batch.label || (!batch.map ? '正在绘制学园都市…' :
      !batch.avatars ? '正在加载队长头像…' : !batch.cards ? '正在加载手牌…' : '正在绘制对局首屏…');
  }
  const progress = (count, length) => {
    if (!round || !length) return;
    round.art = 55 * count / length;
    round.label = count < length ? `正在加载卡图 ${count} / ${length}` : '';
    update(round);
  };
  function close() {
    closed = true;
    listeners.delete(progress);
    panel.hidden = true; retry.onclick = null;
    delete battle.dataset.matchLoading;
    battle.inert = !!globalThis.RJGameAccess && !globalThis.RJGameAccess.allows();
  }
  async function load(retrying) {
    retry.hidden = true; meter.value = 0; percent.textContent = '0%';
    status.textContent = '正在准备对局…';
    try {
      do {
        const {avatars, cards} = resources();
        const before = JSON.stringify([avatars,cards]);
        const batch = round = {art:restored ? 55 : 0, map:0, avatars:0, cards:0};
        const mark = (key, weight) => { batch[key] = weight; update(batch); };
        const portraits = Promise.all(avatars.map(url => decode(url, retrying))).then(loaded => {
          if (loaded.includes(false)) throw Error('头像加载失败');
          mark('avatars', 15);
        });
        const tiles = Map3D.openingFrame(retrying).then(() => mark('map', 15));
        const faces = Promise.all([...cards.map(url => decode(url)), decode(cardBack, retrying)]).then(loaded => {
          if (!loaded.at(-1)) throw Error('牌背加载失败');
          mark('cards', 10);
        });
        await Promise.all([portraits, tiles, faces, restored ? null : warmCards(progress)]);
        if (closed) return;
        await paint();
        if (closed) return;
        const latest = resources();
        if (before === JSON.stringify([latest.avatars,latest.cards])) break;
      } while (!closed);
    } catch (error) {
      if (closed) return;
      round = null;
      listeners.delete(progress);
      status.textContent = error.message;
      retry.hidden = false; retry.focus();
      return;
    }
    meter.value = 100; percent.textContent = '100%';
    ready = true; close(); onReady();
  }
  panel.hidden = false; battle.dataset.matchLoading = 'true'; battle.inert = true;
  retry.onclick = () => void load(true);
  void load(false);
  return {get ready() { return ready; }, close};
}
