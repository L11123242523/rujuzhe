import {accept,chooseOne,drawUpTo,hasAttribute,hasTag,rhythm,resource,canUseProcessingSlot,sameAttribute,selectableHand,contestLocked} from './effects.js';
import {moveBy} from './board.js';

const council = {c000169:['近藤华音','c000174'],c000170:['小早川玲奈','c000175'],
  c000171:['柏木伊吕波','c000176'],c000021:['入间予','c000177']};
const team = (view,seat) => view.duel.sides.find(s=>s.seat===seat);
const inZone = (view,seat,zone) => view.zones[seat][zone].map(id=>view.cards.find(c=>c.id===id))
  .filter(c=>c && !c.use && !c.public && !contestLocked(view.duel,c.id));
const hand = (ctx,seat) => selectableHand(ctx.view(),seat).filter(c=>!c.public);
// 发令卡一离手就销毁，不能履行指定去向的送墓费用或回底义务。
export const canDeliver = c => !c.public && !orderCards[c.definitionId];
const option = c=>({id:c.id,definitionId:c.definitionId});
const pick = async(ctx,seat,key,cards) => {
  if (!cards.length) return;
  const id=await chooseOne(ctx,seat,key,cards.map(option));
  return cards.find(c=>c.id===id);
};
const transfer = (c,to,extra={}) => ({type:'move',seat:c.seat,cardId:c.id,from:c.zone,to,reason:'card-effect',cardEffect:true,...extra});
const mark = (seat,field,value) => ({type:'councilMark',seat,field,value});
const create = (seat,member,to='hand') => ({type:'issueOrder',seat,definitionId:council[member][1],to});
const still = ctx => ctx.view().duel.status==='playing';
const noHand = v=>v.duel.modifiers.some(m=>m.kind==='yuGrey');

export function councilAction(kind,view,seat,printed) {
  const side=team(view,seat),{phase,turn,round}=view.duel;
  if (kind==='kanon') {
    const eligible=v=>v.duel.phase==='main1' && team(v,seat).team[0]==='c000169' && team(v,seat).kanonRound!==v.duel.round
      && !noHand(v) && !!v.zones[seat].deck.length && inZone(v,seat,'deck').at(-1)?.id===v.zones[seat].deck.at(-1);
    if (!eligible(view)) return null;
    return {eligible,costs:[mark(seat,'kanonRound',round),transfer(inZone(view,seat,'deck').at(-1),'graveyard',
      {reason:'role-cost',cardEffect:false,cost:true})],async run(ctx){
      ctx.duelCommit([create(seat,'c000169')]);
      const field=ctx.view().cards.filter(c=>c.seat===seat && ['permanent','faceDown','inUse'].includes(c.zone) && !c.public);
      const card=await pick(ctx,seat,'华音·放回牌底',[...hand(ctx,seat).filter(canDeliver),...field]);
      if (card) ctx.duelCommit([{type:'councilBottom',seat,cardId:card.id}]);
      else ctx.duelCommit([resource(seat,'sync',-6),mark(seat,'neutralBan',turn+1)]);
    }};
  }
  if(kind!=='rena'||side.team[0]!=='c000170'||view.duel.seat!==seat||!['main1','main2'].includes(phase))return null;
  const valid=def=>hasAttribute(def,'混沌')&&!hasTag(def,'移动');
  if(!inZone(view,seat,'graveyard').length || !inZone(view,seat,'deck').some(c=>valid(printed(c.definitionId))))return null;
  return {async prepare(ctx){
    const [id]=await ctx.prepareChoice({key:'玲奈·移出墓地卡作为代价',options:inZone(ctx.view(),seat,'graveyard').map(option)});
    return {kind:'ready',selection:{payment:id}};
  },costs:({payment})=>[{type:'move',seat,cardId:payment,from:'graveyard',to:'removed',reason:'role-cost',cost:true}],
  async run(ctx){
    const send=await pick(ctx,seat,'玲奈·送墓非移动混沌卡',inZone(ctx.view(),seat,'deck').filter(c=>valid(ctx.printed(c.definitionId))));
    if(!send)return;
    const roleBatch=ctx.entryId+':rena';
    ctx.duelCommit([transfer(send,'graveyard',{roleBatch}),{...create(seat,'c000170','removed'),roleBatch}]);
    if(noHand(ctx.view())||!await accept(ctx,seat,'玲奈·回复3音韵并回收移出卡'))return;
    const card=await pick(ctx,seat,'玲奈·加入手卡',inZone(ctx.view(),seat,'removed'));
    if(card)ctx.duelCommit([rhythm(seat,3),transfer(card,'hand')]);
  }};
}

