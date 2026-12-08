/* BestCheckout template designer. Page sections live in blocks; each section owns its child blocks. */
(function () {
  'use strict';
  const script = document.currentScript;
  const css = new URL('../../assets/template-editor.css', script && script.src || new URL('js/pages/template-editor.js', document.baseURI)).href;
  const all = ['Checkout', 'Thank you', 'Upsell', 'Downsell'];
  const labels = {
    brand: '品牌页头', express: '快捷支付', contact: '联系信息', address: '收货地址', delivery: '配送方式', payment: '支付方式',
    pay: '付款按钮', summary: '订单摘要', policy: '政策链接', confirm: '订单确认', details: '订单详情', shop: '继续购物',
    help: '联系商家', progress: '步骤进度', story: '图文说明', product: '优惠商品', image: '图片', video: '视频',
    trust: '信任标识', review: '顾客评价', line: '分隔线', action: '接受和拒绝', media: '商品图片', title: '商品名称',
    price: '优惠价格', variant: '规格选项', accept: '接受优惠', decline: '拒绝优惠', text: '文本', total: '合计', item: '订单商品'
  };
  const defaults = {
    brand:'FIELD GOODS', express:'快速结账', contact:'联系信息', address:'收货地址', delivery:'配送方式', payment:'支付方式', pay:'支付 $48.00',
    summary:'订单摘要', policy:'退款政策 / 隐私政策 / 服务条款', confirm:'感谢你的订购', details:'配送详情', shop:'继续购物', help:'需要帮助? 联系我们',
    progress:'订单确认 / 专属优惠 / 完成', story:'为你的旅程多添一件', product:'订单专属优惠', title:'Field 随行水瓶', price:'$24.00', variant:'砂岩白 / 500 ml',
    accept:'加入我的订单', decline:'放弃优惠, 继续', trust:'安心支付 / 30 天退换', review:'轻巧耐用, 每天出门都带上它.', total:'合计: $48.00', item:'Field 随行水瓶 / 2 件',
    image:'户外随行系列', video:'产品介绍', action:'专属优惠', text:'这款轻便的随行水瓶, 为日常通勤和周末远行而设计.'
  };
  const checkout = 'brand express contact address delivery payment pay summary policy';
  const thanks = 'brand confirm details shop help summary policy';
  const variants = {
    'Default Offer': ['confirm progress story product policy', 840, '#263d36'],
    'Tall Product Card': ['confirm progress story product policy', 600, '#304a39'],
    'Small Product Card': ['!confirm !progress story line product policy', 960, '#3e4769'],
    'VSL One': ['!confirm progress story story story video story product trust policy', 760, '#264a76'],
    'TSL One': ['!confirm progress story image story story story line story product action policy', 880, '#624421'],
    'TSL Two': ['!confirm progress story story image story story story story story product policy', 760, '#14524e'],
    'Bold Warning': ['!confirm progress story story story image story story story story product policy', 760, '#9b332a'],
    'Classic': ['confirm progress story story product story image action story action review action image action image policy', 760, '#334e73']
  };
  const uid = () => 'bc-' + (globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2));
  const clone = x => JSON.parse(JSON.stringify(x));
  const escape = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safeURL = v => {
    try { const u = new URL(v); return ['https:','http:'].includes(u.protocol) ? u.href : ''; } catch (_) { return ''; }
  };
  const validColor = v => /^#[\da-f]{6}$/i.test(v);
  const isOffer = t => t === 'Upsell' || t === 'Downsell';
  const allowed = t => [...new Set(((isOffer(t) ? 'confirm progress product action' : t === 'Checkout' ? checkout : thanks) + ' brand story image video trust review line policy').split(' '))];
  const children = k => k === 'product' ? ['media','title','price','variant','trust','accept','decline','text'] : k === 'summary' ? ['item','total','text'] : k === 'action' ? ['accept','decline','text'] : ['text','image'];
  const node = k => ({id:uid(),kind:k,text:defaults[k] || '',hidden:false});
  function section(k, page) {
    const hidden = k.startsWith('!'); k = k.replace(/^!/, '');
    const childKinds = {product:'media title price variant accept decline', summary:'item total', story:'text', action:'accept decline'};
    return {...node(k),page,hidden,blocks:(childKinds[k] || '').split(' ').filter(Boolean).map(node)};
  }
  function seed(name = '', types) {
    const fallback = name === 'Default Checkout' ? ['Checkout'] : name === 'Default Thank You' ? ['Thank you'] : ['Upsell','Downsell'];
    types = [...new Set(Array.isArray(types) && types.length ? types.filter(t => all.includes(t)) : fallback)];
    const [offer,width,accent] = variants[name] || variants['Default Offer'];
    const blocks = types.flatMap(t => {
      let n = 0;
      return (isOffer(t) ? offer : t === 'Checkout' ? checkout : thanks).split(' ').map(k => {
        const s = section(k,t);
        if (isOffer(t) && s.kind === 'story') {
          const stories = [t === 'Upsell' ? '为你保留的专属加购' : '试试这份更轻量的选择','随时出发, 轻装随行','为日常使用而设计','听听用户怎么说','你的专属价格'];
          s.text = name === 'Bold Warning' && !n ? '离开前, 请确认你的专属优惠' : stories[n % stories.length]; n++;
        }
        if (s.kind === 'product') {
          s.layout = name === 'Tall Product Card' ? 'stack' : 'side';
          if (t === 'Downsell') {
            s.blocks.find(b=>b.kind==='title').text = 'Field 迷你随行杯';
            s.blocks.find(b=>b.kind==='price').text = '$16.00';
          }
          if (name === 'TSL One') s.blocks.find(b=>b.kind==='accept').hidden = true;
        }
        return s;
      });
    });
    return {name,types,blocks,style:{accent, background:'#f3f4f1',width, radius:8}};
  }
  const art = `<svg class="bcte-art" viewBox="0 0 200 158" role="img" aria-label="随行水瓶示意图">
    <defs><pattern id="bcte-stripes" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" stroke="#adbcaa" opacity=".24"/></pattern></defs>
    <rect width="200" height="158" fill="#dce3d4"/><path d="M0 103L200 42V158H0Z" fill="#c5d0c0"/><path d="M0 103L200 42V158H0Z" fill="url(#bcte-stripes)"/>
    <g transform="rotate(12 100 80)"><ellipse cx="113" cy="133" rx="43" ry="6" fill="#7f8f7b" opacity=".42"/><rect x="84" y="16" width="32" height="21" rx="5" fill="#34473f"/>
    <path d="M85 34h30q1 7 7 13v76q0 9-10 10H88q-10 0-10-10V47q7-7 7-13" fill="#f5f1e3" stroke="#aaad9e"/><path d="M85 48v72" stroke="white" stroke-width="3"/>
    <text x="100" y="89" text-anchor="middle" font-family="serif" font-size="9" fill="#354438">FIELD</text></g></svg>`;
  const options = keys => keys.map(k=>`<option value="${escape(k)}">${escape(labels[k] || k)}</option>`).join('');
  const btn = (a,t,attrs='')=>`<button type="button" data-act="${a}" ${attrs}>${t}</button>`;
  function editor(root, initial, onSave, onSubmit, onCancel, industries=[],objectType='模板') {
    if (!document.querySelector('link[data-bcte-css]')) {
      const link = document.createElement('link'); link.rel='stylesheet'; link.href=css; link.dataset.bcteCss=''; document.head.append(link);
    }
    const source = clone(initial || {});
    const base = seed(source.name, source.types);
    const d = {...base,...source,types:base.types,style:{...base.style,...source.style}};
    d.blocks = Array.isArray(d.blocks) ? d.blocks : base.blocks;
    function normalize(b) {
      if (!b || typeof b !== 'object') return {...node('text'),text:String(b ?? '')};
      return {...b,id:b.id || uid(),kind:b.kind || b.type || 'text', blocks:Array.isArray(b.blocks)? b.blocks.map(normalize):[]};
    }
    d.blocks = d.blocks.map(normalize);
    let page = d.types[0], mobile = false, selected, parent, status = '';
    const view = () => d.blocks.filter(b=>!b.page || b.page===page);
    const pick = (s,b) => { parent=s; selected=b || s; };
    pick(view()[0]);
    const shell = document.createElement('div'); shell.className='bcte'; root.replaceChildren(shell);
    const e = escape;
    const media = b => safeURL(b.url) ? `<img src="${e(safeURL(b.url))}" alt="${e(b.text)}">` : art;
    function renderBlock(b,t) {
      const text=e(b.text ?? defaults[b.kind]), lines=b.blocks?.filter(x=>!x.hidden).map(x=>renderBlock(x,t)).join('') || '';
      const inline = (validColor(b.fill)?'background-color:'+b.fill+';':'')+
        (validColor(b.ink)?'color:'+b.ink+';':'')+
        (['left','center','right'].includes(b.align)?'text-align:'+b.align+';':'');
      const tag = (cls,html) => `<div class="bcte-unit bc-${cls}" style="${inline}" data-pick="${e(b.id)}">${html}</div>`;
      switch(b.kind) {
        case 'brand': return tag('brand',`<b>${text}</b><small>FIELD STUDIO / ONLINE STORE</small>`+lines);
        case 'progress': return tag('progress',`<small>${text}</small><i></i>`+lines);
        case 'confirm': return tag('confirm',`<small>ORDER #FG-1042</small><h3>${text}</h3><p>订单确认邮件已发送至 alex@example.com.</p>`+lines);
        case 'summary': case 'action': return tag(b.kind,`<h4>${text}</h4>`+lines);
        case 'product': return tag('product '+(b.layout==='stack'?'bc-stack':''),`<small>${text}</small><div class="bc-product-grid">${lines}</div>`);
        case 'title': return tag('title',`<h3>${text}</h3>`);
        case 'price': return tag('price',`<strong>${text}</strong> <del>${t==='Downsell'?'$24.00':'$32.00'}</del>`);
        case 'media': case 'image': return tag('media',media(b)+lines);
        case 'video': return tag('video',(safeURL(b.url)?`<video controls preload="metadata" src="${e(safeURL(b.url))}"></video>`:`<figure>${art}<figcaption>&#9654; ${text}</figcaption></figure>`)+lines);
        case 'contact': case 'address': case 'payment': case 'delivery': {
          const examples={contact:['alex@example.com'], address:['Alex Chen','Market Street 28','San Francisco, CA'],payment:['信用卡 / •••• 4242'],delivery:['标准配送 / 免费']};
          return tag('fields',`<h4>${text}</h4>`+examples[b.kind].map(x=>`<div>${x}</div>`).join('')+lines);
        }
        case 'details': return tag('fields',`<h4>${text}</h4><div>Alex Chen<br>28 Market Street<br>San Francisco, CA</div>`+lines);
        case 'pay': case 'accept': case 'shop': case 'express': return tag('cta',text+lines);
        case 'policy': case 'decline': case 'help': return tag('link',text+lines);
        case 'line': return tag('line','<hr>'+lines);
        case 'item': return tag('item',art+`<span>${text}</span>`);
        case 'story': return tag('story',`<h3>${text}</h3>`+lines);
        default: return tag('copy',text+lines);
      }
    }
    function preview() {
      const frame=shell.querySelector('.bcte-paper');
      frame.classList.toggle('bc-mobile',mobile);
      for (const [prop,v] of Object.entries({accent:validColor(d.style.accent)?d.style.accent:'#263d36',bg:validColor(d.style.background)?d.style.background:'#f3f4f1',radius:Math.max(0,Math.min(30,+d.style.radius || 0))+'px',width:Math.max(360,Math.min(1200,+d.style.width || 840))+'px'})) shell.style.setProperty('--bc-'+prop,v);
      const list=view().filter(b=>!b.hidden), separate=!mobile && !isOffer(page), summary=separate && list.find(b=>b.kind==='summary');
      frame.innerHTML=`<div class="bcte-chrome"><i></i> fieldgoods.example / ${e(page || '')}</div><div class="bcte-sheet ${summary?'bc-columns':''}"><main>${list.filter(b=>b!==summary).map(b=>renderBlock(b,page)).join('') || '此页面暂无可见区段'}</main>${summary?`<aside>${renderBlock(summary,page)}</aside>`:''}</div>`;
    }
    function render() {
      const tree=view(), row=(b,s) => `<button type="button" class="bcte-row ${s?'bcte-child':''} ${selected===b?'is-current':''}" data-pick="${e(b.id)}">${s?'&nbsp; / ':'&#9638; '}${e(labels[b.kind] || b.kind)}${b.hidden?' (已隐藏)':''}</button>`;
      const input=(s,k,v,type='text')=>`<label>${s}<input data-field="${k}" type="${type}" value="${e(v)}"></label>`;
      const list=selected===parent?tree:parent?.blocks || [], idx=list.indexOf(selected);
      shell.innerHTML=`<header class="bcte-top"><div><small>BestCheckout / ${e(objectType)} 设计草稿</small><a target="_blank" rel="noopener" href="https://tsrffree.github.io/Bestcheckout/app/#/online-store/edit/aura/${encodeURIComponent(page.toLowerCase().replace(/ /g,''))}?from=bestcheckout">对照商家 Theme Editor (公开原型)</a><strong>${e(d.name || '未命名模板')}</strong></div><div>${btn('cancel','返回')}${btn('save','保存草稿')}${btn('submit','提交发布版本','class="bcte-primary"')}</div></header>
        <nav class="bcte-nav">${d.types.map(t=>btn('page',e(t),`data-page="${e(t)}" aria-pressed="${page===t}"`)).join('')}<span></span>${btn('desktop','桌面',`aria-pressed="${!mobile}"`)}${btn('mobile','移动',`aria-pressed="${mobile}"`)}</nav>
        <div class="bcte-status" role="status">${e(status)}</div><div class="bcte-work"><aside class="bcte-panel"><h3>页面结构</h3>${tree.map(s=>row(s)+(s===parent?(s.blocks||[]).map(b=>row(b,s)).join(''):'')).join('')}<div class="bcte-add"><select aria-label="可添加的区段" data-new="section">${options(allowed(page))}</select>${btn('add','添加区段')}</div></aside>
        <div class="bcte-canvas"><div class="bcte-paper"></div></div><aside class="bcte-panel"><h3>${e(objectType)}设置</h3>${input(objectType+'名称','name',d.name)}${objectType==='页面'?'<div class="bct-industry"></div>':''}<div class="bcte-pair">${input('强调色','accent',d.style.accent,'color')}${input('画布背景','background',d.style.background,'color')}</div>${input('内容宽度 (360-1200 px)','width',d.style.width,'number')}${input('圆角 (0-30 px)','radius',d.style.radius,'number')}
        ${selected?`<h3>编辑${selected===parent?'区段':'内容块'} / ${e(labels[selected.kind] || selected.kind)}</h3><label>显示文本<textarea data-field="text">${e(selected.text)}</textarea></label>
          ${['media','image','video'].includes(selected.kind)?input(selected.kind==='video'?'视频 URL':'图片 URL','url',selected.url || ''):''}
          ${selected.kind==='product'?`<label>商品布局<select data-field="layout"><option value="side">左右排列</option><option value="stack" ${selected.layout==='stack'?'selected':''}>上下排列</option></select></label>`:''}
          <div class="bcte-pair">${input('文字颜色','ink',selected.ink || '#26372e','color')}${input('底色','fill',selected.fill || '#ffffff','color')}</div>
          <label>文本对齐<select data-field="align">${[['','跟随默认'],['left','居左'],['center','居中'],['right','居右']].map(([key,title])=>`<option value="${key}" ${key===selected.align?'selected':''}>${title}</option>`).join('')}</select></label>
          <div class="bcte-tools">${btn('up','上移',idx<=0?'disabled':'')}${btn('down','下移',idx>=list.length-1?'disabled':'')}${btn('hide',selected.hidden?'显示':'隐藏')}${btn('remove','移除')}</div>
          <div class="bcte-add"><select data-new="block" aria-label="可添加的内容块">${options(children(parent.kind))}</select>${btn('child','添加内容块')}</div>`:''}</aside></div>`;
      if(objectType==='页面')BCTIndustries.mount(shell.querySelector('.bct-industry'),d.industry,industries,v=>d.industry=v);
      preview();
    }
    function validate() {
      const problems=[];
      if (!d.name?.trim()) problems.push('请填写模板名称');
      if (!d.types.length) problems.push('请选择页面类型');
      d.types.forEach(t=>{
        const visible=d.blocks.filter(b=>(!b.page || b.page===t) && !b.hidden);
        const required=isOffer(t)?['product','accept','decline']:t==='Checkout'?['contact','address','delivery','payment','pay']:['confirm','details'];
        const kinds=new Set(visible.map(b=>b.kind));
        visible.filter(b=>['product','action'].includes(b.kind)).forEach(b=>(b.blocks || []).filter(x=>!x.hidden && String(x.text||'').trim()).forEach(x=>kinds.add(x.kind)));
        const missing=required.filter(k=>!kinds.has(k));
        if (missing.length) problems.push(`${t}: 缺少${missing.map(k=>labels[k]).join(' / ')}`);
        if (isOffer(t) && visible.filter(b=>b.kind==='product').length>1) problems.push(`${t}: 仅可保留一个可见优惠商品`);
        const invalid=b=>!b.hidden && ((b.url && !safeURL(b.url)) || (b.blocks || []).some(invalid));
        if (visible.some(invalid)) problems.push(`${t}: 媒体地址须为 http 或 https`);
      });
      return problems.join('; ');
    }
    shell.addEventListener('input',event=>{
      const el=event.target,k=el.dataset.field; if(!k)return;
      let value=el.value;
      if (['width','radius'].includes(k)) { const lo=k==='width'?360:0, hi=k==='width'?1200:30; value=Math.max(lo,Math.min(hi,+value || lo)); }
      if(['name','industry'].includes(k)) d[k]=value;
      else if(['width','radius','accent','background'].includes(k)) d.style[k]=value;
      else if(selected) selected[k]=value;
      if(k==='name') shell.querySelector('.bcte-top strong').textContent=value || '未命名模板';
      status=''; shell.querySelector('[role=status]').textContent=''; preview();
    });
    shell.addEventListener('click',event=>{
      const el=event.target.closest('[data-act],[data-pick]'); if(!el || !shell.contains(el))return;
      if(el.dataset.pick) {
        for(const s of view()) {
          if(s.id===el.dataset.pick){pick(s);break;}
          const b=s.blocks?.find(x=>x.id===el.dataset.pick); if(b){pick(s,b);break;}
        }
      } else {
        const a=el.dataset.act;
        if(a==='page'){page=el.dataset.page;pick(view()[0]);}
        if(a==='desktop' || a==='mobile') mobile=a==='mobile';
        if(a==='save' || a==='submit' || a==='cancel'){
          if(objectType==='页面' && a!=='cancel' && !BCTIndustries.values(d.industry).length){status='请选择适用行业或全选';render();return;}
          if(a==='submit' && (status=validate())){render();return;}
          const cb={save:onSave,submit:onSubmit,cancel:onCancel}[a]; if(cb)cb(clone(d)); return;
        }
        if(a==='add'){const s=section(shell.querySelector('[data-new=section]').value,page);d.blocks.push(s);pick(s);}
        if(a==='child' && parent){const b=node(shell.querySelector('[data-new=block]').value);(parent.blocks ||= []).push(b);pick(parent,b);}
        if(selected && a==='hide') selected.hidden=!selected.hidden;
        if(selected && ['up','down','remove'].includes(a)){
          const top=parent===selected, list=top?d.blocks:parent.blocks, visible=top?view():list, i=list.indexOf(selected),j=visible.indexOf(selected);
          if(a==='remove'){list.splice(i,1);pick(top?view()[Math.min(j,view().length-1)]:parent);}
          else {const other=list.indexOf(visible[j+(a==='up'?-1:1)]);if(other>=0)[list[i],list[other]]=[list[other],list[i]];}
        }
      }
      status=''; render();
    });
    render();
  }
  window.BCTSeed=seed;
  window.BCTEditor=editor;
})();
