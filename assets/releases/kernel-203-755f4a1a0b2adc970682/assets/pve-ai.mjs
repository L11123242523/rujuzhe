// 策略只在 Worker 执行。主线程只转发 B 座数据并核对回传归属。
const optional = request => !request.purpose || request.purpose.endsWith('-response');
const cardId = instance => /(?:^|:)(c\d{6})$/.exec(instance ?? '')?.[1];
import {tiles} from './rules-kernel/board-data.js';

// 所有估值只使用本座公开投影，绝不推测牌序、未公开牌面或下一个随机结果。
const numberOf = option => Number((option.definitionId ?? cardId(option.instanceId ?? option.sourceId ?? option.id))?.slice(-3)) || 0;
const benefit = new Set(['集中:玩家','鼓舞:玩家','掌握:抽牌玩家','绿杖:抽牌玩家','共鸣:玩家','打起精神来:追加投掷玩家',
  'Twice:追加投掷玩家','这不是逃跑:追加投掷玩家','好孩子:玩家','交给我:玩家','休息时间:同边玩家','你呀你呀:玩家',
  '祛祟:驱散玩家','即兴演出:玩家','超频:玩家','20面骰:玩家']);
const estimatedHit = {31:3,32:2,33:1,36:3,37:2,38:2,39:2,41:5,45:2,46:2,47:2,50:2,51:2,52:2,94:3,110:2};
const healing = new Set([29,34,64,69,114,119,124]);
const counters = new Set([99,104,118,128,136,166]);
const engineCards = new Set([56,57,68,73,79,88,91,109,111,120,129,167]);
function best(options, score) {
  let candidate, value = -Infinity;
  for(const option of options) {
    const points=score(option);
    if(points>value){candidate=option;value=points}
  }
  return candidate;
}
function situation(view) {
  const {b:me,a:foe}=view.sides, hp=s=>(s?.sync??40)+(s?.shield??0);
  const energy=me.rhythm?.value??0, risk=hp(me)<=Math.max(10,6+(foe?.attack??0)), finish=hp(foe)<=9;
  const team=me.team??[], lead=team[0], clock=view.clock;
  const reserve=(me.hand??[]).some(c=>counters.has(numberOf(c)))?2:0;
  function value(n){
    if(healing.has(n))return risk?14:(me.sync??0)<(me.syncMax??40)-2?7:2;
    if(counters.has(n))return risk?10:7;
    if(estimatedHit[n])return 5+estimatedHit[n]+(finish?4:0);
    if(engineCards.has(n))return me.handCount<=3?10:7;
    if([59,67,96,168].includes(n))return 8;
    return 4;
  }
  function tileValue(id,seat='b'){
    const side=view.sides[seat],mods=clock.modifiers??[];
    if(mods.some(m=>m.kind==='tileClosed'&&m.value===id))return 0;
    let actual=id;
    for(const m of [...mods].reverse())if(m.kind==='tileSwap'&&m.value.includes(actual))actual=m.value.find(x=>x!==actual);
    const type=tiles[actual]?.type;
    return ({again:8,card:side?.handCount<4?6:4,gift:5,inspire:4,start:5,read:4,story:2,shrine:3,
      power:3,airport:side?.gold>=500?4:1,item:side?.gold>=500?4:1,game:side?.gold>=1000?3:1,bus:2,subway:2})[type]??1;
  }
  function routeScore(row) {
    if(!row||row.fixed||!row.original||row.notice)return 0;
    const {seat,start,end,original}=row;
    return (seat==='b'?1:-1)*(tileValue(end,seat)-tileValue(original.at(-1)??start,seat));
  }
  function actionScore(action){
    const n=numberOf(me.hand?.find(c=>c.id===action.instanceId)??action),kind=action.kind;
    if(kind==='kanon')return me.handCount>=1?10:1;
    if(kind==='rena')return 9;
    if(kind==='useCard'&&n>=172&&n<=177)return n===177&&me.sync<=4?-2:10;
    if(kind==='roll')return 60;
    if(kind==='advance')return 0;
    if(kind==='surrender')return -Infinity;
    if(kind==='draw')return me.handCount<4&&energy>=4+reserve?5:-3;
    if(kind==='sacrifice')return me.handCount>=4&&energy<7?4:-2;
    if(kind==='core')return 7;
    if(kind==='setCard')return (counters.has(n)||n===98)&&energy>=4?3:-1;
    if(kind!=='useCard')return ({lyrAwaken:30,lyrExchange:12,lyrInspect:22,lyrReturn:20,lyrEvent:20,
      graveTop:5,recoverPermanent:me.handCount<=2&&hp(me)>18?3:-2,rioForce:6,supplier:5,artisan:5})[kind]??-1;
    if(n===168)return 80;
    const fee=action.free?0:me.hand?.find(c=>c.id===action.instanceId)?.rhythmCost?.paid??1;
    const hit=estimatedHit[n]??0;
    if(hit>0&&hit>=hp(foe))return 45+hit-fee;
    if(healing.has(n)&&risk)return 35-fee;
    if(n===119&&me.sync===me.syncMax)return -3;
    if([98,101,118,128,136,166].includes(n)&&!action.free)return -2;
    if(n===130&&risk)return -4;
    let score=value(n)+(action.free?8:0)-fee*0.65;
    if(n===56||n===48)score+=me.handCount>2?6:2;
    if(n===55||n===121)score+=clock.phase==='main1'?4:-3;
    if(n===60&&me.sync<=(me.level>=7?3:1)&&foe.sync>(me.level>=7?3:1))return -2;
    if(lead==='c000004'&&n===57||lead==='c000018'&&n===167||lead==='c000019'&&n===53)score+=3;
    if(team.includes('c000015')&&[67,96,121].includes(n))score+=2;
    if(team.includes('c000016')&&n===120)score+=2;
    if(energy-fee<reserve&&!finish&&!action.free)score-=risk?12:5;
    return score;
  }
  function responseScore(option,request,context){
    const n=numberOf(option),enemy=context?.seat==='a';
    if(['system:lyrAwaken','system:lyrEvent','system:lyrInspect','system:lyrReturn'].includes(option.sourceId))return 14;
    if(option.sourceId==='system:graveTop')return 4;
    if(option.sourceId==='system:kanon')return me.handCount?7:0;
    if(option.sourceId==='system:rioForce')return enemy&&foe?.handCount>1?5:0;
    if([128,136].includes(n))return enemy?(n===128?12:10):0;
    const protectedSeat=option.response?.seat??context?.targetSeat??request.targetSeat;
    if(n===166||n===135)return protectedSeat==='b'?(n===166?16:9):0;
    if(n===119)return risk&&energy>=2?6:0;
    if([99,104,134].includes(n))return protectedSeat==='b'||!protectedSeat&&enemy?9:0;
    if(n===118)return enemy&&context.total>=4||!enemy&&context?.total<=2?8:0;
    if([101,121,98].includes(n)){
      const rows=context?.movementPreview?.rows;
      if(rows){
        const eligible=rows.filter(r=>n===121?r.id==='double':n===101?Number.isFinite(Number(r.id)):['forward','backward'].includes(r.id));
        return Math.max(0,...eligible.map(routeScore))-(n===121?1.5:0.5);
      }
      return 0;
    }
    if(n===125&&request.targetSeat==='b'&&risk)return 3;
    if([38,113].includes(n)&&enemy)return 5;
    if(option.free)return 3;
    return 0;
  }
  return {value,tileValue,routeScore,responseScore,actionScore,risk,finish,energy};
}

