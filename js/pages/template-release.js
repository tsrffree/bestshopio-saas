(function () {
  'use strict';
  const stores = window.BCTStores = window.BCTStores || [
    {id:'shop_lavender', name:'Lavender Labs'}, {id:'shop_folast', name:'Folast Studio'},
    {id:'shop_heyjune', name:'Hey June'}, {id:'shop_river', name:'River Remedy'}
  ];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);
  const label = (t,n) => n == null ? '未分发' : (window.BCTVersionLabel?.(t,n) || 'v' + n);
  const actions = {publish:'分发', withdraw:'撤回', restore:'恢复', retry:'重试', full:'改为全量'};
  const nameOf = id => stores.find(s => s.id === id)?.name || id;
  const eff = (t,id) => t.pins?.[id] ?? t.global ?? null;
  const template=t=>t&&t.kind!=='page';
  const shops=t=>!template(t)?stores:[...new Set([...stores.map(s=>s.id),...Object.keys(t.pins||{}),...Object.keys(t.bindingStamp||{})])].map(id=>({id,name:nameOf(id)}));
  const binding=(t,id)=>({mode:t.pins?.[id]!=null?'target':'global',n:eff(t,id)});
  const stamp=(t,id)=>t.bindingStamp?.[id]??t.pinBatch?.[id]??t.globalBatch??null;
  const touch=(t,id,key)=>{(t.bindingStamp||={})[id]=key;};
  const available=(t,n)=>n==null||(!t.releaseWithdrawn?.[n]&&t.versions.some(v=>v.n===n));
  function writeBinding(t,id,b,key,claim=false){
    t.pins||={};t.pinBatch||={};delete t.pinBatch[id];
    if(b.mode==='target'){t.pins[id]=b.n;if(claim)t.pinBatch[id]=key;}
    else delete t.pins[id];
    touch(t,id,key);
  }
  const history = t => [...new Set([...(t.globalHistory || []), t.global].filter(n => n != null))];
  const options = (entries, val) => entries.map(([id,text]) => `<option value="${esc(id)}" ${String(id) === String(val) ? 'selected' : ''}>${esc(text)}</option>`).join('');
  const button = (act,text,attrs='',primary=false) => `<button type="button" class="btn ${primary?'btn-primary':''}" data-do="${act}" ${attrs}>${esc(text)}</button>`;
  const list = (arr,fmt) => arr.length ? arr.map(fmt).join('') : '<p>暂无匹配项</p>';
  const section = (title,body) => `<section class="panel"><h3>${title}</h3>${body}</section>`;
  const status = l => l.rows.every(r=>r.skipped)&&l.rows.length?'已跳过':l.rows.some(r=>r.failed) ? (l.rows.every(r=>r.failed||r.skipped)?'失败':'部分失败') : '成功';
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
    const publishVersions=()=>ctx.templateModal?selected.versions.filter(v=>!selected.releaseWithdrawn?.[v.n]):selected.versions;
    let version = ctx.initialVersion || (selected&&publishVersions().reduce((a,v)=>Math.max(a,v.n),0));
    const ids = new Set();
    let opened=ctx.recordId&&ctx.initialVersion?JSON.stringify([ctx.recordId,String(ctx.initialVersion)]):null, returnFocus=null;
    const listMemory=ctx.recordId?{values:{asset:[ctx.recordId],scope:[],status:[]}}:{};
    const logs = () => (state.logs || []).filter(l=>actions[l.action] && Array.isArray(l.rows));
    const snapshot = () => selected?.versions?.find(v=>v.n===version);
    const batchRows=l=>[...l.rows,...logs().filter(x=>x.action==='retry'&&x.parent===l.id).flatMap(x=>x.rows)].filter(r=>!r.failed&&!r.skipped);
    const activeRow=(l,r,t)=>t?.pins?.[r.id]===l.n && ((!template(t)&&!t.pinBatch?.[r.id]) || t.pinBatch?.[r.id]===l.id);
    const promotable=(t,l)=>t&&t.global!==l.n&&!t.releaseWithdrawn?.[l.n]&&!rejected(l)&&l.test?.pass&&roles.every(k=>l.signoff?.[k]?.pass)&&batchRows(l).length>0&&l.rows.filter(r=>!r.skipped).every(r=>batchRows(l).some(x=>x.id===r.id)&&activeRow(l,r,t));
    const ready=l=>l&&l.n===version&&l.templateId===selected?.id&&promotable(selected,l);
    const references=(t,n)=>ctx.refs(t,n);
    const targets = () => (scope==='global'?shops(selected):stores).filter(s=>scope==='global' || ids.has(s.id));
    const after = (s) => scope==='global'&&!template(selected) ? selected.pins?.[s.id] ?? version : version;
    function changed(){
      return selected && (scope==='global' ? ready(pilot)&&selected.global!==version : template(selected)?targets().length>0:targets().some(s=>selected.pins?.[s.id]!==version));
    }
    function signature(){
      return JSON.stringify([version,scope,simulated,selected.global,targets().map(s=>[s.id,selected.pins?.[s.id],stamp(selected,s.id)])]);
    }
    const deltas = (rows,t=selected) => list(rows,r=>`<div class="row"><span>${esc(nameOf(r.id))}</span><span>${esc(label(t,r.before))} -> ${esc(label(t,r.after))} ${esc(r.detail)}</span></div>`);
    function previewRows(){
      if(template(selected))return targets().map(({id})=>{
        const b=binding(selected,id), skipped=scope==='target'&&b.n===version;
        return {id,before:b.n,beforeBinding:b,beforeStamp:stamp(selected,id),after:version,skipped,detail:skipped?'已生效相同版本, 跳过':scope==='target'?'固定到所选版本':b.mode==='target'?'取消定向, 并入全量':'跟随全量'};
      });
      return targets().map(s=>({id:s.id,before:eff(selected,s.id),beforeBinding:binding(selected,s.id),beforeStamp:stamp(selected,s.id),after:after(s),detail:scope==='global'
        ? (selected.pins?.[s.id]===version?'同版本定向合并到全量':selected.pins?.[s.id]!=null?'保留店铺固定版本':'跟随全局版本') : '固定到所选版本'}));
    }
    function storeList(){
      const matched = stores.filter(s=>`${s.name} ${s.id}`.toLowerCase().includes(query.toLowerCase().trim()));
      return list(matched,s=>`<label class="row"><span>${esc(s.name)}</span><input type="checkbox" data-store="${esc(s.id)}" ${ids.has(s.id)?'checked':''}></label>`);
    }
    function templateDistributeView(){
      const version=window.BCTTemplateFlow.canDistribute(selected);
      if(!version){
        const current=window.BCTTemplateFlow.phase(selected);
        const text=current==='frozen'?'这一版已分发给指定店铺. 请在分发管理里改为全量或撤回.'
          :current==='full'?'这一版已经是全量. 要分发下一版, 请先在编辑器发布为版本.'
          :current==='withdrawn'?'这次分发已撤回. 请先发布下一版, 再分发.'
          :'请先在编辑器把当前设计发布为版本. 店铺还不能用.';
        return section('分发', `<p>${text}</p><div class="bar">${button('records','分发管理')}${button('library','返回列表')}</div>`);
      }
      return section('分发到指定店铺', `<p><strong>${esc(label(selected,version.n))}</strong>. 分发范围默认是指定店铺. 确认后进入分发管理. 已有页面和 Flow 不变.</p><p>已选择 ${ids.size} 家店铺</p><input type="search" data-key="search" aria-label="搜索店铺" placeholder="搜索店铺名称或 ID" value="${esc(query)}"><div data-stores>${storeList()}</div>`)
        + `<div class="bar">${button('library','返回列表')}${button('distribute-confirm','确认分发',ids.size?'':'disabled',true)}</div>`;
    }
    function publishView(){
      if(template(selected)) return templateDistributeView();
      const v = snapshot(), d = v?.design || {};
      const isTpl=template(selected), confirmLabel=isTpl?'确认分发':'确认发布';
      if(isTpl&&!pilot)scope='target';
      if(!selected || !v) return section(isTpl?'暂无已冻结版本':'暂无已提交版本',isTpl?'<p>请先在编辑器把当前设计发布为版本. 店铺还不能用.</p>':'<p>请先提交页面版本.</p>');
      const rangeTitle=isTpl?(scope==='global'?'2. 分发到全量':'2. 分发到指定店铺'):'2. 选择发布范围';
      const rangeIntro=isTpl
        ? (scope==='global'?'<p>试点通过后, 把这一版开通给全部店铺. 分发只改变可用范围, 不改正在跑的内容.</p>'
          :'<p>只这几家店铺能用这一版. 试点通过后, 再到发布管理推广到全量. 分发只开通已有版本, 不改正在跑的内容.</p>')
        : `<div class="bar"><label>范围 <select data-key="scope">${options([['global','全局发布'],['target','指定店铺']],scope)}</select></label></div>`;
      return section('1. 选择已提交版本',`<div class="bar"><label>版本 <select data-key="version" ${pilot&&scope==='global'?'disabled':''}>${options([...publishVersions()].sort((a,b)=>b.n-a.n).map(x=>[x.n,label(selected,x.n)]),version)}</select></label><strong>${esc(identity(selected,d))}</strong></div>
        <p>${selected.kind==='page'?'行业: '+esc(d.industry || '-')+' / ':''}页型: ${esc(typeText(d.types) || '-')} / 模块: ${esc(Array.isArray(d.blocks)?d.blocks.length:Object.values(d.blocks || {}).flat().length)}</p><p>版本说明: ${esc(v.note || '无')}</p>${d.brief?.owner||d.brief?.goal?`<p>需求: ${esc(d.brief.owner)} ${esc(d.brief.goal)}</p>`:''}`) +
        section(rangeTitle,rangeIntro+
          (scope==='target'?`<p>已选择 ${ids.size} 家店铺</p><input type="search" data-key="search" aria-label="搜索店铺" placeholder="搜索店铺名称或 ID" value="${esc(query)}"><div data-stores>${storeList()}</div><label><input type="checkbox" data-key="sim" ${simulated?'checked':''}>模拟一项依赖检查失败, 可在记录中重试</label>`:`<p>全量推广须从该固定版本已通过测试和三方验收的试点批次发起. ${selected.kind==='page'?'其他定向版本保持不变.':'所有店铺定向都将并入本次全量.'} ${selected.kind==='page'?'新店初始化使用推广后的页面版本. 已有店铺的页面不受影响.':'模板分发只改变可用范围, 不改变默认页面配置和 Live Flow.'}</p>`)) +
        (ctx.templateModal
          ? (review?section('3. 店铺差异预览',deltas(previewRows())):'')+`<footer class="modal-foot">${button(review?'cancel':'close-modal',review?'返回调整':'取消')}${review?button('publish',confirmLabel,'',true):button('review','预览差异',!changed()?'disabled':'',true)}</footer>`
          : section('3. 店铺差异预览', review ? deltas(previewRows()) + `<div class="bar">${button('cancel','返回调整')}${button('publish',confirmLabel,'',true)}</div>` :
            button('review','预览差异',!changed()?'disabled':'',true)));
    }
    function saveLog(t,n,action,sc,rows){
      const log={id:crypto.randomUUID(),at:new Date().toISOString(),actor:'中台演示账号',name:t.versions.find(v=>v.n===n)?.design.name||t.name,templateId:t.id,n,action,scope:sc,rows};
      (state.logs ||= []).unshift(log);return log;
    }
    function publish(){
      if(!snapshot() || selected.releaseWithdrawn?.[version] || !changed() || !review || review!==signature()){review='';msg=(template(selected)?'分发':'发布')+'范围或版本已变化, 请重新预览.';return;}
      const t=selected, rows=previewRows();
      t.pins ||= {};
      if(template(t)){
        const log=saveLog(t,version,'publish',scope,rows);
        if(scope==='global'){
          log.beforeDefault=t.global??null;log.parent=pilot.id;
          t.globalHistory=[...new Set([...history(t),version])];t.global=version;t.globalBatch=log.id;t.defaultStamp=log.id;
        }
        const failId=scope==='target'&&simulated&&rows.find(r=>!r.skipped)?.id;
        rows.forEach(r=>{
          if(r.skipped)return;
          if(r.id===failId){r.failed=true;r.after=r.before;r.detail='依赖检查失败';return;}
          writeBinding(t,r.id,{mode:scope,n:version},log.id,true);
        });
      }else{
      const beforeDefault=t.global??null;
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
      else {log.beforeDefault=beforeDefault;log.parent=pilot.id;t.globalBatch=log.id;}
      rows.filter(r=>!r.failed&&(scope==='target'||t.pins[r.id]==null)).forEach(r=>touch(t,r.id,log.id));
      }
      ctx.save();publishing=false;review='';msg=(template(t)?'分发':'发布')+'结果已记录.';
      if(ctx.onPublished){ctx.onPublished();return;}
      if(location.hash.startsWith('#/templates/publish/'))location.hash='/templates/release';
    }
    const canRetry=(t,l,r)=>(r.beforeBinding&&binding(t,r.id).mode===r.beforeBinding.mode&&eff(t,r.id)===r.beforeBinding.n&&stamp(t,r.id)===r.beforeStamp&&eff(t,r.id)!==l.n);
    function retry(key){
      const l=logs().find(x=>x.id===key), t=templates.find(x=>x.id===l?.templateId);
      if(!t || !t.versions.some(v=>v.n===l.n) || rejected(l) || !l.rows.some(r=>r.failed)) return;
      if(t.releaseWithdrawn?.[l.n]){msg='版本已撤回, 请先恢复.';return;}
      let blocked=false;const retried=[];
      l.rows.filter(r=>r.failed).forEach(r=>{
        if(batchRows(l).some(x=>x.id===r.id))return;
        if(template(t)){
          const b=binding(t,r.id);
          if(!canRetry(t,l,r)){blocked=true;return;}
          retried.push({id:r.id,before:b.n,beforeBinding:b,after:l.n,detail:'重试成功'});
          writeBinding(t,r.id,{mode:'target',n:l.n},l.id,true);return;
        }
        if(!canRetry(t,l,r)){blocked=true;return;}
        const newer=logs().slice(0,logs().findIndex(x=>x.id===l.id));
        if(newer.some(x=>x.templateId===t.id&&x.parent!==l.id&&x.rows.some(row=>row.id===r.id&&!row.failed))){blocked=true;return;}
        if((t.pins?.[r.id]??null)!==r.expectedPin && t.pins?.[r.id]!==l.n){blocked=true;return;}
        touch(t,r.id,l.id);retried.push({id:r.id,before:eff(t,r.id),beforeBinding:binding(t,r.id),after:l.n,detail:'重试成功'});(t.pins ||= {})[r.id]=l.n;(t.pinBatch||={})[r.id]=l.id;
      });
      if(retried.length)saveLog(t,l.n,'retry','target',retried).parent=l.id;
      ctx.save();msg=blocked?'部分店铺的固定版本已变化, 请重新选择'+(template(t)?'分发':'发布')+'范围.':'失败店铺已重试, 原记录已更新.';
    }
    function restoreLegacy(t,n){
      const old=t.releaseWithdrawn?.[n];if(!old)return;
      const before=shops(t).map(s=>({id:s.id,before:eff(t,s.id)})),h=history(t),mark=crypto.randomUUID(),isTpl=template(t);
      t.pins||={};
      if(old.eligible)t.globalHistory=[...new Set([...h,n])];
        const unchangedDefault=old.defaultAfter===(t.defaultStamp??null);
        if(old.current && t.global==null&&(!isTpl||(old.mark&&t.defaultStamp===old.mark))){t.global=n;delete t.globalBatch;if(isTpl){t.defaultStamp=mark;}}
        (old.pins||[]).forEach(id=>{if(t.pins[id]==null&&(!isTpl||(unchangedDefault&&old.mark&&stamp(t,id)===old.mark))){t.pins[id]=n;if(isTpl)touch(t,id,mark);}});
        delete t.releaseWithdrawn[n];
      const log=saveLog(t,n,'restore',old.eligible?'global':'target',
        before.filter(r=>old.eligible || old.pins.includes(r.id)).map(r=>({...r,after:eff(t,r.id),detail:''})));
      msg='已恢复可用范围, 保留后续分发的版本.';
      return log;
    }
    function panelForm(l){
      if(!l)return '';
      const t=templates.find(x=>x.id===l.templateId), tested=l.test;
      const names=batchRows(l).filter(r=>activeRow(l,r,t)).map(r=>nameOf(r.id));
      return section('登记三方验收',`<p>${esc(l.name||t.name)} ${esc(label(t,l.n))} / ${esc(names.join(' / '))}</p>
        <form data-stage="sign" data-log="${esc(l.id)}"><p>测试证据: ${esc(tested?.evidence||'尚未收到试点测试结果. 三方验收不代替测试.')}</p>
        <label>验收角色 <select name="role">${options(roles.map(x=>[x,x]),roles.find(k=>!l.signoff?.[k]?.pass))}</select></label>
        <label>验收人 <input name="person" required></label><label>验收说明 <input name="evidence" required></label>
        <label>结论 <select required name="result"><option value="">请选择</option><option value="pass">通过</option><option value="fail">验收驳回</option></select></label>
        <label data-reject-reason hidden>原因 <textarea name="reason" maxlength="500"></textarea></label>
        <button class="btn btn-primary">保存结论</button> ${button('dismiss','取消')}</form>`);
    }
    function withdrawView(p){
      const candidates=p.choices,log=p.log,t=p.t,refs=references(t,p.n);
      const blocked=refs.length?'此版本仍被引用: '+refs.join(' / '):!log?(candidates.length?'请选择要撤回的分发批次.':'没有可安全撤回的批次. 当前分发已变化或缺少分发前快照.'):'';
      const picker=candidates.length>1?`<label>分发批次 <select data-key="withdrawBatch">${options([['','请选择'],...candidates.map(l=>[l.id,(l.scope==='global'?'全量':'定向')+' / '+(l.at||'时间未登记')+' / '+l.id])],log?.id||'')}</select></label>`:'';
      return `<dialog class="bct-drawer" data-withdraw-dialog aria-labelledby="bct-withdraw-title"><form data-stage="withdraw"><h2 id="bct-withdraw-title">确认撤回分发?</h2><p>${esc(identity(t,t.versions.find(v=>v.n===p.n)?.design))} ${esc(label(t,p.n))}</p>${picker}
        ${blocked?`<p class="bct-blocked">${esc(blocked)}</p>`:`<p>仅撤回所选批次. 各店恢复分发前的绑定, 没有前版时将未分发. 已被后续分发覆盖的店铺保持不变.</p>${log.scope==='global'?'<p>全量默认: '+esc(label(t,p.n))+' -> '+esc(label(t,log.beforeDefault))+'</p>':''}
        ${deltas(p.rows,t)}<p>已创建页面与 Live Flow 不变.</p><label>撤回原因 <textarea required name="reason" maxlength="500" rows="3"></textarea></label>`}
        <footer>${button('dismiss','取消')}${blocked?'':'<button class="btn btn-primary">确认撤回</button>'}</footer></form></dialog>`;
    }
    function owned(l){
      const t=templates.find(x=>x.id===l?.templateId);
      if(!t||!['publish','retry'].includes(l.action))return [];
      const global=l.scope==='global',key=l.action==='retry'?l.parent:l.id;
        if(global&&!isGlobalRecord(l))return [];
        return (l.action==='publish'?batchRows(l):l.rows).filter(r=>{
          const b=r.beforeBinding;
          return !r.failed&&!r.skipped&&b&&Object.hasOwn(b,'n')&&(b.mode==='global'||(b.mode==='target'&&b.n!=null&&available(t,b.n)))&&stamp(t,r.id)===key&&
            (global?t.pins?.[r.id]==null:t.pins?.[r.id]===l.n&&t.pinBatch?.[r.id]===key);
        }).map(r=>({id:r.id,before:l.n,restoreBinding:r.beforeBinding,after:r.beforeBinding.mode==='target'?r.beforeBinding.n:global?l.beforeDefault:t.global??null,
          detail:r.beforeBinding.mode==='target'?'恢复分发前定向':'恢复跟随全量'}));
    }
    const isGlobalRecord=l=>l?.scope==='global'&&l.action==='publish'&&templates.some(t=>t.id===l.templateId&&t.globalBatch===l.id&&t.global===l.n&&Object.hasOwn(l,'beforeDefault')&&available(t,l.beforeDefault)&&batchRows(l).every(r=>r.beforeBinding&&Object.hasOwn(r.beforeBinding,'n')));
    const failures=(t,l)=>t&&!t.releaseWithdrawn?.[l.n]&&!rejected(l)&&l.action==='publish'&&l.scope==='target'
      ?l.rows.filter(r=>r.failed&&canRetry(t,l,r)&&!batchRows(l).some(x=>x.id===r.id)):[];
    const activeTrial=(t,l)=>t&&!t.releaseWithdrawn?.[l.n]&&l.action==='publish'&&l.scope==='target'&&batchRows(l).some(r=>activeRow(l,r,t));
    function templatePhase(t,n,off){
      const rel=window.BCTTemplateFlow.releaseOf(t);
      if(off||t?.releaseWithdrawn?.[n]||(rel&&rel.n===Number(n)&&rel.withdrawn)) return '已撤回';
      if(rel&&rel.n===Number(n)) return rel.scope==='full'?'全量生效':'指定店铺';
      if(t?.global===n) return '全量生效';
      return '未分发';
    }
    function templateWithdrawView(p){
      return `<dialog class="bct-drawer" data-withdraw-dialog aria-labelledby="bct-withdraw-title"><form data-stage="template-withdraw"><h2 id="bct-withdraw-title">确认撤回这次分发?</h2><p>${esc(window.BCTTemplateFlow.rollbackText(p.t))}</p><p>已创建的页面和 Flow 不变.</p><footer>${button('dismiss','取消')}<button class="btn btn-primary">确认撤回</button></footer></form></dialog>`;
    }
    function tasks(t,l){
      const failed=failures(t,l);
      const work=failed.length?[{l,act:'retry',button:'重试失败店铺',rank:0,failed}]:[];
      if(template(t)) return work;
      if(!activeTrial(t,l)||rejected(l)||t.global===l.n)return work;
      {
        const count=roles.filter(k=>l.signoff?.[k]?.pass).length;
        if(count<3)work.push({l,act:'sign',button:'三方验收',text:`待验收 ${count}/3${l.test?.pass?'':' / 待测试结果'}`,rank:2});
        else if(promotable(t,l))work.push({l,act:'promote',button:'推广到全量',text:'可推广',rank:3});
      }
      return work;
    }
    function batchDetail(l){
      const t=templates.find(x=>x.id===l.templateId);
          const trial=t&&l.action==='publish'&&l.scope==='target', attr=`data-id="${esc(l.id)}"`;
          return `<details open><summary>${actions[l.action]} / ${l.scope==='global'?'全量':'指定店铺'} / ${status(l)} / ${esc(l.at?new Date(l.at).toLocaleString('sv-SE'):'时间未登记')}</summary><p>操作人: ${esc(l.actor||'历史记录未登记')} / 批次: ${esc(l.id)} ${l.parent?' / 关联批次: '+esc(l.parent):''} ${esc(l.reason||'')}</p>`+
            deltas(l.rows,t)+
            (template(t)&&!t.release&&['publish','retry'].includes(l.action)&&l.rows.some(r=>!r.failed&&!r.skipped&&!r.beforeBinding)?'<p>历史记录缺少绑定快照, 对应店铺不支持按批次恢复.</p>':'')+
            (template(t)&&l.action==='publish'&&l.rows.some(r=>r.failed&&!batchRows(l).some(x=>x.id===r.id)&&!canRetry(t,l,r))?'<p>失败店铺已发生变化或缺少原始绑定, 不可直接重试.</p>':'')+
            (trial&&!template(t)?`<p>测试: ${l.test?esc(l.test.person+' / '+(l.test.pass?'通过':'不通过')+' / '+l.test.evidence):'待测试'} / 验收: ${['产品','设计','运营'].map(k=>k+': '+(l.signoff?.[k]?esc(l.signoff[k].person)+(l.signoff[k].pass?' 通过':' 不通过'):'待验收')).join(' / ')}</p>`:'')+
            (!template(t)&&l.assessments?.length?`<details><summary>测试与验收历史</summary>${l.assessments.map(a=>`<p>${esc(a.role)} / ${esc(a.person)} / ${a.pass?'通过':a.role==='试点测试'?'测试不通过':'验收驳回'} / ${esc(a.evidence)}${a.reason?' / 原因: '+esc(a.reason):''} / ${esc(new Date(a.at).toLocaleString())}</p>`).join('')}</details>`:'')+
            (!template(t)&&rejected(l)?`<p class="bct-blocked">${rejected(l)}: 本批次不可推广. 可撤回批次或发布为新版本.</p>`:'')+
            tasks(t,l).map(w=>button(w.act,w.button,attr)).join('')+(template(t)?'':(owned(l).length||isGlobalRecord(l)?button('batchoff',l.scope==='global'?'撤回此次全量分发':'撤回本批次生效店铺',attr):''))+'</details>';
    }
    function records(){
      const extra=!pending?'':pending.mode==='template-withdraw'?templateWithdrawView(pending):pending.mode==='withdraw'?withdrawView(pending):panelForm(pending.log);
      return '<div data-release-table class="bct-release-list"></div>'+(extra||'');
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
        if(template(t)||history(t).includes(n)||Object.values(t.pins||{}).includes(n)||t.releaseWithdrawn?.[n])group(t.id,n);
      }));
      const rows=[...groups.values()].map(g=>{
        const {t,n,events}=g,global=t?.global===n,off=!!t?.releaseWithdrawn?.[n];
        const pins=Object.keys(t?.pins||{}).filter(id=>t.pins[id]===n);
        const effective=shops(t).filter(s=>t&&eff(t,s.id)===n).map(s=>s.id);
        const scopes=[...(global?['global']:[]),...(pins.length?['target']:[])];
        const trial=events.find(l=>t&&!off&&l.action==='publish'&&l.scope==='target'&&batchRows(l).some(r=>activeRow(l,r,t)));
        const phase=template(t)?templatePhase(t,n,off):(off?'已撤回':trial&&!global?(!trial.test?.pass?'待测试':!roles.every(k=>trial.signoff?.[k]?.pass)?'待验收':'试点中'):global?'全量生效':pins.length?'定向生效':events.some(l=>failures(t,l).length)?'分发异常':t&&history(t).includes(n)?'历史全量':'仅有记录');
        const pubs=events.filter(l=>l.action==='publish').map(l=>Date.parse(l.at));
        const firstAt=pubs.length&&pubs.every(Number.isFinite)?Math.min(...pubs):Infinity;
        return {...g,firstAt,phase,off,global,pins,effective,scopes,managed:t&&(off||scopes.length||history(t).includes(n)),name:t?.versions.find(v=>v.n===n)?.design?.name||events[0]?.name||t?.name||g.id};
      }).sort((a,b)=>a.firstAt===b.firstAt?(a.key<b.key?-1:a.key>b.key?1:0):a.firstAt-b.firstAt);
      const cols=['分发对象','对象类型','版本','生效范围','待办进度','首次分发时间','最近操作','操作'];
      const objectKind=t=>!t?'历史对象':t.kind==='page'?'页面':'模板';
      const host=el.querySelector('[data-release-table]');
      BCTList.mount(host,{memory:listMemory,fields:[['all','关键词'],['name','对象名称'],['id','批次号'],['actor','操作人']],filters:[
        F('asset','内容',assetIds),F('scope','批次范围',[['target','指定店铺'],['global','全量']]),F('status','批次结果',['成功','部分失败','失败','已跳过'])],columns:cols,empty:'暂无分发记录',rows:({field,search,match,values})=>{
        return rows.filter(g=>{
          if(kind==='template'&&!isTemplate(g.t))return false;
          if(kind==='page'&&!isPage(g.t))return false;
          if(!match('asset',g.id))return false;
          const matches=l=>{
            const storeNames=(l?l.rows.map(r=>r.id):g.effective).map(nameOf).join(' ');
            const words={name:[g.name,l?.name].join(' '),id:l?.id,actor:l?.actor};
            const text=(field==='all'?[...Object.values(words),storeNames,label(g.t,g.n),g.phase,actions[l?.action]].join(' '):String(words[field]||'')).toLowerCase();
            return search.split(/\s+/).every(w=>text.includes(w));
          };
          g.matched=g.events.filter(l=>match('scope',l.scope)&&match('status',status(l))&&matches(l));
          return g.matched.length||(!values.status.length&&!values.scope.length&&matches(null));
        });
      },row:g=>{
        const {t,n,key,managed,off,matched}=g,attrs=`data-t="${esc(g.id)}" data-n="${esc(n)}"`,latest=g.events[0];
        const rel=template(t)?window.BCTTemplateFlow.releaseOf(t):null;
        const live=!!(rel&&rel.n===Number(n)&&!rel.withdrawn);
        const scope=template(t)
          ?(off||(rel&&rel.n===Number(n)&&rel.withdrawn)?'已撤回':live&&rel.scope==='full'?'全量':live?`指定 ${rel.shops?.length||g.pins.length} 店`:(g.global?'全量':'未分发'))
          :(off?'已撤回':g.global?(g.pins.length?`全量<br><small>另有定向 ${g.pins.length} 店</small>`:'全量'):g.pins.length?`定向 ${g.pins.length} 店`:'未分发');
        const expanded=opened===key,work=g.events.flatMap(l=>tasks(t,l)).sort((a,b)=>a.rank-b.rank);
        const first=work[0],failed=new Set(work.flatMap(w=>(w.failed||[]).map(r=>r.id))).size;
        const progress=template(t)
          ?(rel&&rel.n===Number(n)?(rel.withdrawn?'已撤回':rel.scope==='full'?'已全量':'可改为全量'):'无')
          :(first?(first.rank===0?`分发失败 ${failed} 店`:first.text):g.events.some(l=>activeTrial(t,l)&&!rejected(l)&&!l.test?.pass&&t.global!==n)?'待测试结果':'无');
        const shortcut=template(t)
          ?(live?(rel.scope==='target'?button('full','改为全量',attrs,true):'')+button('withdraw','撤回',attrs):'')
          :(first?button(first.act,first.button,`data-id="${esc(first.l.id)}"`,true):'');
        const managedButtons=template(t)?'':(managed?(off?button('restore','恢复分发',attrs):button('withdraw','撤回',attrs)):'');
        return `<tr><td><strong>${esc(g.name)}</strong></td><td>${esc(objectKind(t))}</td><td>${esc(label(t,n))}</td><td>${scope}</td><td>${progress}${!template(t)&&work.length>1?`<br><small>另有 ${work.length-1} 项待办</small>`:''}</td><td>${Number.isFinite(g.firstAt)?esc(new Date(g.firstAt).toLocaleString('sv-SE')):g.events.length||managed?'时间未登记':'尚未分发'}</td><td>${latest?actions[latest.action]+' / '+status(latest)+(latest.at?'<br><small>'+esc(new Date(latest.at).toLocaleString('sv-SE'))+'</small>':'')+(rejected(latest)&&!template(t)?`<br><small>${rejected(latest)}</small>`:''):'无批次记录'}${latest&&matched.length&&!matched.includes(latest)?'<small class="bct-action-note">匹配的是较早批次</small>':''}</td><td><div class="bct-list-actions">${shortcut}${button('detail',expanded?'收起详情':'查看详情',`data-id="${esc(key)}" aria-expanded="${expanded}"`)}${managedButtons}</div></td></tr>`+
          (expanded?`<tr class="version-detail"><td colspan="${cols.length}"><strong>批次与操作记录</strong>${matched.length?matched.map(batchDetail).join(''):`<p>${latest?'当前筛选下无匹配批次.':'此版本未登记历史批次.'}</p>`}</td></tr>`:'');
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
      root.innerHTML=`<div class="bct-release ops-page ops-page-stores">${style}<header class="ops-page-head"><h1 class="ops-title page-title">${publishing?(template(selected)?'分发':'发布页面版本'):'分发管理'}</h1>${publishing?`<div class="ops-head-actions"><a class="btn" href="#/templates/release">分发管理</a>${button('library','返回列表')}</div>`:''}</header><div role="status" ${msg?'':'hidden'}>${esc(msg)}</div>${publishing?publishView():records()}</div>`;
      const el=root.firstElementChild;
      if(ctx.templateModal)el.querySelector('.ops-page-head').hidden=true;
      if(!publishing)mountRecords(el);
      const drawer=el.querySelector('[data-withdraw-dialog]');
      if(drawer){
        drawer.showModal();
        drawer.addEventListener('cancel',e=>{e.preventDefault();closeWithdraw();});
      }
      el.onsubmit=e=>{
        e.preventDefault();const f=e.target, fields=new FormData(f), mode=f.dataset.stage;
        if(mode==='withdraw'&&pending?.mode===mode){
          const {t,n,log:origin,rows}=pending;
          if(!origin||references(t,n).length)return;
          const reason=String(fields.get('reason')||'').trim();
          if(!reason){f.elements.reason.setCustomValidity('请填写撤回原因.');f.elements.reason.reportValidity();return;}
          const global=origin.scope==='global',current=owned(origin);
          if(JSON.stringify(current)!==JSON.stringify(rows)||(!current.length&&!global)||(global&&!isGlobalRecord(origin))){msg='分发范围已变化, 请重新预览.';closeWithdraw();return;}
          const log=saveLog(t,n,'withdraw',origin.scope,current);log.reason=reason;log.parent=origin.id;
          if(global){t.global=origin.beforeDefault;delete t.globalBatch;t.defaultStamp=log.id;}
          current.forEach(r=>writeBinding(t,r.id,r.restoreBinding,log.id));
        }else if(mode==='template-withdraw'&&pending?.mode===mode){
          const result=window.BCTTemplateFlow.withdraw(state,pending.t,'撤回这次分发');
          if(!result.ok){msg='撤回后不能再退更早的版本.';closeWithdraw();return;}
          msg=result.previous==null?'已撤回. 这些店不再有这个模板.':'已撤回. 店铺已退回 '+label(pending.t,result.previous)+'.';
        }else if(mode==='sign'&&pending?.mode===mode){
          const l=pending.log,reason=String(fields.get('reason')||'').trim(),entry={person:fields.get('person').trim(),evidence:fields.get('evidence').trim(),pass:fields.get('result')==='pass',at:new Date().toISOString()};
          if(rejected(l)||!entry.person||!entry.evidence||!fields.get('result')||(mode==='sign'&&(!activeTrial(templates.find(t=>t.id===l.templateId),l)||!roles.includes(fields.get('role')))))return;
          if(!entry.pass&&!reason){f.elements.reason.setCustomValidity('请填写原因.');f.elements.reason.reportValidity();return;}
          if(!entry.pass)entry.reason=reason;
          (l.signoff||={})[fields.get('role')]=entry;
          (l.assessments||=[]).push({...entry,role:fields.get('role')});msg=entry.pass?'已登记此版本的结论.':'未通过. 请修订并重新试点.';
        }else return;
        ctx.save();if(mode==='withdraw'||mode==='template-withdraw')closeWithdraw();else {pending=null;render();}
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
        if(key==='withdrawBatch'&&pending?.mode==='withdraw'){pending.log=pending.choices.find(l=>l.id===val);pending.rows=pending.log?owned(pending.log):[];render();return;}
        if(key==='scope')scope=val;
        if(key==='sim')simulated=e.target.checked;
        if(store)e.target.checked?ids.add(store):ids.delete(store);
        msg='';review='';render();
      };
      el.onclick=e=>{
        const b=e.target.closest('button[data-do]');if(!b || b.disabled)return;
        const {do:act,id,t,n}=b.dataset;
        if(act==='trial'){
          const item=templates.find(x=>x.id===t);
          if(!template(item)||!available(item,Number(n)))return;
          selected=item;version=Number(n);publishing=true;scope='target';pilot=null;
          pending=null;ids.clear();query='';simulated=false;review='';msg='';render();return;
        }
        if(act==='close-modal'){ctx.onClose?.();return;}
        msg='';
        if(act==='detail'){opened=opened===id?null:id;render();Array.from(root.querySelectorAll('[data-do="detail"]')).find(x=>x.dataset.id===id)?.focus({preventScroll:true});return;}
        if(act==='library'){ctx.library(selected);return;}
        if(act==='records')publishing=false;
        if(act==='distribute-confirm'){
          const result=window.BCTTemplateFlow.distribute(state,selected,[...ids]);
          if(!result.ok) msg='请选择指定店铺.';
          else {ctx.save(); location.hash='#/templates/release'; return;}
        }
        if(act==='full'){
          const item=templates.find(x=>x.id===t);
          const result=item&&window.BCTTemplateFlow.makeFull(state,item);
          if(!result?.ok) msg='当前不能改为全量.';
          else {ctx.save(); msg='已改为全量. 所有店铺使用这一版, 包括这次先发给指定店铺的范围.';}
        }
        if(act==='review'){
          if(selected?.releaseWithdrawn?.[version])msg='版本已撤回, 请在分发管理中恢复分发.';
          else review=signature();
        }
        if(act==='cancel')review='';
        if(act==='publish'){publish();if(ctx.templateModal&&!publishing)return;}
        if(act==='retry')retry(id);
        const log=logs().find(x=>x.id===id);
        if(act==='dismiss'&&(pending?.mode==='withdraw'||pending?.mode==='template-withdraw')){closeWithdraw();return;}
        if(act==='dismiss')pending=null;
        if(act==='sign'&&log&&tasks(templates.find(x=>x.id===log.templateId),log).some(w=>w.act===act))pending={mode:act,log};
        if(act==='promote'&&log&&!template(templates.find(x=>x.id===log.templateId))){selected=templates.find(x=>x.id===log.templateId);version=log.n;pilot=log;if(ready(log)){pending=null;scope='global';publishing=true;review='';}}
        if(act==='restore'){
          const item=templates.find(x=>x.id===t);
          if(template(item)) msg='撤回后不能再退更早的版本.';
          else if(item&&restoreLegacy(item,Number(n))) ctx.save();
        }
        if(act==='batchoff'||act==='withdraw'){
          const item=templates.find(x=>x.id===(log?.templateId||t)),num=log?.n??Number(n);
          if(template(item)){
            const rel=window.BCTTemplateFlow.releaseOf(item);
            if(!rel||rel.withdrawn||rel.n!==num) msg='撤回后不能再退更早的版本.';
            else {returnFocus={...b.dataset}; pending={mode:'template-withdraw',t:item,rel};}
          }else{
            const choices=logs().filter(l=>l.templateId===item.id&&l.n===num&&l.action==='publish'&&(owned(l).length||isGlobalRecord(l)));
            const origin=act==='batchoff'?choices.find(l=>l.id===(log.action==='retry'?log.parent:log.id)):choices.length===1?choices[0]:null;
            returnFocus={...b.dataset};pending={mode:'withdraw',t:item,n:num,choices,log:origin,rows:origin?owned(origin):[]};
          }
        }
        render();
        if(act==='sign'&&pending?.mode===act)root.querySelector('input[name="person"]')?.focus();
      };
    }
    function closeWithdraw(){
      pending=null;render();
      const trigger=[...root.querySelectorAll('[data-do]')].find(b=>returnFocus&&Object.entries(returnFocus).every(([k,v])=>b.dataset[k]===v));
      trigger?.focus({preventScroll:true});
      returnFocus=null;
    }
    render();
  };
})();
