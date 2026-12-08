/* BestCheckout template library. All prototype changes are browser-local. */
(() => {
  'use strict';
  const base='#/templates', copy=x=>JSON.parse(JSON.stringify(x));
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const types=['Checkout','Upsell','Downsell','Thank you'];
  function label(t,n){
    if(n==null)return !t||t.kind==='page'?'未发布':'未分发';
    return 'v'+Number(n);
  }
  window.BCTVersionLabel=label;
  function confirmTemplate(host,t,commit){
    const flow=window.BCTTemplateFlow,dlg=document.createElement('dialog');
    dlg.className='bct-template-modal';
    if(flow.phase(t)==='frozen'){
      dlg.innerHTML='<form class="modal-body bct-create"><h3>当前不能发</h3><p>这一版已分发给店铺, 还没改为全量, 也没撤回. 不会产生下一版.</p><footer class="modal-foot"><button type="button" class="btn btn-primary">知道了</button></footer></form>';
      host.append(dlg);dlg.showModal();dlg.onclose=()=>dlg.remove();dlg.querySelector('button').onclick=()=>dlg.close();
      return;
    }
    const open=flow.phase(t)==='open',n=open?flow.latest(t).n:(flow.latest(t)?.n||0)+1;
    dlg.innerHTML=`<form class="modal-body bct-create"><h3>发布为版本</h3><p>${open?`仍是 v${n}. 再次发布会覆盖这一份, 版本号不变.`:`将发布为 v${n}.`}</p><p>店铺还不能用. 分发前再次发布仍是这个版本号.</p><label>变更说明<input name="note" required maxlength="240" placeholder="用一句话说明本次变化"></label><footer class="modal-foot"><button type="button" class="btn btn-default">取消</button><button class="btn btn-primary">发布为版本</button></footer></form>`;
    host.append(dlg);
    const form=dlg.querySelector('form'),note=form.elements.note;
    dlg.onclose=()=>dlg.remove();dlg.querySelector('button').onclick=()=>dlg.close();
    note.oninput=()=>note.setCustomValidity('');
    form.onsubmit=e=>{
      e.preventDefault();
      if(flow.phase(t)==='frozen'){dlg.close();return;}
      if(!note.value.trim()){note.setCustomValidity('请填写变更说明');note.reportValidity();return;}
      dlg.close();commit({n},note.value.trim());
    };
    dlg.showModal();note.focus();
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
  const button=(act,text,primary=false)=>`<button type="button" class="btn ${primary?'btn-primary':'btn-default'}" data-a="${act}">${esc(text)}</button>`;
  const options=vals=>vals.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');
  const I=window.BCTIndustries;
  const pinCount=(t,n)=>Object.values(t.pins||{}).filter(v=>v===n).length;
  const sourceVersion=t=>[...t.versions].reverse().find(v=>!t.releaseWithdrawn?.[v.n]&&(v.n===t.global||pinCount(t,v.n)));
  // Keep retired fixtures available to historical references, never as new sources.
  const eligibleTemplate=t=>!/^layout-[3-9]$|^demo-/.test(t.id);
  function effectiveLine(t,n){
    if(t.releaseWithdrawn?.[n])return null;
    const parts=[t.global===n?'全量默认':'',pinCount(t,n)?`指定 ${pinCount(t,n)} 店`:''].filter(Boolean);
    return parts.length?`${label(t,n)} ${parts.join(' / ')}`:null;
  }
  function effectiveVersions(t){
    const active=new Set([t.global,...Object.values(t.pins||{})].filter(n=>n!=null));
    return [...active].sort((a,b)=>b-a).map(n=>effectiveLine(t,n)).filter(Boolean);
  }
  function pendingVersions(t,logs){
    const distributed=new Set([t.global,...(t.globalHistory||[]),...Object.values(t.pins||{})]);
    for(const log of logs||[]){
      if(log.templateId===t.id&&['publish','retry'].includes(log.action)&&log.rows?.some(r=>!r.failed))distributed.add(log.n);
    }
    return [...t.versions].reverse().filter(v=>!t.releaseWithdrawn?.[v.n]&&!distributed.has(v.n)).map(v=>label(t,v.n));
  }
  const cellLines=lines=>lines.map(line=>`<div>${esc(line)}</div>`).join('');
  window.BCTLibrary=function(root,parts){
    const [page='library',id,number]=parts;
    const mode=new URLSearchParams(location.search).get('demo');
    const demo=mode==='release'||mode==='templates';
    const key='bestshopio.bct.library.v1'+(mode==='templates'?'.template-demo':demo?'.review-demo':'');
    const storage=demo?sessionStorage:localStorage;
    let original=storage.getItem(key);
    const state=original?JSON.parse(original):seed();
    BCTPageVersions.init(state);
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
    const assets=[...state.templates,...state.pages],t=assets.find(x=>x.id===id),isPage=t?.kind==='page';
    function save(){
      if(storage.getItem(key)!==original){alert('模板已在其他窗口更新, 请重新打开后核对.'); location.reload();throw Error('Concurrent update');}
      const next=JSON.stringify(state);storage.setItem(key,next);original=next;
    }
    if(window.__bctLibraryFocus)window.removeEventListener('focus',window.__bctLibraryFocus);
    window.__bctLibraryFocus=()=>{if(document.querySelector('dialog[open]'))return;if(storage.getItem(key)!==original)location.reload();};
    window.addEventListener('focus',window.__bctLibraryFocus);
    const go=(where='')=>{location.hash=base+(where?'/'+where:'');};
    root.innerHTML='<section class="bct-main"><main></main></section>';
    const main=root.querySelector('.bct-main main');
    function launch(item){
      if(!original)save();
      const url=new URL('template-workspace.html',location.href);
      url.searchParams.set('id',item.id);
      const surface={'Checkout':'checkout','Thank you':'thankyou','Upsell':'upsell','Downsell':'downsell'}[item.types?.[0]];
      if(surface)url.searchParams.set('page',surface);
      if(demo)url.searchParams.set('demo',mode);
      if(!window.open(url,'_blank'))location.assign(url);
    }
    const releaseContext={state,assets,save,initialVersion:Number(number),recordId:page==='release'?t?.id:null,demo,library:asset=>go(asset?.kind==='page'?'defaults':'library'),refs:(x,n)=>x.kind==='page'?(x.global===n?BCTPageVersions.refs(state,x).map(BCTPageVersions.slot):[]):state.pages.filter(p=>!p.archived&&p.source===`${x.id}:v${n}`).map(p=>`${p.name} / ${BCTPageVersions.typeText(p.types)}`)};
    const selectable=t=>eligibleTemplate(t)&&!(mode==='release'&&/^演示 - /.test(t.name)&&['checkout','offer','thanks'].includes(t.id));
    if(page==='defaults')return BCTPageVersions.pages(main,state,save,go,selectable);
    if(page==='history'){
      if(!isPage){go();return;}
      BCTPageVersions.detail(main,state,t,go);
      return;
    }
    if(['release','records','logs'].includes(page)||(page==='publish'&&t))return BCTRelease(main,releaseContext,page==='publish'?id:undefined);
    if(page==='edit'&&t){
      if(!isPage){
        main.innerHTML=button('launch','打开模板编辑器',true);
        main.querySelector('button').onclick=()=>launch(t);
        return;
      }
      const latest=t.versions.at(-1)?.design,baseVersion=t.versions.find(v=>v.n===Number(number));
      function start(initial){
        const newId=id;
        function persist(design,submit,note,version){
          if(isPage&&!I.values(design.industry).length)return;
          if(!isPage)delete design.industry;
          const target=t;
          Object.assign(target,{name:design.name.trim()||(isPage?'未命名页面':'未命名模板'),...(isPage?{industry:design.industry}:{}),types:design.types});
          if(submit){target.versions.push({...version,n:version?.n??(target.versions.at(-1)?.n||0)+1,design:copy(design),note,actor:'中台演示账号',at:new Date().toISOString()}); delete target.draft; delete target.draftBase;}
          else {target.draft=copy(design);target.draftBase=baseVersion?.n||target.draftBase||target.versions.at(-1)?.n;}
          save();go(submit?'publish/'+newId:'history/'+newId);
        }
        BCTEditor(main,copy(initial),d=>persist(d,false),d=>{
          if(!isPage)return confirmTemplate(main,t,(_v,note)=>{
            const result=window.BCTTemplateFlow.publish(t,d,note);
            if(!result.ok)return;
            save();go('library');
          });
          const dlg=document.createElement('dialog');
          dlg.innerHTML='<form method="dialog"><h3>提交发布版本</h3><p>本次设计将固定为独立版本, 提交后可选择发布范围.</p><label>变更说明<input required maxlength="240" placeholder="说明本次设计变化"></label><footer><button type="button" class="btn btn-default">取消</button><button class="btn btn-primary">提交版本</button></footer></form>';
          main.append(dlg);dlg.showModal();dlg.onclose=()=>dlg.remove();dlg.querySelector('button').onclick=()=>dlg.close();
          dlg.querySelector('form').onsubmit=e=>{e.preventDefault();const note=dlg.querySelector('input').value.trim();if(note){dlg.close();persist(d,true,note);}};
        },()=>go(isPage?'defaults':'library'),isPage?['通用',...new Set([...I.preset,...state.templates.flatMap(x=>I.values(x.industry)).filter(v=>v!=='通用')])]:[],isPage?'页面':'模板');
      }
      if(baseVersion&&t.draft&&!confirm('已有草稿. 从历史版重新开始? 保存前不会覆盖原草稿.')){go('history/'+id);return;}
      return start(baseVersion?.design||t.draft||latest);
    }
    main.innerHTML=`<section class="ops-page ops-page-stores"><header class="ops-page-head"><h1 class="ops-title page-title">模板管理</h1><div class="ops-head-actions">${button('new','新建模板',true)}</div></header>${mode==='templates'?'<p>模板评审演示. 本标签页的数据独立保存.</p>':''}<p>创建或编辑将打开对应页型的商家原生演示. 编辑器内的保存和发布仅用于该演示, 不写回中台模板, 不生成模板版本.</p><div role="status" data-template-result></div><div data-list class="bct-template-list"></div></section>`;
    const F=BCTList.filter;
    const memory={};
    const draw=()=>BCTList.mount(main.querySelector('[data-list]'),{memory,fields:[['name','模板名称'],['id','模板 ID']], filters:[F('type','页型',types.map(type=>[type,BCTPageVersions.typeText([type])])),F('scope','生效范围',['全量默认','指定店铺','未分发'])],columns:['模板名称','适用页型','生效版本','待分发版本','操作'],
      rows:({field,search,match})=>state.templates.filter(x=>{
        const global=x.global!=null&&!x.releaseWithdrawn?.[x.global],target=Object.values(x.pins||{}).some(n=>!x.releaseWithdrawn?.[n]);
        return String(x[field]).toLowerCase().includes(search)&&match('type',x.types)&&match('scope',[...(global?['全量默认']:[]),...(target?['指定店铺']:[]),...(!global&&!target?['未分发']:[])]);
      }),row:x=>`<tr><td><strong>${esc(x.name)}</strong></td><td>${esc(BCTPageVersions.typeText(x.types))}</td><td>${cellLines(effectiveVersions(x))||'<small>未分发</small>'}</td><td>${cellLines(pendingVersions(x,state.logs))||'<small>无</small>'}</td><td data-template="${esc(x.id)}"><div class="bct-list-actions">${x.versions.length?button('distribute','分发',true):'<button type="button" class="btn btn-primary" disabled title="请先发布为版本">分发</button>'}${button('edit','编辑')}${button('copy','复制')}</div></td></tr>` });
    const notify=text=>{main.querySelector('[data-template-result]').textContent=text;};
    function open(action,item,trigger){
      const dlg=document.createElement('dialog');
      dlg.className='bct-template-modal';
      dlg.setAttribute('aria-labelledby','bct-template-modal-title');
      const title={new:'新建模板',edit:'编辑模板',copy:'复制模板',publish:'分发模板'}[action];
      dlg.innerHTML=`<header class="modal-head"><h2 id="bct-template-modal-title">${title}</h2><button type="button" class="modal-x" data-modal-close aria-label="关闭">${PC.ico(PC.P.close,18)}</button></header><div data-modal-content></div>`;
      dlg.querySelector('[data-modal-close]').onclick=()=>dlg.close();
      dlg.onclose=()=>{dlg.remove();if(trigger?.isConnected)trigger.focus();else main.querySelector('[data-a="new"]')?.focus();if(!trigger&&['new','copy'].includes(page))go();};
      const content=dlg.querySelector('[data-modal-content]');
      main.append(dlg);
      dlg.showModal();
      const sources=state.templates.filter(selectable).map(x=>({x,v:sourceVersion(x)})).filter(x=>x.v);
      content.innerHTML=`<form id="bct-template-form" class="bct-create modal-body"><label>模板名称<input name="title" required value="${esc(item?item.name+' 副本':'')}"></label><label>基于模板<select name="source" required></select></label><p role="status" data-form-status></p></form><footer class="modal-foot"><button type="button" class="btn btn-default" data-cancel>取消</button><button form="bct-template-form" class="btn btn-primary" type="submit" data-save-draft>${action==='new'?'创建':'保存草稿'}</button></footer>`;
      const form=content.querySelector('form'),f=form.elements, feedback=content.querySelector('[data-form-status]');
      content.querySelector('[data-cancel]').onclick=()=>dlg.close();
      {
        f.source.innerHTML='<option value="">请选择模板</option>'+sources.map(({x})=>`<option value="${esc(x.id)}" ${x===item?'selected':''}>${esc(x.name)}</option>`).join('');
        const describe=()=>{feedback.textContent=sources.length?'':'暂无已生效的模板, 无法创建.';};
        content.querySelector('[data-save-draft]').disabled=!sources.length;
        f.source.onchange=describe;describe();
      }
      form.onsubmit=e=>{
        e.preventDefault();
        if(!dlg.open)return;
        const name=f.title.value.trim(),source=sources.find(({x})=>x.id===f.source.value);
        if(!name){feedback.textContent='请填写模板名称.';return;}
        if(!source)return;
        const design={...copy(source.v.design),name};
        delete design.industry;
        delete design.brief;
        const created={id:crypto.randomUUID(),name,types:design.types,versions:[],global:null,globalHistory:[],pins:{},draft:design,source:`${source.x.id}:v${source.v.n}`};
        state.templates.unshift(created);
        try{save();}catch(err){state.templates.shift();throw err;}
        dlg.close();memory.page=1;draw();notify('模板已创建.');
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
    function openDistribute(item,trigger){
      const flow=window.BCTTemplateFlow;
      const current=state.templates.find(x=>x.id===item.id)||item;
      const dlg=document.createElement('dialog');
      dlg.className='bct-template-modal';
      dlg.setAttribute('aria-labelledby','bct-distribute-title');
      dlg.innerHTML=`<header class="modal-head"><h2 id="bct-distribute-title">分发</h2><button type="button" class="modal-x" data-modal-close aria-label="关闭">${PC.ico(PC.P.close,18)}</button></header><div data-modal-content></div>`;
      const content=dlg.querySelector('[data-modal-content]');
      const version=flow.canDistribute(current);
      const step=flow.phase(current);
      if(!version){
        const text=step==='frozen'?'这一版已分发给指定店铺, 还没改为全量, 也没撤回. 请到分发管理处理.'
          :step==='full'?'这一版已经是全量. 要分发下一版, 请先在编辑器发布为版本.'
          :step==='withdrawn'?'这次分发已撤回. 请先发布下一版, 再分发.'
          :'请先在编辑器发布为版本. 店铺还不能用.';
        content.innerHTML=`<div class="bct-create"><p>${esc(text)}</p></div><footer class="modal-foot"><button type="button" class="btn btn-default" data-cancel>关闭</button><button type="button" class="btn btn-primary" data-go-release>进入分发管理</button></footer>`;
        content.querySelector('[data-go-release]').onclick=()=>{dlg.close();go('release');};
      }else{
        const shops=window.BCTStores||[];
        content.innerHTML=`<form id="bct-distribute-form" class="bct-create modal-body"><p><strong>${esc(current.name)}</strong> ${esc(label(current,version.n))}. 分发范围默认是指定店铺. 确认后进入分发管理. 已有页面和 Flow 不变.</p><div class="bct-store-pick">${shops.map(s=>`<label><input type="checkbox" name="shop" value="${esc(s.id)}">${esc(s.name)}</label>`).join('')||'<p>没有可选择的店铺.</p>'}</div><p role="status" data-form-status></p></form><footer class="modal-foot"><button type="button" class="btn btn-default" data-cancel>取消</button><button form="bct-distribute-form" class="btn btn-primary" type="submit">确认分发</button></footer>`;
        const form=content.querySelector('form'),feedback=content.querySelector('[data-form-status]');
        form.onsubmit=e=>{
          e.preventDefault();
          const ids=[...form.querySelectorAll('input[name=shop]:checked')].map(input=>input.value);
          if(!ids.length){feedback.textContent='请选择指定店铺.';return;}
          const fresh=state.templates.find(x=>x.id===current.id);
          const result=flow.distribute(state,fresh,ids);
          if(!result.ok){feedback.textContent='当前不能分发这一版.';return;}
          try{save();}catch(err){feedback.textContent=err.message;return;}
          dlg.close();
          go('release');
        };
      }
      content.querySelector('[data-cancel]').onclick=()=>dlg.close();
      dlg.querySelector('[data-modal-close]').onclick=()=>dlg.close();
      dlg.onclose=()=>{dlg.remove();if(trigger?.isConnected)trigger.focus();};
      main.append(dlg);
      dlg.showModal();
    }
    draw();
    main.onclick=e=>{
      const trigger=e.target.closest('button[data-a]');
      if(!trigger||trigger.disabled)return;
      const item=state.templates.find(x=>x.id===trigger.closest('[data-template]')?.dataset.template);
      if(trigger.dataset.a==='edit'&&item)return launch(item);
      if(trigger.dataset.a==='distribute'&&item)return openDistribute(item,trigger);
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
    s.templates.unshift(...fixtures.map(({id,name,types,global,pin,draft,submitted})=>{
      const design=BCTSeed(name,types);
      const versions=Array.from({length:pin||global||(submitted?1:0)},(_,i)=>({n:i+1,design:copy(design),note:'模板评审演示版本'}));
      const shops=pin?['shop_lavender','shop_folast']:[], batch=`${id}-trial`;
      if(pin)s.logs.push({id:batch,templateId:id,n:pin,name,actor:'评审演示',action:'publish',scope:'target',rows:shops.map(id=>({id,before:global??null,beforeBinding:{mode:'global',n:global??null},beforeStamp:null,after:pin,detail:'定向分发成功'}))});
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
      const log={id,templateId:t.id,n,name:t.name,at:new Date(Date.UTC(2026,11,8,1,i)).toISOString(),actor:'评审演示',action:'publish',scope:'target',rows:ids.map((id,j)=>{
        const failed=Boolean(mixed&&!j),before=t.global??null;
        return {id,before,beforeBinding:{mode:'global',n:before},beforeStamp:null,after:failed?before:n,failed,detail:failed?'依赖检查失败':'定向分发成功'};
      })};
      for(const row of log.rows)if(!row.failed){t.pins[row.id]=n;(t.pinBatch||={})[row.id]=id;(t.bindingStamp||={})[row.id]=id;}
      if(tested)log.test={pass:true,person:'评审演示',evidence:'模拟测试记录'};
      if(tested)log.signoff=Object.fromEntries((i===3?['产品','设计','运营']:['产品']).map(k=>[k,{pass:true,person:'评审演示'}]));
      s.logs.unshift(log);
    });
    const page=s.pages.find(p=>p.id==='page-standard');
    if(page?.versions[0])page.versions.push({n:2,design:copy(page.versions[0].design),note:'演示: 已提交, 待指定店铺试点'});
  }
})();
