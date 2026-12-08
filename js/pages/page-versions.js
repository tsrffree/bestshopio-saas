/* Page versions are independent of template versions and default Flow topology. */
(() => {
  const cp=x=>JSON.parse(JSON.stringify(x)), e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const kinds={checkout:'Checkout',upsell:'Upsell',downsell:'Downsell',thankyou:'Thank you'};
  const typeNames={'Checkout':'结账页','Upsell':'加售页','Downsell':'降售页','Thank you':'感谢页'};
  const typeName=type=>typeNames[type]||type;
  const typeText=types=>(types||[]).map(typeName).join(' / ');
  const flowNames={'new-customer-offer':'New customer offer','returning-customer-cross-sell':'Returning customer cross-sell','checkout-ab-test':'Checkout A/B test'};
  const slot=b=>flowNames[b.flow]+' / '+(b.flow==='checkout-ab-test'&&b.slot!=='ty'?'Checkout '+(b.slot==='co'?'A':'B')+' (50%)':({co:'Checkout',up:'Upsell',down:'Downsell',ty:'Thank you'}[b.slot]||b.slot));
  const link=(path,name)=>`<a class="btn btn-default" href="#/templates/${e(path)}">${e(name)}</a>`;
  const ver=n=>n?'v'+n:'未发布';
  const label=(p,n)=>window.BCTVersionLabel(p,n);
  const shops=p=>Object.entries(p.pins||{}).map(([id,n])=>(window.BCTStores?.find(x=>x.id===id)?.name||id)+' '+label(p,n)).join('; ')||'无';
  function init(s){
    if(s.pages)return;
    const old=BCTDefaultBaseline();s.pages=[];s.bindings=cp(old.active.bindings);
    for(const row of [...old.active.rows,...old.draft.rows.filter(r=>!old.active.rows.some(a=>a.id===r.id))]){
      const [id,n]=row.source.split(':v'),t=s.templates.find(t=>t.id===id),type=kinds[row.type];
      const design=cp(t?.versions.find(v=>v.n===Number(n))?.design||BCTSeed('',[type]));
      Object.assign(design,{name:row.name,types:[type],blocks:design.blocks.filter(b=>!b.page||b.page===type)});
      const live=old.active.rows.some(a=>a.id===row.id),draft=old.draft.rows.find(r=>r.id===row.id);
      s.pages.push({id:'page-'+row.id,kind:'page',source:row.source,name:row.name,types:[type],pins:{},global:live?1:null,globalHistory:live?[1]:[],versions:live?[{n:1,design,note:'已有初始化页面'}]:[],draft:!live||draft&&draft.name!==row.name?{...cp(design),name:draft?.name||row.name}:null});
    }
    s.bindings.forEach(b=>b.page='page-'+b.page);
  }
  function refs(s,p){return s.bindings.filter(b=>b.page===p.id);}
  function overview(p){return `全量: ${label(p,p.global)} / 指定店铺: ${e(shops(p))} / 草稿: ${p.draft?'有'+(p.draftBase?' (基于 '+label(p,p.draftBase)+')':''):'无'}`;}
  function detail(root,s,p,go){
    const back=p.kind==='page'?'defaults':'library';
    const [sourceId,sourceVersion]=(p.source||'').split(':v'),sourceAsset=[...s.templates,...s.pages].find(x=>x.id===sourceId);
    const sourceName=sourceAsset?.versions.find(v=>v.n===Number(sourceVersion))?.design.name||sourceId;
    root.innerHTML=`<div class="ops-panel bcv-panel"><h2>${e(p.name)} / 版本历史</h2><p>${p.kind==='page'?'初始化页面':'模板'} / ${e(typeText(p.types))}</p><p>${overview(p)}</p>${p.source?`<p>创建来源 (只读): ${sourceAsset?.kind==='page'?'页面':'模板'} / ${e(sourceName)} ${e(label(sourceAsset,sourceVersion))}</p>`:''}
    ${link(`edit/${p.id}`,'设计')} ${link(back,'返回列表')}<hr>${[...p.versions].reverse().map(v=>{
      const trials=s.logs.filter(l=>l.templateId===p.id&&l.n===v.n&&l.action==='publish'&&l.scope==='target');
      return `<section><h3>${label(p,v.n)} / ${e(v.design.name)}</h3><p>${e(v.note)} / ${e(v.actor||'历史记录未登记提交人')} / ${e(v.at?new Date(v.at).toLocaleString():'历史时间未登记')}</p><p>${p.global===v.n?'当前全量; ':''}${e(shops({...p,pins:Object.fromEntries(Object.entries(p.pins||{}).filter(([,n])=>n===v.n))}))} (当前定向店铺)</p>
      ${p.kind==='page'?trials.map(l=>`<p>试点 ${e(new Date(l.at).toLocaleString())}: 测试${l.test?(l.test.pass?'通过':'未通过'):'待登记'} / ${['产品','设计','运营'].map(k=>k+': '+(l.signoff?.[k]?(l.signoff[k].pass?'通过':'未通过'):'待验收')).join(' / ')}</p>`).join('')||'<p>无试点记录</p>':''}
      ${link(`edit/${p.id}/${v.n}`,'基于此版创建草稿')} ${p.kind!=='page'?`${link(`publish/${p.id}/${v.n}`,'分发')} ${link(`release/${p.id}/${v.n}`,'分发管理')}`:p.global===v.n?link(`release/${p.id}/${v.n}`,'查看发布记录'):link(`publish/${p.id}/${v.n}`,'发布此版本')}</section>`;
    }).join('')}</div>`;
  }
  function pages(root,s,save,go,selectable){
    const rows=()=>s.pages.filter(p=>!p.archived);
    const rowList=rows();
    root.innerHTML=`<section class="ops-page ops-page-stores"><header class="ops-page-head"><h1 class="ops-title page-title">页面管理</h1><div class="ops-head-actions"><button type="button" class="btn btn-primary" data-add>新增页面</button></div></header><div data-work role="status"></div>${s.pages.some(p=>p.archived)?`<details class="bct-archived"><summary>已移除的页面</summary>${s.pages.filter(p=>p.archived).map(p=>link('history/'+p.id,p.name)).join(' ')}</details>`:''}<div data-list class="bct-page-list"></div></section>`;
    const F=BCTList.filter;
    const removeReason=p=>[refs(s,p).length?'被初始化 Flow 引用':'',Object.keys(p.pins||{}).length?'已定向分发':''].filter(Boolean).join(' / ');
    BCTList.mount(root.querySelector('[data-list]'),{fields:[['name','页面名称'],['flow','默认 Flow'],['id','页面 ID']],filters:[F('type','页型',Object.entries(typeNames)),F('refs','引用状态',['已引用','无引用']),F('draft','草稿状态',['有草稿','无草稿'])],columns:['页面名称','页型','全量版本','草稿','定向版本','默认 Flow 引用','操作'],rows:({field,search,match})=>rowList.filter(p=>String(field==='flow'?refs(s,p).map(slot).join(' '):p[field]).toLowerCase().includes(search)&&match('type',p.types)&&match('refs',refs(s,p).length?'已引用':'无引用')&&match('draft',p.draft?'有草稿':'无草稿')),row:p=>{
      const available=[...p.versions].reverse().find(v=>v.n!==p.global&&!p.releaseWithdrawn?.[v.n]);
      const blocked=removeReason(p),bindings=refs(s,p),pins=Object.entries(p.pins||{});
      const targets=pins.length?`<details class="bct-cell-detail"><summary>${pins.length} 家店铺</summary><ul>${pins.map(([id,n])=>`<li>${e(window.BCTStores?.find(x=>x.id===id)?.name||id)} ${e(ver(n))}</li>`).join('')}</ul></details>`:'<small>无</small>';
      const references=bindings.length?`<details class="bct-cell-detail"><summary>${new Set(bindings.map(b=>b.flow)).size} 个 Flow</summary><ul>${bindings.map(b=>`<li>${e(slot(b))}</li>`).join('')}</ul></details>`:'<small>无引用</small>';
      return `<tr><td><strong>${e(p.name)}</strong></td><td>${e(typeText(p.types))}</td><td>${e(ver(p.global))}</td><td>${p.draft?'有草稿'+(p.draftBase?` (基于 ${e(ver(p.draftBase))})`:''):'无'}</td><td>${targets}</td><td>${references}</td><td><div class="bct-list-actions">${link('history/'+p.id,'版本历史')}${link('edit/'+p.id,'设计')}${available?link(`publish/${p.id}/${available.n}`,'发布'):'<button class="btn btn-default" type="button" disabled title="无可发布版本">发布</button>'}<button class="btn btn-default" type="button" data-del="${e(p.id)}" ${blocked?'disabled':''}>移除</button></div>${blocked?`<small class="bct-action-note">不可移除: ${e(blocked)}</small>`:''}</td></tr>`;
    }});
    const work=root.querySelector('[data-work]');
    root.onclick=ev=>{
      const b=ev.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-add')){
        const sources=[...s.templates.filter(selectable),...rows()].filter(p=>p.global&&!p.releaseWithdrawn?.[p.global]);
        work.innerHTML=`<form class="bct-create ops-panel"><h3>创建独立 Page</h3><label>页面名称<input name="name" required></label><label>页型<select name="type">${Object.values(kinds).map(t=>`<option value="${t}">${t}</option>`).join('')}</select></label><label>基于模板或 Page<select name="source" required></select></label><button class="btn btn-primary">进入设计</button></form>`;
        const f=work.firstChild,fill=()=>{f.source.innerHTML=sources.filter(p=>p.versions.find(v=>v.n===p.global)?.design.types.includes(f.type.value)).map(p=>`<option value="${e(p.id)}">${p.kind==='page'?'Page':'模板'} / ${e(p.name)} ${label(p,p.global)}</option>`).join('');};
        fill();f.type.onchange=fill;f.onsubmit=ev=>{ev.preventDefault();const p=sources.find(x=>x.id===f.source.value),name=f.elements.namedItem('name').value.trim();if(!p||!name)return;const d=cp(p.versions.find(v=>v.n===p.global).design),id='page-'+crypto.randomUUID();Object.assign(d,{name,types:[f.type.value],blocks:d.blocks.filter(b=>!b.page||b.page===f.type.value)});s.pages.push({kind:'page',id,name,source:`${p.id}:v${p.global}`,types:d.types,draft:d,versions:[],pins:{},global:null});save();go('edit/'+id);};
        for(const option of f.type.options)option.textContent=typeName(option.value);
        const drawer=document.createElement('dialog');
        drawer.className='bct-drawer';
        drawer.setAttribute('aria-labelledby','bct-new-page');
        const title=f.querySelector('h3');title.id='bct-new-page';title.textContent='新增页面';
        f.source.labels[0].firstChild.textContent='基于模板或页面';
        f.insertAdjacentHTML('beforeend','<footer><button type="button" class="btn" data-cancel>取消</button></footer>');
        f.querySelector('footer').append(f.querySelector('.btn-primary'));
        drawer.append(f);root.append(drawer);drawer.showModal();f.elements.namedItem('name').focus();
        drawer.onclose=()=>{drawer.remove();b.focus();};
        drawer.querySelector('[data-cancel]').onclick=()=>drawer.close();
        const updateSources=()=>{
          fill();
          for(const option of f.source.options)option.textContent=option.textContent.replace(/^Page \/ /,'页面 / ');
          f.querySelector('.btn-primary').disabled=!f.source.options.length;
          if(!f.source.options.length)f.source.add(new Option('此页型暂无已全量发布的来源',''));
        };
        f.type.onchange=updateSources;updateSources();
      }else if(b.dataset.del){
        const p=rows().find(p=>p.id===b.dataset.del);
        if(!p||removeReason(p)){work.textContent='此页面仍被初始化 Flow 引用或已定向分发, 无法移除.';return;}
        if(confirm('从后续初始化清单移除此页面? 已有店铺页面和版本历史保留.')){p.archived=true;save();pages(root,s,save,go,selectable);}
      }
    };
  }
  window.BCTPageVersions={init,detail,pages,refs,slot,typeText};
})();