export const councilCosts = o=>{
  const {id,seat,turn}=o;
  switch(id){
    case 'rena-leave':return [mark(seat,'renaTurn',turn)];
    case 'kanon-after':return [mark(seat,'kanonChain',o.chain)];
    case 'mobilize':return [mark(seat,'mobilizeTurn',turn),resource(seat,'sync',1,true)];
    case 'iroha-fee':return [mark(seat,'irohaTurn',turn),{type:'move',seat,cardId:o.payment,from:'hand',to:'graveyard',reason:'role-cost',cost:true}];
    case 'iroha-sync':return [mark(seat,'irohaTurn',turn)];
  }
};
export async function councilTrigger(ctx,o){
  const {seat,id}=o;
  if(id==='rena-leave')return ctx.duelCommit([resource(seat,'sync',3)]);
  if(id==='kanon-after')return ctx.duelCommit([rhythm(seat,1)]);
  if(id==='iroha-sync')return drawUpTo(ctx,seat,1);
  if(id==='iroha-free'){
    const foe=await chooseOne(ctx,seat,'伊吕波 SP · 降低防御',ctx.view().duel.sides.filter(s=>s.seat!==seat).map(s=>s.seat));
    return ctx.duelCommit([{type:'modifierAdd',spec:{seat:foe,kind:'defense',value:-1,duration:{kind:'match'}}}]);
  }
  if(id==='mobilize'){
    const c=inZone(ctx.view(),seat,'graveyard').find(c=>c.id===o.origin.id&&c.graveEntries===o.graveEntry);
    if(c)ctx.duelCommit([transfer(c,'hand')]);
    return;
  }
  ctx.duelCommit([create(seat,'c000171','deck')]);
  if(!noHand(ctx.view()) && await accept(ctx,seat,'伊吕波①·失去3同步值抽一张')){
    ctx.duelCommit([resource(seat,'sync',-3)]);
    if(still(ctx))await drawUpTo(ctx,seat,1);
  }
}
export async function mobilize(ctx){
  const {seat,selection:{target}}=ctx;
  const steps=Number(await chooseOne(ctx,seat,'学生会长的动员·前进格数',['1','2','3']));
  await moveBy(ctx,target,steps);
  if(still(ctx))await drawUpTo(ctx,seat,1);
  if(still(ctx))ctx.duelCommit([resource(seat,'sync',2)]);
}
export const members = v=>v.duel.sides.flatMap(s=>s.team.filter(id=>council[id])
  .map(id=>({id:s.seat+'-'+id,seat:s.seat,member:id})));
export async function prepareMember(ctx){
  const {seat}=ctx,pool=members(ctx.view());
  if(!pool.length)return false;
  const [member]=await ctx.prepareChoice({key:'紧急呼叫·选择学生会成员',options:pool.map(m=>({id:m.id,definitionId:m.member,
    label:(m.seat===seat?'我方':'对方')+' · '+council[m.member][0]}))});
  return {kind:'ready',selection:{member}};
}
export async function callMember(ctx){
  const {seat}=ctx,chosen=members(ctx.view()).find(m=>m.id===ctx.selection.member);
  if(!chosen)return;
  ctx.duelCommit([create(chosen.seat,chosen.member),mark(seat,'orderJump',ctx.view().duel.turn)]);
}

