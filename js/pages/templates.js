/* BestCheckout template library. All prototype changes are browser-local. */
(() => {
  'use strict';
  const base='#/templates', copy=x=>JSON.parse(JSON.stringify(x));
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const types=['Checkout','Upsell','Downsell','Thank you'];
  function seed(){
    const names=['Default Checkout','Default Offer','Default Thank You','Tall Product Card','Small Product Card','VSL One','TSL One','TSL Two','Bold Warning','Classic'];
    return {templates:names.map((name,i)=>{
      const id=['checkout','offer','thanks'][i]||'layout-'+i,design=BCTSeed(name);
      design.industry='通用';
      return {id,name,industry:design.industry,types:design.types,versions:[{n:1,design,note:'静态模板首版'}],global:1,globalHistory:[1],pins:{}};
    }),logs:[]};
  }
  const button=(act,text,primary=false)=>`<button type="button" class="btn ${primary?'btn-primary':'btn-default'}" data-a="${act}">${esc(text)}</button>`;
  const options=vals=>vals.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');
  const I=window.BCTIndustries, industry=I.text;
  window.BCTLibrary=function(root,parts){
    const [page='library',id,number]=parts;
    const demo=new URLSearchParams(location.search).get('demo')==='release';
    const key='bestshopio.bct.library.v1'+(demo?'.review-demo':'');
    const storage=demo?sessionStorage:localStorage;
    let original=storage.getItem(key);
    const state=original?JSON.parse(original):seed();
    BCTPageVersions.init(state);
    if(demo&&!original)seedReleaseDemo(state);
    const assets=[...state.templates,...state.pages],t=assets.find(x=>x.id===id),isPage=t?.kind==='page';
    const industries=['通用',...new Set([...I.preset,...state.templates.flatMap(x=>I.values(x.industry)).filter(v=>v!=='通用')])];
    function save(){
      if(storage.getItem(key)!==original){alert('模板已在其他窗口更新, 请重新打开后核对.'); location.reload();throw Error('Concurrent update');}
      original=JSON.stringify(state);storage.setItem(key,original);
    }
    const go=(where='')=>{location.hash=base+(where?'/'+where:'');};
    root.innerHTML='<section class="bct-main"><main></main></section>';
    const main=root.querySelector('.bct-main main');
    if(page==='defaults')return BCTPageVersions.pages(main,state,save,go);
    if(page==='history'&&t)return BCTPageVersions.detail(main,state,t,go);
    if(['release','records','logs'].includes(page)||(page==='publish'&&t))return BCTRelease(main,{state,assets,save,initialVersion:Number(number),recordId:page==='release'?t?.id:null,demo,library:asset=>go(asset?.kind==='page'?'defaults':'library'),refs:(x,n)=>x.kind==='page'?(x.global===n?BCTPageVersions.refs(state,x).map(BCTPageVersions.slot):[]):state.pages.filter(p=>!p.archived&&p.source===`${x.id}:v${n}`).map(p=>`${p.name} / ${BCTPageVersions.typeText(p.types)}`)},page==='publish'?id:undefined);
    if(['new','edit','copy'].includes(page)){
      if(page!=='new'&&!t){go();return;}
      const existing=page==='edit', latest=t?.versions.at(-1)?.design,baseVersion=t?.versions.find(v=>v.n===Number(number));
      function start(initial){
        const newId=existing?id:crypto.randomUUID();
        function persist(design,submit,note){
          if(!I.values(design.industry).length)return;
          const target=existing?t:{id:newId,versions:[],global:null,globalHistory:[],pins:{}};
          if(!existing)state.templates.unshift(target);
          Object.assign(target,{name:design.name.trim()||(isPage?'未命名页面':'未命名模板'),industry:design.industry,types:design.types});
          if(submit){target.versions.push({n:(target.versions.at(-1)?.n||0)+1,design:copy(design),note,actor:'中台演示账号',at:new Date().toISOString()}); delete target.draft; delete target.draftBase;}
          else {target.draft=copy(design);target.draftBase=baseVersion?.n||target.draftBase||target.versions.at(-1)?.n;}
          save();go(submit?'publish/'+newId:'history/'+newId);
        }
        BCTEditor(main,copy(initial),d=>persist(d,false),d=>{
          const dlg=document.createElement('dialog');
          dlg.innerHTML='<form method="dialog"><h3>提交发布版本</h3><p>本次设计将固定为独立版本, 提交后可选择发布范围.</p><label>变更说明<input required maxlength="240" placeholder="说明本次设计变化"></label><footer><button type="button" class="btn btn-default">取消</button><button class="btn btn-primary">提交版本</button></footer></form>';
          main.append(dlg);dlg.showModal();dlg.onclose=()=>dlg.remove();dlg.querySelector('button').onclick=()=>dlg.close();
          dlg.querySelector('form').onsubmit=e=>{e.preventDefault();const note=dlg.querySelector('input').value.trim();if(note){dlg.close();persist(d,true,note);}};
        },()=>go(isPage?'defaults':'library'),industries,isPage?'页面':'模板');
      }
      if(existing){if(baseVersion&&t.draft&&!confirm('已有草稿. 从历史版重新开始? 保存前不会覆盖原草稿.')){go('history/'+id);return;}return start(baseVersion?.design||t.draft||latest);}
      const init=page==='copy'?copy(latest||t.draft):null;
      main.innerHTML=`<form class="bct-create ops-panel"><h2>${init?'基于此模板创建':'新建模板'}</h2><label>需求发起方<select name="owner">${options(['产品','设计','运营'])}</select></label><label>设计目标与通过条件<input name="goal" placeholder="填写本次需求或飞书记录"></label><label>模板名称<input required name="title" value="${esc(init?init.name+' 副本':'')}"></label><div class="bct-industry"></div><label>适用页型<select name="type" ${init?'disabled':''}>${options(init?[init.types.join(' / ')]:[...types,'Upsell / Downsell'])}</select></label><label>基于模板<select name="source"></select></label><footer><a class="btn btn-default" href="${base}">取消</a><button class="btn btn-primary">进入设计</button></footer></form>`;
      const form=main.querySelector('form'), f=form.elements;
      let chosen; I.mount(form.querySelector(".bct-industry"),init?.industry,industries,v=>chosen=v);
      const sourceDesign=x=>x.versions.at(-1)?.design||x.draft;
      function match(){
        const wanted=f.type.value.split(' / ');
        f.source.innerHTML='<option value="">从页型基础骨架开始</option>'+state.templates.filter(x=>wanted.every(v=>sourceDesign(x)?.types.includes(v))).map(x=>`<option value="${esc(x.id)}">${esc(sourceDesign(x).name)} (${x.versions.length?'v'+x.versions.at(-1).n:'草稿'})</option>`).join('');
      }
      match();if(init)f.source.value=id;f.type.onchange=match;
      form.onsubmit=e=>{e.preventDefault();const name=f.title.value.trim();if(!name){f.title.focus();return;}if(!I.values(chosen).length){alert('请选择适用行业或全选');return;}const wanted=f.type.value.split(' / '),src=state.templates.find(x=>x.id===f.source.value),d=src?copy(sourceDesign(src)):BCTSeed('',wanted);
        start({...d,types:wanted,blocks:d.blocks.filter(b=>!b.page||wanted.includes(b.page)),name,industry:chosen,brief:{owner:f.owner.value,goal:f.goal.value.trim()}});};return;
    }
    main.innerHTML=`<section class="ops-page ops-page-stores"><header class="ops-page-head"><h1 class="ops-title page-title">模板管理</h1><div class="ops-head-actions"><a class="btn btn-primary" href="${base}/new">新建模板</a></div></header><div data-list></div></section>`;
    const F=BCTList.filter;
    BCTList.mount(main.querySelector('[data-list]'),{fields:[['name','模板名称'],['id','模板 ID']], filters:[F('type','页型',types),F('industry','行业',industries),F('scope','范围',['全平台','指定店铺','未发布'])],columns:['模板名称','适用页型','适用行业','可用范围','操作'],
      rows:({field,search,match,values})=>state.templates.filter(x=>String(x[field]).toLowerCase().includes(search)&&match('type',x.types)&&(!values.industry.length||values.industry.some(i=>I.matches(x.industry,i)))&&match('scope',[...(x.global!=null?['全平台']:[]),...(Object.keys(x.pins||{}).length?['指定店铺']:[]),...(x.global==null&&!Object.keys(x.pins||{}).length?['未发布']:[])])),row:x=>`<tr><td><strong>${esc(x.name)}</strong>${x.draft?' <small>草稿</small>':''}</td><td>${esc(BCTPageVersions.typeText(x.types))}</td><td>${esc(industry(x.industry))}</td><td>${x.global?'全平台 v'+x.global:'未全量'}${Object.keys(x.pins).length?' / 定向 '+Object.keys(x.pins).length+' 店':''}</td><td class="bct-links"><a href="${base}/history/${x.id}">版本历史</a><a href="${base}/edit/${x.id}">设计</a><a href="${base}/copy/${x.id}">复制</a>${x.versions.length?`<a href="${base}/publish/${x.id}">发布</a>`:''}</td></tr>` });
  };
  function seedReleaseDemo(s){
    const fixtures=[['部分失败',null,true],['待测试',null],['待验收',true],['可推广',true]];
    fixtures.forEach(([name,tested,mixed],i)=>{
      const t=s.templates[i],v=t.versions[0],n=mixed?1:2;
      t.name=`演示 - ${name}`;
      const design={...copy(v.design),name:t.name};
      if(mixed)v.design=design;else t.versions.push({n,design,note:'评审演示版本'});
      const ids=['shop_lavender','shop_folast'],id=`demo-release-${i}`;
      const log={id,templateId:t.id,n,name:t.name,at:new Date(Date.UTC(2026,11,8,1,i)).toISOString(),actor:'评审演示',action:'publish',scope:'target',rows:ids.map((id,j)=>({id,before:1,after:mixed&&!j?1:n,failed:Boolean(mixed&&!j),expectedPin:null,detail:mixed&&!j?'依赖检查失败':'定向分发成功'}))};
      for(const row of log.rows)if(!row.failed){t.pins[row.id]=n;(t.pinBatch||={})[row.id]=id;}
      if(tested)log.test={pass:true,person:'评审演示',evidence:'模拟测试记录'};
      if(tested)log.signoff=Object.fromEntries((i===3?['产品','设计','运营']:['产品']).map(k=>[k,{pass:true,person:'评审演示'}]));
      s.logs.unshift(log);
    });
    const page=s.pages.find(p=>p.id==='page-standard');
    if(page?.versions[0])page.versions.push({n:2,design:copy(page.versions[0].design),note:'演示: 已提交, 待指定店铺试点'});
  }
})();
