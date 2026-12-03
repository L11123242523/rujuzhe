const releasePattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;
const shaPattern = /^[a-f0-9]{64}$/;
const modes = ['pve', 'friendly', 'manual', 'matched'];
const entries = {
  pve: './pve-entry.mjs', friendly: './friendly-room.mjs',
  manual: './manual-room.mjs', matched: './matched-entry.mjs'
};
const fields = ['mode', 'protocol', 'release', 'rules', 'content'];
const localHost = host => ['localhost', '127.0.0.1', '[::1]'].includes(host);

export function validateRuntime(value, mode) {
  if (!modes.includes(mode) || !value || value.mode !== mode
    || ![value.release,value.protocol,value.rules].every(key=>typeof key==='string'&&releasePattern.test(key))
    || typeof value.content!=='string' || !shaPattern.test(value.content)) {
    throw Error('对局运行时绑定无效');
  }
  return Object.freeze(Object.fromEntries(fields.map(key => [key, value[key]])));
}

export function sameRuntime(left, right) {
  return !!left && !!right && fields.every(key => left[key] === right[key]);
}

export async function selectRuntime(mode, ongoing, options = {}) {
  if (ongoing) return validateRuntime(ongoing, mode);
  const configured = options.config ?? globalThis.RUJUZHE_BATTLE_RUNTIME;
  if (!configured) return null;
  const current = configured.modes?.[mode];
  if (!current) return null;
  if (configured.service && mode !== 'pve') {
    const remote = (await (options.account ?? globalThis.RJAccount.client()).request('/online/runtime')).modes?.[mode];
    if (!sameRuntime(current, remote)) throw Error('服务与页面的对局版本不同，请重新加载原版菜单');
  }
  return validateRuntime(current, mode);
}

export function runtimeUrl(binding, location = globalThis.location) {
  const runtime = validateRuntime(binding, binding.mode);
  if (runtime.release === 'local-isolation' && localHost(location.hostname)) return new URL(entries[runtime.mode], import.meta.url);
  return new URL('/assets/releases/' + runtime.release + '/assets/' + entries[runtime.mode].slice(2), location.origin);
}

export const loadRuntime = binding => import(runtimeUrl(binding));

export function relayEndpoint(value, location = globalThis.location) {
  const endpoint = new URL(value), loopback = localHost(location.hostname) && localHost(endpoint.hostname);
  if (endpoint.username || endpoint.password || endpoint.hash || endpoint.search
    || (loopback ? !['ws:', 'wss:'].includes(endpoint.protocol) : endpoint.protocol !== 'wss:')) {
    throw Error('对局中继地址无效');
  }
  return endpoint;
}

export async function contentDigest(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), n => n.toString(16).padStart(2, '0')).join('');
}