async function rally(ctx){
  const {seat}=ctx, v=ctx.view(), sides=[seat,...v.duel.sides.filter(s=>s.seat!==seat).map(s=>s.seat)];
  const color=await chooseOne(ctx,seat,'华音发令·声明属性',['无序','理智','热忱','混沌','神圣']);
  ctx.duelCommit([{type:'orderReveal',seat,color}]);
  const got=new Map();
  for(const s of sides){
    if(noHand(ctx.view()))break;
    const c=await pick(ctx,s,'华音发令·检索'+color,inZone(ctx.view(),s,'deck').filter(c=>hasAttribute(ctx.printed(c.definitionId),color)));
    if(!c)continue;
    ctx.duelCommit([transfer(c,'hand',{search:true})]);
    got.set(s,c.id);
  }
  for(const s of sides){
    const c=await pick(ctx,s,got.has(s)?'华音发令·移出手卡':'华音发令·献祭手卡',hand(ctx,s));
    if(c)ctx.duelCommit([got.has(s)?transfer(c,'removed'):{type:'sacrifice',seat:s,cardId:c.id,orderSource:ctx.sourceId}]);
  }
  ctx.duelCommit(sides.map(s=>{
    if(!got.has(s))return mark(s,'sacrificeBonus',v.duel.actions[s]+1);
    const prev=team(ctx.view(),s).orderLock,round=v.duel.round;
    const ids=prev?.round===round?prev.ids:[];
    return mark(s,'orderLock',{round,ids:[...new Set([...ids,got.get(s)])]});
  }));
}
async function delegate(ctx){
  const {seat,selection:{target}}=ctx,turn=ctx.view().duel.turn;
  const c=await pick(ctx,target,'玲奈发令·移出一张墓地卡',inZone(ctx.view(),target,'graveyard'));
  let success=false;
  if(c){
    ctx.duelCommit([transfer(c,'removed')]);
    const before=ctx.view().zones[target].hand.length;
    await drawUpTo(ctx,target,1);
    success=ctx.view().zones[target].hand.length>before;
  }
  if(!success)ctx.duelCommit([resource(target,'sync',-3)]);
  if(!still(ctx))return;
  if(target===seat){
    if(noHand(ctx.view()))return;
    const removed=await pick(ctx,seat,'玲奈发令·回收移出卡',inZone(ctx.view(),seat,'removed'));
    if(removed)ctx.duelCommit([transfer(removed,'hand'),mark(seat,'nameLock',{id:removed.definitionId,turn})]);
  }else{
    const chaos=await pick(ctx,target,'玲奈发令·送墓混沌手卡',hand(ctx,target).filter(c=>hasAttribute(ctx.printed(c.definitionId),'混沌')));
    ctx.duelCommit([chaos?transfer(chaos,'graveyard'):resource(target,'sync',-3),mark(seat,'cannotTarget',{target,turn})]);
  }
}
async function arrange(ctx){
  // 标准对局只有一名其他玩家，结算时由其发令。
  const {seat}=ctx,{duel}=ctx.view(),other=duel.sides.find(s=>s.seat!==seat).seat;
  ctx.duelCommit([mark(other,'orderPrepare',true)]);
  const v=ctx.view(),pool=inZone(v,seat,'deck').filter(c=>ctx.printed(c.definitionId)?.category==='道具/永续'&&canUseProcessingSlot(v.cards,c));
  const card=await pick(ctx,seat,'伊吕波发令·直接放置永续卡',pool);
  if(card)ctx.duelCommit([transfer(card,'permanent',{reason:'order-place'})]);
  ctx.duelCommit([seat,other].map(s=>({type:'modifierAdd',
    spec:{seat:s,kind:'orderCap',value:2,duration:{kind:'round',count:2}}})));
}
async function opinions(ctx){
  const {seat}=ctx,opponent=ctx.view().duel.sides.find(s=>s.seat!==seat).seat;
  const pool=inZone(ctx.view(),seat,'deck').slice(0,3);
  if(pool.length<3)return;
  const cards=pool.map(c=>c.definitionId);
  ctx.duelCommit([{type:'orderReveal',seat,cards}]);
  // 两份不可撤回的密选共用同一快照。第一份答案只留在本环局部变量，收齐前不写公开事件。
  const options=pool.map((c,i)=>({id:String(i+1),definitionId:c.definitionId,label:'第 '+(i+1)+' 张'}));
  const [a,b]=(await ctx.requireChoice({seat,pairSeat:opponent,key:'各抒己见·秘密选一张',options})).map(id=>Number(id)-1);
  const card=pool[a];
  const branch=a===b?1:sameAttribute(ctx.printed(cards[a]),ctx.printed(cards[b]))?2:3;
  ctx.duelCommit([{type:'orderReveal',seat,cards,choices:[a+1,b+1],branch}]);
  if(branch===1)ctx.duelCommit([transfer(card,'hand'),rhythm(seat,1)]);
  else if(branch===2)ctx.duelCommit([{type:'orderTop',seat,cardId:card.id},resource(seat,'sync',2)]);
  else ctx.duelCommit([...pool.map(c=>transfer(c,'graveyard')),resource(seat,'sync',-4)]);
}
function order(id,name,cost,attribute,run,extra={},prepare){
  return {card:{id,name,cost,attribute,category:'专属发令卡',order:true,phases:['main1','main2'],ownOnly:true,...extra},
    effect:{run,...(prepare?{prepare}:{})}};
}
export const orderCards={
  c000174:order('c000174','大家都给我拿出干劲来！',1,'无序',rally),
  c000175:order('c000175','拜拜……托你了',2,'混沌',delegate,{},async ctx=>{
    const [target]=await ctx.prepareChoice({key:'玲奈发令·指定发令者',options:ctx.view().duel.sides.filter(s=>
      !targetLocked(ctx.view(),ctx.seat,s.seat)).map(s=>({id:s.seat}))});
    return {kind:'ready',selection:{target}};
  }),
  c000176:order('c000176','这样做就好了呢',2,'混沌',arrange),
  c000177:order('c000177','学生会的各抒己见',3,'无序',opinions,{available:(v,s)=>inZone(v,s,'deck').length>=3})
};
export function targetLocked(view,seat,target){
  const side=team(view,seat),{turn}=view.duel;
  return seat!==target && view.duel.sides.some(s=>s.seat===target) &&
    side.cannotTarget?.turn===turn && side.cannotTarget.target===target;
}
export function orderProhibition(view,source,def,seat){
  const side=team(view,seat),{turn,round}=view.duel;
  if(side.nameLock?.turn===turn&&side.nameLock.id===def.id)return true;
  if(!['hand','faceDown','deck'].includes(source.zone))return false;
  return side.orderLock?.round===round&&side.orderLock.ids.includes(source.id) || side.neutralBan>=turn&&hasAttribute(def,'无序')
    || def.order && side.orderUsed?.[def.id]===turn;
}
