/* Use the same search and checkbox controls as the billing lists. */
(() => {
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api=window.BCTList={esc};
  api.mount=(host,{fields,filters=[],columns,rows,row,empty='暂无记录',onFilter,memory={}})=>{
    const ui=window.SAASListControls,values=memory.values||=Object.fromEntries(filters.map(f=>[f.key,[]]));
    const options=fields.map(([k,v])=>`<option value="${esc(k)}">${esc(v)}</option>`).join('');
    const checks=filters.map(f=>ui.multiCheckHtml('bctFilter'+f.key,'全部'+f.label,f.options)).join('');
    host.innerHTML=`<div class="ops-table-card"><div class="ops-filter-bar">${ui.searchBox('bctField',options,'bctSearch')}${checks}<div class="ops-filter-tags"></div></div><div class="ops-table-wrap"><table class="ops-table"><thead><tr>${columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody></tbody></table></div><div class="ops-table-foot"><span class="ops-table-total"></span><div class="pg"></div></div></div>`;
    const q=s=>host.querySelector(s),input=q('#bctSearch'),field=q('#bctField'),shared={open:'',painters:[]};
    input.setAttribute('aria-label','搜索');field.setAttribute('aria-label','搜索字段');
    input.value=memory.query||'';field.value=memory.field||fields[0][0];
    let page=memory.page||1,size=memory.size||10;
    function draw(){
      const search=input.value.trim().toLowerCase(),match=(key,item)=>!values[key]?.length||[].concat(item).some(v=>values[key].includes(String(v)));
      const data=rows({field:field.value,search,match,values}),pages=Math.max(1,Math.ceil(data.length/size));page=Math.min(page,pages);
      Object.assign(memory,{field:field.value,query:input.value,page,size});
      q('tbody').innerHTML=data.slice((page-1)*size,page*size).map(row).join('')||`<tr><td class="ops-table-empty" colspan="${columns.length}">${esc(search||Object.values(values).some(a=>a.length)?'没有符合条件的记录':empty)}</td></tr>`;
      q('.ops-table-total').textContent=`共 ${data.length} 条记录`;
      q('.pg').innerHTML=`<button type="button" class="pg-item" data-step="-1" ${page===1?'disabled':''} aria-label="上一页">&lt;</button><span class="pg-item active">${page} / ${pages}</span><button type="button" class="pg-item" data-step="1" ${page===pages?'disabled':''} aria-label="下一页">&gt;</button><select class="pg-size" aria-label="每页条数">${[10,20,50,100].map(n=>`<option ${size===n?'selected':''} value="${n}">${n} / 页</option>`).join('')}</select>`;
      const tags=[...(search?[['q',field.selectedOptions[0].textContent,input.value]]:[]),...filters.filter(f=>values[f.key].length).map(f=>[f.key,f.label,f.options.filter(o=>values[f.key].includes(o.value)).map(o=>o.label).join(', ')])];
      q('.ops-filter-tags').innerHTML=tags.map(([k,l,v])=>`<button type="button" class="field-pill" data-clear="${esc(k)}">${esc(l)}: ${esc(v)} &times;</button>`).join('');
      if(onFilter)onFilter(values);
    }
    const reset=()=>{page=1;draw();};shared.paintAll=()=>shared.painters.forEach(p=>p());
    filters.forEach(f=>ui.bindMultiCheck(host,'bctFilter'+f.key,'全部'+f.label,f.options,values[f.key],reset,shared));
    ui.bindFilterDismiss(host,shared);shared.paintAll();
    input.oninput=field.onchange=reset;
    host.onchange=e=>{if(e.target.matches('.pg-size')){size=Number(e.target.value);reset();}};
    host.onclick=e=>{
      const b=e.target.closest('[data-step],[data-clear]');if(!b)return;
      if(b.dataset.step){page+=Number(b.dataset.step);draw();return;}
      if(b.dataset.clear==='q')input.value='';else values[b.dataset.clear].length=0;
      shared.paintAll();reset();
    };
    draw();
  };
  api.filter=(key,label,entries)=>({key,label,options:entries.map(v=>Array.isArray(v)?{value:String(v[0]),label:v[1]}:{value:String(v),label:String(v)})});
})();
