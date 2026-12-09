/* Page versions are independent of template versions and default Flow topology. */
(() => {
  const cp=x=>JSON.parse(JSON.stringify(x)), e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const kinds={checkout:'Checkout',upsell:'Upsell',downsell:'Downsell',thankyou:'Thank you'};
  const typeNames={'Checkout':'Checkout page','Upsell':'Upsell page','Downsell':'Downsell page','Thank you':'Thank you page'};
  const typeName=type=>typeNames[type]||type;
  const typeText=types=>(types||[]).map(typeName).join(' / ');
  const typeHtml=types=>(types||[]).map(type=>`<span>${e(typeName(type))}</span>`).join(' / ');
  const flowNames={'new-customer-offer':'New customer offer','returning-customer-cross-sell':'Returning customer cross-sell','checkout-ab-test':'Checkout A/B test'};
  const slot=b=>flowNames[b.flow]+' / '+(b.flow==='checkout-ab-test'&&b.slot!=='ty'?'Checkout '+(b.slot==='co'?'A':'B')+' (50%)':({co:'Checkout',up:'Upsell',down:'Downsell',ty:'Thank you'}[b.slot]||b.slot));
  const ver=n=>n?'v'+n:'Not published';
  const label=(p,n)=>window.BCTVersionLabel(p,n);
  const demoPageSpecs=[
    ['page-checkout-express','Checkout - Express','Checkout','checkout:v1',{draft:true}],
    ['page-upsell-bundle','Upsell - Bundle Offer','Upsell','offer:v1',{draft:true,pending:true}],
    ['page-thankyou-receipt','Thank You - Receipt','Thank you','thanks:v1',{pending:true}]
  ];
  function demoPage(id,name,type,source,{draft,pending}){
    const design=cp(BCTSeed(name,[type]));
    let blockNumber=0;
    const stamp=block=>{
      block.id=`${id}-b${++blockNumber}`;
      (block.blocks||[]).forEach(stamp);
    };
    design.blocks.forEach(stamp);
    const page={id,kind:'page',source,name,types:[type],pins:{},global:1,globalHistory:[1],versions:[{n:1,design,note:'已有初始化页面'}],draft:null};
    if(pending)page.versions.push({n:2,design:{...cp(design),style:{...design.style,accent:'#304a69'}},note:'待分发版本',actor:'ops.amy',at:'2026-12-09T06:00:00.000Z'});
    if(draft){
      page.draft={...cp(design),style:{...design.style,accent:'#853f30'}};
      page.draftBase=pending?2:1;
    }
    return page;
  }
  // Reset only the existing Mock fixtures once per full load, never on navigation or redraw.
  function ensureDemoPages(s){
    if(ensureDemoPages.done||!Array.isArray(s.pages))return false;
    ensureDemoPages.done=true;
    const ids=new Set(demoPageSpecs.map(spec=>spec[0]));
    const logs=(s.logs||[]).filter(l=>!ids.has(l.templateId));
    let changed=logs.length!==(s.logs||[]).length;
    if(changed)s.logs=logs;
    const missing=[];
    for(const spec of demoPageSpecs){
      const fresh=demoPage(...spec),index=s.pages.findIndex(p=>p.id===fresh.id);
      if(index<0){missing.push(fresh);continue;}
      if(JSON.stringify(s.pages[index])!==JSON.stringify(fresh)){s.pages[index]=fresh;changed=true;}
    }
    if(missing.length)s.pages.unshift(...missing);
    return changed||missing.length>0;
  }
  function init(s){
    if(s.pages)return false;
    const old=BCTDefaultBaseline();s.pages=[];s.bindings=cp(old.active.bindings);
    for(const row of [...old.active.rows,...old.draft.rows.filter(r=>!old.active.rows.some(a=>a.id===r.id))]){
      const [id,n]=row.source.split(':v'),t=s.templates.find(t=>t.id===id),type=kinds[row.type];
      const design=cp(t?.versions.find(v=>v.n===Number(n))?.design||BCTSeed('',[type]));
      Object.assign(design,{name:row.name,types:[type],blocks:design.blocks.filter(b=>!b.page||b.page===type)});
      const live=old.active.rows.some(a=>a.id===row.id),draft=old.draft.rows.find(r=>r.id===row.id);
      s.pages.push({id:'page-'+row.id,kind:'page',source:row.source,name:row.name,types:[type],pins:{},global:live?1:null,globalHistory:live?[1]:[],versions:live?[{n:1,design,note:'已有初始化页面'}]:[],draft:!live||draft&&draft.name!==row.name?{...cp(design),name:draft?.name||row.name}:null});
    }
    s.bindings.forEach(b=>b.page='page-'+b.page);
    return true;
  }
  function refs(s,p){return s.bindings.filter(b=>b.page===p.id);}
  function pendingVersion(p,logs=[]){
    const latest=window.BCTTemplateFlow.latest(p);
    if(!latest||p.archived)return null;
    const n=latest.n, used=[p.global,...(p.globalHistory||[]),...Object.values(p.pins||{}),p.release?.n];
    if(p.releaseWithdrawn?.[n]||used.some(x=>x!=null&&Number(x)===Number(n)))return null;
    return logs.some(l=>l.templateId===p.id&&Number(l.n)===Number(n)&&['publish','retry'].includes(l.action)&&l.rows?.some(r=>!r.failed&&!r.skipped))?null:latest;
  }
  function nextVersion(p){
    return Number(window.BCTTemplateFlow.latest(p)?.n||0)+1;
  }
  function flowCell(bindings,id){
    if(!bindings.length)return '<small>No references</small>';
    const texts=bindings.map(slot);
    return `<div class="bct-flow-cell" data-tip-id="${e(id)}"><span class="bct-flow-line i18n-skip">${e(texts.join('; '))}</span><ul class="bct-flow-source" hidden>${texts.map(text=>`<li>${e(text)}</li>`).join('')}</ul></div>`;
  }
  function flowPreview(bindings,id){
    if(!bindings.length)return '';
    const texts=bindings.map(slot);
    return `<div class="bct-flow-cell" data-tip-id="${e(id)}" ${texts.length>1?'data-always-tip="1"':''}><span class="bct-flow-line i18n-skip">${e(texts[0])}</span><ul class="bct-flow-source" hidden>${texts.map(text=>`<li>${e(text)}</li>`).join('')}</ul></div>`;
  }
  function bindFlowTips(scope){
    if(!scope||scope.dataset.flowTip)return;
    scope.dataset.flowTip='1';
    let pop=document.querySelector('.bct-flow-pop');
    if(!pop){
      pop=document.createElement('div');
      pop.className='bct-flow-pop';
      pop.hidden=true;
      document.body.appendChild(pop);
    }
    const hide=()=>{pop.hidden=true;pop.innerHTML='';delete pop.dataset.for;};
    scope.addEventListener('mouseover',ev=>{
      const cell=ev.target.closest?.('.bct-flow-cell');
      if(!cell||!scope.contains(cell))return;
      const line=cell.querySelector('.bct-flow-line');
      const id=cell.dataset.tipId||'';
      const force=cell.dataset.alwaysTip==='1';
      if(!line||(!force&&line.scrollWidth<=line.clientWidth+1)){hide();return;}
      if(pop.dataset.for===id&&!pop.hidden)return;
      const items=[...cell.querySelectorAll('.bct-flow-source li')].map(li=>li.textContent);
      pop.innerHTML=`<ul>${items.map(text=>`<li class="i18n-skip">${e(text)}</li>`).join('')}</ul>`;
      pop.hidden=false;
      pop.dataset.for=id;
      const rect=cell.getBoundingClientRect(),width=Math.min(360,window.innerWidth-16);
      pop.style.width=width+'px';
      pop.style.left=Math.max(8,Math.min(rect.left,window.innerWidth-width-8))+'px';
      pop.style.top=(rect.bottom+6)+'px';
    });
    scope.addEventListener('mouseout',ev=>{
      const cell=ev.target.closest?.('.bct-flow-cell');
      if(!cell||cell.contains(ev.relatedTarget))return;
      hide();
    });
    if(!window.__bctFlowPopScroll){
      window.__bctFlowPopScroll=true;
      window.addEventListener('scroll',hide,true);
    }
  }
  window.BCTFlowTip=bindFlowTips;
  function pages(root,s,save,go,selectable,openEditor){
    const rows=()=>s.pages.filter(p=>!p.archived);
    root.innerHTML=`<section class="ops-page ops-page-stores"><header class="ops-page-head"><h1 class="ops-title page-title">Pages</h1><div class="ops-head-actions"><button type="button" class="btn btn-primary" data-add>New page</button></div></header><div data-work role="status"></div><div data-list class="bct-page-list"></div></section>`;
    const F=BCTList.filter,list=root.querySelector('[data-list]'),memory={};
    function draw(){
      BCTList.mount(list,{memory,fields:[['name','Page name']],searchLabel:'Search page name',filters:[F('type','Page type',Object.entries(typeNames),'All page types')],columns:['Page name','Page type','Live version','Version to distribute','Draft','Default Flow references','Actions'],rows:({search,match})=>rows().filter(p=>p.name.toLowerCase().includes(search)&&match('type',p.types)),row:p=>{
        const available=pendingVersion(p,s.logs),bindings=refs(s,p);
        const remove=bindings.length?'<button type="button" class="btn btn-default" data-a="delete" data-id="'+e(p.id)+'" disabled title="Referenced by a default Flow">Delete</button>':'<button type="button" class="btn btn-default" data-a="delete" data-id="'+e(p.id)+'">Delete</button>';
        const distribute=available?`<button type="button" class="btn btn-primary" data-a="distribute" data-id="${e(p.id)}">Distribute</button>`:'<button type="button" class="btn btn-primary" disabled title="No version to distribute">Distribute</button>';
        const edit=openEditor?`<button type="button" class="btn btn-default" data-a="edit" data-id="${e(p.id)}">Edit</button>`:`<a class="btn btn-default" href="#/templates/edit/${e(p.id)}">Edit</a>`;
        const draft=p.draft?`Has draft<button type="button" class="btn btn-default bct-draft-publish" data-a="publish" data-id="${e(p.id)}">Publish version</button>`:'<small>No draft</small>';
        return `<tr><td><strong>${e(p.name)}</strong></td><td>${typeHtml(p.types)}</td><td>${p.global&&!p.releaseWithdrawn?.[p.global]?e(ver(p.global)):'Not live'}</td><td>${available?e(ver(available.n)):'No pending version'}</td><td>${draft}</td><td>${flowCell(bindings,p.id)}</td><td><div class="bct-list-actions">${edit}${distribute}${remove}</div></td></tr>`;
      }});
      const pop=document.querySelector('.bct-flow-pop');
      if(pop){pop.hidden=true;pop.innerHTML='';delete pop.dataset.for;}
      bindFlowTips(list);
    }
    const notify=text=>{root.querySelector('[data-work]').textContent=text;};
    function modal(title,body,trigger,ready,{size='',danger=false}={}){
      const dlg=document.createElement('dialog');
      dlg.className='bct-template-modal';
      if(size)dlg.classList.add('bct-template-modal--'+size);
      dlg.setAttribute('aria-labelledby','bct-page-modal-title');
      dlg.innerHTML=`<header class="modal-head${danger?' modal-confirm-head':''}">${danger?`<span class="modal-confirm-icon" aria-hidden="true">${PC.ico(PC.P.info,18)}</span>`:''}<h2 id="bct-page-modal-title">${e(title)}</h2><button type="button" class="modal-x" data-modal-close aria-label="Close">${PC.ico(PC.P.close,18)}</button></header><div data-modal-content>${body}</div>`;
      const close=()=>dlg.close();
      dlg.querySelector('[data-modal-close]').onclick=close;
      dlg.onclose=()=>{dlg.remove();if(trigger?.isConnected)trigger.focus();};
      root.append(dlg);
      dlg.showModal();
      ready(dlg,close);
    }
    function openPublish(trigger){
      const page=rows().find(p=>p.id===trigger.dataset.id);
      if(!page?.draft)return;
      const pending=pendingVersion(page,s.logs),n=pending?.n??nextVersion(page);
      modal('Publish version',`<form id="bct-publish-page-form" class="bct-create modal-body"><p>This publishes the saved draft as <span class="i18n-skip">${e(ver(n))}</span>.</p>${pending?'<p>This replaces the current pending version without changing its version number.</p>':''}<p>Changes inside the merchant editor are not written back.</p><p>Only this version can be distributed. The live store version stays unchanged.</p><p role="status" data-form-status></p></form><footer class="modal-foot"><button type="button" class="btn btn-default" data-cancel>Cancel</button><button type="submit" form="bct-publish-page-form" class="btn btn-primary">Publish version</button></footer>`,trigger,(dlg,close)=>{
        const form=dlg.querySelector('form'),status=form.querySelector('[data-form-status]');
        dlg.querySelector('[data-cancel]').onclick=close;
        form.onsubmit=ev=>{
          ev.preventDefault();
          const current=pendingVersion(page,s.logs);
          if(!page.draft||current!==pending||(current?.n??nextVersion(page))!==n){
            status.textContent='The version changed. Confirm again.';
            return;
          }
          const {draft,draftBase,versions}=page;
          const snapshot={n,design:cp(draft),note:'',actor:'中台演示账号',at:new Date().toISOString()};
          page.versions=current?versions.map(v=>v===current?snapshot:v):[...(versions||[]),snapshot];
          page.draft=null;
          delete page.draftBase;
          try{save();}catch(err){
            Object.assign(page,{draft,versions});
            if(draftBase!==undefined)page.draftBase=draftBase;
            status.textContent='Publication was not saved. Reopen and check again.';
            return;
          }
          close();draw();
          notify(`${page.name} published as ${ver(n)} and is ready to distribute.`);
          [...list.querySelectorAll('[data-a="distribute"]')].find(b=>b.dataset.id===page.id)?.focus();
        };
      });
    }
    function openNew(trigger){
      const sources=[...s.templates.filter(selectable),...rows()].filter(p=>p.global&&!p.releaseWithdrawn?.[p.global]);
      modal('New page',`<form id="bct-new-page-form" class="bct-create modal-body"><label>Page name<input name="name" required></label><label>Page type<select name="type">${Object.values(kinds).map(t=>`<option value="${e(t)}">${e(typeName(t))}</option>`).join('')}</select></label><label>Based on<select name="source" required></select></label><p role="status" data-form-status></p></form><footer class="modal-foot"><button type="button" class="btn btn-default" data-cancel>Cancel</button><button type="submit" form="bct-new-page-form" class="btn btn-primary">Create</button></footer>`,trigger,(dlg,close)=>{
        const form=dlg.querySelector('form'),f=form.elements,status=dlg.querySelector('[data-form-status]'),submit=dlg.querySelector('[type="submit"]');
        dlg.querySelector('[data-cancel]').onclick=close;
        const fill=()=>{
          const matched=sources.filter(p=>p.versions.find(v=>v.n===p.global)?.design.types.includes(f.type.value));
          f.source.innerHTML=`<option value="">${matched.length?'Select a source':'No live source for this page type'}</option>`+matched.map(p=>`<option value="${e(p.id)}">${p.kind==='page'?'Page':'Template'} / ${e(p.name)} ${e(label(p,p.global))}</option>`).join('');
          f.source.disabled=submit.disabled=!matched.length;
          status.textContent=matched.length?'':'No live source for this page type';
        };
        f.type.onchange=fill;fill();
        form.onsubmit=ev=>{
          ev.preventDefault();
          if(!dlg.open)return;
          const source=sources.find(x=>x.id===f.source.value),name=f.name.value.trim();
          if(!name){status.textContent='Enter a page name.';return;}
          if(!source)return;
          const d=cp(source.versions.find(v=>v.n===source.global).design),id='page-'+crypto.randomUUID();
          Object.assign(d,{name,types:[f.type.value],blocks:d.blocks.filter(b=>!b.page||b.page===f.type.value)});
          s.pages.push({kind:'page',id,name,source:`${source.id}:v${source.global}`,types:d.types,draft:d,versions:[],pins:{},global:null});
          try{save();}catch(err){s.pages.pop();throw err;}
          close();draw();notify('Page created.');
        };
        form.addEventListener('keydown',ev=>{
          if(ev.key==='Enter'&&ev.target===f.name&&!ev.isComposing){
            ev.preventDefault();
            if(!submit.disabled)form.requestSubmit(submit);
          }
        });
        f.name.focus();
      },{size:'form'});
    }
    function applyLive(page,version){
      const previous=page.global??null;
      const log={id:crypto.randomUUID(),templateId:page.id,kind:'page',name:page.name,n:version.n,at:new Date().toISOString(),actor:'ops.amy',action:'publish',scope:'global',beforeDefault:previous,result:'success',rows:[]};
      const backup={global:page.global??null,globalHistory:[...(page.globalHistory||[])]};
      page.global=version.n;
      page.globalHistory=[...new Set([...(page.globalHistory||[]),previous,version.n].filter(n=>n!=null))];
      s.logs=[log,...(s.logs||[])];
      return {backup,log};
    }
    function openDistribute(trigger){
      const source=rows().find(x=>x.id===trigger.dataset.id);
      const version=source&&pendingVersion(source,s.logs);
      if(!version)return;
      const choices=rows().filter(x=>x.types?.[0]===source.types?.[0]);
      modal('Distribute page',`<form class="bct-create modal-body"><p><strong class="i18n-skip">${e(source.name)}</strong></p><div class="bct-choice"><label><input type="radio" name="mode" value="add" checked> <span>Add as new</span></label><label><input type="radio" name="mode" value="replace"> <span>Replace page</span></label></div><label data-replace hidden>Current page<select name="target"><option value="">Select a page</option>${choices.map(p=>`<option value="${e(p.id)}">${e(p.name)}</option>`).join('')}</select></label><p data-rollout></p><div data-refs></div><p role="status" data-form-status></p></form><footer class="modal-foot"><button type="button" class="btn btn-default" data-cancel>Cancel</button><button type="button" class="btn btn-primary" data-confirm>Confirm full distribution</button></footer>`,trigger,(dlg,close)=>{
        const form=dlg.querySelector('form'),status=dlg.querySelector('[data-form-status]'),replaceBox=dlg.querySelector('[data-replace]'),rollout=dlg.querySelector('[data-rollout]'),refsBox=dlg.querySelector('[data-refs]'),submit=dlg.querySelector('[data-confirm]');
        dlg.querySelector('[data-cancel]').onclick=close;
        bindFlowTips(dlg);
        const sync=()=>{
          const replace=form.mode.value==='replace';
          replaceBox.hidden=!replace;
          const target=replace?choices.find(x=>x.id===form.target.value):source;
          rollout.hidden=!target;
          rollout.innerHTML=target?`<span>Full rollout</span>: <span>${e(ver(target.global))}</span> -> <span class="i18n-skip">${e(ver(target===source?version.n:nextVersion(target)))}</span>. <span>Scope: all stores.</span>`:'';
          refsBox.innerHTML=replace&&target?flowPreview(refs(s,target),target.id):'';
          submit.disabled=!target;
          status.textContent=target?'':'Select a page to replace.';
        };
        form.onchange=sync;
        sync();
        submit.onclick=()=>{
          if(pendingVersion(source,s.logs)!==version){status.textContent='The version changed. Confirm again.';return;}
          const replace=form.mode.value==='replace';
          const target=replace?choices.find(x=>x.id===form.target.value):source;
          if(!target){status.textContent='Select a page to replace.';return;}
          submit.disabled=true;
          const sourceBackup={releaseWithdrawn:source.releaseWithdrawn?{...source.releaseWithdrawn}:undefined,versions:source.versions};
          let targetBackup,added;
          if(target===source)targetBackup=applyLive(source,version).backup;
          else {
            const design=cp(version.design);
            Object.assign(design,{name:target.name,types:target.types});
            added={n:nextVersion(target),design,note:'Replaced by a distributed page version',actor:'ops.amy',at:new Date().toISOString()};
            targetBackup={versions:[...(target.versions||[])],global:target.global??null,globalHistory:[...(target.globalHistory||[])]};
            target.versions=[...targetBackup.versions,added];
            applyLive(target,added);
            source.releaseWithdrawn={...(source.releaseWithdrawn||{}),[version.n]:true};
          }
          const logs=s.logs;
          try{save();}catch(err){
            if(sourceBackup.releaseWithdrawn)source.releaseWithdrawn=sourceBackup.releaseWithdrawn;else delete source.releaseWithdrawn;
            source.versions=sourceBackup.versions;
            const page=target===source?source:target;
            page.global=targetBackup.global;
            page.globalHistory=targetBackup.globalHistory;
            if(added)page.versions=targetBackup.versions;
            s.logs=logs.slice(1);
            status.textContent='Distribution was not saved. Reopen and check again.';
            submit.disabled=false;
            return;
          }
          close();draw();notify(`${target.name} distributed to all stores.`);
        };
      });
    }
    function openDelete(trigger){
      const p=rows().find(x=>x.id===trigger.dataset.id);
      if(!p||refs(s,p).length)return;
      modal('Delete page','<div class="modal-body modal-confirm-copy"><p>This page is not referenced by a default Flow. Delete it?</p></div><footer class="modal-foot"><button type="button" class="btn btn-default" data-cancel>Cancel</button><button type="button" class="btn btn-danger" data-confirm>Delete</button></footer>',trigger,(dlg,close)=>{
        dlg.querySelector('[data-cancel]').onclick=close;
        dlg.querySelector('[data-confirm]').onclick=()=>{
          if(refs(s,p).length)return close();
          const index=s.pages.indexOf(p);
          if(index<0)return close();
          const removed=s.pages.splice(index,1)[0];
          try{save();}catch(err){s.pages.splice(index,0,removed);throw err;}
          close();draw();
        };
      },{size:'compact',danger:true});
    }
    root.onclick=ev=>{
      const b=ev.target.closest('button');
      if(!b||b.disabled||b.closest('dialog'))return;
      if(b.hasAttribute('data-add'))return openNew(b);
      if(b.dataset.a==='edit'){
        const item=rows().find(x=>x.id===b.dataset.id);
        if(item&&openEditor)openEditor(item);
        return;
      }
      if(b.dataset.a==='publish')return openPublish(b);
      if(b.dataset.a==='distribute')return openDistribute(b);
      if(b.dataset.a==='delete')return openDelete(b);
    };
    draw();
  }
  window.BCTPageVersions={init,ensureDemoPages,detail:(_root,_s,_p,go)=>go('defaults'),pages,refs,slot,typeText,typeHtml,pendingVersion};
})();
