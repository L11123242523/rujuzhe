// 策略只在 Worker 执行。主线程只转发 B 座数据并核对回传归属。
const optional = request => !request.purpose || request.purpose.endsWith('-response');
const cardId = instance => /(?:^|:)(c\d{6})$/.exec(instance ?? '')?.[1];
const attacks = new Set(['c000031','c000033','c000035','c000038','c000044','c000048','c000052','c000053','c000061','c000066','c000067','c000079','c000087','c000094','c000120']);
const defense = new Set(['c000018','c000038','c000099','c000104','c000113','c000119','c000127','c000128']);

export function policy() {
  let phaseKey, played = new Set();
  return ({view, actions, request, context}) => {
    const side = view.sides.b;
    if (request) {
      const reply = {requestId: request.id};
      if (optional(request)) {
        const chosen = request.options.find(option => {
          if (['system:lyrAwaken', 'system:lyrEvent', 'system:lyrInspect', 'system:lyrReturn'].includes(option.sourceId)) return true;
          const id = option.definitionId ?? cardId(option.sourceId);
          return option.free || defense.has(id) || id === 'c000118' && context?.seat === 'a' && context.total >= 4;
        });
        return {reply: {...reply, ...(chosen ? {kind: 'select', candidateId: chosen.id} : {kind: 'pass'})}};
      }
      if (request.purpose === 'effect-target') return {reply: {...reply, kind: 'target', targetId: request.options[0].id}};
      if (request.purpose === 'dice-values') {
        let remaining = request.controlBudget ?? Number.MAX_SAFE_INTEGER;
        return {reply: {...reply, kind: 'dice-values', rollId: request.rollId, revision: request.revision,
          values: request.dice.map(die => {
            const goal = context?.seat === 'a' ? 1 : die.faces;
            const adjust = Math.min(remaining, Math.abs(goal - die.point));
            remaining -= adjust;
            return {dieId: die.dieId, value: die.point + Math.sign(goal - die.point) * adjust};
          })}};
      }
      const own = request.key?.match(/回复|回音韵|调律|好孩子|交给我|休息时间/);
      const target = request.options.find(option => option.id === (own ? 'b' : 'a'));
      const accept = request.options.find(option => option.id === 'yes');
      const decline = request.options.find(option => ['skip', 'stay', 'no'].includes(option.id));
      const economic = /^(机场:参与|GAME:参与|交通:上车)$/.test(request.key ?? '');
      const keep = new Set(['c000038', 'c000044', 'c000099', 'c000118', 'c000120']);
      const options = request.options.filter(option => !keep.has(option.definitionId));
      const ordered = /献祭|弃牌|end-discard/.test(request.key ?? '') ? [...options, ...request.options.filter(option => keep.has(option.definitionId))] : request.options;
      if (request.key === '本源:归还牌顶') {
        const mine = request.options.find(o => side.removed.some(c => !c.hidden && c.id === o.id));
        return {reply: {...reply, kind: 'choose', choices: [mine?.id ?? 'skip']}};
      }
      const preferred = (request.key==='临门一脚:回手判定伤害' ? accept : undefined) ?? target ?? (economic ? (side.gold >= 1000 ? accept : decline) : undefined)
        ?? (request.key === '升级:奖励' ? request.options.find(option => option.id === 'attack') : undefined)
        ?? (request.key?.startsWith('交通:剩余') ? request.options.find(option => option.id.startsWith('off:')) : undefined)
        ?? (request.key === '遥控骰子:点数' ? request.options[0] : undefined)
        ?? (accept && !decline ? accept : undefined);
      const choices = request.min === 1 ? [(preferred ?? ordered.find(option => option !== decline) ?? ordered[0]).id]
        : ordered.slice(0, request.min).map(option => option.id);
      return {reply: {...reply, kind: 'choose', choices}};
    }
    if (view.clock.seat !== 'b' || !actions.length) return null;
    const key = `${view.clock.turn}:${view.clock.phase}:${view.clock.rollStage?.index ?? 1}`;
    if (key !== phaseKey) { phaseKey = key; played = new Set(); }
    const fresh = actions.filter(action => !played.has(JSON.stringify(action)));
    const pick = kind => fresh.find(action => action.kind === kind);
    const use = fresh.filter(action => action.kind === 'useCard');
    const attack = use.find(action => attacks.has(cardId(action.instanceId)));
    let action = pick('lyrAwaken') ?? pick('lyrEvent') ?? pick('lyrInspect') ?? pick('lyrReturn')
      ?? pick('lyrExchange') ?? use.find(a=>cardId(a.instanceId)==='c000168') ?? pick('roll') ?? use.find(action => action.free) ?? attack ?? use[0] ?? pick('core');
    if (!action && side.handCount >= 4 && side.rhythm.value < 8) action = pick('sacrifice');
    if (!action && side.handCount < 4 && side.rhythm.value >= 4) action = pick('draw');
    action ??= pick('advance') ?? fresh[0];
    if (!action) return null;
    played.add(JSON.stringify(action));
    return {action};
  };
}

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  const decide = policy();
  globalThis.onmessage = ({data}) => globalThis.postMessage({token: data.token, ...decide(data)});
}

export function connectAI(port, lifecycle) {
  const worker = new Worker(new URL('./pve-ai.mjs', import.meta.url), {type: 'module', name: '本地 AI'});
  const submitted = new Set();
  let current = null, serial = 0, alive = true;
  const sameAction = (first, second) => first.kind === second.kind && first.rollStage === second.rollStage && first.instanceId === second.instanceId && !!first.free === !!second.free;
  function step() {
    if (!alive || current || !lifecycle.active()) return;
    const request = port.request(), actions = port.actions(), view = port.view();
    if (request && submitted.has(request.id)) return;
    if (!request && (view.clock.seat !== 'b' || !actions.length)) return;
    const token = `${lifecycle.id}:${++serial}`;
    current = {token, requestId: request?.id, viewTurn: view.clock.turn, phase: view.clock.phase, kick: view.clock.kickRoll, stage: view.clock.rollStage?.index};
    worker.postMessage({token, view, request, actions, context: port.context()});
  }
  worker.onmessage = async ({data}) => {
    if (!alive || !lifecycle.active() || !current || current.token !== data.token) return;
    const {requestId, viewTurn, phase} = current;
    const request = port.request(), {clock} = port.view();
    const currentTask = request?.id === requestId && clock.turn === viewTurn && clock.phase === phase && current.kick === clock.kickRoll && current.stage === clock.rollStage?.index;
    try {
      if (currentTask && data.reply && request?.id === data.reply.requestId) {
        // 选择入链时可以发布一个新的必选步骤。释放旧答复归属后让新请求独立进泵。
        submitted.add(requestId);
        const waiting = lifecycle.answer(data.reply);
        current = null;
        step();
        const reply = await waiting;
        if (reply.kind === 'rejected' && alive && port.request()?.id === requestId) lifecycle.error(Error('AI 答复被拒绝'));
        return;
      }
      if (currentTask && data.action && port.actions().some(action => sameAction(action, data.action))) lifecycle.dispatch(data.action);
    } catch (error) { if (alive) lifecycle.error(error); }
    finally { if (current?.token === data.token) { current = null; step(); } }
  };
  worker.onerror = event => { if (alive) lifecycle.error(Error(event.message || 'AI 工作线程加载失败')); };
  const unsubscribe = port.subscribe(step);
  return Object.freeze({step, invalidate() { current = null; }, dispose() { alive = false; current = null; unsubscribe(); worker.terminate(); }});
}
