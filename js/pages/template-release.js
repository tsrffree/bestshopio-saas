(function () {
  'use strict';
  const stores = window.BCTStores = window.BCTStores || [
    {id:'shop_lavender', name:'Lavender Labs'}, {id:'shop_folast', name:'Folast Studio'},
    {id:'shop_heyjune', name:'Hey June'}, {id:'shop_river', name:'River Remedy'}
  ];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const label = n => n == null ? '未分发' : 'v' + n;
  const actions = {publish:'发布', withdraw:'撤回', restore:'恢复', retry:'重试'};
  const nameOf = id => stores.find(s => s.id === id)?.name || id;
  const eff = (t,id) => t.pins?.[id] ?? t.global ?? null;
  const history = t => [...new Set([...(t.globalHistory || []), t.global].filter(n => n != null))];
  const options = (entries, val) => entries.map(([id,text]) => `<option value="${esc(id)}" ${String(id) === String(val) ? 'selected' : ''}>${esc(text)}</option>`).join('');
  const button = (act,text,attrs='',primary=false) => `<button type="button" class="btn ${primary?'btn-primary':''}" data-do="${act}" ${attrs}>${esc(text)}</button>`;
  const list = (arr,fmt) => arr.length ? arr.map(fmt).join('') : '<p>暂无匹配项</p>';
  const section = (title,body) => `<section class="panel"><h3>${title}</h3>${body}</section>`;
  const status = l => l.rows.some(r=>r.failed) ? (l.rows.every(r=>r.failed)?'失败':'部分失败') : '成功';
  const roles=['产品','设计','运营'];
  const rejected=l=>l?.test?.pass===false?'测试不通过':roles.some(k=>l?.signoff?.[k]?.pass===false)?'验收驳回':'';
  const typeText=types=>window.BCTPageVersions.typeText(types);
  const identity=(t,d)=>[d?.name||t?.name,typeText(d?.types||t?.types)].filter(Boolean).join(' / ');
  const style = `<style>
    .bct-release{display:grid;gap:18px;color:var(--text,#18212f);min-width:0}
    .bct-release .panel{padding:18px;min-width:0}.bct-release h2,.bct-release h3,.bct-release p{margin:0}
    .bct-release h3{margin-bottom:12px}.bct-release p{margin-top:6px;color:var(--muted,#566577);line-height:1.6}
    .bct-release .bar,.bct-release .row{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
    .bct-release .row{justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--hair,#dee3ea)}
    .bct-release .panel select,.bct-release .panel input[type=search]{max-width:100%;padding:7px;border:1px solid var(--hair,#d5dae1);border-radius:6px;background:white;color:inherit}
    .bct-release label{display:inline-flex;align-items:center;gap:6px}.bct-release details{padding:10px 0}
    .bct-release summary{cursor:pointer}.bct-release [role=status]:not(:empty){padding:10px;background:#eff6ff}
    .bct-release .btn:disabled{opacity:.5;cursor:not-allowed}
    .bct-release .version-detail>td{white-space:normal;background:var(--surface-subtle,#f8fafc)}
    .bct-release .version-detail summary{white-space:normal}
  </style>`;

  window.BCTRelease = function(root, ctx, selectedId) {
    const state = ctx.state, templates = ctx.assets || state.templates;
    let selected = templates.find(t=>String(t.id)===String(selectedId));
    let publishing = selectedId != null, scope = 'target', query = '', simulated = false, msg = '', review = '', pilot=null, pending=null;
    let version = ctx.initialVersion || selected?.versions?.reduce((a,v)=>Math.max(a,v.n),0);
    const ids = new Set();
    let opened=ctx.recordId&&ctx.initialVersion?JSON.stringify([ctx.recordId,String(ctx.initialVersion)]):null, returnFocus=null;
    const listMemory=ctx.recordId?{values:{asset:[ctx.recordId],scope:[],status:[]}}:{};
    const logs = () => (state.logs || []).filter(l=>actions[l.action] && Array.isArray(l.rows));
    const snapshot = () => selected?.versions?.find(v=>v.n===version);
    const batchRows=l=>[...l.rows,...logs().filter(x=>x.action==='retry'&&x.parent===l.id).flatMap(x=>x.rows)].filter(r=>!r.failed);
    const activeRow=(l,r,t)=>t.pins?.[r.id]===l.n && (!t.pinBatch?.[r.id] || t.pinBatch[r.id]===l.id);
    const promotable=(t,l)=>t&&t.global!==l.n&&!t.releaseWithdrawn?.[l.n]&&!rejected(l)&&l.test?.pass&&roles.every(k=>l.signoff?.[k]?.pass)&&l.rows.length>0&&l.rows.every(r=>batchRows(l).some(x=>x.id===r.id)&&activeRow(l,r,t));
    const ready=l=>l&&l.n===version&&l.templateId===selected?.id&&promotable(selected,l);
    const references=(t,n)=>ctx.refs(t,n);
    const targets = () => stores.filter(s=>scope==='global' || ids.has(s.id));
    const after = (s) => scope==='global' ? selected.pins?.[s.id] ?? version : version;
    function changed(){
      return selected && (scope==='global' ? ready(pilot)&&selected.global!==version : targets().some(s=>selected.pins?.[s.id]!==version));
    }
    function signature(){
      return JSON.stringify([version,scope,simulated,selected.global,targets().map(s=>[s.id,selected.pins?.[s.id]])]);
    }
    const deltas = rows => list(rows,r=>`<div class="row"><span>${esc(nameOf(r.id))}</span><span>${esc(label(r.before))} -> ${esc(label(r.after))} ${esc(r.detail)}</span></div>`);
    function previewRows(){
      return targets().map(s=>({id:s.id,before:eff(selected,s.id),after:after(s),detail:scope==='global'
        ? (selected.pins?.[s.id]===version?'同版本定向合并到全量':selected.pins?.[s.id]!=null?'保留店铺固定版本':'跟随全局版本') : '固定到所选版本'}));
    }
    function storeList(){
      const matched = stores.filter(s=>`${s.name} ${s.id}`.toLowerCase().includes(query.toLowerCase().trim()));
      return list(matched,s=>`<label class="row"><span>${esc(s.name)}</span><input type="checkbox" data-store="${esc(s.id)}" ${ids.has(s.id)?'checked':''}></label>`);
    }
    function publishView(){
      const v = snapshot(), d = v?.design || {};
      if(!selected || !v) return section('暂无已提交版本','<p>请先在模板库提交版本.</p>');
      return section('1. 选择已提交版本',`<div class="bar"><label>版本 <select data-key="version" ${pilot&&scope==='global'?'disabled':''}>${options([...selected.versions].sort((a,b)=>b.n-a.n).map(x=>[x.n,label(x.n)]),version)}</select></label><strong>${esc(identity(selected,d))}</strong></div>
        <p>行业: ${esc(d.industry || '-')} / 页型: ${esc(typeText(d.types) || '-')} / 模块: ${esc(Array.isArray(d.blocks)?d.blocks.length:Object.values(d.blocks || {}).flat().length)}</p><p>版本说明: ${esc(v.note || '无')}</p><p>需求: ${esc(d.brief?.owner||'')} ${esc(d.brief?.goal||'未登记')}</p>`) +
        section('2. 选择发布范围',`<div class="bar"><label>范围 <select data-key="scope">${options([['global','全局发布'],['target','指定店铺']],scope)}</select></label></div>`+
          (scope==='target'?`<p>已选择 ${ids.size} 家店铺</p><input type="search" data-key="search" aria-label="搜索店铺" placeholder="搜索店铺名称或 ID" value="${esc(query)}"><div data-stores>${storeList()}</div><label><input type="checkbox" data-key="sim" ${simulated?'checked':''}>模拟一项依赖检查失败, 可在记录中重试</label>`:`<p>全量推广须从该固定版本已通过测试和三方验收的试点批次发起. 其他定向版本保持不变. ${selected.kind==='page'?'新店初始化使用推广后的页面版本. 已有店铺的页面不受影响.':'模板分发只改变可用范围, 不改变默认页面配置和 Live Flow.'}</p>`)) +
        section('3. 店铺差异预览', review ? deltas(previewRows()) + `<div class="bar">${button('cancel','返回调整')}${button('publish','确认发布','',true)}</div>` :
          button('review','预览差异',!changed()?'disabled':'',true));
    }
    function saveLog(t,n,action,sc,rows){
      const log={id:crypto.randomUUID(),at:new Date().toISOString(),actor:'中台演示账号',name:t.versions.find(v=>v.n===n)?.design.name||t.name,templateId:t.id,n,action,scope:sc,rows};
      (state.logs ||= []).unshift(log);return log;
    }
    function publish(){
      if(!snapshot() || selected.releaseWithdrawn?.[version] || !changed() || !review || review!==signature()){review='';msg='发布范围或版本已变化, 请重新预览.';return;}
      const t=selected, rows=previewRows();
      t.pins ||= {};
      if(scope==='global'){
        t.globalHistory=[...new Set([...history(t),version])];t.global=version;
        rows.forEach(r=>{if(t.pins[r.id]===version){delete t.pins[r.id];delete (t.pinBatch||{})[r.id];r.detail='相同定向版本已并入全平台';}});
      }
      else {
        const failId=simulated && rows.find(r=>t.pins[r.id]!==version)?.id;
        rows.forEach(r=>{
          if(r.id===failId){r.failed=true;r.expectedPin=t.pins[r.id]??null;r.after=r.before;r.detail='依赖检查失败';}
          else t.pins[r.id]=version;
        });
      }
      const log=saveLog(t,version,'publish',scope,rows);
      if(scope==='target'){t.pinBatch||={}; rows.filter(r=>!r.failed).forEach(r=>t.pinBatch[r.id]=log.id);}
      else {log.parent=pilot.id;t.globalBatch=log.id;}
      ctx.save();publishing=false;review='';msg='发布结果已记录.';
      if(location.hash.startsWith('#/templates/publish/'))location.hash='/templates/release';
    }
    function retry(key){
      const l=logs().find(x=>x.id===key), t=templates.find(x=>x.id===l?.templateId);
      if(!t || !t.versions.some(v=>v.n===l.n) || rejected(l) || !l.rows.some(r=>r.failed)) return;
      if(t.releaseWithdrawn?.[l.n]){msg='版本已撤回, 请先恢复.';return;}
      let blocked=false;const retried=[];
      l.rows.filter(r=>r.failed).forEach(r=>{
        if(batchRows(l).some(x=>x.id===r.id))return;
        const newer=logs().slice(0,logs().findIndex(x=>x.id===l.id));
        if(newer.some(x=>x.templateId===t.id&&x.parent!==l.id&&x.rows.some(row=>row.id===r.id&&!row.failed))){blocked=true;return;}
        if((t.pins?.[r.id]??null)!==r.expectedPin && t.pins?.[r.id]!==l.n){blocked=true;return;}
        retried.push({id:r.id,before:eff(t,r.id),after:l.n,detail:'重试成功'});(t.pins ||= {})[r.id]=l.n;(t.pinBatch||={})[r.id]=l.id;
      });
      if(retried.length)saveLog(t,l.n,'retry','target',retried).parent=l.id;
      ctx.save();msg=blocked?'部分店铺的固定版本已变化, 请重新选择发布范围.':'失败店铺已重试, 原记录已更新.';
    }
    function toggle(t,n,restore){
      const before=stores.map(s=>({id:s.id,before:eff(t,s.id)})), h=history(t);
      const old=t.releaseWithdrawn?.[n];
      if(restore!==Boolean(old)) return;
      t.pins ||= {};
      let affected;
      if(!restore){
        if(references(t,n).length)return false;
        const pins=Object.keys(t.pins).filter(id=>t.pins[id]===n);
        if(!h.includes(n) && !pins.length) return false;
        affected={eligible:h.includes(n),current:t.global===n,pins};
        (t.releaseWithdrawn ||= {})[n]=affected;
        t.globalHistory=h.filter(x=>x!==n);
        if(t.global===n){t.global=null;delete t.globalBatch;}
        pins.forEach(id=>{delete t.pins[id];delete (t.pinBatch||{})[id];});
      }else{
        affected=old;
        if(old.eligible)t.globalHistory=[...new Set([...h,n])];
        if(old.current && t.global==null){t.global=n;delete t.globalBatch;}
        old.pins.forEach(id=>{if(t.pins[id]==null)t.pins[id]=n;});
        delete t.releaseWithdrawn[n];
      }
      const log=saveLog(t,n,restore?'restore':'withdraw',affected.eligible?'global':'target',
        before.filter(r=>affected.eligible || affected.pins.includes(r.id)).map(r=>({...r,after:eff(t,r.id),detail:''})));
      msg=restore?'已恢复可用范围, 保留后续发布的版本.':'已撤回版本, 店铺线上页面保持不变.';
      return log;
    }
    function panelForm(l,mode){
      if(!l)return '';
      const t=templates.find(x=>x.id===l.templateId), tested=l.test;
      const names=batchRows(l).filter(r=>activeRow(l,r,t)).map(r=>nameOf(r.id));
      return section(mode==='test'?'登记指定店铺测试':'登记三方验收',`<p>${esc(l.name||t.name)} ${label(l.n)} / ${esc(names.join(' / '))}</p>
        <form data-stage="${mode}" data-log="${esc(l.id)}">${mode==='test'?'<p>测试与设计在指定店铺创建页面, 检查对应页型、桌面 / 移动和关键交互, 并在非试点店核对可见范围. 本地原型仅记录实际测试证据.</p>':'<p>测试证据: '+esc(tested?.evidence)+'</p><label>验收角色 <select name="role">'+options(roles.map(x=>[x,x]),roles.find(k=>!l.signoff?.[k]?.pass))+'</select></label>'}
        <label>${mode==='test'?'测试与设计参与人':'验收人'} <input name="person" required></label>
        <label>${mode==='test'?'测试店铺、页面与证据链接或记录':'验收说明'} <input name="evidence" required></label>
        <label>结论 <select name="result"><option value="">请选择</option><option value="pass">通过</option><option value="fail">${mode==='test'?'测试不通过':'验收驳回'}</option></select></label>
        <label data-reject-reason hidden>原因 <textarea name="reason" maxlength="500"></textarea></label>
        <button class="btn btn-primary">保存结论</button> ${button('dismiss','取消')}</form>`);
    }
    function withdrawView(p){
      const refs=p.whole||p.log?.scope==='global'?references(p.t,p.n):[];
      const fallback=p.whole&&p.t.global===p.n?history(p.t).filter(n=>n!==p.n&&!p.t.releaseWithdrawn?.[n]):[];
      return `<dialog class="bct-drawer" data-withdraw-dialog aria-labelledby="bct-withdraw-title"><form data-stage="withdraw"><h2 id="bct-withdraw-title">撤回影响预览</h2><p>${esc(identity(p.t,p.t.versions.find(v=>v.n===p.n)?.design))} ${label(p.n)} / ${p.whole?'整个版本':(p.log?.scope==='global'?'仅本次全量发布, 不撤回其他分发':'仅本次定向店铺')} / ${p.rows.length} 家演示店铺</p>
        ${refs.length?`<div class="bct-blocked"><strong>不可撤回: 此版本仍被引用</strong><ul>${refs.map(r=>`<li>${esc(r)}</li>`).join('')}</ul></div>`:`${fallback.length?`<label>撤回后的全量版本 <select data-key="fallback">${options([['','下架, 不再可选'],...fallback.map(n=>[n,label(n)])],p.fallback||'')}</select></label>`:''}
        <div data-withdraw-rows>${deltas(p.rows)}</div><p>已创建页面与 Live Flow 不变.</p><label>撤回原因 <textarea required name="reason" maxlength="500" rows="3"></textarea></label>`}
        <footer>${button('dismiss',refs.length?'关闭':'取消')}${refs.length?'':'<button class="btn btn-primary">确认撤回</button>'}</footer></form></dialog>`;
    }
    function owned(l){
      const t=templates.find(x=>x.id===l?.templateId);
      if(!t||!['publish','retry'].includes(l.action))return [];
      if(l.scope==='global')return t.global===l.n&&t.globalBatch===l.id?stores.filter(s=>t.pins?.[s.id]==null).map(s=>({id:s.id,before:l.n,after:null,detail:'撤销本批次全量分发, 独立店铺固定版本保持不变'})):[];
      const parent=l.action==='retry'?logs().find(x=>x.id===l.parent):l;if(!parent)return [];
      const seen=new Set();return (l.action==='retry'?l.rows:batchRows(l)).filter(r=>!r.failed&&!seen.has(r.id)&&seen.add(r.id)&&t.pinBatch?.[r.id]===parent.id&&t.pins?.[r.id]===l.n).map(r=>({id:r.id,before:l.n,after:t.global??null,detail:'移除本批次定向, 跟随全量'}));
    }
    const isGlobalRecord=l=>l?.scope==='global'&&l.action==='publish'&&templates.some(t=>t.id===l.templateId&&t.globalBatch===l.id&&t.global===l.n);
    const failures=(t,l)=>t&&!t.releaseWithdrawn?.[l.n]&&!rejected(l)&&l.action==='publish'&&l.scope==='target'
      ?l.rows.filter(r=>r.failed&&!batchRows(l).some(x=>x.id===r.id)):[];
    const activeTrial=(t,l)=>t&&!t.releaseWithdrawn?.[l.n]&&l.action==='publish'&&l.scope==='target'&&batchRows(l).some(r=>activeRow(l,r,t));
    function tasks(t,l){
      const failed=failures(t,l);
      const work=failed.length?[{l,act:'retry',button:'重试失败店铺',rank:0,failed}]:[];
      if(!activeTrial(t,l)||rejected(l)||t.global===l.n)return work;
      if(!l.test?.pass)work.push({l,act:'test',button:'登记试点测试',text:'待测试',rank:1});
      else {
        const count=roles.filter(k=>l.signoff?.[k]?.pass).length;
        if(count<3)work.push({l,act:'sign',button:'三方验收',text:`待验收 ${count}/3`,rank:2});
        else if(promotable(t,l))work.push({l,act:'promote',button:'推广到全量',text:'可推广',rank:3});
      }
      return work;
    }
    function batchDetail(l){
      const t=templates.find(x=>x.id===l.templateId);
          const trial=t&&l.action==='publish'&&l.scope==='target', attr=`data-id="${esc(l.id)}"`;
          return `<details open><summary>${actions[l.action]} / ${l.scope==='global'?'全局':'指定店铺'} / ${status(l)} / ${esc(l.at?new Date(l.at).toLocaleString('sv-SE'):'时间未登记')}</summary><p>操作人: ${esc(l.actor||'历史记录未登记')} / 批次: ${esc(l.id)} ${l.parent?' / 关联批次: '+esc(l.parent):''} ${esc(l.reason||'')}</p>`+
            deltas(l.rows)+
            (trial?`<p>测试: ${l.test?esc(l.test.person+' / '+(l.test.pass?'通过':'不通过')+' / '+l.test.evidence):'待测试'} / 验收: ${['产品','设计','运营'].map(k=>k+': '+(l.signoff?.[k]?esc(l.signoff[k].person)+(l.signoff[k].pass?' 通过':' 不通过'):'待验收')).join(' / ')}</p>`:'')+
            (l.assessments?.length?`<details><summary>测试与验收历史</summary>${l.assessments.map(a=>`<p>${esc(a.role)} / ${esc(a.person)} / ${a.pass?'通过':a.role==='试点测试'?'测试不通过':'验收驳回'} / ${esc(a.evidence)}${a.reason?' / 原因: '+esc(a.reason):''} / ${esc(new Date(a.at).toLocaleString())}</p>`).join('')}</details>`:'')+
            (rejected(l)?`<p class="bct-blocked">${rejected(l)}: 本批次不可推广. 可撤回批次或提交新版本.</p>`:'')+
            tasks(t,l).map(w=>button(w.act,w.button,attr)).join('')+(owned(l).length||isGlobalRecord(l)?button('batchoff',l.scope==='global'?'撤回此次全量发布':'撤回本批次生效店铺',attr):'')+'</details>';
    }
    function records(){
      return '<div data-release-table></div>'+(pending?(pending.mode==='withdraw'?withdrawView(pending):panelForm(pending.log,pending.mode)):'');
    }
    function mountRecords(el){
      const F=BCTList.filter;
      const kind=listMemory.kind==='template'||listMemory.kind==='page'?listMemory.kind:'all';
      listMemory.kind=kind;
      const isPage=t=>t?.kind==='page';
      const isTemplate=t=>t&&!isPage(t);
      const byKind=kind==='template'?templates.filter(isTemplate):kind==='page'?templates.filter(isPage):templates;
      const assetIds=byKind.map(t=>[t.id,(kind==='all'?(isPage(t)?'页面 / ':'模板 / '):'')+(isPage(t)?identity(t):t.name)]);
      const allowed=new Set(assetIds.map(([id])=>String(id)));
      if(Array.isArray(listMemory.values?.asset)){
        const assetVals=listMemory.values.asset;
        for(let i=assetVals.length-1;i>=0;i--)if(!allowed.has(String(assetVals[i])))assetVals.splice(i,1);
      }
      const all=logs();
      const groups=new Map();
      function group(id,n){
        const key=JSON.stringify([String(id),String(n)]);
        if(!groups.has(key))groups.set(key,{key,id,n,t:templates.find(t=>String(t.id)===String(id)),events:[]});
        return groups.get(key);
      }
      all.forEach(l=>group(l.templateId,l.n).events.push(l));
      templates.forEach(t=>t.versions.forEach(({n})=>{
        if(history(t).includes(n)||Object.values(t.pins||{}).includes(n)||t.releaseWithdrawn?.[n])group(t.id,n);
      }));
      const rows=[...groups.values()].map(g=>{
        const {t,n,events}=g,global=t?.global===n,off=!!t?.releaseWithdrawn?.[n];
        const pins=Object.keys(t?.pins||{}).filter(id=>t.pins[id]===n);
        const effective=stores.filter(s=>t&&eff(t,s.id)===n).map(s=>s.id);
        const scopes=[...(global?['global']:[]),...(pins.length?['target']:[])];
        const trial=events.find(l=>t&&!off&&l.action==='publish'&&l.scope==='target'&&batchRows(l).some(r=>activeRow(l,r,t)));
        const phase=off?'已撤回':trial&&!global?(!trial.test?.pass?'待测试':!roles.every(k=>trial.signoff?.[k]?.pass)?'待验收':'试点中'):global?'全量生效':pins.length?'定向生效':events.some(l=>failures(t,l).length)?'发布异常':t&&history(t).includes(n)?'历史全量':'仅有记录';
        return {...g,phase,off,global,pins,effective,scopes,managed:t&&(off||scopes.length||history(t).includes(n)),name:t?.versions.find(v=>v.n===n)?.design?.name||events[0]?.name||t?.name||g.id};
      });
      const cols=['发布对象','版本','生效范围','待办进度','最近操作','操作'];
      const host=el.querySelector('[data-release-table]');
      BCTList.mount(host,{memory:listMemory,fields:[['all','关键词'],['name','对象名称'],['id','批次号'],['actor','操作人']],filters:[
        F('asset','内容',assetIds),F('scope','范围',[['target','指定店铺'],['global','全局']]),F('status','结果',['成功','部分失败','失败'])],columns:cols,empty:'暂无发布版本',rows:({field,search,match,values})=>{
        return rows.filter(g=>{
          if(kind==='template'&&!isTemplate(g.t))return false;
          if(kind==='page'&&!isPage(g.t))return false;
          if(!match('asset',g.id))return false;
          const matches=l=>{
            const storeNames=(l?l.rows.map(r=>r.id):g.effective).map(nameOf).join(' ');
            const words={name:[g.name,l?.name].join(' '),id:l?.id,actor:l?.actor};
            const text=(field==='all'?[...Object.values(words),storeNames,label(g.n),g.phase,actions[l?.action]].join(' '):String(words[field]||'')).toLowerCase();
            return search.split(/\s+/).every(w=>text.includes(w));
          };
          g.matched=g.events.filter(l=>match('scope',l.scope)&&match('status',status(l))&&matches(l));
          return g.matched.length||(!values.status.length&&match('scope',g.scopes)&&matches(null));
        });
      },row:g=>{
        const {t,n,key,managed,off,matched}=g,attrs=`data-t="${esc(g.id)}" data-n="${esc(n)}"`,latest=g.events[0];
        const scope=off?'已撤回':g.global?'全量':g.pins.length?`定向 ${g.pins.length} 店`:'未分发';
        const expanded=opened===key,work=g.events.flatMap(l=>tasks(t,l)).sort((a,b)=>a.rank-b.rank);
        const first=work[0],failed=new Set(work.flatMap(w=>(w.failed||[]).map(r=>r.id))).size;
        const progress=first?(first.rank===0?`分发失败 ${failed} 店`:first.text):'无';
        const shortcut=first?button(first.act,first.button,`data-id="${esc(first.l.id)}"`,true):'';
        const type=t?.kind==='page'?typeText(t.versions.find(v=>v.n===n)?.design?.types||t.types)||'页面':t?'模板':'历史对象';
        return `<tr><td>${esc(g.name)}<small style="display:block">${esc(type)}</small></td><td>${esc(label(n))}</td><td>${scope}</td><td>${progress}${work.length>1?`<br><small>另有 ${work.length-1} 项待办</small>`:''}</td><td>${latest?actions[latest.action]+' / '+status(latest)+(latest.at?'<br>'+esc(new Date(latest.at).toLocaleString('sv-SE')):'')+(rejected(latest)?`<br><small>${rejected(latest)}</small>`:''):'无批次记录'}</td><td><div class="bar">${shortcut}${button('detail',expanded?'收起详情':'查看详情',`data-id="${esc(key)}" aria-expanded="${expanded}"`)}${managed?(off?button('restore','恢复分发',attrs):`<details class="bct-more"><summary>更多</summary>${button('withdraw','整版撤回',attrs)}</details>`):''}</div></td></tr>`+
          (expanded?`<tr class="version-detail"><td colspan="${cols.length}"><strong>批次与操作记录</strong>${matched.length?matched.map(batchDetail).join(''):`<p>${latest?'当前筛选下无匹配批次.':'此版本已有分发状态, 未登记历史批次.'}</p>`}</td></tr>`:'');
      }});
      const bar=host.querySelector('.ops-filter-bar');
      const assetFilter=host.querySelector('#bctFilterassetFilter');
      if(bar&&assetFilter&&!bar.querySelector('[data-release-kind]')){
        const typeSelect=document.createElement('select');
        typeSelect.className='filter-select i18n-skip';
        typeSelect.dataset.releaseKind='1';
        typeSelect.setAttribute('aria-label','对象类型');
        typeSelect.innerHTML='<option value="all">全部类型</option><option value="template">模板</option><option value="page">页面</option>';
        typeSelect.value=kind;
        if(kind!=='all')typeSelect.classList.add('active');
        bar.insertBefore(typeSelect,assetFilter);
        typeSelect.onchange=()=>{
          listMemory.kind=typeSelect.value==='template'||typeSelect.value==='page'?typeSelect.value:'all';
          if(listMemory.values?.asset)listMemory.values.asset.length=0;
          listMemory.page=1;
          mountRecords(el);
        };
      }
    }
    function render(){
      root.innerHTML=`<div class="bct-release ops-page ops-page-stores">${style}<header class="ops-page-head"><h1 class="ops-title page-title">${publishing?'发布'+(selected?.kind==='page'?'页面':'模板')+'版本':'发布记录'}</h1>${publishing?`<div class="ops-head-actions"><a class="btn" href="#/templates/release">发布记录</a>${button('library','返回列表')}</div>`:''}</header>${ctx.demo?'<p>评审演示数据. 本页操作独立保存.</p>':''}<div role="status" ${msg?'':'hidden'}>${esc(msg)}</div>${publishing?publishView():records()}</div>`;
      const el=root.firstElementChild;
      if(!publishing)mountRecords(el);
      const drawer=el.querySelector('[data-withdraw-dialog]');
      if(drawer){
        drawer.showModal();
        drawer.addEventListener('cancel',e=>{e.preventDefault();closeWithdraw();});
      }
      el.onsubmit=e=>{
        e.preventDefault();const f=e.target, fields=new FormData(f), mode=f.dataset.stage;
        if(mode==='withdraw'&&pending?.mode===mode){
          const {t,n,whole,rows}=pending,reason=String(fields.get('reason')||'').trim();
          if(!reason){f.elements.reason.setCustomValidity('请填写撤回原因.');f.elements.reason.reportValidity();return;}
          if(whole){const log=toggle(t,n,false);if(!log)return;if(pending.fallback)t.global=pending.fallback;log.rows.forEach(r=>r.after=eff(t,r.id));log.reason=reason;}
          else {const origin=pending.log,global=origin.scope==='global';const current=owned(origin);if(current.length!==rows.length||current.some((r,i)=>r.id!==rows[i].id||r.after!==rows[i].after)||(global&&(!isGlobalRecord(origin)||references(t,n).length))){msg='分发范围或引用已变化, 请重新预览.';closeWithdraw();return;}
            if(global){t.global=null;delete t.globalBatch;}else current.forEach(r=>{delete t.pins[r.id];delete (t.pinBatch||{})[r.id];});const log=saveLog(t,n,'withdraw',global?'global':'target',current);log.reason=reason;log.parent=origin.id;}

        }else if(['test','sign'].includes(mode)&&pending?.mode===mode){
          const l=pending.log,reason=String(fields.get('reason')||'').trim(),entry={person:fields.get('person').trim(),evidence:fields.get('evidence').trim(),pass:fields.get('result')==='pass',at:new Date().toISOString()};
          if(rejected(l)||!entry.person||!entry.evidence||!fields.get('result')||(mode==='sign'&&(!l.test?.pass||!roles.includes(fields.get('role')))))return;
          if(!entry.pass&&!reason){f.elements.reason.setCustomValidity('请填写原因.');f.elements.reason.reportValidity();return;}
          if(!entry.pass)entry.reason=reason;
          if(mode==='test'){l.test=entry;l.signoff={};}else if(l.test?.pass)(l.signoff||={})[fields.get('role')]=entry;
          (l.assessments||=[]).push({...entry,role:fields.get('role')||'试点测试'});msg=entry.pass?'已登记此版本的结论.':'未通过. 请修订并重新试点.';
        }else return;
        ctx.save();if(mode==='withdraw')closeWithdraw();else {pending=null;render();}
      };
      el.oninput=e=>{
        if(e.target.name==='reason')e.target.setCustomValidity('');
        if(e.target.dataset.key==='search'){query=e.target.value;el.querySelector('[data-stores]').innerHTML=storeList();}
      };
      el.onchange=e=>{
        if(e.target.name==='result'){
          const reason=e.target.form?.elements.reason;
          if(reason){reason.required=e.target.value==='fail';reason.parentElement.hidden=!reason.required;reason.setCustomValidity('');}
          return;
        }
        const {key,store,filter:f}=e.target.dataset, val=e.target.value;
        if(!key && !store && !f || key==='search')return;
        if(key==='version')version=Number(val);
        if(key==='fallback'&&pending?.whole){pending.fallback=Number(val)||null;pending.rows.forEach(r=>r.after=pending.t.pins?.[r.id]!==pending.n?pending.t.pins?.[r.id]??pending.fallback:pending.fallback);el.querySelector('[data-withdraw-rows]').innerHTML=deltas(pending.rows);return;}
        if(key==='scope')scope=val;
        if(key==='sim')simulated=e.target.checked;
        if(store)e.target.checked?ids.add(store):ids.delete(store);
        msg='';review='';render();
      };
      el.onclick=e=>{
        const b=e.target.closest('button[data-do]');if(!b || b.disabled)return;
        const {do:act,id,t,n}=b.dataset;
        msg='';
        if(act==='detail'){opened=opened===id?null:id;render();Array.from(root.querySelectorAll('[data-do="detail"]')).find(x=>x.dataset.id===id)?.focus({preventScroll:true});return;}
        if(act==='library'){ctx.library(selected);return;}
        if(act==='records')publishing=false;
        if(act==='review'){
          if(selected.releaseWithdrawn?.[version])msg='版本已撤回, 请在发布记录中恢复分发.';
          else review=signature();
        }
        if(act==='cancel')review='';
        if(act==='publish')publish();
        if(act==='retry')retry(id);
        const log=logs().find(x=>x.id===id);
        if(act==='dismiss'&&pending?.mode==='withdraw'){closeWithdraw();return;}
        if(act==='dismiss')pending=null;
        if(['test','sign'].includes(act)&&log&&tasks(templates.find(x=>x.id===log.templateId),log).some(w=>w.act===act))pending={mode:act,log};
        if(act==='promote'&&log){selected=templates.find(x=>x.id===log.templateId);version=log.n;pilot=log;if(ready(log)){pending=null;scope='global';publishing=true;review='';}}
        if(act==='batchoff'&&log){
          const item=templates.find(x=>x.id===log.templateId);
          const rows=owned(log);
          if(rows.length||isGlobalRecord(log)){returnFocus={...b.dataset};pending={mode:'withdraw',t:item,n:log.n,whole:false,rows,log};}else msg='该批次当前已没有可撤回的分发.';
        }
        if(act==='restore'||act==='withdraw'){
          const item=templates.find(x=>String(x.id)===t),num=Number(n);
          if(item&&act==='restore'&&toggle(item,num,true))ctx.save();
          if(item&&act==='withdraw'){
            const rows=stores.filter(s=>eff(item,s.id)===num).map(s=>({id:s.id,before:num,after:item.global===num?null:item.global,detail:'停止此版本分发'}));
            returnFocus={...b.dataset};pending={mode:'withdraw',whole:true,t:item,n:num,rows};
          }
        }
        render();
        if(['test','sign'].includes(act)&&pending?.mode===act)root.querySelector('input[name="person"]')?.focus();
      };
    }
    function closeWithdraw(){
      pending=null;render();
      const trigger=[...root.querySelectorAll('[data-do]')].find(b=>returnFocus&&Object.entries(returnFocus).every(([k,v])=>b.dataset[k]===v));
      (trigger?.closest('details.bct-more')?.querySelector('summary')||trigger)?.focus({preventScroll:true});
      returnFocus=null;
    }
    render();
  };
})();
