(() => {
  'use strict';
  const q = new URLSearchParams(location.search), id = q.get('id'), mode = q.get('demo'), demo = ['templates', 'release'].includes(mode);
  const key = 'bestshopio.bct.library.v1' + (mode === 'templates' ? '.template-demo' : demo ? '.review-demo' : '');
  const root = document.querySelector('#workspace');
  function storage() {
    if (!demo) return localStorage;
    if (opener && !opener.closed) {
      try {return opener.sessionStorage;} catch {return sessionStorage;}
    }
    return sessionStorage;
  }
  const read = () => {try {return JSON.parse(storage().getItem(key) || '{}');} catch {return {};}};
  const lookup = s => [...(s.templates || []), ...(s.pages || [])].find(item => item.id === id);
  let record = null;
  try {record = id ? lookup(read()) : null;} catch {record = null;}
  if (record?.name) {
    document.title = record.name + ' - Theme Editor';
  }
  const surfaces = new Map([['Checkout','checkout'],['Thank you','thankyou'],['Upsell','upsell'],['Downsell','downsell']]);
  const surface = record ? surfaces.get(record.types?.[0]) : q.get('page');
  if (![...surfaces.values()].includes(surface)) {
    root.textContent = '无法识别模板页型. 请从模板管理重新打开.';
    return;
  }
  const frame = document.createElement('iframe');
  frame.title = '商家原生主题编辑器 (公开演示, 不写回中台)';
  frame.setAttribute('credentialless', '');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups');
  frame.referrerPolicy = 'no-referrer';
  frame.src = 'https://tsrffree.github.io/Bestcheckout/app/#/online-store/edit/aura/' + surface;
  root.append(frame);
})();
