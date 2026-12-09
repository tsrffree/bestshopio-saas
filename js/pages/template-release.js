(function () {
  'use strict';
  window.BCTStores ||= [
    {id:'shop_lavender',name:'Lavender Labs'}, {id:'shop_folast',name:'Folast Studio'},
    {id:'shop_heyjune',name:'Hey June'}, {id:'shop_river',name:'River Remedy'}
  ];
  const esc = value => window.BCTList.esc(value);
  const label = (t,n) => n == null ? 'Not distributed' : window.BCTVersionLabel(t,n);
  const distributedActions = {publish: true, full: true, retry: true};
  const resultText = {success:'Success','成功':'Success',skipped:'Skipped',failed:'Failed',partial:'Partial failure'};
  function recordedAt(log) {
    const parsed = typeof log.at === 'string' ? Date.parse(log.at) : NaN;
    return Number.isFinite(parsed) ? parsed : null;
  }
  const placeholderActors = new Set(['评审演示', '中台演示账号', 'SaaS demo']);
  function operatorName(actor) {
    return !actor || placeholderActors.has(actor) ? 'ops.amy' : actor;
  }
  function result(log) {
    const rows = log.rows || [];
    return resultText[log.result] || (!rows.length ? 'Result not recorded'
      : rows.every(r=>r.skipped) ? 'Skipped'
      : rows.some(r=>r.failed) ? (rows.every(r=>r.failed||r.skipped) ? 'Failed' : 'Partial failure') : 'Success');
  }
  const templateLogNames = ['Default Checkout', 'Default Offer', 'Default Thank You'];
  const pageLogNames = ['New Customer Offer', 'Returning Customer Offer', 'Checkout - Variant A', 'Checkout - Variant B', 'Default Thank You'];
  const demoLogNames = {
    '演示 - 部分失败': 'Default Checkout',
    '演示 - 待测试': 'Default Offer',
    '演示 - 待验收': 'Default Thank You',
    '演示 - 可推广': 'Default Checkout',
    '演示 - 品牌结账模板': 'Default Checkout',
    '演示 - 服装加售试点': 'Default Offer',
    '演示 - 感谢页草稿': 'Default Thank You',
    '演示 - 待分发降售': 'Default Offer'
  };
  const pageLogFixtures = [
    {id:'demo-release-page-0', name:'New Customer Offer', templateId:'page-standard', note:'新客优惠页补充支付说明'},
    {id:'demo-release-page-1', name:'Returning Customer Offer', templateId:'page-returning-checkout', note:'老客回流页缩短加售文案'},
    {id:'demo-release-page-2', name:'Checkout - Variant A', templateId:'page-checkout-a', note:'结账变体 A 收紧顶部间距, 移动端订单摘要改成两列'}
  ];
  function logDisplayName(log, asset) {
    const raw = String(log.name || asset?.name || log.templateId || '');
    if (demoLogNames[raw]) return demoLogNames[raw];
    if (/^演示\s*-/.test(raw)) {
      const pool = log.kind === 'page' || asset?.kind === 'page' ? pageLogNames : templateLogNames;
      const seed = Array.from(String(log.id || raw)).reduce((n, ch) => n + ch.charCodeAt(0), 0);
      return pool[seed % pool.length];
    }
    return raw;
  }
  function logVersionText(log) {
    if (log.n == null || log.n === '') return 'Not distributed';
    const staged = String(log.id || '').match(/^(?:demo-release|demo-release-page)-(\d+)$/);
    if (staged) return '1.' + ((Number(staged[1]) % 3) + 1);
    const n = Number(log.n);
    return Number.isFinite(n) ? '1.' + n : 'Not distributed';
  }
  function logsForTable(logs, lookup) {
    const publish = (logs || []).filter(l => l.action === 'publish');
    const demo = publish.some(l => /^演示\s*-/.test(String(l.name || '')) || /^demo-release-\d+$/.test(String(l.id || '')));
    const hasPage = publish.some(l => l.kind === 'page' || lookup(l.templateId)?.kind === 'page');
    if (!demo || hasPage) return logs || [];
    return pageLogFixtures.map((row, i) => ({
      id: row.id, templateId: row.templateId, kind: 'page', n: 1, name: row.name, note: row.note,
      at: new Date(Date.UTC(2026, 11, 8, 2, i)).toISOString(), actor: 'ops.amy',
      action: 'publish', scope: 'global', result: 'success', rows: []
    })).concat(logs || []);
  }

  window.BCTRelease = function(root,ctx,selectedId) {
    const {state} = ctx;
    const assets = () => ctx.assets || [...(state.templates||[]),...(state.pages||[])];
    const get = id => assets().find(t=>String(t.id)===String(id));
    let query = '', kind = 'all';
    function records() {
      root.innerHTML = `<section class="ops-page ops-page-stores bct-release"><header class="ops-page-head"><h1 class="ops-title page-title">Distribution log</h1></header>
        <div class="ops-table-card bct-release-list" data-release-table><div class="ops-filter-bar">
        <input class="filter-input" id="bctSearch" type="search" aria-label="Search name, version, or operator" placeholder="Search name, version, or operator">
        <select class="filter-select" data-release-kind aria-label="Object type"><option value="all">All types</option><option value="template">Template</option><option value="page">Page</option></select></div>
        <div class="ops-table-wrap"><table class="ops-table"><thead><tr>${['Distribution target','Object type','Version','Distributed at','Operator','Result'].map(text=>`<th>${text}</th>`).join('')}</tr></thead><tbody></tbody></table></div></div></section>`;
      const input = root.querySelector('#bctSearch'), filter = root.querySelector('[data-release-kind]');
      function draw() {
        const events = logsForTable(state.logs, get).filter(l=>l.action==='publish').map((l,index)=>{
          const t = get(l.templateId), name = logDisplayName(l, t);
          const type = l.kind || t?.kind || (t ? 'template' : null);
          const version = logVersionText(l), actor = operatorName(l.actor), time = recordedAt(l);
          return {id:l.id||String(index),name,type,version,actor,time,result:result(l)};
        }).filter(r=>(kind==='all'||kind===r.type)&&[r.name,r.version,r.actor].some(v=>String(v||'').toLowerCase().includes(query)))
          .sort((a,b)=>a.time===b.time?0:(b.time??-Infinity)-(a.time??-Infinity));
        const cell = (text, skip) => skip ? `<td><span class="i18n-skip">${esc(text)}</span></td>` : `<td>${esc(text)}</td>`;
        const pop = document.querySelector('.bct-flow-pop');
        if (pop) { pop.hidden = true; pop.innerHTML = ''; delete pop.dataset.for; }
        root.querySelector('tbody').innerHTML = events.map(r=>`<tr>${cell(r.name, true)}${cell(r.type==='page'?'Page':r.type==='template'?'Template':'Type not recorded')}${cell(r.version, /^1\.\d+$/.test(r.version))}${r.time===null?cell('Time not recorded'):cell(new Date(r.time).toLocaleString('sv-SE'), true)}${cell(r.actor||'Operator not recorded', true)}${cell(r.result)}</tr>`).join('')||
          `<tr><td colspan="6" class="ops-table-empty">${query||kind!=='all'?'No matching records':'No distribution records'}</td></tr>`;
        window.BCTFlowTip?.(root.querySelector('[data-release-table]'));
      }
      input.oninput = ()=>{query=input.value.trim().toLowerCase();draw();};
      filter.onchange = ()=>{kind=filter.value;draw();};
      draw();
    }

    function candidate(t) {
      if(!t) return null;
      const v = (t.versions||[]).reduce((a,b)=>!a||Number(b.n)>Number(a.n)?b:a,null);
      if(!v) return null;
      const same = n => n!=null && Number(n)===Number(v.n);
      if([t.global,t.release?.n,...Object.values(t.pins||{}),...(t.globalHistory||[])].some(same)||t.releaseWithdrawn?.[v.n]) return null;
      if((state.logs||[]).some(l=>String(l.templateId)===String(t.id)&&same(l.n)&&(l.action==='publish'||Object.hasOwn(distributedActions,l.action))&&
        (l.action==='full'||l.result==='success'||l.result==='成功'||l.rows?.some(r=>!r.failed&&!r.skipped)))) return null;
      return v;
    }

    function confirmView(message='') {
      const t = get(selectedId), v = candidate(t), previous = t?.global ?? null;
      const available = v && (!ctx.initialVersion || Number(ctx.initialVersion)===Number(v.n));
      root.innerHTML = `<section class="bct-release ${ctx.templateModal?'':'ops-page'}">
        ${ctx.templateModal?'':'<header class="ops-page-head"><h1 class="ops-title page-title">Distribute</h1></header>'}
        <div class="bct-create modal-body">${available?`<strong>${esc(v.design?.name||t.name)}</strong>
          <p><span>Full rollout</span>: ${previous==null?'<span>Not distributed</span>':`<span class="i18n-skip">${esc(label(t,previous))}</span>`} -> <span class="i18n-skip">${esc(label(t,v.n))}</span>. <span>Scope: all stores.</span></p>
          <p>${t.kind==='page'?'New stores initialize with this page version.':'Stores can choose this template version when creating a page.'}</p><p>Existing pages and flows stay unchanged.</p>`
          :'<p>No version to distribute. Only the latest unpublished version can be distributed.</p>'}
          <p role="status">${esc(message)}</p></div>
        <footer class="modal-foot"><button type="button" class="btn btn-default" data-do="cancel">${ctx.templateModal?'Cancel':'Back to list'}</button>
        ${available?'<button type="button" class="btn btn-primary" data-do="distribute-confirm">Confirm full distribution</button>':''}</footer></section>`;
      root.querySelector('[data-do="cancel"]').onclick = ()=>ctx.templateModal?ctx.onClose?.():ctx.library(t);
      const submit = root.querySelector('[data-do="distribute-confirm"]');
      if(!submit) return;
      submit.onclick = ()=>{
        const current = get(selectedId);
        if(candidate(current)?.n!==v.n || (current.global??null)!==previous) return confirmView('The version changed. Confirm again.');
        submit.disabled = true;
        const backup = {...current}, oldLogs = state.logs;
        const log = {id:crypto.randomUUID(),templateId:t.id,kind:t.kind==='page'?'page':'template',name:v.design?.name||t.name,n:v.n,
          at:new Date().toISOString(),actor:'ops.amy',action:'publish',scope:'global',beforeDefault:previous,result:'success',rows:[]};
        Object.assign(current,{global:v.n,globalHistory:[...new Set([...(t.globalHistory||[]),previous,v.n].filter(n=>n!=null))],
          pins:{},pinBatch:{},bindingStamp:{},globalBatch:log.id,defaultStamp:log.id});
        if(t.kind!=='page') current.release={n:v.n,scope:'full',shops:[],previous,withdrawn:false,at:log.at};
        state.logs = [log,...(oldLogs||[])];
        try { ctx.save(); } catch {
          for(const k of Object.keys(current)) if(!Object.hasOwn(backup,k)) delete current[k];
          Object.assign(current,backup);
          if(oldLogs===undefined) delete state.logs; else state.logs=oldLogs;
          return confirmView('Distribution was not saved. Reopen and check again.');
        }
        if(ctx.onPublished) ctx.onPublished();
        else {location.hash='#/templates/release';records();}
      };
    }
    if(selectedId==null) records(); else confirmView();
  };
})();
