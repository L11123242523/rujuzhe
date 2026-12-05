const base = new URL('../', import.meta.url);
const thumbPath = 'assets/images/card-thumbs/';
export const cardBack = 'assets/images/ui2/cardback_carry.webp?v=1';
const decoded = new Map(), broken = new Set(), artVersion = new WeakMap();
const listeners = new Set();
let pool, done = 0, total = 0;

export function thumbnail(card) {
  const path = card?.image_url?.split('?')[0];
  return path?.startsWith('assets/images/') ? path.replace('assets/images/', thumbPath) : null;
}

function decode(url, retry = false) {
  if (retry && broken.delete(url)) decoded.delete(url);
  if (!decoded.has(url)) {
    const image = new Image();
    image.src = url;
    decoded.set(url, image.decode().then(() => true, () => { broken.add(url); return false; }));
  }
  return decoded.get(url);
}

export function paintCard(image, card, detail = false) {
  const thumb = thumbnail(card), version = {};
  artVersion.set(image, version);
  image.alt = card?.name ?? '牌背';
  image.onerror = () => { image.onerror = null; image.src = cardBack; };
  image.src = thumb && !broken.has(thumb) ? thumb : cardBack;
  const source = card?.image_url || card?.avatar_url;
  if (detail && source) void decode(source).then(ok => {
    if (ok && artVersion.get(image) === version) image.src = source;
  });
  return image;
}

export async function prepareCard(image, card) {
  paintCard(image, card);
  try { await image.decode(); }
  catch { image.onerror = null; image.src = cardBack; await image.decode(); }
  return image;
}

async function publicThumbnails() {
  const release = base.pathname.match(/\/assets\/releases\/([^/]+)\/$/)?.[1];
  if (release) {
    const response = await fetch(new URL('release.json', base));
    if (!response.ok) throw Error('卡图清单未就绪');
    const manifest = await response.json();
    if (manifest.release !== release) throw Error('卡图清单版本不符');
    return Object.keys(manifest.files).filter(path => path.startsWith(thumbPath));
  }
  // 本地原页面使用随页面公开的牌表。封存页面使用本版清单。
  const book = JSON.parse(document.getElementById('cardData').textContent);
  return [...new Set(Object.entries(book).filter(([key,value]) => key !== 'emojis' && Array.isArray(value))
    .flatMap(([,rows]) => rows.map(thumbnail)).filter(Boolean))];
}

export function warmCards(progress) {
  if (progress) { listeners.add(progress); progress(done, total); }
  const publish = () => listeners.forEach(update => update(done, total));
  pool ??= publicThumbnails().then(async paths => {
    if (!paths.length) throw Error('卡图清单为空');
    done = 0; total = paths.length; publish();
    let next = 0;
    await Promise.all(Array.from({length:6}, async () => {
      while (next < paths.length) { await decode(paths[next++]); done++; publish(); }
    }));
  }).catch(error => { pool = undefined; throw error; });
  return progress ? pool.finally(() => listeners.delete(progress)) : pool;
}

export function openMatch({resources, paint, onReady, restored = false}) {
  const panel = document.getElementById('matchLoading'), battle = document.getElementById('battleScreen');
  if (!panel) return {ready:true, close() {}};
  const status = panel.querySelector('[role=status]'), meter = panel.querySelector('progress');
  const retry = panel.querySelector('button');
  let closed = false, ready = false;
  const progress = (count, length) => {
    if (closed || !length) return;
    meter.max = length; meter.value = count;
    status.textContent = count === length ? '正在绘制对局首屏…' : `正在加载卡图 ${count} / ${length}`;
  };
  function close() {
    closed = true;
    listeners.delete(progress);
    panel.hidden = true; retry.onclick = null;
    delete battle.dataset.matchLoading;
    battle.inert = !!globalThis.RJGameAccess && !globalThis.RJGameAccess.allows();
  }
  async function load(retrying) {
    retry.hidden = true; meter.removeAttribute('value');
    status.textContent = '正在准备对局…';
    try {
      do {
        const {avatars, cards} = resources();
        const before = JSON.stringify([avatars,cards]);
        const portraits = Promise.all(avatars.map(url => decode(url, retrying)));
        const tiles = Map3D.openingFrame(retrying);
        const faces = Promise.all([...cards,cardBack].map(url => decode(url)));
        const [loaded] = await Promise.all([portraits, tiles, faces, restored ? null : warmCards(progress)]);
        if (closed) return;
        if (loaded.includes(false)) throw Error('头像加载失败');
        await paint();
        if (closed) return;
        const latest = resources();
        if (before === JSON.stringify([latest.avatars,latest.cards])) break;
      } while (!closed);
    } catch (error) {
      if (closed) return;
      listeners.delete(progress);
      status.textContent = error.message;
      retry.hidden = false; retry.focus();
      return;
    }
    ready = true; close(); onReady();
  }
  panel.hidden = false; battle.dataset.matchLoading = 'true'; battle.inert = true;
  retry.onclick = () => void load(true);
  void load(false);
  return {get ready() { return ready; }, close};
}
