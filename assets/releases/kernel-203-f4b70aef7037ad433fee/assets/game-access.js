(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else {
    var api=factory(),enabled=document.documentElement.classList.contains('rj-game-pending');
    if(!enabled)return;
    var store,dialog=false,required=false,lastOwner=null,opening,backgroundFailed=false;
    var panel=document.getElementById('gameAccess'), retry=panel.querySelector('button');
    var access=api.create({
      online:()=>navigator.onLine!==false,
      timeout:15000,
      verify:async owner=>{
        if(!store){
          store=await root.RJPackApp.getEconomy();
          store.subscribe(()=>{
            var phase=store.getState().phase;
            if(access.state().phase==='ready'&&phase==='expired')access.expire();
            if(phase==='guest'&&access.state().accountId)access.leave();
          });
        }
        if(owner && store.getState().phase==='ready') {
          var {account}=await root.RJAccount.client().me();
          if(account.id===owner)return owner;
        }
        return store.enterOnlineGame();
      },
      render:function render(state){
        var blocked=state.phase!=='ready';
        var waiting=blocked||lastOwner!==state.accountId;
        document.documentElement.classList.toggle('rj-game-pending',waiting&&!lastOwner);
        panel.hidden=!waiting;
        panel.querySelector('[role=status]').textContent={
          checking:'正在验证账号与网络…',login:'登录后进入游戏',offline:'连接中断，游戏已暂停'
        }[state.phase] || (backgroundFailed?'主菜单背景加载失败':'正在加载主菜单…');
        retry.hidden=state.phase==='ready'&&!backgroundFailed;
        retry.textContent=state.phase==='ready'?'重试加载':'重试连接';
        retry.onclick=()=>{if(backgroundFailed&&!blocked){backgroundFailed=false;render(access.state());}else access.refresh();};
        if(!state.accountId){lastOwner=null;backgroundFailed=false;}
        for(var screen of document.querySelectorAll('.screen'))screen.inert=waiting||!!screen.dataset.matchLoading;
        if(blocked)opening=null;
        if(!blocked&&waiting&&!opening&&!backgroundFailed){
          const owner=state.accountId, attempt={}; opening=attempt;
          Promise.resolve().then(()=>{
            root.__mmPickBg?.();
            return root.__mmBackgroundReady?.();
          }).then(()=>{
            if(opening!==attempt||!access.allows(owner))return;
            opening=null; lastOwner=owner;
            render(access.state()); root.presentScreen('mainMenu');
            root.RJLoadMatchAssets?.().then(assets=>assets.warmCards()).catch(error=>console.warn(error.message));
          },()=>{
            if(opening!==attempt)return;
            opening=null; backgroundFailed=true; render(access.state());
          });
        }
        if(!blocked&&required){required=false;root.RJCloud.close();}
        if(state.phase==='login'&&!dialog){
          dialog=true;required=true;
          Promise.resolve(root.RJCloud.open({required:true})).catch(error=>{
            panel.querySelector('[role=status]').textContent=error.message;
          }).finally(()=>{dialog=false;});
        }
      },
    });
    root.RJGameAccess=access;
    root.addEventListener('offline',()=>access.suspend());
    root.addEventListener('online',()=>access.refresh());
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)access.refresh();});
    root.setInterval(()=>{if(!document.hidden&&access.state().phase==='ready')access.refresh();},30000);
    access.refresh();
  }
})(globalThis,function(){
  'use strict';
  function create(options){
    var phase='checking',owner=null,generation=0,pending=null,listeners=new Set();
    var state=()=>({phase:phase,accountId:owner});
    function publish(next){
      phase=next;
      options.render?.(state());
      for(var listener of listeners)listener(state());
    }
    function suspend(){
      generation++;
      pending=null;
      publish('offline');
    }
    function refresh(){
      if(!options.online()){suspend();return Promise.resolve(state());}
      if(pending)return pending;
      var token=generation;
      if(phase!=='ready')publish('checking');
      var timer, check=Promise.resolve().then(()=>options.verify(owner));
      if(options.timeout)check=Promise.race([check,new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error('连接账号服务超时')),options.timeout);
      })]);
      var job=check.then(id=>{
        if(token!==generation)return state();
        if(!id)throw Error('账号校验响应无效');
        owner=id;
        publish('ready');
        return state();
      }).catch(error=>{
        if(token===generation)publish(error.status===401 || error.status===403?'login':'offline');
        return state();
      }).finally(()=>{clearTimeout(timer);if(pending===job)pending=null;});
      pending=job;
      return job;
    }
    function expire(){
      generation++;pending=null;publish('login');
    }
    function leave(){owner=null;expire();}
    const allows=id=>phase==='ready'&&options.online()&&(!id||id===owner);
    return Object.freeze({state,refresh,suspend,expire,leave,allows,requireOnline(id){
      if(!allows(id))throw Error('请联网并登录原账号后继续');
      return owner;
    },subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);}});
  }
  return Object.freeze({create});
});
