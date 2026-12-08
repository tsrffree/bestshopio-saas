/* Initialization configuration is independent of template publication. */
(function () {
  'use strict';
  const storage = 'bestshopio.bct.initialization.v1';
  const clone = value => JSON.parse(JSON.stringify(value));
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const labels = { checkout: 'Checkout', upsell: 'Upsell', downsell: 'Downsell', thankyou: 'Thank you' };
  const templates = [
    {id:'checkout', name:'Default Checkout', types:['Checkout']},
    {id:'offer', name:'Default Offer', types:['Upsell','Downsell']},
    {id:'thanks', name:'Default Thank You', types:['Thank you']}
  ];
  window.BCTInitialTemplates = templates;
  const newName = 'New Customer Offer', repeatName = 'Returning Customer Offer';
  // Bestcheckout/main, bestcheckout/js/app.js blob 212713ab85c14e8c89d047bbd63e3bbc6f1bb105.
  // Page catalog + fnDefault/fnStarter: actual page nodes only, not unused offer templates.
  const starters = [
    ['new-customer-offer', 'New customer offer', [['co','standard'],['up','new-customer-upsell'],['ty','default']]],
    ['returning-customer-cross-sell', 'Returning customer cross-sell', [['co','returning-checkout'],['up','returning-customer-upsell'],['down','returning-customer-downsell'],['ty','default']]],
    ['checkout-ab-test', 'Checkout A/B test', [['co','checkout-a'],['co2','checkout-b'],['ty','default']]]
  ];
  const slots = {co:'checkout', co2:'checkout', up:'upsell', down:'downsell', ty:'thankyou'};
  function seed() {
    const rows = [
      ['standard','checkout',newName], ['returning-checkout','checkout',repeatName],
      ['checkout-a','checkout','Checkout - Variant A'], ['checkout-b','checkout','Checkout - Variant B'],
      ['new-customer-upsell','upsell',newName], ['returning-customer-upsell','upsell',repeatName],
      ['new-customer-downsell','downsell',newName], ['returning-customer-downsell','downsell',repeatName],
      ['default','thankyou','Default Thank You']
    ].map(([id,type,name]) => ({id,type,name,source:templates.find(t=>t.types.includes(labels[type])).id+':v1'}));
    const bindings = starters.flatMap(([flow,,nodes]) => nodes.map(([slot,page]) => ({flow,slot,page})));
    const active = {rows,bindings};
    return {version:1, active, draft:clone(active)};
  }
  function load() {
    const raw = localStorage.getItem(storage);
    return raw === null ? seed() : JSON.parse(raw);
  }
  window.BCTDefaultRefs = key => load().active.rows.some(row => row.source === key);
  window.BCTDefaultBaseline = load;
  function supports(source, type) {
    return (Array.isArray(source.types) ? source.types : [source.types]).some(t =>
      String(t).toLowerCase().replace(/[\s_-]+/g,'') === type);
  }
  const uid = () => window.crypto?.randomUUID?.() || 'page-' + Date.now() + '-' + Math.random().toString(36).slice(2);
  const option = (v,text,selected) => `<option value="${esc(v)}"${selected ? ' selected' : ''}>${esc(text)}</option>`;
  const button = (act,text,id='',primary=false,disabled=false) => `<button type="button" class="btn btn-${primary?'primary':'default'}" data-op="${act}" data-id="${esc(id)}"${disabled?' disabled':''}>${esc(text)}</button>`;
  const table = (headers,rows) => `<div class="ops-table-wrap"><table class="ops-table"><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  const tr = cells => `<tr>${cells.map(c=>`<td>${c}</td>`).join('')}</tr>`;
  const cellText = value => `<span class="bctd-cell-text" title="${esc(value)}">${esc(value)}</span>`;
  const flowName = id => starters.find(f=>f[0]===id)?.[1] || id;
  window.BCTDefaults = function (root,ctx) {
    if (!root) return;
    const sources = () => ctx?.sources || [];
    const resolve = key => sources().find(s=>s.key===key);
    const sourceName = key => resolve(key) ? `${resolve(key).name} (${key})` : `${key} (不可用)`;
    let state = load(), view = null, message = '';
    const nameKey = n => n.trim().toLowerCase();
    function check(config) {
      for (const row of config.rows) {
        if (!row.name.trim() || config.rows.some(r=>r.id!==row.id && r.type===row.type && nameKey(r.name)===nameKey(row.name))) return '同类型页面名称不能为空或重复.';
        if (!resolve(row.source) || !supports(resolve(row.source),row.type)) return `${row.name}: 请更换为可用的同类型来源.`;
      }
      for (const [flow,,nodes] of starters) for (const [slot] of nodes) {
        const binding = config.bindings.find(b=>b.flow===flow && b.slot===slot);
        if (!config.rows.some(r=>r.id===binding?.page && r.type===slots[slot])) return `${flowName(flow)} / ${slot}: 缺少同类型页面.`;
      }
      return '';
    }
    function save(next,note) {
      if (JSON.stringify(load())!==JSON.stringify(state)) {
        state=load(); view=null; message='配置已更新, 请重新操作.'; draw(); return;
      }
      localStorage.setItem(storage, JSON.stringify(next));
      state=next; view=null; message=note; draw();
    }
    function panel(title,sub,body,tools='') {
      return `<section class="ops-panel"><div class="ops-panel-head"><div><div class="ops-panel-title">${esc(title)}</div><div class="ops-panel-sub">${esc(sub)}</div></div><div class="bctd-tools">${tools}</div></div>${body}</section>`;
    }
    function preview(config) {
      return table(['流程','节点','绑定页面','模板版本'],config.bindings.map(b=>{
        const p=config.rows.find(r=>r.id===b.page);
        return tr([esc(flowName(b.flow)),esc(`${labels[slots[b.slot]]} / ${b.slot}`),esc(p?.name || '未绑定'),esc(p ? sourceName(p.source) : '-')]);
      }));
    }
    function editor() {
      if (!view) return '';
      if (view.mode==='preview') return panel('检查页面引用',check(state.draft) || '只读预览: 查看已有默认 Flow 将使用哪些页面. 不创建页面或修改流程.',preview(state.draft),button('close','关闭'));
      if (view.mode==='publish') return panel('确认发布默认配置','新配置用于后续店铺初始化, 不修改已有店铺的流程.',preview(state.draft),button('close','取消')+button('commit','确认发布','',true));
      const draft=state.draft, row=draft.rows.find(r=>r.id===view.id);
      if (view.mode==='delete') {
        const refs=draft.bindings.filter(b=>b.page===row.id);
        const choices=draft.rows.filter(r=>r.id!==row.id && r.type===row.type && resolve(r.source) && supports(resolve(r.source),r.type));
        return panel('删除草稿页面',row.name,`<form class="bctd-form" data-form="delete">${refs.length ? `<p>${esc(refs.map(b=>flowName(b.flow)+' / '+b.slot).join('; '))}</p><label>重新绑定到<select name="replacement" required>${option('','请选择',true)}${choices.map(r=>option(r.id,r.name)).join('')}</select></label>${choices.length?'':'<p>请先添加同类型页面, 再替换绑定.</p>'}`:'<p>此页面未被默认流程引用.</p>'}<button class="btn btn-primary" ${refs.length&&!choices.length?'disabled':''}>确认删除</button>${button('close','取消')}</form>`);
      }
      const published=state.active.rows.find(r=>r.id===row?.id);
      const type=view.type, eligible=sources().filter(s=>supports(s,type));
      return panel(row?'编辑草稿页面':'添加草稿页面','保存到草稿后, 需单独发布才会生效.',`<form class="bctd-form" data-form="edit"><label>页面类型<select name="type" ${row?'disabled':''}>${Object.entries(labels).map(([k,v])=>option(k,v,k===type)).join('')}</select></label><label>页面名称<input name="name" required maxlength="100" value="${esc(view.name)}"></label><label>来源模板版本${published ? `<span>${esc(sourceName(published.source))} (已发布, 只读)</span>` : `<select required name="source">${option('','请选择来源',!view.source)}${eligible.map(s=>option(s.key,sourceName(s.key),s.key===view.source)).join('')}</select>`}</label><p role="alert" data-error></p><button class="btn btn-primary" ${eligible.length?'':'disabled'}>保存草稿</button>${button('close','取消')}</form>`);
    }
    function draw() {
      const d=state.draft, dirty=JSON.stringify(d)!==JSON.stringify(state.active);
      root.innerHTML=`<div class="bctd"><div role="status" class="bctd-status">${esc(message)}</div>${editor()}${panel('初始化默认页面',`生效版本 v${state.version} / ${dirty?'草稿有未发布修改':'草稿与生效版本一致'}. 此处仅管理默认页面. Flow 的节点、顺序和跳转条件保持不变.`,table(['页面类型','页面名称','来源模板版本','流程引用','操作'],d.rows.map(r=>tr([
        esc(labels[r.type]),cellText(r.name),cellText(sourceName(r.source)),cellText(d.bindings.filter(b=>b.page===r.id).map(b=>flowName(b.flow)+' / '+b.slot).join('; ') || '无'),
        button('edit','编辑',r.id)+button('delete','删除',r.id)
      ]))),button('add','添加页面')+button('preview','检查页面引用')+button('publish','发布默认配置','',true,!dirty))}</div>`;
    }
    if (!document.getElementById('bctd-style')) {
      const style=document.createElement('style'); style.id='bctd-style';
      style.textContent='.bctd{display:grid;gap:16px;min-width:0}.bctd .ops-panel{min-width:0}.bctd-tools,.bctd-form{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.bctd-form{padding:16px}.bctd-form label{display:flex;gap:6px;align-items:center}.bctd-form :is(select,input:not([type=checkbox])){max-width:100%;min-height:32px;border:1px solid #cbd0d6;border-radius:4px;padding:4px 8px}.bctd .ops-panel-head{flex-wrap:wrap;gap:10px}.bctd td .btn+.btn{margin-left:4px}.bctd-status:empty,.bctd-form p:empty{display:none}.bctd .ops-table-wrap{overflow:auto}';
      document.head.append(style);
    }
    // Bind only to our container, including after rerenders.
    const host=document.createElement('div'); root.replaceChildren(host); root=host;
    draw();
    root.addEventListener('change',e=>{
      if (view?.mode==='edit' && e.target.name==='type') {
        view.type=e.target.value; view.name=e.target.form.elements.namedItem('name').value; view.source=''; draw();
      }
    });
    root.addEventListener('click',e=>{
      const b=e.target.closest('[data-op]'); if (!b) return;
      const {op,id}=b.dataset, next=clone(state), row=state.draft.rows.find(r=>r.id===id);
      message='';
      if (op==='add' || op==='edit') view={mode:'edit',id,type:row?.type || 'checkout',name:row?.name || '',source:row?.source || ''};
      else if (op==='close') view=null;
      else if (op==='commit' || op==='publish') {
        message=check(state.draft); if (message) view=null;
        else if (op==='commit') {
          next.active=clone(next.draft); next.version++; return save(next,'默认配置已发布.');
        } else view={mode:'publish'};
      } else view={mode:op,id};
      draw();
      if (view) root.querySelector('.ops-panel')?.scrollIntoView({block:'nearest'});
    });
    root.addEventListener('submit',e=>{
      e.preventDefault();
      const form=e.target, fields=new FormData(form), next=clone(state), d=next.draft;
      if (form.dataset.form==='edit') {
        const name=String(fields.get('name')||'').trim(), type=view.type, source=state.active.rows.find(r=>r.id===view.id)?.source || fields.get('source');
        const fail = s => {form.querySelector('[data-error]').textContent=s;};
        if (!name || d.rows.some(r=>r.id!==view.id && r.type===type && nameKey(r.name)===nameKey(name))) return fail('请输入唯一的同类型页面名称.');
        if (!resolve(source) || !supports(resolve(source),type)) return fail('请选择可用的同类型来源.');
        const row=d.rows.find(r=>r.id===view.id);
        if (row) Object.assign(row,{name,source});
        else d.rows.push({id:uid(),name,source,type});
        save(next,'页面已保存到草稿.');
      } else if (form.dataset.form==='delete') {
        const row=d.rows.find(r=>r.id===view.id), refs=d.bindings.filter(b=>b.page===row.id);
        const replacement=d.rows.find(r=>r.id===fields.get('replacement') && r.id!==row.id && r.type===row.type);
        if (refs.length && (!replacement || !resolve(replacement.source) || !supports(resolve(replacement.source),row.type))) {
          message='请选择有效的同类型替代页面.'; draw(); return;
        }
        refs.forEach(b=>{b.page=replacement.id;}); d.rows=d.rows.filter(r=>r.id!==row.id);
        save(next,'草稿页面已删除, 相关绑定已更新.');
      }
    });
  };
})();
