/* 卡包页面与只读对局桥接：资产只交给P1，战斗状态及随机源只读。 */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory();else{root.RJPackApp=factory();if(root.document){var boot=function(){if(root.RJPackApp.isPageReady())root.RJPackApp.boot().catch(function(e){console.error('卡包初始化失败',e);});};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();}}})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 var moduleURL=typeof document!=='undefined'&&document.currentScript&&document.currentScript.src;
 async function dependencies(doc){
  for(var entry of [['RJAccount','account.js'],['RJEconomy','economy.js']]){
   if(typeof globalThis[entry[0]]==='object')continue;
   if(!moduleURL)throw Error('卡包模块依赖地址缺失，未启动经济操作');
   var url=new URL(entry[1],moduleURL);url.search=new URL(moduleURL).search;
   await new Promise(function(resolve,reject){var script=doc.createElement('script');script.src=url.href;script.onload=resolve;script.onerror=function(){reject(Error('卡包依赖加载失败：'+url.pathname));};doc.head.appendChild(script);});
   if(typeof globalThis[entry[0]]!=='object')throw Error('卡包依赖未就绪：'+entry[0]);
  }
 }
 // 活动界面独立加载，不能成为经济启动或纯引擎环境的前置条件。
 var eventsLoading=null;
 function loadEvents(doc){
  if(globalThis.RJEventsMail)return Promise.resolve(globalThis.RJEventsMail);if(eventsLoading)return eventsLoading;
  if(!moduleURL)return Promise.reject(Error('活动界面脚本地址缺失'));
  var url=new URL('events-mail.js',moduleURL);url.search=new URL(moduleURL).search;
  eventsLoading=new Promise(function(resolve,reject){var script=doc.createElement('script');script.src=url.href;script.onload=function(){resolve(globalThis.RJEventsMail);};script.onerror=function(){reject(Error('活动邮件界面加载失败，请重新打开'));};doc.head.appendChild(script);}).catch(function(e){eventsLoading=null;throw e;});return eventsLoading;
 }
 function createController(profile){var busy=false;return Object.freeze({
  async openPack(poolId,count){if(poolId===undefined)poolId='character';if(count===undefined)count=1;if(busy){var e=new Error('正在保存上一包');e.code='PACK_BUSY';throw e;}busy=true;try{var p=profile.getSnapshot(),saved=await profile.openPack(poolId,p.revision,count);return saved.result;}finally{busy=false;}},
  resume:function(){return profile.resumeReveal();},confirm:function(id){return profile.confirmReveal(id);},snapshot:function(){return profile.getSnapshot();}
 });}
 var shopLoading=null;
 function loadShop(doc){
  if(globalThis.RJShop)return Promise.resolve(globalThis.RJShop);if(shopLoading)return shopLoading;if(!moduleURL)return Promise.reject(Error('商店界面脚本地址缺失'));
  var url=new URL('shop.js',moduleURL);url.search=new URL(moduleURL).search;
  shopLoading=new Promise(function(resolve,reject){var script=doc.createElement('script');script.src=url.href;script.onload=function(){resolve(globalThis.RJShop);};script.onerror=function(){reject(Error('商店界面加载失败，请重新打开'));};doc.head.appendChild(script);}).catch(function(e){shopLoading=null;throw e;});return shopLoading;
 }
 function displayGoldReward(doc,value){
  var overlay=doc.getElementById('resultOverlay'),box=doc.getElementById('resultBox');if(!overlay||!box||!overlay.classList.contains('active')||!value||!value.result||!value.result.receipt)return;
  var node=doc.getElementById('accountGoldReward'),result=value.result;if(result.receipt.mode!=='online'||!Number.isSafeInteger(result.goldAwarded)||result.goldAwarded<=0){if(node)node.remove();return;}
  if(!node){node=doc.createElement('p');node.id='accountGoldReward';node.className='rb-desc';box.insertBefore(node,box.querySelector('.rb-btn'));}node.textContent='金币 +'+result.goldAwarded;node.dataset.matchId=result.receipt.matchId;
 }
 function createMatchBridge(options){
  var crypt=options.crypto,profile=Promise.resolve(options.profile),local=new WeakMap(),remote=new Map(),active=null;
  function onlineId(meta){if(!meta.roomId||meta.seed===undefined)throw Error('联机开局信息缺失，未发券');return crypt.subtle.digest('SHA-256',new TextEncoder().encode('rujuzhe-match-v1:'+meta.roomId+':'+meta.seed)).then(function(b){return 'online:'+Array.from(new Uint8Array(b),function(x){return x.toString(16).padStart(2,'0');}).join('');});}
  function schedule(ctx){var run=function(){return ctx.id.then(function(id){return profile.then(async function(store){await store.beginMatch(id,ctx.mode);if(ctx.outcome&&ctx.matchEnd)await ctx.matchEnd();return ctx.outcome?store.settleMatch(id,ctx.outcome):{begun:true,matchId:id};});});};var job=ctx.queue.then(run,run);ctx.queue=job.then(function(){},function(){});return job;}
  function complete(outcome){if(!active)return Promise.resolve({ignored:true});if(active.outcome&&active.outcome!==outcome)return Promise.reject(Error('同一局的领奖结果冲突'));active.outcome=outcome;return schedule(active);}
  return Object.freeze({
   observe:function(state,meta){if(!state||typeof state!=='object')return Promise.resolve({ignored:true});meta=meta||{};if(meta.friendly){active=null;return Promise.resolve({ignored:true,mode:'friendly',awardedTickets:0,goldAwarded:0});}var key=meta.matchId||(meta.online?meta.roomId+':'+meta.seed:null),ctx=(meta.online||meta.matchId)?remote.get(key):local.get(state),created=false;
    if(!ctx){ctx={id:meta.matchId?Promise.resolve(meta.matchId):meta.online?onlineId(meta):Promise.resolve('match:'+crypt.randomUUID()),mode:meta.sandbox?'sandbox':(meta.online||meta.matchId)?'online':'pve',queue:Promise.resolve(),outcome:null,matchEnd:meta.matchEnd};if(meta.online||meta.matchId)remote.set(key,ctx);else local.set(state,ctx);created=true;}active=ctx;
    if(meta.over&&(meta.winner==='p1'||meta.winner==='p2'))return complete(meta.winner==='p1'?'win':'loss');return created?schedule(ctx):ctx.queue;
   },finish:function(win){return complete(win?'win':'loss');},abandon:function(){if(active&&active.outcome)return active.queue;return complete('abandoned');},retry:function(){return active?schedule(active):Promise.resolve({ignored:true});}
  });
 }
 // 页面模块的环境契约：需要真实Document所属window及已安装的卡包容器；纯引擎运行时不启动页面I/O。
 function isPageReady(){return typeof document!=='undefined'&&!!document.defaultView&&document.defaultView.document===document&&!!document.getElementById('packScreen');}
 var instance=null,booting=null,foundation=null;
 function getFoundation(options){
  if(foundation)return foundation;options=options||{};
  foundation=(async function(){var load=async function(url){var r=await fetch(url);if(!r.ok)throw Error('收藏数据加载失败：'+url);return r.json();};var data=await Promise.all([load('data/collection-catalog.json'),load('data/pack-rules.json'),load('data/cards.json?v=40')]);if(!options.economy)await dependencies(options.document||document);var guest=options.profile||await RJProfile.createStore({catalog:data[0],rules:data[1]});return {data:data,profile:options.economy||RJEconomy.create({guest:guest,account:RJAccount.client()})};})().catch(function(e){foundation=null;throw e;});return foundation;
 }
 function getEconomy(options){return getFoundation(options).then(function(value){return value.profile;});}
 function boot(options){
  if(booting)return booting;options=options||{};var cleanup=null;
  booting=(async function(){
   var doc=options.document||document,host=doc.getElementById('packScreen'),collectionHost=doc.getElementById('collectionScreen');if(!host||!collectionHost)throw Error('卡包与收藏容器未就绪');
   var base=await getFoundation(options),data=base.data,profile=base.profile,starting=profile.initialize().catch(function(e){return {error:e};});
   if(!profile.getState||profile.getState().mode==='guest')await starting;
   var collection=RJCollection.create({profile:Object.assign({},profile,{collectionAction:function(){if(readOnly())return Promise.reject(Error('当前为只读收藏，请重试连接'));return profile.collectionAction.apply(profile,arguments);}}),cards:data[2]}),controller=createController(profile),rules=profile.getRules(),poolConfig={version:1,allowedCounts:rules.allowedCounts,pools:Object.fromEntries(['character','item'].map(function(id){return [id,rules.pools[id]];}))},poolsLoading=!!(profile.getState&&profile.getState().mode==='account'),selectedPool='character';
   function readOnly(){var state=profile.getState&&profile.getState();return !!(state&&state.mode==='account'&&(state.phase!=='ready'||poolsLoading||poolConfig.error));}
   function el(tag,cls,text){var n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
   function button(text,fn,cls){var n=el('button',cls,text);n.type='button';n.addEventListener('click',fn);return n;}
   var root=el('section','rjc-root'),header=el('header','rjc-header'),title=el('h2','','卡包'),balance=el('p','rjc-balance'),body=el('div','rjc-pack-body'),status=el('p','rjc-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
   header.append(title,balance,button('返回主菜单',function(){showScreen('mainMenu');}));root.append(header,status,body);var skeleton=doc.getElementById('packBootstrapSkeleton');if(skeleton)skeleton.remove();host.appendChild(root);
   var busy=false,animation=null,revealing=null,destroyed=false,unsubscribe=null,hadCollection=collectionHost.querySelector('.rjc-root');
   cleanup=function(){destroyed=true;stopAnimation();if(unsubscribe)unsubscribe();globalThis.removeEventListener('storage',storageChanged);deckCollectionUI?.destroy();if(collectionUI)collectionUI.destroy();else if(!hadCollection){var partial=collectionHost.querySelector('.rjc-root');if(partial)partial.remove();}root.remove();};
   var collectionUI=RJCollectionUI.mount({container:collectionHost,collection:collection,mode:'browse',
     onClose:function(){if(collectionHost.classList.contains('active'))showScreen('mainMenu');}});
   var deckCollectionUI;
   function openDeckAsset(action,id){
    var editor=doc.getElementById('deckBuilder'),dialogs=doc.getElementById('mdAssetDialogs');
    var isActive=function(){return !!editor?.classList.contains('active');};
    if(!dialogs||!isActive())return;
    if(readOnly())throw Error('当前为只读收藏，请重试连接');
    deckCollectionUI??=RJCollectionUI.mount({container:dialogs,collection:collection,mode:'manage',isActive:isActive,
      canEdit:function(){return !readOnly();},identity:function(){var identity=profile.getState?.();return (identity?.mode??'guest')+'|'+(identity?.accountId??'')+'|'+profile.getSnapshot().profileId;},
      onChanged:function(){if(isActive())globalThis.RJDeckEditor?.render();}});
    deckCollectionUI.edit(action,id);
   }
   function updateBalance(){var menu=doc.getElementById('packTicketCount'),p;try{p=profile.getSnapshot();}catch(e){balance.textContent='暂无法读取';if(menu)menu.textContent='暂无法读取';status.textContent='暂无法读取：'+e.message;if(collectionUI)collectionUI.element.hidden=true;return null;}balance.textContent='抽卡券：'+p.tickets+' · 星尘：'+p.dust;if(menu)menu.textContent='抽卡券 '+p.tickets+(p.pendingReveal?' · 有待展示结果':'');return p;}
   async function retry(){if(busy)return;busy=true;try{await profile.initialize(true);poolConfig=await profile.getPools();poolsLoading=false;}catch(e){report(e);}finally{busy=false;render();}}
   function recovery(container=body){if(profile.getState&&profile.getState().mode==='account')container.append(button('重试连接',retry),button('登出',async function(){try{await profile.logout();render();}catch(e){report(e);}}));}
   function report(e){console.error('收藏操作未完成',e);status.textContent=e.message;var menu=doc.getElementById('packTicketCount');if(menu)menu.textContent='收藏保存未完成，打开后可重试';}
   var bridge=createMatchBridge({profile:profile,crypto:globalThis.crypto});
   function rates(weights){var total=Object.values(weights).reduce(function(a,b){return a+b;},0);return Object.entries(weights).map(function(pair){return pair[0]+' '+(pair[1]/total*100).toFixed(0)+'%';}).join(' / ');}
   function stopAnimation(){revealing=null;if(animation){animation.cancel();animation=null;}}
   function cardArt(card){var url=card.source.image_url||card.source.avatar_url||'';return globalThis.RJCachedCardArt?.(url)??url;}
   function packImage(card,cls,label,loading){
    var img=el('img',cls);img.alt=label;img.width=663;img.height=974;img.decoding='async';
    if(loading)img.loading=loading;
    img.addEventListener('error',function(){img.parentElement?.setAttribute('data-image-error','true');});
    img.src=cardArt(card);return img;
   }
   function resultPreview(){
    var dialog=el('dialog','rjc-dialog rjc-pack-preview'),heading=el('h3'),picture=el('div','rjc-pack-preview-art');
    var close=button('关闭大图',function(){dialog.close();});
    heading.id='packPreviewTitle';dialog.setAttribute('aria-labelledby',heading.id);dialog.append(heading,picture,close);
    return {dialog:dialog,show:function(card){
     heading.textContent=card.name;picture.removeAttribute('data-image-error');
     picture.replaceChildren(packImage(card,'',card.name));dialog.showModal();
    }};
   }
   function showResults(result){
    stopAnimation();
    function syncRecovery(){
     const controls=body.querySelector('[data-pack-recovery]');
     const locked=readOnly();
     body.querySelector('[data-action=confirm-reveal]').disabled=locked;
     controls.hidden=!locked;
     if(!locked)controls.replaceChildren();
     else if(!controls.childElementCount)recovery(controls);
    }
    if(body.dataset.resultId===result.resultId&&body.querySelector('.rjc-pack-results')){
     syncRecovery();updateBalance();return;
    }
    body.dataset.resultId=result.resultId;body.replaceChildren();title.textContent='开包结果';
    var pool=rules.pools[result.packId],totals={UR:0,SR:0,R:0,N:0},duplicates=0;
    var grid=el('div','rjc-grid rjc-pack-results'),preview=resultPreview(),fragment=doc.createDocumentFragment();
    var progress=el('p','rjc-note'),flipped=new Set(),flippers=[],flipKey='rj-pack-flips';
    progress.setAttribute('role','status');
    try{
     const [id,...indices]=(doc.defaultView.sessionStorage.getItem(flipKey)??'').split('|');
     if(id===result.resultId)for(const index of indices.map(Number))if(Number.isInteger(index)&&index>=0&&index<result.cards.length)flipped.add(index);
    }catch(error){console.warn('无法读取翻卡进度',error.message);}
    var revealAll=button('一键展示',function(){for(const flip of flippers)flip();updateFlips(true);},'rjc-primary');
    result.cards.forEach(function(entry,index){
     var card=collection.getCard(entry.cardId),cell=el('article','rjc-card');
     var open=button('',function(){if(flipped.has(index))preview.show(card);else{flip();updateFlips(true);}},'rjc-picture');
     var plane=el('span','rjc-pack-flip'),back=el('span','rjc-pack-back');back.setAttribute('aria-hidden','true');
     var img=packImage(card,'rjc-result-image','',index<5?'eager':'lazy');
     open.setAttribute('aria-label','翻开第 '+(index+1)+' 张卡');plane.append(img,back);open.append(plane);
     var badge=el('span','rjc-rarity',entry.rarity);badge.dataset.rarity=entry.rarity;
     var name=el('h3','rjc-card-name','第 '+(index+1)+' 张'),meta=el('div','rjc-meta','未翻开');
     function flip(restored=false){
      if(flipped.has(index)&&!restored)return;
      flipped.add(index);if(restored)cell.dataset.restored='true';cell.dataset.revealed='true';
      cell.dataset.cardId=card.id;cell.dataset.rarity=entry.rarity;cell.dataset.copy=entry.duplicate?'duplicate':'new';
      img.alt=card.name;open.setAttribute('aria-label','放大 '+card.name);name.textContent=card.name;
      meta.replaceChildren(badge,el('span','rjc-count',entry.duplicate?'重复':'新收藏'));
     }
     flippers.push(flip);if(flipped.has(index))flip(true);
     cell.append(open,name,meta);fragment.appendChild(cell);
     totals[entry.rarity]++;duplicates+=Number(entry.duplicate);
    });
    grid.appendChild(fragment);
    var filters=el('div','rjc-actions rjc-pack-filters');filters.setAttribute('role','group');filters.setAttribute('aria-label','筛选开包结果');
    for(const [key,label,count] of [['all','全部',result.cards.length],['new','新收藏',result.cards.length-duplicates],['duplicate','重复',duplicates]]){
     var choice=button(label+' '+count,function(event){
      for(const tile of grid.children)tile.hidden=key!=='all'&&key!==tile.dataset.copy;
      for(const item of filters.children)item.setAttribute('aria-pressed',String(item===event.currentTarget));
      grid.scrollTop=0;
     });
     choice.dataset.packFilter=key;choice.setAttribute('aria-pressed',String(key==='all'));choice.disabled=!count;filters.append(choice);
    }
    var confirm=button('确认结果，返回卡包',async function(){
     if(busy||readOnly())return;
     busy=true;confirm.disabled=true;
     try{await controller.confirm(result.resultId);busy=false;render();}
     catch(error){busy=false;syncRecovery();report(error);}
    },'rjc-primary');
    confirm.dataset.action='confirm-reveal';confirm.disabled=readOnly();
    var summary=el('p','rjc-summary',result.cards.length/pool.cardsPerPack+' 包 · '+result.cards.length+' 张');
    var raritySummary=el('span','',' · '+Object.keys(totals).map(rarity=>rarity+' '+totals[rarity]).join(' / '));summary.append(raritySummary);
    function updateFlips(save){
     filters.hidden=raritySummary.hidden=flipped.size!==result.cards.length;
     revealAll.disabled=!filters.hidden;
     progress.textContent='已翻开 '+flipped.size+' / '+result.cards.length;
     if(save)try{doc.defaultView.sessionStorage.setItem(flipKey,[result.resultId,...flipped].join('|'));}
     catch(error){console.warn('无法保留翻卡进度',error.message);}
    }
    var flipControls=el('div','rjc-actions rjc-pack-controls');flipControls.append(progress,revealAll);
    body.append(summary,flipControls,filters,grid,confirm,preview.dialog);updateFlips(false);
    var reconnect=el('div','rjc-actions');reconnect.dataset.packRecovery='';body.append(reconnect);
    syncRecovery();updateBalance();
   }
   function animate(result){
    stopAnimation();
    var stage=el('div','rjc-pack-animation');
    if(!host.classList.contains('active')||!stage.animate||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){showResults(result);return;}
    revealing=result.resultId;delete body.dataset.resultId;title.textContent='正在开包';
    var card={source:{image_url:'assets/images/ui2/cardback_carry.webp?v=1'}};
    var skip=button('跳过动画',function(){showResults(result);},'rjc-primary');
    stage.append(packImage(card,'','卡背'),el('p','','正在拆包'));body.replaceChildren(stage,skip);
    animation=stage.animate([{opacity:.15,transform:'scale(.96)'},{opacity:1,transform:'scale(1)',offset:.45},{opacity:1}],
     {duration:1200,easing:'ease-out'});
    animation.onfinish=function(){if(revealing===result.resultId)showResults(result);};
   }
   async function openBatch(poolId,count){
    if(busy||readOnly())return;
    busy=true;body.setAttribute('aria-busy','true');status.textContent='正在保存整批卡包…';
    for(const control of body.querySelectorAll('[data-action=open-pack],[data-pool]'))control.disabled=true;
    var result,error;
    try{result=await controller.openPack(poolId,count);}catch(e){error=e;}
    busy=false;body.setAttribute('aria-busy','false');
    if(result){status.textContent='';updateBalance();animate(result);return;}
    render();if(error&&error.code!=='PACK_PENDING')report(error);
   }
   function render(){
    if(destroyed||busy)return;
    status.textContent='';var p=updateBalance(),pending=p&&controller.resume();
    if(pending){if(revealing!==pending.resultId||readOnly())showResults(pending);return;}
    stopAnimation();delete body.dataset.resultId;title.textContent='卡包补给';body.replaceChildren();if(!p){recovery();return;}
    if(readOnly())status.textContent=poolConfig.error?'本地规则仅供只读显示：'+poolConfig.error.message:'账号缓存只读，请重试连接或登出';
    var pool=poolConfig.pools[selectedPool],tabs=el('div','rjc-tabs rjc-pack-pools');
    tabs.setAttribute('role','group');tabs.setAttribute('aria-label','选择卡包');
    for(const [id,option] of Object.entries(poolConfig.pools)){
     var tab=button(option.name+'卡包',function(){
      if(busy||id===selectedPool)return;
      selectedPool=id;render();[...body.querySelectorAll('[data-pool]')].find(node=>node.dataset.pool===id)?.focus();
     });
     tab.append(el('small','',option.cardCount+' 张卡'));tab.dataset.pool=id;
     tab.setAttribute('aria-pressed',String(id===selectedPool));tabs.append(tab);
    }
    var hero=el('section','rjc-pack-hero'),copy=el('div','rjc-pack-copy');hero.dataset.pool=selectedPool;
    copy.append(el('h3','',pool.name+'卡包'),el('p','',selectedPool==='character'?'角色、攻击卡与技能卡':'单次道具与永续道具'),
     el('p','rjc-note','每包 '+pool.cardsPerPack+' 张 · '+pool.ticketCost+' 张抽卡券'));
    var pity=p.pity.standard.packsWithoutUR,meter=el('progress','rjc-pack-meter');
    meter.max=pool.pity.afterMisses;meter.value=pity;meter.setAttribute('aria-label','两个卡池共享的保底进度');
    copy.append(el('p','rjc-pity',pity>=meter.max?'下一包保底 '+pool.pity.rarity:'共享保底 · '+pity+' / '+meter.max),meter);
    var featured=collection.getCard(selectedPool==='character'?'c000001':'c000109');
    hero.append(copy,packImage(featured,'rjc-pack-feature',''));
    var opens=el('div','rjc-actions rjc-pack-opens');opens.setAttribute('role','group');opens.setAttribute('aria-label','开包数量');
    for(const count of poolConfig.allowedCounts){
     var cost=count*pool.ticketCost,open=button('开 '+count+' 包',function(){void openBatch(selectedPool,count);},'rjc-primary');
     open.append(el('small','',cost+' 券 · '+count*pool.cardsPerPack+' 张'));
     open.dataset.action='open-pack';open.dataset.count=count;open.disabled=readOnly()||p.tickets<cost;opens.append(open);
    }
    body.append(tabs,hero,opens);if(p.tickets<pool.ticketCost)body.append(el('p','rjc-note','抽卡券不足，可前往主菜单「活动」领取每日奖励。'));
    var probabilities=el('details','rjc-probabilities');
    probabilities.append(el('summary','','卡包概率与保底规则'),el('p','','普通槽（前'+pool.ordinarySlots+'张）：'+rates(pool.ordinaryWeights)),
     el('p','','保证槽（第'+pool.guaranteedSlot.position+'张）：'+rates(pool.guaranteedSlot.weights)),
     el('p','','连续 '+pool.pity.afterMisses+' 包无 '+pool.pity.rarity+' 后，下一包必有 '+pool.pity.rarity+'；任意位置抽到即归零。'),
     el('p','','同稀有度内均匀抽取；公共卡不入包。'));
    var rewards=el('details','rjc-probabilities'),retryReward=button('重试保存对局奖励',function(){bridge.retry().then(render,report);});
    retryReward.disabled=readOnly();
    rewards.append(el('summary','','抽卡券来源'),el('p','rjc-note','登录福利在主菜单「活动」领取。每日前 '+rules.economy.participationDailyCap+' 局正常完成各得 '+rules.economy.participationTickets+' 券，首胜额外得 '+rules.economy.firstWinTickets+' 券。每日按北京时间计算。'),
     el('p','rjc-note','沙盒和直接退出不发对局券。抽卡券用于收藏，休闲编组全卡可用。'),retryReward);
    body.append(probabilities,rewards);if(readOnly())recovery();
   }
   function rewardView(job){var state=typeof battleState==='undefined'?null:battleState;job.then(function(value){updateBalance();if(moduleURL&&(typeof battleState==='undefined'||battleState===state))displayGoldReward(doc,value);},report);}
   var api={open:async function(){if(doc.getElementById('battleScreen')&&doc.getElementById('battleScreen').classList.contains('active'))throw Error('战斗期间不能打开卡包');showScreen('packScreen');render();await starting;await poolsStarting;render();},observeBattle:function(state,meta){rewardView(bridge.observe(state,meta));},finishBattle:function(win){rewardView(bridge.finish(win));},abandonBattle:function(){rewardView(bridge.abandon());},profile:profile,controller:controller,bridge:bridge,render:render};
   api.openCollection=function(){collectionUI.show('warehouse');showScreen('collectionScreen');};
   api.openDeckAsset=openDeckAsset;
   unsubscribe=profile.subscribe(function(){if(!busy){updateBalance();if(host.classList.contains('active'))render();}});
   function storageChanged(event){if(event.key==='rujuzhe_account_active'){profile.syncSelection().catch(report);return;}if((event.key==='rujuzhe_profile'||event.key&&event.key.startsWith('rujuzhe_account_cache_'))&&!busy){try{updateBalance();if(host.classList.contains('active'))render();}catch(e){report(e);}}}globalThis.addEventListener('storage',storageChanged);
   render();instance=api;var poolsStarting=profile.getPools().then(function(value){if(!destroyed){poolConfig=value;poolsLoading=false;render();}});starting.then(function(value){if(!destroyed){render();if(value&&value.error)report(value.error);}});if(moduleURL&&doc.getElementById('eventsScreen'))loadEvents(doc).catch(function(e){var n=doc.getElementById('mailUnclaimedCount');if(n)n.textContent=e.message;console.error('活动邮件界面未加载',e);});return api;
  })().catch(function(e){if(cleanup)cleanup();booting=null;var n=typeof document!=='undefined'&&document.getElementById('packTicketCount');if(n)n.textContent='暂无法读取，点击重试';throw e;});return booting;
 }
 function ready(action){if(!isPageReady())return Promise.resolve({ignored:true});return boot().then(action).catch(function(e){console.error('卡包操作失败',e);var n=typeof document!=='undefined'&&document.getElementById('packTicketCount');if(n)n.textContent=e.message;});}
 function openCollection(){return ready(function(app){return app.openCollection();});}
 function openDeckAsset(action,id){return boot().then(function(app){return app.openDeckAsset(action,id);});}
 var supplyRequest=0;
 function openSupply(view,load,loadingText){
  if(!isPageReady()||document.getElementById('battleScreen')?.classList.contains('active'))return Promise.resolve({ignored:true});
  var host=document.getElementById(view),request=++supplyRequest;
  if(!host)return Promise.resolve({ignored:true});
  function isCurrent(){return request===supplyRequest&&host.classList.contains('active');}
  showScreen(view);
  document.querySelectorAll('#supplyHub [data-supply-view]').forEach(function(tab){
   if(tab.dataset.supplyView===view)tab.setAttribute('aria-current','page');else tab.removeAttribute('aria-current');
  });
  var id=view==='packScreen'?'packBootstrapSkeleton':'shopBootstrapSkeleton',status=document.getElementById(id);
  if(!host.querySelector('.rjc-root')&&!status){
   status=document.createElement('p');status.id=id;status.setAttribute('role','status');host.appendChild(status);
  }
  if(status)status.textContent=loadingText;
  return load().then(function(app){if(isCurrent())return app.open();}).catch(function(error){
   if(!isCurrent())return;
   if(status?.isConnected)status.textContent=error.message;
   else if(typeof presentToast==='function')presentToast(error.message,'warn');
   console.error('补给页面加载失败',error);
  });
 }
 function openPack(){return openSupply('packScreen',boot,'正在读取卡包…');}
 function openShop(){
  return openSupply('shopScreen',function(){return loadShop(document).then(function(shop){return shop.boot();});},'正在读取金币兑换…');
 }
 // 只读桥接按事件顺序消费；开局上下文在当前事件结束后即捕获，不等档案网络加载。
 var bridgeEvents=Promise.resolve();
 function bridgeEvent(action){if(!isPageReady())return Promise.resolve({ignored:true});var job=bridgeEvents.then(function(){return boot().then(action);});bridgeEvents=job.catch(function(e){console.error('对局领奖桥接未完成',e);});return bridgeEvents;}
 return Object.freeze({openCollection:openCollection,openDeckAsset:openDeckAsset,open:openPack,openShop:openShop,
 createController:createController,createMatchBridge:createMatchBridge,displayGoldReward:displayGoldReward,isPageReady:isPageReady,getEconomy:getEconomy,boot:boot,openEvents:function(kind){return loadEvents(document).then(function(app){return app.open(kind);});},enterBattle:function(getContext){var context=Promise.resolve().then(function(){var c=getContext();if(c.meta&&c.meta.online&&typeof Online!=='undefined'&&Online.mode==='friendly')c.meta=Object.assign({},c.meta,{friendly:true});if(typeof RJMatchmaking!=='undefined'){var match=RJMatchmaking.context();if(match)c.meta=Object.assign({},c.meta,match);}return c;});return bridgeEvent(function(app){return context.then(function(c){app.observeBattle(c.state,c.meta);});});},observeBattle:function(state,meta){return ready(function(app){app.observeBattle(state,meta);});},finishBattle:function(win){return bridgeEvent(function(app){app.finishBattle(win);});},abandonBattle:function(){return bridgeEvent(function(app){app.abandonBattle();});}});
});
