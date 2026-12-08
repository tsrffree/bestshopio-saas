(() => {
  'use strict';
  const preset='艺术 汽车 箱包 美妆 服装 电子产品 娱乐 食品与饮品 园艺 五金 家居 珠宝与配饰 儿童用品 办公用品 宠物用品 服务 鞋履 运动 玩具 健康养生'.split(' ');
  const any='通用';
  const values=v=>[...new Set((Array.isArray(v)?v:[v]).map(s=>String(s??'').trim()).filter(Boolean))];
  const text=v=>values(v).join(' / ')||any;
  const matches=(v,filter)=>!filter||text(v)===any||values(v).includes(filter);
  function mount(host,initial,extras,change){
    const names=[...new Set([...preset,...extras,...values(initial)])].filter(s=>s!==any);
    const selected=new Set((!Array.isArray(initial)&&text(initial)===any)?names:values(initial));
    host.innerHTML='<details><summary></summary><label><input type="checkbox" data-all>全选 (通用)</label><div data-list></div><div><input type="text" placeholder="自定义行业" aria-label="自定义行业"><button type="button">添加行业</button></div></details>';
    const all=host.querySelector('[data-all]'),box=host.querySelector('[data-list]'),custom=host.querySelector('[type=text]');
    function update(){
      const full=selected.size===names.length;
      all.checked=full;all.indeterminate=!full&&selected.size>0;
      const v=full?any:names.filter(s=>selected.has(s));
      host.querySelector('summary').textContent='适用行业: '+(selected.size?text(v):'请选择');
      box.querySelectorAll('input').forEach(i=>i.checked=selected.has(i.value));
      change(v);
    }
    function add(name){
      const lb=document.createElement('label'),i=document.createElement('input');i.type='checkbox';i.value=name;
      lb.append(i,document.createTextNode(name));box.append(lb);
      i.onchange=()=>{i.checked?selected.add(name):selected.delete(name);update();};
    }
    names.forEach(add);
    all.onchange=()=>{selected.clear();if(all.checked)names.forEach(n=>selected.add(n));update();};
    function insert(){const s=custom.value.trim();if(!s||s===any)return;
      if(!names.includes(s)){names.push(s);add(s);}selected.add(s);custom.value='';update();}
    host.querySelector('button').onclick=insert;
    custom.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();insert();}};
    update();
  }
  window.BCTIndustries={preset,values,text,matches,mount};
})();
