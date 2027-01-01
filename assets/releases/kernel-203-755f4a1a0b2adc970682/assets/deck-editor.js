/* v567：编辑只写草稿，云端写入仍由显式保存按钮负责。 */
(function(root,factory){'use strict';if(typeof module==='object'&&module.exports)module.exports=factory(require('./cloud-decks.js'));else root.RJDeckEditor=factory(root.RJCloudDecks);})(typeof globalThis!=='undefined'?globalThis:this,function(cloud){
  'use strict';
  var slots=[['chars',3,['characters'],'角色'],['items',8,['item_single','item_permanent'],'道具'],['carries',4,['attack_cards','skill_cards'],'携带']];
  function issue(message){throw Error(message);}
  function create(catalog,cards){
    var codec=cloud.createCodec(catalog),records=catalog.cards.filter(function(c){return c.collectible&&!c.public&&slots.some(function(s){return s[2].includes(c.category);});});
    function migrate(slim){var data={version:1};slots.forEach(function(s){var arr=slim&&slim[s[0]];if(!Array.isArray(arr)||arr.length>s[1])issue(s[3]+'旧卡组槽位无效');data[s[0]]=Array.from({length:s[1]},function(_,i){var name=arr[i];if(name==null)return null;var found=records.filter(function(c){return c.name===name&&s[2].includes(c.category);});if(found.length!==1)issue('旧卡名无法唯一对应：'+name+'（'+s[3]+'），原数据保留');return found[0].id;});});return codec.validate(data);}
    function add(data,id,kind,index){data=codec.validate(data);var card=records.find(function(c){return c.id===id;}),s=slots.find(function(v){return v[2].includes(card&&card.category);});if(!s)issue('卡片不可编入');if(kind&&kind!==s[0])issue('请放入对应类别槽位');kind=s[0];if(index==null)index=data[kind].indexOf(null);if(index<0||index>=s[1])issue(s[3]+'槽位已满，请先移除卡片');data[kind][index]=id;return codec.validate(data);}
    return {codec:codec,records:records,migrate:migrate,add:add,decode:function(data){return codec.decode(data,cards);}};
  }
  var store=null,model=null,bound=false,drag=null,suppressClick=false,migrationError='',selectedId=null,previewFocus=null;
  function ready(){return !!store&&typeof allCards!=='undefined'&&allCards.length>0;}
  function getModel(){if(!ready())issue('卡库尚未就绪');if(!model)model=create(store.getCatalog(),allCards);return model;}
  function init(value){store=value;bind();}
  function esc(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function state(){return cloud.state();}
  function locked(){return (!cloud.accountMode()&&!!migrationError)||cloud.blocked()||(typeof RJOnlineAccess!=='undefined'&&typeof Online!=='undefined'&&!!(Online.connected||Online.active||Online._entryPending||(Online.ws&&Online.ws.readyState<2)));}
  function owned(id){try{return store.getSnapshot().owned[id]||0;}catch(e){return null;}}
  function mode(){return globalThis.RJDeckLibrary?.editing()?RJDeckLibrary.mode():state().accountId?state().mode:(deckSetMode==='online'?'match':'casual');}
  function record(id){return getModel().records.find(function(c){return c.id===id;});}
  function unowned(c){return mode()==='match'&&!(owned(c.id)>0);}
  function node(id){return document.getElementById(id);}
  function slotFor(c){return slots.find(function(s){return s[2].includes(c.category);})[0];}
  function matchesTeam(data,card,source){
    return slotFor(card)!=='carries'||data.chars.some(function(id){return id&&record(id).name===source?.character_full;});
  }
  function sourceFor(c){return allCards.find(function(source){return source.name===c.name&&source._category===c.category;});}
  function cardHtml(c,kind,index){var source=getModel().decode((function(){var d={version:1,chars:Array(3).fill(null),items:Array(8).fill(null),carries:Array(4).fill(null)};var s=slots.find(function(v){return v[2].includes(c.category);});d[s[0]][0]=c.id;return d;})()),s=slots.find(function(v){return v[2].includes(c.category);}),card=source[s[0]][0],missing=unowned(c);
    var count=owned(c.id),thumb=card.image_url?.replace(/^assets\/images\//, 'assets/images/card-thumbs/').split('?')[0];
    var art=globalThis.RJCachedCardArt?.(thumb)??thumb;
    return '<button type="button" class="md-card '+(kind?'deck-slot filled ':'')+(missing?(kind?'online-unowned':'md-unowned'):'')+'" data-card-id="'+esc(c.id)+'"'+(kind?' data-kind="'+kind+'" data-index="'+index+'"':'')+' aria-label="'+esc(c.name)+'" aria-pressed="'+(c.id===selectedId)+'"'+(locked()?' disabled':'')+'>'+(card.image_url?'<img loading="lazy" decoding="async" draggable="false" src="'+esc(art)+'" alt="">':'')+'<span class="md-rarity">'+esc(c.rarity)+'</span>'+(!kind&&count!==null?'<span class="md-count" title="持有 '+count+' 张">'+count+'</span>':'')+(missing?'<span class="'+(kind?'online-lock':'md-lock')+'">🔒 未持有</span>':'')+'<span class="deck-slot-name">'+esc(c.name)+'</span></button>';
  }
  function renderPreview(data){
    if(!node('mdCardPreview'))return;
    var snapshot;
    try{snapshot=store.getSnapshot();}catch(e){snapshot=null;}
    var economy=store.getState?.(), canTrade=!!snapshot&&(economy?.mode!=='account'||economy.phase==='ready');
    node('mdDustBalance').textContent='星尘 '+(snapshot?.dust??'—');
    node('mdDisassembleAll').disabled=!canTrade||!Object.values(snapshot.owned).some(function(count){return count>1;});
    var card=selectedId&&record(selectedId), source=card&&sourceFor(card);
    node('mdCardDetails').hidden=!source;
    if(!source)return;
    var count=snapshot?(snapshot.owned[card.id]||0):null, price=store.getRules().dust[card.rarity];
    var slot=slots.find(function(s){return s[2].includes(card.category);}), current=data[slot[0]];
    node('mdCardTitle').textContent=card.name;
    var image=node('mdCardArt'); image.hidden=!source.image_url; image.alt=card.name;
    var art=globalThis.RJCachedCardArt?.(source.image_url)??source.image_url;
    if(art&&image.getAttribute('src')!==art)image.src=art;
    node('mdCardFacts').textContent=[card.rarity+' · '+slot[3],slot[0]==='carries'?source.character_full:null,
      source.attribute,source.cost===undefined||source.cost===''?null:'费用 '+source.cost,'持有 '+(count??'—')+' 张'].filter(Boolean).join('\n');
    node('mdCardEffect').textContent=[source.passive&&'被动 · '+source.passive,source.effect||source.text||source.desc,
      source.sp&&'SP · '+source.sp].filter(Boolean).join('\n\n');
    node('mdAddCard').disabled=locked()||current.includes(card.id)||!current.includes(null)||!matchesTeam(data,card,source);
    node('mdRemoveCard').disabled=locked()||!current.includes(card.id);
    node('mdCraftCard').textContent='合成 −'+price.craft+' 星尘';
    node('mdCraftCard').disabled=!canTrade||snapshot.dust<price.craft;
    node('mdDisassembleCard').textContent='分解 +'+price.disassemble+' 星尘';
    node('mdDisassembleCard').disabled=!canTrade||count<2;
  }
  function render(){
    if(!ready())return;var panel=document.getElementById('mdCollection');if(!panel)return;
    try{var m=getModel(),data=m.codec.encode(deckConfig.p1),count=0,missing=0;
      slots.forEach(function(s){var el=document.getElementById('p1'+({chars:'Chars',items:'Items',carries:'Carries'}[s[0]]));el.innerHTML=data[s[0]].map(function(id,i){if(id){count++;var c=record(id);if(unowned(c))missing++;return cardHtml(c,s[0],i);}return '<button type="button" class="deck-slot md-empty" data-kind="'+s[0]+'" data-index="'+i+'" aria-label="空'+s[3]+'槽位'+(i+1)+'"'+(locked()?' disabled':'')+'>＋</button>';}).join('');});
      document.getElementById('mdDeckSummary').textContent=migrationError||count+'/15 · '+(count===15?'槽位已满':'尚未编满')+(mode()==='match'?' · 未持有 '+missing+' 张':' · 全卡可选');
      if (!migrationError && data.chars.every(Boolean)) {
        var supply=m.records.filter(function(c){return slotFor(c)==='carries'&&matchesTeam(data,c,sourceFor(c));}).length;
        if(supply<4) document.getElementById('mdDeckSummary').textContent+=' · 本队仅有 '+supply+' 张不同携带卡，需调整角色凑齐 4 张';
      }
      var q=document.getElementById('mdSearch').value.trim().toLowerCase(),category=document.getElementById('mdCategory').value,rarity=document.getElementById('mdRarity').value,filter=document.getElementById('mdOwned').value;
      var attribute=node('mdAttribute').value, cost=node('mdCost');
      cost.disabled=category==='chars';
      if(cost.disabled)cost.value='';
      var list=m.records.filter(function(c){
        var source=sourceFor(c);
        if(!matchesTeam(data,c,source))return false;
        if(attribute&&source?.attribute!==attribute&&source?.rule_attr!==attribute)return false;
        if(cost.value){
          if(c.category==='characters'||source?.cost==null)return false;
          var price=String(source.cost);
          if(cost.value==='variable'?!/[+-]/.test(price):price.split(/[+-]/)[0]!==cost.value)return false;
        }
        var text=c.name+' '+(source&&[source.effect,source.passive,source.sp].filter(Boolean).join(' ')||'');
        return (!q||text.toLowerCase().includes(q))&&(!category||c.category===category||slotFor(c)===category)&&(!rarity||c.rarity===rarity)&&(!filter||((owned(c.id)>0)===(filter==='yes')));
      });
      var carryTab=['carries','attack_cards','skill_cards'].includes(category);
      var empty=carryTab&&!data.chars.some(Boolean)?'请先编入角色，再选择对应的携带卡':'没有符合条件的卡片';
      panel.innerHTML=list.map(function(c){return cardHtml(c);}).join('')||'<p class="md-help">'+empty+'</p>';
      document.getElementById('mdLibraryCount').textContent=list.length+' 张';
      renderPreview(data);
    }catch(e){document.getElementById('mdDeckSummary').textContent=e.message;}
  }
  function apply(data){deckConfig.p1=getModel().decode(data);saveDeckConfig();render();}
  function mutate(action){if(locked()){showToast('当前卡组只读，请重新读取或退出房间后编辑','warn');return;}try{apply(action(getModel().codec.encode(deckConfig.p1)));}catch(e){showToast(e.message,'warn');}}
  function selectCard(button,root){
    selectedId=button.dataset.cardId;
    root.querySelectorAll('.md-card').forEach(function(card){card.setAttribute('aria-pressed',String(card.dataset.cardId===selectedId));});
    renderPreview(getModel().codec.encode(deckConfig.p1));
    var preview=node('mdCardPreview');
    if(preview){previewFocus=button; preview.dataset.open=''; if(node('mdClosePreview').offsetWidth)node('mdClosePreview').focus({preventScroll:true});}
  }
  function migrate(slim){return getModel().migrate(slim);}
  function loadGuest(slim){try{var resolved={};['p1','p2'].forEach(function(p){if(slim[p])resolved[p]=getModel().decode(migrate(slim[p]));});Object.keys(resolved).forEach(function(p){deckConfig[p]=resolved[p];});migrationError='';return true;}catch(e){migrationError=e.message;showToast(e.message,'warn');return false;}}
  function finish(event,cancel){if(!drag||event.pointerId!==drag.id)return;var d=drag;drag=null;d.node.classList.remove('md-drag-source');if(d.ghost)d.ghost.remove();if(!d.active||cancel)return;suppressClick=true;var hit=document.elementFromPoint(event.clientX,event.clientY),target=hit&&hit.closest('[data-kind]'),library=hit&&hit.closest('#mdLibraryPanel');
    if(!d.kind&&!target)return;if(d.kind&&target&&target.dataset.kind===d.kind&&Number(target.dataset.index)===d.index)return;
    mutate(function(data){if(d.kind){if(!target||library){data[d.kind][d.index]=null;return data;}if(target.dataset.kind!==d.kind)issue('请放入对应类别槽位');var to=Number(target.dataset.index),other=data[d.kind][to];data[d.kind][to]=d.card;data[d.kind][d.index]=other;return getModel().codec.validate(data);}return getModel().add(data,d.card,target.dataset.kind,Number(target.dataset.index));});
  }
  function bind(){if(bound||typeof document==='undefined')return;var root=document.getElementById('deckBuilder');if(!root)return;bound=true;
    var filters=['mdSearch','mdCategory','mdRarity','mdOwned','mdAttribute','mdCost'];
    function applyFilters(){render();node('mdCollection').scrollTop=0;}
    filters.forEach(function(id){node(id).addEventListener(id==='mdSearch'?'input':'change',applyFilters);});
    node('mdResetFilters').addEventListener('click',function(){
      filters.forEach(function(id){node(id).value='';});
      applyFilters();
    });
    root.addEventListener('click',function(e){
      var button=e.target.closest('button'); if(!button||button.disabled)return;
      if(button.matches('.md-card,.md-empty')){
        if(suppressClick){suppressClick=false;e.preventDefault();return;}
        if(button.dataset.cardId)selectCard(button,root); else {node('mdCategory').value=button.dataset.kind;applyFilters();}
      }else if(button.id==='mdClosePreview'){
        delete node('mdCardPreview').dataset.open;
        if(previewFocus?.isConnected)previewFocus.focus({preventScroll:true});
      }else if(button.id==='mdAddCard'&&selectedId){
        mutate(function(data){return getModel().add(data,selectedId);});
      }else if(button.id==='mdRemoveCard'&&selectedId){
        mutate(function(data){var row=data[slotFor(record(selectedId))];var index=row.indexOf(selectedId);if(index>=0)row[index]=null;return data;});
      }else if(button.dataset.deckAsset){
        RJPackApp.openDeckAsset(button.dataset.deckAsset,selectedId).catch(function(e){showToast(e.message,'warn');});
      }
    });
    root.addEventListener('pointerdown',function(e){suppressClick=false;var node=e.target.closest('.md-card');if(!node||e.button!==0||locked())return;drag={id:e.pointerId,node:node,card:node.dataset.cardId,kind:node.dataset.kind,index:Number(node.dataset.index),x:e.clientX,y:e.clientY,active:false};node.setPointerCapture(e.pointerId);});
    root.addEventListener('pointermove',function(e){if(!drag||e.pointerId!==drag.id)return;if(!drag.active&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;e.preventDefault();if(!drag.active){drag.active=true;drag.node.classList.add('md-drag-source');drag.ghost=drag.node.cloneNode(true);drag.ghost.className='md-drag-ghost';drag.ghost.removeAttribute('id');document.body.appendChild(drag.ghost);}drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';if(e.clientY<50)root.scrollTop-=24;else if(e.clientY>innerHeight-50)root.scrollTop+=24;});
    root.addEventListener('pointerup',function(e){finish(e,false);});root.addEventListener('pointercancel',function(e){finish(e,true);});root.addEventListener('lostpointercapture',function(e){finish(e,true);});
  }
  return Object.freeze({create:create,init:init,ready:ready,render:render,migrate:migrate,loadGuest:loadGuest,migrationBlocked:function(){return !cloud.accountMode()&&!!migrationError;}});
});