export function policy() {
  let phaseKey, played = new Set();
  return ({view, actions, request, context}) => {
    const side = view.sides.b, plan=situation(view);
    if (request) {
      const reply = {requestId: request.id};
      if (optional(request)) {
        const rank=o=>plan.responseScore(o,request,context);
        const top=best(request.options,rank);
        const chosen=top&&rank(top)>0?top:null;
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
      const key=request.key??'', find=id=>request.options.find(o=>o.id===id);
      const self=benefit.has(key)||/回复|回音韵|调律/.test(key);
      const target=find(self?'b':'a');
      const accept=find('yes'),decline=find('skip')??find('stay')??find('no');
      const economic=/^(机场:参与|GAME:参与|交通:上车)$/.test(key);
      const expend=/献祭:手牌|弃牌|end-discard|手牌送墓|必选送墓|送墓代价|选择送墓的牌|本段弃牌|送墓后抽牌/.test(key);
      const collect=/检索|回收|选择理智属性|加入手卡|墓地卡/.test(key);
      const score=o=>plan.value(numberOf(o));
      const ordered=expend||collect?[...request.options].sort((a,b)=>(expend?1:-1)*(score(a)-score(b))):request.options;
      let preferred;
      if(request.pairSeat)preferred=best(request.options,score);
      else if(key==='紧急呼叫·选择学生会成员')preferred=request.options.find(o=>o.id.startsWith('b-'));
      else if(key==='华音·放回牌底'||key==='华音发令·移出手卡'||key==='伊吕波①·送墓手卡作为代价')
        preferred=best(request.options.filter(o=>o.id!=='skip'),o=>numberOf(o)>=174?-100:-score(o));
      else if(key==='玲奈·加入手卡')preferred=request.options.find(o=>numberOf(o)===175);
      else if(key==='伊吕波①·失去3同步值抽一张')preferred=side.sync>6?accept:decline;
      else if(key==='学生会长的动员·前进格数')preferred=find('3');
      else if(key==='本源:归还牌顶')preferred=request.options.find(o=>side.removed.some(c=>!c.hidden&&c.id===o.id))??decline;
      else if(context?.walkPreview?.rows?.length){
        const rows=context.walkPreview.rows;
        preferred=best(request.options,o=>plan.routeScore(rows.find(r=>r.id===o.id)));
      }else if(/^(机场:目的格|霞:免费下车点|逃脱:目的格|执勤证明:目的格|交互冲动:目的格)$/.test(key)||key.startsWith('交通:剩余')){
        preferred=best(request.options,o=>o.tileId!=null||/^\d+$/.test(o.id)?plan.tileValue(o.tileId??Number(o.id)):o.anchorId!=null?1:0);
      }else if(key==='拦路者:地图格'){
        const pos=view.sides.a?.position;
        if(pos?.kind==='tile')preferred=find(String((pos.id+2)%tiles.length));
      }else if(key==='配电室:开关'){
        preferred=find('reopen')??best(request.options,o=>/^\d+$/.test(o.id)?plan.tileValue(Number(o.id),'a'):0);
      }else if(key==='升级:奖励')preferred=find(plan.risk?'defense':'attack')??find('attack');
      else if(key==='镇定药片:分支')preferred=find('recover');
      else if(key==='绿杖:分支')preferred=find('draw');
      else if(key==='水枪:加付'||/红杖:宣告音韵|面具:本段支付金币/.test(key))
        preferred=best(request.options,o=>Number.isInteger(+o.id)?-Math.abs(+o.id-(plan.finish?6:2)):-100);
      else if(key==='超频:玩家'&&view.sides.a.sync<=(side.level>=7?3:1))preferred=find('a');
      else if(economic)preferred=side.gold>=(key==='交通:上车'?400:1000)?accept:decline;
      else if(collect||expend)preferred=ordered.find(o=>o!==decline);
      else if(key==='临门一脚:回手判定伤害')preferred=accept;
      preferred??=target??(accept&&!decline?accept:undefined);
      const choices = request.min === 1 ? [(preferred ?? ordered.find(option => option !== decline) ?? ordered[0]).id]
        : ordered.slice(0, request.min).map(option => option.id);
      return {reply: {...reply, kind: 'choose', choices}};
    }
    if (view.clock.seat !== 'b' || !actions.length) return null;
    const key = `${view.clock.turn}:${view.clock.phase}:${view.clock.rollStage?.index ?? 1}:${view.clock.kickRoll??''}`;
    if (key !== phaseKey) { phaseKey = key; played = new Set(); }
    const fresh = actions.filter(action => !played.has(JSON.stringify(action)));
    const action=best(fresh,plan.actionScore)??actions.find(o=>o.kind==='advance');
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
