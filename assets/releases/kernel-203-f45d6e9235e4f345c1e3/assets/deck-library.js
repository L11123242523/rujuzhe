(function(root){
  'use strict';
  const access=root.RJGameAccess;
  if(!access)return;
  const labels={casual:'休闲',match:'匹配／联机'};
  const get=id=>document.getElementById(id);
  const accounts=new Map();
  let owner,cloud,rows,draft,conflict,busy=false,mode='casual',backTo='mainMenu',localDecks=[];

  function savedDrafts(id=owner){
    if(!accounts.has(id)){
      const raw=sessionStorage.getItem('rj-deck-drafts:'+id);
      accounts.set(id,new Map((raw?JSON.parse(raw):[]).map(value=>[value.id,value])));
    }
    return accounts.get(id);
  }
  function persist(value){
    const drafts=savedDrafts();
    if(value)drafts.set(value.id,value);
    sessionStorage.setItem('rj-deck-drafts:'+owner,JSON.stringify([...drafts.values()]));
  }
  function discard(id){savedDrafts().delete(id);persist();}
  function report(message){get(draft?'accountDeckEditStatus':'accountDeckListStatus').textContent=message;}
  const same=(a,b)=>!!a&&!!b&&a.name===b.name&&JSON.stringify(a.data)===JSON.stringify(b.data);
  const selectedModes=id=>Object.entries(rows.selections).filter(([,selection])=>selection.id===id);
  const cardName=id=>cloud.codec.records().find(card=>card.id===id)?.name||'未选队长';
  function el(tag,label){const node=document.createElement(tag);if(label)node.textContent=label;return node;}
  function button(label,action,id,disabled=false){
    const b=el('button',label);b.type='button';b.dataset.libraryAction=action;b.dataset.id=id;b.disabled=disabled;return b;
  }
  function list(){
    if(!rows)return;
    const host=get('accountDeckList'), drafts=savedDrafts();
    host.replaceChildren();
    const decks=[...rows.decks,...[...drafts.values()].filter(d=>!rows.decks.some(r=>r.id===d.id))];
    for(const entry of decks){
      const row=el('article'), header=el('div'), controls=el('div');
      const binding=selectedModes(entry.id);
      const status=binding.map(([m,s])=>labels[m]+'出战'+(s.deckRevision!==entry.revision?'（旧保存版）':'')).join('、');
      header.append(el('h3',entry.name||'未命名卡组'),el('p',cardName(entry.data.chars[0])+' · '+progress(entry.data)));
      const info=[status,drafts.has(entry.id)?'有未保存草稿':''].filter(Boolean).join(' · ');
      if(info)header.append(el('p',info));
      controls.append(button('编辑','edit',entry.id));
      if(rows.decks.includes(entry)){
        controls.append(button('复制','copy',entry.id),button('删除','delete',entry.id,binding.length>0));
        for(const [key,label] of Object.entries(labels)){
          const selection=rows.selections[key], current=selection.id===entry.id;
          if(!current||selection.deckRevision!==entry.revision)
            controls.append(button('设为'+label+'出战','select-'+key,entry.id));
          if(current)controls.append(button('取消'+label+'出战','clear-'+key,entry.id));
        }
      }else controls.append(button('删除草稿','delete',entry.id));
      controls.className='account-deck-controls';row.append(header,controls);host.append(row);
    }
    for(const [key,selection] of Object.entries(rows.selections))if(!selection.id&&selection.data)
      host.append(el('p',labels[key]+'当前使用原保存卡组 · '+cardName(selection.data.chars[0])));
    if(!decks.length)host.append(el('p','还没有卡组。新建或导入一套卡组后即可编辑。'));
  }
  function listLocal(){
    const modes=JSON.parse(localStorage.getItem('rujuzhe_decks_v2')||'null');
    const fallback=JSON.parse(localStorage.getItem('rujuzhe_deck_v1')||'null');
    const casual=modes?.pve||modes?.online||fallback,match=modes?.online||fallback;
    localDecks=[{name:'本机休闲卡组',config:casual?.p1},{name:'本机联机卡组',config:match?.p1},
      ...__deckLibAll().map(record=>({name:record.name,config:record}))].filter(entry=>entry.config);
    const select=get('accountDeckImport');
    select.replaceChildren(...localDecks.map((entry,index)=>{
      const option=el('option',entry.name);option.value=index;return option;
    }));
    select.hidden=get('accountDeckImportButton').hidden=localDecks.length===0;
  }
  const progress=data=>['chars','items','carries'].map((key,i)=>['角色','道具','携带'][i]+' '+data[key].filter(Boolean).length+'/'+data[key].length).join(' · ');
  function renderProgress(){
    if(!draft)return;
    const data=cloud.codec.encode(deckConfig.p1);
    get('accountDeckProgress').textContent=progress(data);
    const errors=validateDeck('p1');
    if(mode==='match'){
      const owned=cloud.owned();
      const missing=[...data.chars,...data.items,...data.carries].filter(id=>id&&!owned[id]);
      if(missing.length)errors.push('匹配／联机未持有：'+missing.map(cardName).join('、'));
    }
    get('accountDeckProgress').title=errors.join('\n');
    if(errors.length)get('accountDeckProgress').textContent+=' · '+errors.join('；');
  }
  function capture(cfg){
    if(!draft||!access.allows(owner))return;
    const data=cloud.codec.encode(cfg), name=get('accountDeckName').value;
    const next={...draft,name,data};
    if(same(next,draft))return;
    draft=next;persist(draft);renderProgress();
    if(!conflict)report('有未保存修改');
  }
  function showConflict(latest){
    conflict=latest;
    for(const key of ['keep','adopt'])document.querySelector('[data-library-action="'+key+'"]').hidden=!latest;
    const saveButton=document.querySelector('[data-library-action="save"]');
    const saveOnly=document.querySelector('[data-library-action="save-only"]');
    const selected=selectedModes(draft.id).length>0;
    saveButton.textContent=selected?'保存并更新出战':'保存卡组';
    saveButton.disabled=!!latest;
    saveOnly.hidden=!selected;
    saveOnly.disabled=!!latest;
    report(latest?(latest.revision?'云端已有更新，草稿仍在本机。请选择保留草稿或采用云端版本。':'云端已删除此卡组。保留草稿可另存为新卡组。'):'');
  }
  function edit(entry,create=false){
    draft={...entry};
    if(create)persist(draft);
    get('accountDeckEditor').hidden=false;
    get('deckBuilder').classList.add('account-library-mode');
    get('deckBackBtn').textContent='← 返回我的卡组';
    get('accountDeckName').value=draft.name;
    deckSetMode=mode==='match'?'online':'pve';
    deckConfig.p1=cloud.codec.decode(draft.data,allCards);
    showConflict(null);
    presentScreen('deckBuilder');renderDeckBuilder();
    const latest=rows.decks.find(row=>row.id===draft.id);
    if(draft.revision!== (latest?.revision||0))showConflict(latest||{revision:0});
    else report(create||savedDrafts().has(draft.id)?'有未保存草稿':'已保存');
  }
  function newDeck(name='新卡组',data=cloud.codec.encode(cloud.codec.decode(null,allCards))){
    edit({id:crypto.randomUUID(),name,revision:0,data},true);
  }
  function back(){
    capture(deckConfig.p1);
    draft=null;conflict=null;
    get('deckBuilder').classList.remove('account-library-mode');get('accountDeckEditor').hidden=true;
    presentScreen('deckLibraryScreen');list();
  }
  async function load(id){
    const result=await request('/deck-library');
    access.requireOnline(id);
    if(result.accountId!==id)throw Error('登录账号已切换，请重新打开卡组库');
    return result;
  }
  async function request(path,method,data){
    const accountId=access.state().accountId;
    try{return await RJAccount.client().request(path,method,data);}
    catch(error){
      if(access.allows(accountId)&&error.status===401)access.expire();
      if(access.state().accountId===accountId&&error.code==='ACCOUNT_NETWORK')access.suspend();
      throw error;
    }
  }
  async function refresh(){
    const result=await load(owner);rows=result;
    if(!draft){list();report('已读取云端卡组');return;}
    capture(deckConfig.p1);
    const latest=rows.decks.find(row=>row.id===draft.id);
    if(same(latest,{...draft,name:draft.name.trim()})){discard(draft.id);edit(latest);}
    else if(draft.revision!==(latest?.revision||0))showConflict(latest||{revision:0});
    else if(!savedDrafts().has(draft.id)&&latest)edit(latest);
    else if(conflict)showConflict(null);
  }
  async function perform(action,id){
    const current=access.requireOnline(owner);
    if(action==='leave'){presentScreen(backTo);return;}
    if(action==='new'){newDeck();return;}
    if(action==='refresh'){await refresh();return;}
    if(action==='import'){
      const entry=localDecks[Number(get('accountDeckImport').value)];
      if(!entry)throw Error('没有选定本机卡组');
      if(confirm('将「'+entry.name+'」导入为新草稿？原卡组将保留。'))
        newDeck(Array.from(entry.name).slice(0,48).join(''),RJDeckEditor.migrate(entry.config));
      return;
    }
    if(action==='edit'||action==='copy'){
      const entry=rows.decks.find(row=>row.id===id);
      if(action==='edit')edit(savedDrafts().get(id)||entry);
      else newDeck(Array.from(entry.name).slice(0,44).join('')+' 副本',entry.data);
      return;
    }
    if(action==='keep'||action==='adopt'){
      if(action==='adopt'&&!confirm('放弃本机当前草稿？'))return;
      const value=draft,latest=conflict;
      if(action==='keep'){
        if(latest.revision){edit({...value,revision:latest.revision},true);}
        else {newDeck(value.name,value.data);discard(value.id);}
      }else{discard(value.id);if(latest.revision)edit(latest);else back();}
      return;
    }
    if(action==='save'||action==='save-only'){
      if(conflict)return;
      capture(deckConfig.p1);
      if(!draft.name.trim())throw Error('请输入卡组名称');
      const entry=draft;
      const bound=selectedModes(entry.id);
      const payload={accountId:current,name:entry.name,data:entry.data,expectedRevision:entry.revision};
      if(action==='save'&&bound.length)payload.updateSelections=Object.fromEntries(bound.map(([key,row])=>[key,row.revision]));
      const {deck,selections}=await request('/deck-library/'+entry.id,'PUT',payload);
      access.requireOnline(current);
      if(selections)Object.assign(rows.selections,selections);
      rows.decks=[deck,...rows.decks.filter(row=>row.id!==deck.id)];discard(entry.id);edit(deck);
      if(selections)report('已保存并更新'+Object.keys(selections).map(key=>labels[key]).join('、')+'出战');
      return;
    }
    if(action==='delete'){
      const entry=rows.decks.find(row=>row.id===id);
      if(!confirm('删除这套卡组及其本机草稿？'))return;
      if(entry)await request('/deck-library/'+id,'DELETE',{accountId:current,expectedRevision:entry.revision});
      access.requireOnline(current);discard(id);if(entry)await refresh();else list();return;
    }
    const [method,target]=action.split('-');
    const entry=rows.decks.find(row=>row.id===id);
    await request('/deck-library/selection/'+target,'PUT',{
      accountId:current,id:method==='clear'?null:id,deckRevision:method==='clear'?null:entry.revision,expectedRevision:rows.selections[target].revision,
    });
    access.requireOnline(current);await refresh();
    report(method==='clear'?'已取消'+labels[target]+'出战':'已设为'+labels[target]+'出战');
  }
  async function run(action,id){
    if(busy)return;
    busy=true;
    get('accountDeckName').disabled=true;
    get('deckBackBtn').disabled=true;
    if(draft)renderDeckBuilder();
    try{await perform(action,id);}
    catch(e){
      if(e.status===409&&draft){try{await refresh();}catch(error){report(error.message);return;}if(conflict)return;}
      report(e.message);
    }finally{
      busy=false;get('accountDeckName').disabled=false;get('deckBackBtn').disabled=false;
      if(draft&&access.allows(owner))renderDeckBuilder();
    }
  }
  async function open(target){
    try{
      const current=access.requireOnline();
      if(typeof Online!=='undefined'&&RJOnlineAccess.blockEdit(Online))return;
      const instance=await RJCloudDecks.boot();
      access.requireOnline(current);
      owner=current;cloud=instance;mode=target;draft=null;rows=null;
      backTo=['casualScreen','matchmakingScreen','onlineLobby'].find(id=>get(id).classList.contains('active'))||'mainMenu';
      presentScreen('deckLibraryScreen');get('accountDeckList').replaceChildren();report('正在读取云端卡组…');
      await run('refresh');
      try{listLocal();}catch(e){report('本机卡组无法读取，原数据已保留。');}
    }catch(e){presentToast(e.message,'warn');}
  }
  async function battleDeck(target,id){
    await access.refresh();access.requireOnline(id);
    const data=await load(id), selected=data.selections[target];
    if(!selected?.data)throw Error('请先在「我的卡组」设为'+labels[target]+'出战');
    const {assertMatchedDeck}=await import('./rules-kernel/index.js');
    access.requireOnline(id);
    assertMatchedDeck([...selected.data.chars,...selected.data.items,...selected.data.carries]);
    const instance=await RJCloudDecks.boot();
    access.requireOnline(id);
    const current=data.decks.find(row=>row.id===selected.id);
    const name=(current?.name||'原保存卡组')+(current&&current.revision!==selected.deckRevision?'（较早的出战版本）':'');
    const leader=instance.codec.records().find(card=>card.id===selected.data.chars[0])?.name||'未选队长';
    const hasDraft=selected.id&&savedDrafts(id).has(selected.id);
    const message=hasDraft?'本机有未保存修改。确定使用已选版本，取消返回卡组库。':'现在出战？';
    if(!confirm(labels[target]+'出战：'+name+' · 队长 '+leader+'。'+message)){
      if(hasDraft)await open(target);
      throw Error('已取消出战');
    }
    return selected.data;
  }
  document.addEventListener('click',event=>{
    const target=event.target.closest('[data-library-action]');
    if(target)run(target.dataset.libraryAction,target.dataset.id);
  });
  get('accountDeckName').addEventListener('input',()=>capture(deckConfig.p1));
  access.subscribe(state=>{
    if(state.phase==='ready'&&owner&&state.accountId!==owner){
      draft=null;rows=null;conflict=null;owner=null;
      get('accountDeckList').replaceChildren();get('accountDeckName').value='';
      get('deckBuilder').classList.remove('account-library-mode');get('accountDeckEditor').hidden=true;
    }
  });
  root.RJDeckLibrary=Object.freeze({open,back,capture,renderProgress,battleDeck,editing:()=>!!draft,mode:()=>mode,busy:()=>busy});
})(globalThis);
