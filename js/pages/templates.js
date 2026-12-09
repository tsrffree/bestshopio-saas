/* BestCheckout template library. All prototype changes are browser-local. */
(() => {
  'use strict';
  const base='#/templates', copy=x=>JSON.parse(JSON.stringify(x));
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const types=['Checkout','Upsell','Downsell','Thank you'];
  function label(t,n){
    if(n==null)return !t||t.kind==='page'?'Not published':'Not distributed';
    return 'v'+Number(n);
  }
  window.BCTVersionLabel=label;
  function confirmTemplate(host,t,commit,logs){
    if(!t?.draft)return;
    const flow=window.BCTTemplateFlow,dlg=document.createElement('dialog');
    dlg.className='bct-template-modal';
    dlg.setAttribute('aria-labelledby','bct-publish-title');
    const pending=flow.canDistribute(t,logs);
    const n=pending?pending.n:(flow.latest(t)?.n||0)+1;
    dlg.innerHTML=`<header class="modal-head"><h2 id="bct-publish-title">Publish version</h2><button type="button" class="modal-x" aria-label="Close">${PC.ico(PC.P.close,18)}</button></header><form id="bct-publish-template-form" class="modal-body bct-create"><p>This publishes the saved draft as <span class="i18n-skip">v${n}</span>.</p><p>Changes inside the merchant editor are not written back.</p><p>Only this version can be distributed. The live store version stays unchanged.</p></form><footer class="modal-foot"><button type="button" class="btn btn-default">Cancel</button><button form="bct-publish-template-form" class="btn btn-primary">Publish version</button></footer>`;
    host.append(dlg);
    const form=dlg.querySelector('form');
    dlg.onclose=()=>dlg.remove();dlg.querySelectorAll('button[type=button]').forEach(b=>b.onclick=()=>dlg.close());
    form.onsubmit=e=>{
      e.preventDefault();
      dlg.close();commit('');
    };
    dlg.showModal();dlg.querySelector('.btn-primary').focus();
  }
  function initialAsset({id,name,types}){
    const design=BCTSeed(name,types);
    return {id,name,types:design.types,versions:[{n:1,design,note:'静态模板首版'}],global:1,globalHistory:[1],pins:{}};
  }
  function seed(){
    const templates=BCTInitialTemplates.map(initialAsset);
    // A legacy initialization config can survive independently of the library.
    const baseline=BCTDefaultBaseline();
    const referenced=new Set([...baseline.active.rows,...baseline.draft.rows].map(r=>r.source));
    ['Tall Product Card','Small Product Card','VSL One','TSL One','TSL Two','Bold Warning','Classic'].forEach((name,i)=>{
      const id='layout-'+(i+3);
      if(referenced.has(id+':v1'))templates.push(initialAsset({id,name}));
    });
    return {templates,logs:[]};
  }
  function stableDesign(id,name,pageTypes){
    const design=copy(BCTSeed(name,pageTypes));
    let n=0;
    const stamp=block=>{
      if(!block||typeof block!=='object')return;
      block.id=id+'-b'+(++n);
      (block.blocks||[]).forEach(stamp);
    };
    (design.blocks||[]).forEach(stamp);
    return design;
  }
  function demoResetTemplate({id,name,types,draft,note}){
    const design=stableDesign(id,name,types);
    const template={id,name,types:design.types,versions:[{n:1,design,note:'模板首版',actor:'ops.amy',at:'2026-12-09T06:00:00.000Z'}],global:1,globalHistory:[1],pins:{}};
    if(draft){
      template.draft=copy(design);
      template.draftBase=1;
      return template;
    }
    template.versions.push({n:2,design:copy(design),note,actor:'ops.amy',at:'2026-12-09T06:10:00.000Z'});
    return template;
  }
  // The merchant editor does not write drafts back. Restore only these rows once per page load, so a refresh repeats the demo and in-page navigation still shows the result.
  function resetDemoTemplates(s){
    if(resetDemoTemplates.done)return false;
    resetDemoTemplates.done=true;
    const specs=[
      {id:'checkout-plus',name:'Checkout Plus',types:['Checkout'],draft:true},
      {id:'demo-multi',name:'演示 - 品牌结账模板',types:['Checkout'],draft:true},
      {id:'offer-plus',name:'Offer Plus',types:['Upsell','Downsell'],note:'替换加售商品卡'},
      {id:'thankyou-plus',name:'Thank You Plus',types:['Thank you'],note:'感谢页增加订单摘要'}
    ];
    let changed=false;
    s.templates||=[];
    for(const spec of specs){
      const fresh=demoResetTemplate(spec);
      const index=s.templates.findIndex(t=>t.id===spec.id);
      if(index<0){s.templates.unshift(fresh);changed=true;continue;}
      if(JSON.stringify(s.templates[index])!==JSON.stringify(fresh)){s.templates[index]=fresh;changed=true;}
    }
    return changed;
  }
  function shownNoteVersion(t,logs){
    const pending=window.BCTTemplateFlow?.canDistribute(t,logs);
    if(pending)return pending;
    if(t?.global==null||t.releaseWithdrawn?.[t.global])return null;
    return (t.versions||[]).find(v=>Number(v.n)===Number(t.global))||null;
  }
  const mockChangeNotes=['调整结账页顶部间距','替换加售商品卡','感谢页增加订单摘要'];
  function ensureChangeNotes(s){
    let filled=0,changed=false;
    for(const t of s.templates||[]){
      if(filled>=mockChangeNotes.length)break;
      const version=shownNoteVersion(t,s.logs);
      if(!version||String(version.note||'').trim())continue;
      version.note=mockChangeNotes[filled++];
      changed=true;
    }
    return changed;
  }
  const mockLogNotes=[
    ['checkout-plus','调整结账页顶部间距'],
    ['demo-pilot','替换加售商品卡'],
    ['demo-draft','感谢页增加订单摘要'],
    ['page-standard','新客优惠页补充支付说明'],
    ['page-returning-checkout','老客回流页缩短加售文案'],
    ['page-checkout-a','结账变体 A 收紧顶部间距, 移动端订单摘要改成两列']
  ];
  function ensureLogNotes(s){
    let changed=false;
    for(const [templateId,note] of mockLogNotes){
      const log=(s.logs||[]).find(item=>item.action==='publish'&&item.templateId===templateId&&!String(item.note||'').trim());
      if(!log)continue;
      log.note=note;
      changed=true;
    }
    return changed;
  }
  function demoLog(id,templateId,kind,name,n,at){
    return {id,templateId,kind,name,n,at,actor:'ops.amy',action:'publish',scope:'global',result:'success',rows:[]};
  }
  function ensureDemoLogs(s){
    const fixtures=[
      ['demo-log-thankyou-plus','thankyou-plus','template','Thank You Plus',1,'2026-12-09T08:40:00.000Z'],
      ['demo-log-offer-plus','offer-plus','template','Offer Plus',1,'2026-12-09T08:20:00.000Z'],
      ['demo-log-checkout-plus','checkout-plus','template','Checkout Plus',1,'2026-12-09T07:50:00.000Z'],
      ['demo-log-page-receipt','page-thankyou-receipt','page','Thank You - Receipt',1,'2026-12-09T07:30:00.000Z'],
      ['demo-log-page-bundle','page-upsell-bundle','page','Upsell - Bundle Offer',1,'2026-12-09T07:10:00.000Z'],
      ['demo-log-page-express','page-checkout-express','page','Checkout - Express',1,'2026-12-09T06:50:00.000Z'],
      ['demo-log-page-checkout-a','page-checkout-a','page','Checkout - Variant A',1,'2026-12-09T06:30:00.000Z'],
      ['demo-log-page-standard','page-standard','page','New Customer Offer',1,'2026-12-09T06:10:00.000Z'],
      ['demo-log-default-checkout','checkout','template','Default Checkout',1,'2026-12-09T06:00:00.000Z']
    ];
    s.logs||=[];
    const have=new Set(s.logs.map(log=>log.id));
    let changed=false;
    for(const spec of fixtures){
      if(have.has(spec[0]))continue;
      s.logs.push(demoLog(...spec));
      changed=true;
    }
    return changed;
  }
  const button=(act,text,primary=false)=>`<button type="button" class="btn ${primary?'btn-primary':'btn-default'}" data-a="${act}">${esc(text)}</button>`;
  const options=vals=>vals.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');
  const sourceVersion=t=>t.global!=null&&!t.releaseWithdrawn?.[t.global]?t.versions.find(v=>v.n===t.global):null;
  // Keep retired fixtures available to historical references, never as new sources.
  const eligibleTemplate=t=>!/^layout-[3-9]$|^demo-/.test(t.id);
  const currentVersion=t=>t.global!=null&&!t.releaseWithdrawn?.[t.global]?label(t,t.global):'';
  window.BCTLibrary=function(root,parts){
    const [page='library',id,number]=parts;
    const mode=new URLSearchParams(location.search).get('demo');
    const demo=mode==='release'||mode==='templates';
    const key='bestshopio.bct.library.v1'+(mode==='templates'?'.template-demo':demo?'.review-demo':'');
    const storage=demo?sessionStorage:localStorage;
    let original=storage.getItem(key);
    const state=original?JSON.parse(original):seed();
    const createdPages=BCTPageVersions.init(state)===true;
    if(mode==='release'&&!original)seedReleaseDemo(state);
    if(mode==='templates'&&!original)seedTemplateDemo(state);
    // Older release demos reused built-in IDs for their trial records. Keep those
    // records and references intact, with separate clean sources for new copies.
    if(mode==='release'&&original){
      for(const fixture of BCTInitialTemplates){
        const id='initial-'+fixture.id;
        if(state.templates.some(t=>t.id===fixture.id&&/^演示 - /.test(t.name))&&!state.templates.some(t=>t.id===id)){
          state.templates.push(initialAsset({...fixture,id}));
        }
      }
    }
    const pagesAdded=!demo&&BCTPageVersions.ensureDemoPages(state);
    const templatesReset=!demo&&resetDemoTemplates(state);
    const notesAdded=!demo&&ensureChangeNotes(state);
    const logsAdded=!demo&&ensureDemoLogs(state);
    const logNotesAdded=!demo&&ensureLogNotes(state);
    const assets=[...state.templates,...state.pages],t=assets.find(x=>x.id===id),isPage=t?.kind==='page';
    function save(){
      if(storage.getItem(key)!==original){alert('This template changed in another window. Reopen it and check again.'); location.reload();throw Error('Concurrent update');}
      const next=JSON.stringify(state);storage.setItem(key,next);original=next;
    }
    if(!demo&&(createdPages||pagesAdded||templatesReset||notesAdded||logsAdded||logNotesAdded)){
      try{save();}catch(err){}
    }
    if(window.__bctLibraryFocus)window.removeEventListener('focus',window.__bctLibraryFocus);
    window.__bctLibraryFocus=()=>{if(document.querySelector('dialog[open]'))return;if(storage.getItem(key)!==original)location.reload();};
    window.addEventListener('focus',window.__bctLibraryFocus);
    const go=(where='')=>{location.hash=base+(where?'/'+where:'');};
    root.innerHTML='<section class="bct-main"><main></main></section>';
    const main=root.querySelector('.bct-main main');
    function workspaceUrl(item){
      const url=new URL('template-workspace.html',location.href);
      url.searchParams.set('id',item.id);
      const surface={'Checkout':'checkout','Thank you':'thankyou','Upsell':'upsell','Downsell':'downsell'}[item.types?.[0]];
      if(surface)url.searchParams.set('page',surface);
      if(demo)url.searchParams.set('demo',mode);
      return url;
    }
    function launch(item){
      if(!original)save();
      const url=workspaceUrl(item);
      if(window.open(url,'_blank'))return true;
      location.assign(url);
      return false;
    }

    const releaseContext={state,assets,save,initialVersion:Number(number),recordId:page==='release'?t?.id:null,demo,library:asset=>go(asset?.kind==='page'?'defaults':'library'),refs:(x,n)=>x.kind==='page'?(x.global===n?BCTPageVersions.refs(state,x).map(BCTPageVersions.slot):[]):state.pages.filter(p=>!p.archived&&p.source===`${x.id}:v${n}`).map(p=>`${p.name} / ${BCTPageVersions.typeText(p.types)}`)};
    const selectable=t=>eligibleTemplate(t)&&!(mode==='release'&&/^演示 - /.test(t.name)&&['checkout','offer','thanks'].includes(t.id));
    if(page==='defaults')return BCTPageVersions.pages(main,state,save,go,selectable,launch);
    if(page==='history'){
      if(!isPage){go();return;}
      BCTPageVersions.detail(main,state,t,go);
      return;
    }
    if(['release','records','logs'].includes(page)||(page==='publish'&&t))return BCTRelease(main,releaseContext,page==='publish'?id:undefined);
    if(page==='edit'&&t){
      if(isPage){
        if(launch(t))go('defaults');
        return;
      }
      main.innerHTML=button('launch','Open template editor',true);
      main.querySelector('button').onclick=()=>launch(t);
      return;
    }
    main.innerHTML=`<section class="ops-page ops-page-stores"><header class="ops-page-head"><h1 class="ops-title page-title">Templates</h1><div class="ops-head-actions">${button('new','New template',true)}</div></header><div role="status" data-template-result></div><div data-list class="bct-template-list"></div></section>`;
    const F=BCTList.filter;
    const memory={};
    const flow=window.BCTTemplateFlow, candidate=x=>flow.canDistribute(x,state.logs);
    const draw=()=>{
      BCTList.mount(main.querySelector('[data-list]'),{memory,fields:[['name','Template name']],searchLabel:'Search template name',filters:[F('type','Page type',types.map(type=>[type,BCTPageVersions.typeText([type])]),'All page types')],columns:['Template name','Page types','Online version','Version to distribute','Draft','Actions'],
      rows:({search,match})=>state.templates.filter(x=>String(x.name).toLowerCase().includes(search)&&match('type',x.types)),
      row:x=>{
        const v=candidate(x);
        const referenced=state.pages.some(p=>!p.archived&&String(p.source||'').startsWith(x.id+':'));
        const remove=referenced?'<button type="button" class="btn btn-default" data-a="delete" disabled title="Referenced by a page">Delete</button>':button('delete','Delete');
        const publish=x.draft?'<button type="button" class="btn btn-default bct-draft-publish" data-a="publish">Publish version</button>':'';
        const draft=x.draft?`Has draft${publish}`:'<small>No draft</small>';
        const distribute=v?button('distribute','Distribute',true):'<button type="button" class="btn btn-primary" disabled title="No version to distribute">Distribute</button>';
        return `<tr data-template="${esc(x.id)}"><td><strong>${esc(x.name)}</strong></td><td>${BCTPageVersions.typeHtml(x.types)}</td><td>${esc(currentVersion(x))||'<small>Not distributed</small>'}</td><td>${v?esc(label(x,v.n)):'<small>No pending version</small>'}</td><td>${draft}</td><td><div class="bct-list-actions">${button('edit','Edit')}${button('copy','Copy')}${distribute}${remove}</div></td></tr>`;
      } });
      const pop=document.querySelector('.bct-flow-pop');
      if(pop){pop.hidden=true;pop.innerHTML='';delete pop.dataset.for;}
      window.BCTFlowTip?.(main.querySelector('[data-list]'));
    };
    const notify=text=>{main.querySelector('[data-template-result]').textContent=text;};
    function open(action,item,trigger){
      const dlg=document.createElement('dialog');
      dlg.className='bct-template-modal bct-template-modal--form';
      dlg.setAttribute('aria-labelledby','bct-template-modal-title');
      const title={new:'New template',edit:'Edit template',copy:'Copy template',publish:'Distribute template'}[action];
      dlg.innerHTML=`<header class="modal-head"><h2 id="bct-template-modal-title">${title}</h2><button type="button" class="modal-x" data-modal-close aria-label="Close">${PC.ico(PC.P.close,18)}</button></header><div data-modal-content></div>`;
      dlg.querySelector('[data-modal-close]').onclick=()=>dlg.close();
      dlg.onclose=()=>{dlg.remove();if(trigger?.isConnected)trigger.focus();else main.querySelector('[data-a="new"]')?.focus();if(!trigger&&['new','copy'].includes(page))go();};
      const content=dlg.querySelector('[data-modal-content]');
      main.append(dlg);
      dlg.showModal();
      const sources=state.templates.filter(selectable).map(x=>({x,v:sourceVersion(x)})).filter(x=>x.v);
      content.innerHTML=`<form id="bct-template-form" class="bct-create modal-body"><label>Template name<input name="title" required value="${esc(item?item.name+' copy':'')}"></label><label>Based on<select name="source" required></select></label><p role="status" data-form-status></p></form><footer class="modal-foot"><button type="button" class="btn btn-default" data-cancel>Cancel</button><button form="bct-template-form" class="btn btn-primary" type="submit" data-save-draft>${action==='new'?'Create':'Save draft'}</button></footer>`;
      const form=content.querySelector('form'),f=form.elements, feedback=content.querySelector('[data-form-status]');
      content.querySelector('[data-cancel]').onclick=()=>dlg.close();
      {
        f.source.innerHTML='<option value="">Select a template</option>'+sources.map(({x})=>`<option value="${esc(x.id)}" ${x===item?'selected':''}>${esc(x.name)}</option>`).join('');
        const describe=()=>{feedback.textContent=sources.length?'':'No live template is available.';};
        content.querySelector('[data-save-draft]').disabled=!sources.length;
        f.source.onchange=describe;describe();
      }
      form.onsubmit=e=>{
        e.preventDefault();
        if(!dlg.open)return;
        const name=f.title.value.trim(),source=sources.find(({x})=>x.id===f.source.value);
        if(!name){feedback.textContent='Enter a template name.';return;}
        if(!source)return;
        const design={...copy(source.v.design),name};
        delete design.industry;
        delete design.brief;
        const created={id:crypto.randomUUID(),name,types:design.types,versions:[],global:null,globalHistory:[],pins:{},draft:design,source:`${source.x.id}:v${source.v.n}`};
        state.templates.unshift(created);
        try{save();}catch(err){state.templates.shift();throw err;}
        dlg.close();memory.page=1;draw();notify('Template created.');
        if(action==='new')launch(created);
      };
      form.addEventListener('keydown',e=>{
        if(e.key==='Enter'&&e.target.matches('[name=title]')&&!e.isComposing){
          e.preventDefault();
          const saveDraft=content.querySelector('[data-save-draft]');
          if(!saveDraft.disabled)form.requestSubmit(saveDraft);
        }
      });
      f.title.focus();
    }
    draw();
    main.onclick=e=>{
      const trigger=e.target.closest('button[data-a]');
      if(!trigger||trigger.disabled)return;
      const item=state.templates.find(x=>x.id===trigger.closest('[data-template]')?.dataset.template);
      if(trigger.dataset.a==='edit'&&item)return launch(item);
      if(trigger.dataset.a==='publish'&&item){
        if(!item.draft)return;
        return confirmTemplate(main,item,note=>{
          const result=flow.publish(item,item.draft,note,state.logs);
          if(!result.ok)return;
          save();draw();notify(`${item.name} published as v${result.n} and is ready to distribute.`);
        },state.logs);
      }
      if(trigger.dataset.a==='distribute'&&item){
        const v=candidate(item);
        if(!v)return;
        const dlg=document.createElement('dialog');
        dlg.className='bct-template-modal';
        dlg.setAttribute('aria-labelledby','bct-template-modal-title');
        dlg.innerHTML=`<header class="modal-head"><h2 id="bct-template-modal-title">Distribute template</h2><button type="button" class="modal-x" data-modal-close aria-label="Close">${PC.ico(PC.P.close,18)}</button></header><div data-modal-content></div>`;
        dlg.querySelector('[data-modal-close]').onclick=()=>dlg.close();
        let published=false;
        dlg.onclose=()=>{dlg.remove();if(!published&&trigger.isConnected)trigger.focus();};
        main.append(dlg);
        dlg.showModal();
        BCTRelease(dlg.querySelector('[data-modal-content]'),{...releaseContext,templateModal:true,initialVersion:v.n,onClose:()=>dlg.close(),onPublished:()=>{published=true;dlg.close();draw();notify(`${item.name} distributed to all stores.`);}},item.id);
        return;
      }
      if(trigger.dataset.a==='delete'&&item){
        const referenced=()=>state.pages.some(p=>!p.archived&&String(p.source||'').startsWith(item.id+':'));
        if(referenced())return;
        const dlg=document.createElement('dialog');
        dlg.className='bct-template-modal bct-template-modal--compact';
        dlg.setAttribute('aria-labelledby','bct-template-modal-title');
        dlg.innerHTML=`<header class="modal-head modal-confirm-head"><span class="modal-confirm-icon" aria-hidden="true">${PC.ico(PC.P.info,18)}</span><h2 id="bct-template-modal-title">Delete template</h2><button type="button" class="modal-x" data-modal-close aria-label="Close">${PC.ico(PC.P.close,18)}</button></header><div data-modal-content><div class="modal-body modal-confirm-copy"><p>This template is not referenced. Delete it?</p></div><footer class="modal-foot"><button type="button" class="btn btn-default" data-cancel>Cancel</button><button type="button" class="btn btn-danger" data-confirm>Delete</button></footer></div>`;
        const close=()=>dlg.close();
        dlg.querySelector('[data-modal-close]').onclick=close;
        dlg.querySelector('[data-cancel]').onclick=close;
        dlg.onclose=()=>{dlg.remove();if(trigger.isConnected)trigger.focus();};
        dlg.querySelector('[data-confirm]').onclick=()=>{
          if(referenced())return close();
          const index=state.templates.indexOf(item);
          if(index<0)return close();
          const removed=state.templates.splice(index,1)[0];
          try{save();}catch(err){state.templates.splice(index,0,removed);throw err;}
          close();draw();
        };
        main.append(dlg);dlg.showModal();
        return;
      }
      if(trigger.dataset.a==='new'||item)open(trigger.dataset.a,item,trigger);
    };
    if(page==='new'||(page==='copy'&&t&&!isPage))open(page,t);
  };
  function seedTemplateDemo(s){
    const fixtures=[
      {id:'demo-multi',name:'演示 - 品牌结账模板',types:['Checkout'],global:1,pin:2,draft:true},
      {id:'demo-pilot',name:'演示 - 服装加售试点',types:['Upsell'],pin:1},
      {id:'demo-draft',name:'演示 - 感谢页草稿',types:['Thank you'],draft:true},
      {id:'demo-ready',name:'演示 - 待分发降售',types:['Downsell'],submitted:true}
    ];
    s.templates.unshift(...fixtures.map(({id,name,types,global,pin,draft,submitted},index)=>{
      const design=BCTSeed(name,types);
      const versions=Array.from({length:pin||global||(submitted?1:0)},(_,i)=>({n:i+1,design:copy(design),note:'模板评审演示版本'}));
      const shops=pin?['shop_lavender','shop_folast']:[], batch=`${id}-trial`;
      const logName={'演示 - 品牌结账模板':'Default Checkout','演示 - 服装加售试点':'Default Offer','演示 - 感谢页草稿':'Default Thank You','演示 - 待分发降售':'Default Offer'}[name]||name;
      if(pin)s.logs.push({id:batch,templateId:id,n:pin,name:logName,at:new Date(Date.UTC(2026,11,7,1,18+index*24)).toISOString(),actor:'ops.amy',action:'publish',scope:'global',result:'success',rows:[]});
      const owners=Object.fromEntries(shops.map(id=>[id,batch]));
      return {id,name,types,versions,global:global||null,globalHistory:global?[global]:[],pins:Object.fromEntries(shops.map(id=>[id,pin])),pinBatch:owners,bindingStamp:{...owners},...(draft?{draft:copy(design),draftBase:pin||global}:{})};
    }));
  }
  function seedReleaseDemo(s){
    const fixtures=[['部分失败',null,true],['待测试',null],['待验收',true],['可推广',true]];
    fixtures.forEach(([name,tested,mixed],i)=>{
      const base=s.templates[i%3],v=base.versions[0],n=2;
      const t={...copy(base),id:`demo-release-template-${i}`,name:`演示 - ${name}`};
      s.templates.push(t);
      const design={...copy(v.design),name:t.name};
      t.versions.push({n,design,note:'评审演示版本'});
      const ids=['shop_lavender','shop_folast'],id=`demo-release-${i}`;
      const logName=['Default Checkout','Default Offer','Default Thank You','Default Checkout'][i];
      const log={id,templateId:t.id,n,name:logName,at:new Date(Date.UTC(2026,11,8,1,i)).toISOString(),actor:'ops.amy',action:'publish',scope:'global',
        result:mixed?'partial':undefined,rows:ids.map((id,j)=>{
        const failed=Boolean(mixed&&!j),before=t.global??null;
        return {id,before,beforeBinding:{mode:'global',n:before},beforeStamp:null,after:failed?before:n,failed,detail:failed?'Dependency check failed':'Full rollout applied'};
      })};
      for(const row of log.rows)if(!row.failed){t.pins[row.id]=n;(t.pinBatch||={})[row.id]=id;(t.bindingStamp||={})[row.id]=id;}
      if(tested)log.test={pass:true,person:'评审演示',evidence:'模拟测试记录'};
      if(tested)log.signoff=Object.fromEntries((i===3?['产品','设计','运营']:['产品']).map(k=>[k,{pass:true,person:'评审演示'}]));
      s.logs.unshift(log);
    });
    [['page-standard','New Customer Offer'],['page-returning-checkout','Returning Customer Offer'],['page-checkout-a','Checkout - Variant A']].forEach(([pageId,name],i)=>{
      const page=s.pages.find(p=>p.id===pageId);
      s.logs.unshift({id:`demo-release-page-${i}`,templateId:page?.id||pageId,kind:'page',n:1,name,at:new Date(Date.UTC(2026,11,8,2,i)).toISOString(),actor:'ops.amy',action:'publish',scope:'global',result:'success',rows:[]});
    });
    const page=s.pages.find(p=>p.id==='page-standard');
    if(page?.versions[0])page.versions.push({n:2,design:copy(page.versions[0].design),note:'演示: 已提交, 待指定店铺试点'});
  }
})();
