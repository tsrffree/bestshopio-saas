/* Template versions are v1, v2, v3. One distributable copy at a time. Pages do not use this. */
(function () {
  'use strict';
  const copy = value => JSON.parse(JSON.stringify(value));
  const latest = t => (t?.versions || []).reduce((best, version) => !best || version.n > best.n ? version : best, null);
  const shops = () => (window.BCTStores || []).map(store => store.id);

  function derive(t) {
    if (!t || t.kind === 'page') return null;
    const active = [];
    if (t.global != null && !t.releaseWithdrawn?.[t.global]) active.push(t.global);
    for (const n of Object.values(t.pins || {})) if (n != null && !t.releaseWithdrawn?.[n]) active.push(n);
    if (!active.length) return null;
    const n = Math.max(...active);
    const scope = t.global === n ? 'full' : 'target';
    const selected = Object.entries(t.pins || {}).filter(([, version]) => version === n).map(([id]) => id);
    const history = (t.globalHistory || []).filter(version => version !== n && !t.releaseWithdrawn?.[version]);
    const previous = scope === 'full'
      ? (history.length ? history[history.length - 1] : null)
      : (t.global != null && t.global !== n ? t.global : (history.at(-1) ?? null));
    return {n, scope, shops: selected, previous, withdrawn: false, derived: true};
  }

  function releaseOf(t) {
    if (!t || t.kind === 'page') return null;
    if (t.release && t.release.n != null && (t.versions || []).some(version => version.n === t.release.n)) return t.release;
    return derive(t);
  }

  function phase(t) {
    const version = latest(t);
    if (!version) return 'empty';
    const release = releaseOf(t);
    if (release && release.n === version.n && release.withdrawn) return 'withdrawn';
    if (release && release.n === version.n && !release.withdrawn) return release.scope === 'full' || t.global === version.n ? 'full' : 'frozen';
    if (t.releaseWithdrawn?.[version.n]) return 'withdrawn';
    if (t.global === version.n) return 'full';
    if (Object.values(t.pins || {}).includes(version.n)) return 'frozen';
    return 'open';
  }

  function clean(design) {
    const snapshot = copy(design || {});
    delete snapshot.industry;
    return snapshot;
  }

  function log(state, entry) {
    if (!state) return;
    (state.logs ||= []).unshift({id: crypto.randomUUID(), at: new Date().toISOString(), actor: '中台演示账号', ...entry});
  }

  function publish(t, design, note) {
    if (!t || t.kind === 'page') return {ok: false};
    if (phase(t) === 'frozen') return {ok: false, blocked: true};
    const snapshot = clean(design);
    const now = new Date().toISOString();
    if (phase(t) === 'open') {
      const version = latest(t);
      Object.assign(version, {design: snapshot, note, actor: '中台演示账号', at: now});
      delete version.major;
      delete version.minor;
      delete t.draft;
      delete t.draftBase;
      return {ok: true, n: version.n, overwritten: true};
    }
    const n = (latest(t)?.n || 0) + 1;
    (t.versions ||= []).push({n, design: snapshot, note, actor: '中台演示账号', at: now});
    delete t.draft;
    delete t.draftBase;
    return {ok: true, n, overwritten: false};
  }

  function save(t, design) {
    if (!t || t.kind === 'page') return {ok: false};
    const snapshot = clean(design);
    if (phase(t) === 'open') {
      const version = latest(t);
      version.design = snapshot;
      version.at = new Date().toISOString();
      delete version.major;
      delete version.minor;
      delete t.draft;
      delete t.draftBase;
      return {ok: true, held: false, n: version.n};
    }
    const during = phase(t) === 'frozen';
    t.draft = snapshot;
    t.draftBase = latest(t)?.n ?? null;
    return {ok: true, held: true, during, n: latest(t)?.n ?? null};
  }

  function distribute(state, t, shopIds) {
    if (!t || t.kind === 'page' || phase(t) !== 'open') return {ok: false};
    const version = latest(t);
    const ids = [...new Set(shopIds || [])].filter(Boolean);
    if (!version || !ids.length) return {ok: false};
    const previous = t.global ?? null;
    const rows = ids.map(id => ({id, before: t.pins?.[id] ?? previous, after: version.n, detail: '分发到指定店铺'}));
    t.pins ||= {};
    ids.forEach(id => {t.pins[id] = version.n;});
    const at = new Date().toISOString();
    t.release = {n: version.n, scope: 'target', shops: ids, previous, withdrawn: false, at};
    log(state, {at, name: t.name, templateId: t.id, n: version.n, action: 'publish', scope: 'target', rows});
    return {ok: true, n: version.n, previous};
  }

  function makeFull(state, t) {
    const release = releaseOf(t);
    if (!t || t.kind === 'page' || !release || release.withdrawn || release.scope === 'full' || t.global === release.n) return {ok: false};
    const n = release.n;
    const ids = [...new Set([...shops(), ...Object.keys(t.pins || {}), ...(release.shops || [])])];
    const rows = ids.map(id => ({id, before: t.pins?.[id] ?? t.global ?? null, after: n, detail: '改为全量'}));
    t.global = n;
    t.globalHistory = [...new Set([...(t.globalHistory || []), n])];
    t.pins = {};
    t.pinBatch = {};
    const at = new Date().toISOString();
    t.release = {...release, scope: 'full', previous: release.previous ?? null, withdrawn: false, fullAt: at, derived: false};
    log(state, {at, name: t.name, templateId: t.id, n, action: 'full', scope: 'global', rows});
    return {ok: true, n};
  }

  function withdraw(state, t, reason) {
    const release = releaseOf(t);
    if (!t || t.kind === 'page' || !release || release.withdrawn) return {ok: false, blocked: true};
    const previous = release.previous ?? null;
    const n = release.n;
    const full = release.scope === 'full' || t.global === n;
    const ids = full ? [...new Set([...shops(), ...Object.keys(t.pins || {}), ...(release.shops || [])])] : [...(release.shops || [])];
    const rows = ids.map(id => ({id, before: t.pins?.[id] ?? t.global ?? null, after: previous, detail: previous == null ? '撤回后店铺不再有这个模板' : '退回上一已分发版本'}));
    if (full) {
      t.global = previous;
      t.pins = {};
      t.pinBatch = {};
      t.globalHistory = [...new Set([...(t.globalHistory || []).filter(version => version !== n), ...(previous != null ? [previous] : [])])];
    } else {
      ids.forEach(id => {if (t.pins?.[id] === n) delete t.pins[id];});
      if (t.global === n) t.global = previous;
    }
    const at = new Date().toISOString();
    t.release = {...release, withdrawn: true, withdrawReason: reason || '', withdrawnAt: at, derived: false};
    (t.releaseWithdrawn ||= {})[n] = {at, reason: reason || '', previous};
    log(state, {at, name: t.name, templateId: t.id, n, action: 'withdraw', scope: full ? 'global' : 'target', rows, reason: reason || '', previous});
    return {ok: true, n, previous};
  }

  function rollbackText(t) {
    const release = releaseOf(t);
    if (!release || release.withdrawn) return '这次分发已经撤回, 不能再退更早的版本.';
    const span = '指定店铺和已经改为全量的范围会一起退回. 撤回后不能再退更早的版本.';
    if (release.previous == null) return `v${release.n} 是第一版. 撤回后这些店不再有这个模板. ${span}`;
    return `将从 v${release.n} 退回 v${release.previous}. ${span}`;
  }

  window.BCTTemplateFlow = {
    latest, phase, releaseOf, publish, save, distribute, makeFull, withdraw, rollbackText,
    canDistribute: t => phase(t) === 'open' ? latest(t) : null
  };
})();
