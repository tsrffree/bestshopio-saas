/* BestCheckout partner network for the operations console.
   Amounts and split rules match BestCheckout/refer/js/data.js. */
(function () {
  'use strict';

  var RANKS = [
    { name: 'Seller', direct: 15, passup: 20, at: 0 },
    { name: 'Advanced', direct: 20, passup: 20, at: 500000 },
    { name: 'Leader', direct: 22, passup: 20, at: 2000000 },
    { name: 'Director', direct: 25, passup: 20, at: 8000000 }
  ];
  var partners = [
    { id: 'ana', name: 'Ana Ruiz', email: 'ana.ruiz@northwind.test', code: 'ANA', parentId: '' },
    { id: 'ben', name: 'Ben Ortiz', email: 'ben.ortiz@northwind.test', code: 'BEN', parentId: 'ana' },
    { id: 'chen', name: 'Chen Park', email: 'chen.park@northwind.test', code: 'CHEN', parentId: 'ben' },
    { id: 'dana', name: 'Dana Hale', email: 'avery@lavenderlabs.com', code: 'DANA', parentId: 'chen' },
    { id: 'noah', name: 'Noah Linden', email: 'billing@lindengoods.co', code: 'NOAH', parentId: 'dana' },
    { id: 'riley', name: 'Riley Cho', email: 'hello@maplegoods.co', code: 'RILEY', parentId: 'dana' },
    { id: 'nina', name: 'Nina Alvarez', email: 'ops@northlinegoods.co', code: 'NINA', parentId: 'dana' },
    { id: 'june', name: 'June Hale', email: 'june@heyjune.co', code: 'JUNE', parentId: 'dana' },
    { id: 'sam', name: 'Sam Ortega', email: 'hello@bramblemarket.com', code: 'SAM', parentId: 'dana' },
    { id: 'quinn', name: 'Quinn Adeyemi', email: 'hello@auraliving.co', code: 'QUINN', parentId: 'dana' },
    { id: 'mia', name: 'Mia Folast', email: 'mia@folast-studio.com', code: 'MIA', parentId: 'dana' },
    { id: 'owen', name: 'Owen Brooks', email: 'owen@marlowsupply.com', code: 'OWEN', parentId: 'noah' },
    { id: 'leo', name: 'Leo Kim', email: 'hello@kilncoffee.co', code: 'LEO', parentId: 'noah' },
    { id: 'pat', name: 'Pat Plover', email: 'hello@ploverstudio.com', code: 'PAT', parentId: 'riley' },
    { id: 'loom', name: 'Loom Cho', email: 'hello@loom-studio.com', code: 'LOOM', parentId: 'riley' },
    { id: 'birch', name: 'Birch Alvarez', email: 'hello@birch-market.com', code: 'BIRCH', parentId: 'nina' },
    { id: 'oak', name: 'Oak Ortega', email: 'hello@oak-goods.com', code: 'OAK', parentId: 'sam' },
    { id: 'moss', name: 'Moss Adeyemi', email: 'hello@moss-studio.com', code: 'MOSS', parentId: 'quinn' }
  ];
  var stores = [
    { id: 'linden-2026-09', store: 'Linden Goods', month: 'September 2026', status: 'Paid', collected: 63000, referrerId: 'dana' },
    { id: 'maple-2026-09', store: 'Maple Goods', month: 'September 2026', status: 'Paid', collected: 42500, referrerId: 'dana' },
    { id: 'northline-2026-09', store: 'Northline Goods', month: 'September 2026', status: 'Paid', collected: 105000, referrerId: 'dana' },
    { id: 'marlow-2026-09', store: 'Marlow Supply', month: 'September 2026', status: 'Paid', collected: 58000, referrerId: 'noah' },
    { id: 'northline-2026-10', store: 'Northline Goods', month: 'October 2026', status: 'Charge failed', collected: 0, referrerId: 'dana' },
    { id: 'marlow-2026-10', store: 'Marlow Supply', month: 'October 2026', status: 'Charge failed', collected: 0, referrerId: 'noah' },
    { id: 'heyjune-2026-09', store: 'Hey June', month: 'September 2026', status: 'Past due', collected: 0, referrerId: 'dana' },
    { id: 'kiln-2026-09', store: 'Kiln Coffee', month: 'September 2026', status: 'Past due', collected: 0, referrerId: 'noah' },
    { id: 'bramble', store: 'Bramble Market', month: '', status: 'Not billed', collected: 0, referrerId: 'dana' },
    { id: 'aura', store: 'Aura Living', month: '', status: 'Not billed', collected: 0, referrerId: 'dana' },
    { id: 'folast', store: 'Folast Studio', month: '', status: 'Not billed', collected: 0, referrerId: 'dana' },
    { id: 'plover', store: 'Plover Studio', month: '', status: 'Not billed', collected: 0, referrerId: 'riley' },
    { id: 'loom-2026-09', store: 'Loom Studio', month: 'September 2026', status: 'Paid', collected: 12000, referrerId: 'riley' },
    { id: 'birch-2026-09', store: 'Birch Market', month: 'September 2026', status: 'Paid', collected: 46000, referrerId: 'nina' },
    { id: 'oak-2026-08', store: 'Oak Goods', month: 'August 2026', status: 'Paid', collected: 22000, referrerId: 'sam' },
    { id: 'moss-2026-09', store: 'Moss Studio', month: 'September 2026', status: 'Paid', collected: 38000, referrerId: 'quinn' }
  ];
  var paidCents = {};
  var withdrawals = [
    { id: 'wd-9', partnerId: 'dana', amount: 5000, method: 'paypal', account: 'hello@lavenderlabs.co', status: 'Pending payout', at: 'Nov 17, 2026' },
    { id: 'wd-8', partnerId: 'dana', amount: 5000, method: 'paypal', account: 'hello@lavenderlabs.co', status: 'Payout processing', at: 'Nov 12, 2026' },
    { id: 'wd-5', partnerId: 'dana', amount: 8640, method: 'paypal', account: 'hello@lavenderlabs.co', status: 'Withdrawn', at: 'Nov 3, 2026' },
    { id: 'wd-7', partnerId: 'dana', amount: 8000, method: 'paypal', account: 'hello@lavenderlabs.co', status: 'Payout failed', at: 'Oct 21, 2026', failureReason: '90401: Invalid beneficiary details' },
    { id: 'wd-2', partnerId: 'dana', amount: 6400, method: 'paypal', account: 'hello@lavenderlabs.co', status: 'Withdrawn', at: 'Aug 11, 2026' }
  ];
  var query = '';
  var partnerField = 'email';
  var partnerRanks = [];

  function partner(id) {
    for (var i = 0; i < partners.length; i++) if (partners[i].id === id) return partners[i];
    return null;
  }
  function personal(id) {
    var end = invoiceMonth('November 2026');
    var start = end - 11;
    var total = 0;
    stores.forEach(function (store) {
      if (store.referrerId !== id || store.status !== 'Paid') return;
      var index = invoiceMonth(store.month);
      if (index == null || index < start || index > end) return;
      total += store.collected;
    });
    return total;
  }
  function rankOf(id) {
    var cents = personal(id);
    var current = RANKS[0];
    RANKS.forEach(function (rank) {
      if (cents >= rank.at) current = rank;
    });
    return { current: current, personal: cents };
  }
  var MONTH_INDEX = { January: 0, February: 1, March: 2, April: 3, May: 4, June: 5, July: 6, August: 7, September: 8, October: 9, November: 10, December: 11 };
  function invoiceMonth(label) {
    var parts = String(label || '').split(' ');
    var month = MONTH_INDEX[parts[0]];
    var year = Number(parts[1]);
    if (month == null || !year) return null;
    return year * 12 + month;
  }
  function splits(store) {
    if (!store || store.status !== 'Paid') return [];
    var person = partner(store.referrerId);
    if (!person) return [];
    var amount = Math.round(store.collected * 30 / 100);
    if (amount < 1) return [];
    return [{ partnerId: person.id, store: store.store, month: store.month, kind: 'Direct', rate: 30, amount: amount, collected: store.collected }];
  }
  function earned(id) {
    var total = 0;
    stores.forEach(function (store) {
      splits(store).forEach(function (row) { if (row.partnerId === id) total += row.amount; });
    });
    return total;
  }
  function available(id) {
    return Math.max(0, earned(id) - (paidCents[id] || 0));
  }
  function money(cents) {
    var sign = cents < 0 ? '-' : '';
    var parts = (Math.abs(cents) / 100).toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + '$' + parts.join('.');
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function face() {
    return (window.SAAS_OPS && window.SAAS_OPS.contentApi) || null;
  }
  var REGISTERED_ACCOUNTS = [
    ['Aiko Mori', 'aiko@norimarket.com'],
    ['Avery Wells', 'avery@lavenderlabs.com'],
    ['Ben Ortiz', 'ben@oakember.demo'],
    ['Casey North', 'ops@northlinegoods.co'],
    ['Chris Quill', 'ops@quill-press.demo'],
    ['Claire Dunn', 'claire@willowatelier.com'],
    ['Dana Pike', 'billing@pine-wick.demo'],
    ['Eden Brooks', 'billing@sable-home.demo'],
    ['Elena Fischer', 'elena@northpinehome.de'],
    ['Hannah Cho', 'hannah@lumenpaper.demo'],
    ['Iris Cole', 'iris@atelier.demo'],
    ['Jules Kiln', 'jules@kilncoffee.co'],
    ['Lena Ortiz', 'lena@coral-goods.demo'],
    ['Maya Moss', 'hello@moss-lane.demo'],
    ['Mia Chen', 'mia@folast-studio.com'],
    ['Nora Bramble', 'nora@bramblemarket.com'],
    ['Owen Marlow', 'owen@marlowsupply.com'],
    ['Priya Shah', 'priya@mira-botanics.com'],
    ['Quinn Linden', 'billing@lindengoods.co'],
    ['Riley Morgan', 'riley@riverremedy.com'],
    ['Ruth Maple', 'hello@maplegoods.co'],
    ['Ryan Cole', 'ryan@silixwear.com'],
    ['Sam Reed', 'sam@northstar.demo'],
    ['Tom Blake', 'tom@cedarco.demo'],
    ['Willa Plover', 'willa@ploverstudio.com'],
    ['Ada Berg', 'ada@bergandco.com'],
    ['Milo Hart', 'milo@hartgoods.com'],
    ['Nina Vasquez', 'nina@vasquezstudio.com'],
    ['Omar Farid', 'omar@faridmarket.com'],
    ['Paula Nguyen', 'paula@nguyenhome.com'],
    ['Quinn Adler', 'quinn@adlerandco.com'],
    ['Rosa Bennett', 'rosa@bennettgoods.com'],
    ['Seth Okonkwo', 'seth@okonkwo.co'],
    ['Tara Singh', 'tara@singhstudio.com'],
    ['Uma Patel', 'uma@patelhome.com'],
    ['Victor Lang', 'victor@langsupply.com'],
    ['Wendy Cho', 'wendy@chomarket.com'],
    ['Yves Martin', 'yves@martinatelier.fr'],
    ['Zara Ibrahim', 'zara@ibrahimgoods.com'],
    ['Helen Zhou', 'helen@zhoustudio.com']
  ];
  function registeredReferrers() {
    var byEmail = {};
    partners.forEach(function (item) {
      var email = String(item.email || '').trim();
      if (!email) return;
      byEmail[email.toLowerCase()] = { id: item.id, name: item.name, email: email };
    });
    REGISTERED_ACCOUNTS.forEach(function (row) {
      var email = String(row[1] || '').trim();
      if (!email || byEmail[email.toLowerCase()]) return;
      byEmail[email.toLowerCase()] = { id: 'email:' + email, name: row[0], email: email };
    });
    return Object.keys(byEmail).map(function (key) { return byEmail[key]; }).sort(function (a, b) { return a.email.localeCompare(b.email); });
  }
  var OWN_CODE_KEY = 'bc-own-referral-codes';
  function readOwnCodes() {
    try {
      var raw = window.localStorage.getItem(OWN_CODE_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (err) { return {}; }
  }
  function rememberOwnCode(email, code) {
    var all = readOwnCodes();
    all[email] = code;
    try { window.localStorage.setItem(OWN_CODE_KEY, JSON.stringify(all)); } catch (err) { /* keep the in-memory code */ }
  }
  function randomReferralCode(taken) {
    var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    var code = '';
    var guard = 0;
    do {
      code = '';
      for (var i = 0; i < 6; i++) code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
      guard += 1;
    } while (taken[code] && guard < 40);
    return code;
  }
  function assignReferralCode(email) {
    var taken = {};
    partners.forEach(function (person) {
      if (String(person.email || '').toLowerCase() !== email) taken[person.code] = true;
    });
    var saved = readOwnCodes();
    Object.keys(saved).forEach(function (item) {
      if (item !== email && /^[A-Z]{6}$/.test(saved[item])) taken[saved[item]] = true;
    });
    var current = saved[email] || '';
    var code = /^[A-Z]{6}$/.test(current) && !taken[current] ? current : randomReferralCode(taken);
    rememberOwnCode(email, code);
    return code;
  }
  function ensurePartner(email, name) {
    var key = String(email || '').trim().toLowerCase();
    var found = partners.filter(function (item) { return String(item.email || '').toLowerCase() === key; })[0];
    if (found) return found;
    var code = assignReferralCode(key);
    var created = { id: 'acct-' + key.replace(/[^a-z0-9]/g, '').slice(0, 24), name: name || email, email: String(email || '').trim(), code: code, parentId: '' };
    partners.push(created);
    return created;
  }
  function wouldCycle(id, parentId) {
    var cursor = partner(parentId);
    var guard = 0;
    while (cursor && guard < 20) {
      if (cursor.id === id) return true;
      cursor = partner(cursor.parentId);
      guard += 1;
    }
    return false;
  }
  function referredCount(id) {
    var names = {};
    stores.forEach(function (store) { if (store.referrerId === id) names[store.store] = true; });
    return Object.keys(names).length;
  }

  function render(root, parts) {
    parts = parts || [];
    if (parts[0] === 'payouts') return renderPayouts(root);
    if (parts[0] === 'partners' && parts[1]) return renderPartner(root, parts[1]);
    renderList(root);
  }

  var rankGuideCollapsed = false;
  try { rankGuideCollapsed = window.localStorage.getItem('bsio_rank_rule_guide_collapsed') === '1'; } catch (err) { rankGuideCollapsed = false; }
  function setRankGuideCollapsed(value) {
    rankGuideCollapsed = !!value;
    try { window.localStorage.setItem('bsio_rank_rule_guide_collapsed', rankGuideCollapsed ? '1' : '0'); } catch (err) { /* Keep the guide usable when storage is unavailable. */ }
  }
  function rankGuideCard(rank) {
    var title = rank.at ? '<span class="i18n-skip">' + esc(money(rank.at)) + '</span>' : 'Join';
    var copy = 'Direct commission ' + rank.direct + '%. Share of the next person\'s commission ' + rank.passup + '%.';
    return '<article class="attribution-guide-step"><div class="speed-metric-name"><span class="attribution-guide-step-number">' + esc(rank.name) + '</span><h3>' + title + '</h3></div><p>' + esc(copy) + '</p></article>';
  }
  function rankGuide() {
    var details = '<div class="attribution-guide-details"><p class="speed-metric-lead">Rank uses paid software fees from stores the partner personally referred in the last 12 months. A share of downline commission does not raise rank. Commission on a store the partner referred is paid forever. Downline commission is paid forever. The chain stops at 30% of each paid invoice, or when a share is under $1.00.</p><div class="attribution-guide-flow">' +
      RANKS.map(rankGuideCard).join('') +
      '</div></div>';
    var toggle = '<button type="button" class="attribution-guide-toggle" id="partnerRankGuide" aria-expanded="' + (!rankGuideCollapsed) + '"><span>' + (rankGuideCollapsed ? 'Expand guide' : 'Collapse guide') + '</span><span class="attribution-guide-toggle-caret" aria-hidden="true">' + (rankGuideCollapsed ? '&#9662;' : '&#9652;') + '</span></button>';
    var top = rankGuideCollapsed
      ? '<div class="attribution-guide-collapsed-copy"><strong>Rank rules</strong><span>Personal paid fees set the rank. Direct commission and the next share follow it.</span></div>'
      : '<div class="attribution-guide-kicker">Rank rules</div>';
    return '<section class="panel card-pad attribution-guide speed-metric-guide rank-rule-guide' + (rankGuideCollapsed ? ' is-collapsed' : '') + '"><div class="attribution-guide-topline">' + top + toggle + '</div>' + (rankGuideCollapsed ? '' : details) + '</section>';
  }
  function bindRankGuide(scope) {
    var button = scope.querySelector('#partnerRankGuide');
    if (!button) return;
    button.onclick = function () {
      setRankGuideCollapsed(!rankGuideCollapsed);
      var section = scope.querySelector('.rank-rule-guide');
      if (!section) return;
      var holder = document.createElement('div');
      holder.innerHTML = rankGuide();
      var fresh = holder.firstChild;
      section.replaceWith(fresh);
      if (window.I18N) window.I18N.apply(fresh);
      bindRankGuide(scope);
    };
  }
  function renderList(root) {
    var api = face();
    if (!api) return;
    var body =
      '<div class="ops-table-card"><div class="ops-filter-bar">' +
        '<div class="ops-kw"><select class="filter-select" id="partnerSearchField" data-ui-fit data-ui-match-width>' +
          '<option value="email"' + (partnerField === 'email' ? ' selected' : '') + '>Email</option>' +
          '<option value="code"' + (partnerField === 'code' ? ' selected' : '') + '>Referral code</option>' +
        '</select><span class="ops-search"><input id="partner-search" placeholder="Search" value="' + esc(query) + '">' + api.icon('search', 16) + '</span></div>' +
        '<div class="ops-filter-tags" id="partnerTags"></div></div>' +
        '<div class="ops-table-wrap"><table class="ops-table partner-table"><colgroup><col><col style="width:124px"><col style="width:140px"><col style="width:128px"><col style="width:128px"><col style="width:240px"><col style="width:92px"></colgroup><thead><tr><th>Partner</th><th>Referral code</th><th>Referred stores</th><th>Available</th><th>Paid out</th><th>Referrer</th><th class="ops-col-act">Action</th></tr></thead><tbody id="partner-rows"></tbody></table></div>' +
        '<div class="ops-table-foot"><span class="ops-table-total" id="partnerTotal">Total 0 records</span><div class="pg" id="partnerPagination"></div></div></div>';
    api.render(root, api.page('Partners', 'Sales commission on BestCheckout software fees. A partner earns 30% of paid software fees from stores they refer.', '', body), function (scope) {
      var pageNo = 1;
      var pageSize = 20;
      function draw() {
        var field = (scope.querySelector('#partnerSearchField') || {}).value || 'email';
        var raw = (scope.querySelector('#partner-search') || {}).value || '';
        query = raw;
        partnerField = field;
        var q = raw.trim().toLowerCase();
        var list = partners.filter(function (person) {
          if (!q) return true;
          if (field === 'code') return person.code.toLowerCase().indexOf(q) >= 0;
          return person.email.toLowerCase().indexOf(q) >= 0;
        });
        var pages = Math.max(1, Math.ceil(list.length / pageSize));
        if (pageNo > pages) pageNo = pages;
        var slice = list.slice((pageNo - 1) * pageSize, pageNo * pageSize);
        var rows = slice.map(function (person) {
          var parent = partner(person.parentId);
          var href = '#/billing/partners/' + person.id;
          return '<tr data-href="' + esc(href) + '"><td><a class="ops-row-link i18n-skip" href="' + esc(href) + '">' + esc(person.email) + '</a></td>' +
            '<td class="i18n-skip">' + esc(person.code) + '</td>' +
            '<td class="i18n-skip">' + referredCount(person.id) + '</td>' +
            '<td class="i18n-skip">' + esc(money(available(person.id))) + '</td>' +
            '<td class="i18n-skip">' + esc(money(paidCents[person.id] || 0)) + '</td>' +
            '<td class="i18n-skip">' + esc(parent ? parent.email : '—') + '</td>' +
            '<td class="ops-col-act"><a class="ops-act" href="' + esc(href) + '" title="View" aria-label="View">' + api.icon('eye', 16) + '</a></td></tr>';
        }).join('');
        scope.querySelector('#partner-rows').innerHTML = rows || '<tr class="ops-empty-row"><td class="ops-table-empty" colspan="7">No partners match.</td></tr>';
        scope.querySelector('#partnerTotal').textContent = 'Total ' + list.length + ' records';
        var tags = [];
        if (raw.trim()) tags.push('<span class="field-pill" data-clear-partner="keyword"><span class="muted">' + esc(field === 'code' ? 'Referral code' : 'Email') + '</span>: <span class="i18n-skip">' + esc(raw.trim()) + '</span> <span class="x">&times;</span></span>');
        var tagBox = scope.querySelector('#partnerTags');
        tagBox.innerHTML = tags.join('');
        if (window.I18N && window.I18N.apply) window.I18N.apply(tagBox);
        var html = '<span class="pg-item' + (pageNo <= 1 ? ' disabled' : '') + '" data-partner-page="' + (pageNo - 1) + '">‹</span>';
        for (var p = 1; p <= pages; p++) html += '<span class="pg-item' + (p === pageNo ? ' active' : '') + '" data-partner-page="' + p + '">' + p + '</span>';
        html += '<span class="pg-item' + (pageNo >= pages ? ' disabled' : '') + '" data-partner-page="' + (pageNo + 1) + '">›</span>';
        html += '<select class="pg-size" id="partnerPageSize" aria-label="Page size"><option value="10"' + (pageSize === 10 ? ' selected' : '') + '>10 / page</option><option value="20"' + (pageSize === 20 ? ' selected' : '') + '>20 / page</option><option value="50"' + (pageSize === 50 ? ' selected' : '') + '>50 / page</option><option value="100"' + (pageSize === 100 ? ' selected' : '') + '>100 / page</option></select>';
        scope.querySelector('#partnerPagination').innerHTML = html;
        if (window.I18N && window.I18N.apply) {
          window.I18N.apply(scope.querySelector('#partner-rows'));
          window.I18N.apply(scope.querySelector('.ops-table-foot'));
        }
      }
      scope.querySelector('#partner-search').oninput = function () { pageNo = 1; draw(); };
      scope.querySelector('#partnerSearchField').onchange = function () { pageNo = 1; draw(); };
      scope.querySelector('#partnerTags').onclick = function (event) {
        var pill = event.target.closest('[data-clear-partner]');
        if (!pill) return;
        if (pill.getAttribute('data-clear-partner') === 'keyword') scope.querySelector('#partner-search').value = '';
        pageNo = 1;
        draw();
      };
      if (scope._partnerClick) scope.removeEventListener('click', scope._partnerClick);
      scope._partnerClick = function (event) {
        var page = event.target.closest('[data-partner-page]');
        if (page && !page.classList.contains('disabled')) {
          pageNo = Number(page.getAttribute('data-partner-page')) || 1;
          draw();
          return;
        }
        if (event.target.closest('a,button,select,input,label')) return;
        var row = event.target.closest('#partner-rows tr[data-href]');
        if (row) location.hash = row.getAttribute('data-href');
      };
      scope.addEventListener('click', scope._partnerClick);
      scope.querySelector('#partnerPagination').addEventListener('change', function (event) {
        if (event.target.id !== 'partnerPageSize') return;
        pageSize = Number(event.target.value) || 20;
        pageNo = 1;
        draw();
      });
      draw();
    });
  }

  function renderPartner(root, id) {
    var api = face();
    var person = partner(id);
    if (!api || !person) {
      if (api) api.render(root, api.page('Partner', '', '', '<div class="ops-empty">This partner was not found.</div>', '', '#/billing/partners'));
      return;
    }
    var parent = partner(person.parentId);
    var referred = stores.filter(function (store) { return store.referrerId === person.id; });
    var body =
      '<div class="partner-detail"><div class="ops-kpi-grid ops-kpi-grid-4">' +
        '<div class="ops-kpi"><span>Commission rate</span><strong class="i18n-skip">30%</strong><small>Of each paid software fee</small></div>' +
        '<div class="ops-kpi"><span>Personal paid fees</span><strong class="i18n-skip">' + esc(money(personal(person.id))) + '</strong></div>' +
        '<div class="ops-kpi"><span>Available</span><strong class="i18n-skip">' + esc(money(available(person.id))) + '</strong></div>' +
        '<div class="ops-kpi"><span>Paid out</span><strong class="i18n-skip">' + esc(money(paidCents[person.id] || 0)) + '</strong></div>' +
      '</div>' +
      '<section class="ops-panel"><div class="ops-panel-head"><div class="ops-panel-title">Referrer</div><button type="button" class="btn btn-default" id="partner-edit-referrer">Edit</button></div><div class="card-pad">' +
        '<p class="partner-referrer-name">' + (parent ? '<span class="i18n-skip">' + esc(parent.email) + '</span>' : '<span>None</span>') + '</p>' +
      '</div></section>' +
      '<section class="ops-panel" style="margin-top:16px"><div class="ops-panel-head"><div class="ops-panel-title">Referred stores</div></div><div class="ops-table-wrap"><table class="ops-table"><thead><tr><th>Store</th><th>Month</th><th>Billing</th><th>Paid software fees</th><th>Commission</th></tr></thead><tbody id="partnerStoreRows"></tbody></table></div><div class="ops-table-foot" id="partnerStoreFoot"><span class="ops-table-total" id="partnerStoreTotal"></span><div class="pg" id="partnerStorePagination"></div></div></section></div>';
    api.render(root, api.page(person.email, '', '', body, '', '#/billing/partners'), function (scope) {
      var storePage = 1;
      var storeSize = 20;
      function pagerHtml(pageNo, pages, pageSize, attr, sizeId) {
        var html = '<span class="pg-item' + (pageNo <= 1 ? ' disabled' : '') + '" data-' + attr + '="' + (pageNo - 1) + '">‹</span>';
        var p;
        for (p = 1; p <= pages; p++) html += '<span class="pg-item' + (p === pageNo ? ' active' : '') + '" data-' + attr + '="' + p + '">' + p + '</span>';
        html += '<span class="pg-item' + (pageNo >= pages ? ' disabled' : '') + '" data-' + attr + '="' + (pageNo + 1) + '">›</span>';
        html += '<select class="pg-size" id="' + sizeId + '" aria-label="Page size"><option value="10"' + (pageSize === 10 ? ' selected' : '') + '>10 / page</option><option value="20"' + (pageSize === 20 ? ' selected' : '') + '>20 / page</option><option value="50"' + (pageSize === 50 ? ' selected' : '') + '>50 / page</option><option value="100"' + (pageSize === 100 ? ' selected' : '') + '>100 / page</option></select>';
        return html;
      }
      function drawStores() {
        var pages = Math.max(1, Math.ceil(referred.length / storeSize));
        if (storePage > pages) storePage = pages;
        var slice = referred.slice((storePage - 1) * storeSize, storePage * storeSize);
        var rows = slice.map(function (store) {
          var direct = splits(store).filter(function (row) { return row.kind === 'Direct'; })[0];
          return '<tr><td class="i18n-skip">' + esc(store.store) + '</td><td>' + esc(store.month || '—') + '</td><td>' + esc(store.status) + '</td><td class="i18n-skip">' + (store.status === 'Paid' ? esc(money(store.collected)) : '—') + '</td><td class="i18n-skip">' + (direct ? esc(money(direct.amount)) : '—') + '</td></tr>';
        }).join('') || '<tr class="ops-empty-row"><td class="ops-table-empty" colspan="5">No referred stores.</td></tr>';
        scope.querySelector('#partnerStoreRows').innerHTML = rows;
        scope.querySelector('#partnerStoreTotal').textContent = 'Total ' + referred.length + ' records';
        scope.querySelector('#partnerStorePagination').innerHTML = pagerHtml(storePage, pages, storeSize, 'partner-store-page', 'partnerStorePageSize');
        if (window.I18N && window.I18N.apply) {
          window.I18N.apply(scope.querySelector('#partnerStoreRows'));
          window.I18N.apply(scope.querySelector('#partnerStoreFoot'));
        }
      }
      scope.addEventListener('click', function (event) {
        var storeBtn = event.target.closest('[data-partner-store-page]');
        if (storeBtn && !storeBtn.classList.contains('disabled')) {
          storePage = Number(storeBtn.getAttribute('data-partner-store-page')) || 1;
          drawStores();
        }
      });
      scope.querySelector('#partnerStorePagination').addEventListener('change', function (event) {
        if (event.target.id !== 'partnerStorePageSize') return;
        storeSize = Number(event.target.value) || 20;
        storePage = 1;
        drawStores();
      });
      drawStores();
      function showReferrerError(layer, pickedEmail) {
        var select = layer.querySelector('#partner-parent');
        var error = layer.querySelector('#partner-parent-error');
        if (!error) {
          error = document.createElement('div');
          error.id = 'partner-parent-error';
          error.className = 'sh-fld-error';
          select.insertAdjacentElement('afterend', error);
          select.addEventListener('change', function () {
            error.textContent = '';
            var control = select.previousElementSibling;
            if (control) control.classList.remove('has-error');
          });
        }
        var own = String(pickedEmail || '').toLowerCase() === String(person.email || '').toLowerCase();
        error.innerHTML = own
          ? '<span class="i18n-skip">' + esc(person.email) + '</span> can\'t be their own referrer.'
          : '<span class="i18n-skip">' + esc(pickedEmail) + '</span> is already below <span class="i18n-skip">' + esc(person.email) + '</span>, so they can\'t be the referrer.';
        var control = select.previousElementSibling;
        if (control) control.classList.add('has-error');
        if (window.I18N && window.I18N.apply) window.I18N.apply(error);
      }
      scope.querySelector('#partner-edit-referrer').onclick = function () {
        var choices = '<option value="">None</option>' + registeredReferrers().map(function (item) {
          return '<option value="' + esc(item.id) + '" data-email="' + esc(item.email) + '"' + (item.id === person.parentId ? ' selected' : '') + '>' + esc(item.email) + '</option>';
        }).join('');
        api.modalFields('Edit referrer', [
          { label: 'Referrer', html: '<select class="input" id="partner-parent" data-ui-search>' + choices + '</select>' }
        ], 'Save', function (layer) {
          var next = layer.querySelector('#partner-parent').value;
          if (next.indexOf('email:') === 0) {
            var picked = layer.querySelector('#partner-parent option:checked');
            next = ensurePartner(next.slice(6), picked ? picked.getAttribute('data-email') : '').id;
          }
          if (next && (next === person.id || wouldCycle(person.id, next))) {
            var picked = partner(next);
            showReferrerError(layer, picked ? picked.email : '');
            return;
          }
          person.parentId = next;
          layer.remove();
          api.toast('Referrer saved');
          renderPartner(root, person.id);
        });
      };
    });
  }

  function payoutAccountCell(item) {
    if (item.method !== 'bank' || !item.bank) return '<td class="i18n-skip">' + esc(item.account) + '</td>';
    var bank = item.bank;
    function line(label, value, skipValue) {
      return '<span><span class="muted">' + esc(label) + '</span>' + (skipValue ? '<b class="i18n-skip">' : '<b>') + esc(value) + '</b></span>';
    }
    return '<td class="payout-bank-cell"><div class="payout-bank-lines">' +
      line('Account holder', bank.holder, true) +
      line('Country', bank.country, false) +
      line('Bank name', bank.name, true) +
      line('Account number', bank.number, true) +
      line('SWIFT/BIC', bank.swift, true) +
    '</div></td>';
  }
  function payoutChannel(method) {
    if (method === 'bank') return 'Bank transfer';
    return 'PayPal';
  }
  function payoutActions(item) {
    if (item.status === 'Pending payout') return '<button type="button" class="btn btn-primary" data-payout-action="sent" data-payout-id="' + esc(item.id) + '">Send payout</button>';
    if (item.status === 'Payout processing' && item.method === 'bank') {
      return '<button type="button" class="btn btn-primary" data-payout-action="arrived" data-payout-id="' + esc(item.id) + '">Confirm arrival</button><button type="button" class="btn btn-default" data-payout-action="failed" data-payout-id="' + esc(item.id) + '">Mark failed</button>';
    }
    return '';
  }
  function withdrawalStatus(status) {
    if (status === 'Pending payout') return '<span class="ops-status warn"><i></i>Pending payout</span>';
    if (status === 'Payout processing') return '<span class="ops-status action"><i></i>Payout processing</span>';
    if (status === 'Payout failed') return '<span class="ops-status danger"><i></i>Payout failed</span>';
    return '<span class="ops-status ok"><i></i>Withdrawn</span>';
  }
  function payoutMultiHtml(id, empty, options) {
    var api = face();
    var sizer = [empty].concat(options.map(function (opt) { return opt.label; })).map(function (text) {
      return '<span>' + esc(text) + '</span>';
    }).join('');
    return '<div class="ops-multi-filter" id="' + id + 'Filter">' +
      '<span class="ops-multi-sizer" aria-hidden="true">' + sizer + '</span>' +
      '<button type="button" class="filter-select ops-multi-trigger" id="' + id + 'Button"><span id="' + id + 'Label">' + esc(empty) + '</span>' + (api ? api.icon('down', 14) : '') + '</button>' +
      '<div class="ops-multi-popover" id="' + id + 'Popover">' + options.map(function (opt) {
        return '<label><input type="checkbox" value="' + esc(opt.value) + '"><span>' + esc(opt.label) + '</span></label>';
      }).join('') + '</div></div>';
  }
  function fitPayoutFilter(filter) {
    if (!filter) return;
    var button = filter.querySelector('.ops-multi-trigger');
    var popover = filter.querySelector('.ops-multi-popover');
    if (!button || !popover) return;
    var cs = window.getComputedStyle(button);
    var probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;font:' + cs.font;
    document.body.appendChild(probe);
    var maxText = 0;
    filter.querySelectorAll('.ops-multi-sizer span, .ops-multi-trigger span, .ops-multi-popover label span').forEach(function (el) {
      probe.textContent = el.textContent || '';
      if (probe.offsetWidth > maxText) maxText = probe.offsetWidth;
    });
    document.body.removeChild(probe);
    var pad = parseFloat(cs.paddingLeft) || 10;
    var gap = parseFloat(cs.columnGap || cs.gap) || 8;
    var width = Math.ceil(Math.max(maxText + pad + pad + gap + 14, maxText + 12 + 20 + 15 + 8));
    filter.style.width = width + 'px';
    popover.style.boxSizing = 'border-box';
    popover.style.width = width + 'px';
    popover.style.minWidth = width + 'px';
    popover.style.maxWidth = width + 'px';
  }
  function renderPayouts(root) {
    var api = face();
    if (!api) return;
    var payoutOptions = [
      { value: 'Pending payout', label: 'Pending payout' },
      { value: 'Payout processing', label: 'Payout processing' },
      { value: 'Withdrawn', label: 'Withdrawn' },
      { value: 'Payout failed', label: 'Payout failed' }
    ];
    var body =
      '<div class="ops-table-card"><div class="ops-filter-bar">' +
        '<div class="ops-kw"><select class="filter-select" id="payoutSearchField" data-ui-fit data-ui-match-width><option value="email">Email</option></select>' +
        '<span class="ops-search"><input id="payoutSearch" placeholder="Search">' + api.icon('search', 16) + '</span></div>' +
        payoutMultiHtml('payoutState', 'All withdrawal statuses', payoutOptions) +
        '<div class="ops-filter-tags" id="payoutTags"></div></div>' +
        '<div class="ops-table-wrap"><table class="ops-table payout-table"><colgroup><col style="width:220px"><col style="width:148px"><col style="width:140px"><col><col style="width:120px"><col style="width:160px"><col style="width:260px"><col style="width:150px"></colgroup><thead><tr><th>Partner</th><th>Request date</th><th>Payout method</th><th>Payout account</th><th>Amount</th><th class="payout-status-col">Status</th><th class="payout-reason">Failure reason</th><th class="payout-act">Action</th></tr></thead><tbody id="payoutRows"></tbody></table></div>' +
        '<div class="ops-table-foot"><span class="ops-table-total">Total 0 records</span><div class="pg" id="payoutPagination"></div></div></div>';
    api.render(root, api.page('Payouts', 'A row is added when a partner requests a withdrawal. The status matches that withdrawal.', '', body), function (scope) {
      var pageNo = 1;
      var pageSize = 20;
      var selected = [];
      var multi = { open: '' };
      function optionLabel(value) {
        return ((payoutOptions.filter(function (opt) { return opt.value === value; })[0] || {}).label || value);
      }
      function paintFilter() {
        var button = scope.querySelector('#payoutStateButton');
        var label = scope.querySelector('#payoutStateLabel');
        var popover = scope.querySelector('#payoutStatePopover');
        var filter = scope.querySelector('#payoutStateFilter');
        if (!button || !label || !popover) return;
        label.textContent = !selected.length ? 'All withdrawal statuses' : (selected.length === 1 ? optionLabel(selected[0]) : selected.length + ' selected');
        popover.querySelectorAll('input').forEach(function (input) { input.checked = selected.indexOf(input.value) >= 0; });
        var open = multi.open === 'payoutState';
        popover.classList.toggle('show', open);
        button.classList.toggle('active', open || selected.length > 0);
        if (window.I18N && window.I18N.apply) {
          window.I18N.apply(button);
          window.I18N.apply(popover);
          var sizer = filter.querySelector('.ops-multi-sizer');
          if (sizer) window.I18N.apply(sizer);
        }
        fitPayoutFilter(filter);
      }
      function draw() {
        var raw = ((scope.querySelector('#payoutSearch') || {}).value || '').trim();
        var query = raw.toLowerCase();
        var list = withdrawals.filter(function (item) {
          var person = partner(item.partnerId);
          if (!person) return false;
          if (selected.length && selected.indexOf(item.status) < 0) return false;
          if (!query) return true;
          return person.email.toLowerCase().indexOf(query) >= 0;
        });
        var pages = Math.max(1, Math.ceil(list.length / pageSize));
        if (pageNo > pages) pageNo = pages;
        var slice = list.slice((pageNo - 1) * pageSize, pageNo * pageSize);
        var rows = slice.map(function (item) {
          var person = partner(item.partnerId);
          return '<tr><td class="i18n-skip">' + esc(person.email) + '</td>' +
            '<td>' + esc(item.at) + '</td><td>' + esc(payoutChannel(item.method)) + '</td>' +
            payoutAccountCell(item) + '<td class="i18n-skip">' + esc(money(item.amount)) + '</td><td class="payout-status-col">' + withdrawalStatus(item.status) + '</td><td class="payout-reason i18n-skip">' + esc(item.failureReason || '') + '</td><td class="payout-act"><div class="payout-act-btns">' + payoutActions(item) + '</div></td></tr>';
        }).join('');
        scope.querySelector('#payoutRows').innerHTML = rows || '<tr class="ops-empty-row"><td class="ops-table-empty" colspan="8">No withdrawal requests.</td></tr>';
        scope.querySelector('.ops-table-total').textContent = 'Total ' + list.length + ' records';
        var tags = [];
        if (raw) tags.push('<span class="field-pill" data-clear-payout="keyword"><span class="muted">Email</span>: <span class="i18n-skip">' + esc(raw) + '</span> <span class="x">&times;</span></span>');
        if (selected.length) tags.push('<span class="field-pill" data-clear-payout="status"><span class="muted">Withdrawal status</span>: ' + selected.map(function (value) { return '<span>' + esc(optionLabel(value)) + '</span>'; }).join(', ') + ' <span class="x">&times;</span></span>');
        var tagBox = scope.querySelector('#payoutTags');
        tagBox.innerHTML = tags.join('');
        if (window.I18N && window.I18N.apply) window.I18N.apply(tagBox);
        var html = '<span class="pg-item' + (pageNo <= 1 ? ' disabled' : '') + '" data-payout-page="' + (pageNo - 1) + '">‹</span>';
        for (var p = 1; p <= pages; p++) html += '<span class="pg-item' + (p === pageNo ? ' active' : '') + '" data-payout-page="' + p + '">' + p + '</span>';
        html += '<span class="pg-item' + (pageNo >= pages ? ' disabled' : '') + '" data-payout-page="' + (pageNo + 1) + '">›</span>';
        html += '<select class="pg-size" id="payoutPageSize" aria-label="Page size"><option value="10"' + (pageSize === 10 ? ' selected' : '') + '>10 / page</option><option value="20"' + (pageSize === 20 ? ' selected' : '') + '>20 / page</option><option value="50"' + (pageSize === 50 ? ' selected' : '') + '>50 / page</option><option value="100"' + (pageSize === 100 ? ' selected' : '') + '>100 / page</option></select>';
        scope.querySelector('#payoutPagination').innerHTML = html;
        if (window.I18N && window.I18N.apply) {
          window.I18N.apply(scope.querySelector('#payoutRows'));
          window.I18N.apply(scope.querySelector('.ops-table-foot'));
        }
      }
      scope.querySelector('#payoutSearch').oninput = function () { pageNo = 1; draw(); };
      scope.querySelector('#payoutTags').onclick = function (event) {
        var pill = event.target.closest('[data-clear-payout]');
        if (!pill) return;
        if (pill.getAttribute('data-clear-payout') === 'keyword') scope.querySelector('#payoutSearch').value = '';
        if (pill.getAttribute('data-clear-payout') === 'status') selected.splice(0, selected.length);
        pageNo = 1;
        paintFilter();
        draw();
      };
      var stateButton = scope.querySelector('#payoutStateButton');
      stateButton.onclick = function (event) {
        event.stopPropagation();
        multi.open = multi.open ? '' : 'payoutState';
        paintFilter();
      };
      scope.querySelector('#payoutStatePopover').querySelectorAll('input').forEach(function (input) {
        input.onchange = function () {
          var at = selected.indexOf(input.value);
          if (input.checked && at < 0) selected.push(input.value);
          if (!input.checked && at >= 0) selected.splice(at, 1);
          pageNo = 1;
          paintFilter();
          draw();
        };
      });
      if (scope._payoutClick) scope.removeEventListener('click', scope._payoutClick);
      scope._payoutClick = function (event) {
        var actionBtn = event.target.closest('[data-payout-action]');
        if (actionBtn) {
          var payoutId = actionBtn.getAttribute('data-payout-id');
          var action = actionBtn.getAttribute('data-payout-action');
          var payout = withdrawals.filter(function (item) { return item.id === payoutId; })[0];
          if (!payout) return;
          if (action === 'sent' && payout.status === 'Pending payout') {
            var copy = '<div class="payout-confirm-lines">' +
              '<div><span>Payout method</span><b class="i18n-skip">' + esc(payoutChannel(payout.method)) + '</b></div>' +
              '<div><span>Payout account</span><b class="i18n-skip">' + esc(payout.account || '') + '</b></div>' +
              '<div><span>Amount</span><b class="i18n-skip">' + esc(money(payout.amount)) + '</b></div>' +
              '</div><p>This sends the PayPal payout through Airwallex. The status changes to processing.</p>';
            api.confirmDialog('Send this payout?', copy, 'Send payout', function () {
              payout.status = 'Payout processing';
              api.toast('PayPal payout submitted');
              draw();
            });
          } else if (action === 'arrived' && payout.status === 'Payout processing' && payout.method === 'bank') {
            payout.status = 'Withdrawn';
            api.toast('Arrival confirmed');
            draw();
          } else if (action === 'failed' && payout.status === 'Payout processing' && payout.method === 'bank') {
            api.confirmDialog('Mark this payout failed?', 'The amount goes back to the balance available for withdrawal.', 'Mark failed', function () {
              payout.status = 'Payout failed';
              api.toast('Payout marked failed');
              draw();
            }, 'danger');
          }
          return;
        }
        if (multi.open && !event.target.closest('.ops-multi-filter')) {
          multi.open = '';
          paintFilter();
        }
        var page = event.target.closest('[data-payout-page]');
        if (!page || page.classList.contains('disabled')) return;
        pageNo = Number(page.getAttribute('data-payout-page')) || 1;
        draw();
      };
      scope.addEventListener('click', scope._payoutClick);
      scope.querySelector('#payoutPagination').addEventListener('change', function (event) {
        if (event.target.id !== 'payoutPageSize') return;
        pageSize = Number(event.target.value) || 20;
        pageNo = 1;
        draw();
      });
      paintFilter();
      draw();
    });
  }

  window.SAAS_PARTNERS = { render: render };

  if (window.I18N && window.I18N.extend) window.I18N.extend({
    'Partners': '推荐人',
    'Payouts': '打款',
    'Sales commission on BestCheckout software fees. A partner earns 30% of paid software fees from stores they refer.': 'BestCheckout 软件费的销售佣金。推荐人拿自己推荐店铺已付软件费的 30%。',
    'Commission rate': '佣金比例',
    'Of each paid software fee': '每笔已付软件费',
    'Commission': '佣金',
    'Rank rules': '等级规则',
    'Personal paid fees set the rank. Direct commission and the next share follow it.': '本人名下已付软件费决定等级。直接佣金和下一层分成跟着这个等级走。',
    'Direct commission 25%. Share of the next person\'s commission 10%.': '直接佣金 25%。从下一层佣金中分走 10%。',
    'Direct commission 30%. Share of the next person\'s commission 15%.': '直接佣金 30%。从下一层佣金中分走 15%。',
    'Direct commission 35%. Share of the next person\'s commission 20%.': '直接佣金 35%。从下一层佣金中分走 20%。',
    'Direct commission 40%. Share of the next person\'s commission 30%.': '直接佣金 40%。从下一层佣金中分走 30%。',
    'Rank uses paid software fees from stores the partner personally referred in the last 12 months. A share of downline commission does not raise rank. Commission on a store the partner referred is paid forever. Downline commission is paid forever. The chain stops at 30% of each paid invoice, or when a share is under $1.00.': '等级只看近 12 个月推荐人亲自带来、且已付清的软件费。下家佣金分成不计入升级。推荐人亲自带来的店铺，佣金永久拿。下家佣金永远拿。整条链最多拿走每张已付账单的 30%，单笔不足 $1.00 即停止。',
    'Personal paid fees, last 12 months': '近 12 个月本人名下已付软件费',
    'Rank': '等级',
    'Personal paid fees': '本人名下已付软件费',
    'Direct commission': '直接佣金',
    "Share of the next person's commission": '从下一层佣金中分走',
    'Join': '注册即是',
    'Search partner': '搜索推荐人',
    'Partner': '推荐人',
    'Referrer': '上级',
    'Edit referrer': '编辑上级',
    'Referred stores': '推荐的店铺',
    'Available': '可提现',
    'Paid out': '已打款',
    'View': '查看',
    'No partners match.': '没有匹配的推荐人。',
    'Seller': '销售',
    'Advanced': '进阶',
    'Leader': '主管',
    'Director': '总监',
    'Paid': '已支付',
    'Past due': '逾期',
    'Charge failed': '扣款失败',
    'Not billed': '未计费',
    'September 2026': '2026 年 9 月',
    'October 2026': '2026 年 10 月',
    'None': '无',
    'Save referrer': '保存上级',
    'Referrer saved': '上级已保存',
    'is already below': ' 已经是 ',
    ', so they can\'t be the referrer.': ' 的下级，不能再填进上级。',
    'can\'t be their own referrer.': ' 不能将自己作为推荐人。',
    'This partner was not found.': '没有这个推荐人。',
    'Store': '店铺',
    'Month': '月份',
    'Billing': '账单',
    'Paid software fees': '已付软件费',
    'No referred stores.': '没有推荐的店铺。',
    'Commission lines': '佣金明细',
    'Kind': '类型',
    'Direct': '直接佣金',
    'Downline': '下家分成',
    'From': '来自',
    'Rate': '比例',
    'Amount': '金额',
    'No commission yet.': '还没有佣金。',
    'Available balances': '可打款余额',
    'Available balances are paid once they reach $50.00. Commission exists only after the store invoice is Paid.': '可打款余额满 $50.00 才打出。店铺账单变成已支付之后才产生佣金。',
    'Payout': '打款状态',
    'Ready': '可打',
    'Under $50.00': '未满 $50.00',
    'Nothing to pay.': '没有要打的款。',
    'Mark ready balances paid': '把可打余额标为已打款',
    'Mark these payouts paid?': '把这些打款标为已付？',
    'Ready balances move to paid. Nothing is sent from this prototype.': '达到起付额的余额会记成已打款。这个原型不会真正打款。',
    'Mark paid': '标为已打款',
    'Payout marked paid': '已记成打款',
    'No balance is ready': '没有达到起付额的余额',
    'Mark a batch paid. This prototype records the batch and does not send money.': '把一批余额标为已打款。原型只记账，不打款。',
    'Mark a batch paid. This prototype records the batch and does not send money. Available balances are paid once they reach $50.00.': '把一批余额标为已打款。原型只记账，不打款。可打款余额满 $50.00 才打出。',
    'Partner name': '推荐人姓名',
    'All ranks': '全部等级',
    'Referral code': '推荐码',
    'All payout states': '全部打款状态',
    'Request date': '申请提现日期',
    'A row is added when a partner requests a withdrawal. The status matches that withdrawal.': '推荐人发起提现后才会出现打款记录。状态与前台提现记录一致。',
    'All withdrawal statuses': '全部提现状态',
    'Payout method': '打款渠道',
    'Payout account': '打款账号',
    'Account holder': '账户名',
    'Bank name': '银行名称',
    'Account number': '账号',
    'SWIFT/BIC': 'SWIFT/BIC',
    'Hong Kong': '香港',
    'Pending payout': '待打款',
    'Payout processing': '打款中',
    'Withdrawn': '已提现',
    'Payout failed': '提现失败',
    'Failure reason': '失败原因',
    'Send payout': '打款',
    'Send this payout?': '确认打款？',
    'This sends the PayPal payout through Airwallex. The status changes to processing.': '这笔 PayPal 款会通过 Airwallex 打出，状态变为打款中。',
    'PayPal payout submitted': '已提交 PayPal 打款',
    'Confirm arrival': '确认到账',
    'Mark failed': '标记失败',
    'Mark this payout failed?': '把这笔标为提现失败？',
    'The amount goes back to the balance available for withdrawal.': '这笔金额退回可提现。',
    'Arrival confirmed': '已确认到账',
    'Payout marked failed': '已标为提现失败',
    'Bank transfer': '银行转账',
    'No withdrawal requests.': '还没有提现申请。',
    'Withdrawal status': '提现状态',
    'Nov 17, 2026': '2026年11月17日',
    'Nov 12, 2026': '2026年11月12日',
    'Nov 3, 2026': '2026年11月3日',
    'Oct 21, 2026': '2026年10月21日',
    'Oct 6, 2026': '2026年10月6日',
    'Sep 8, 2026': '2026年9月8日',
    'Aug 11, 2026': '2026年8月11日',
    'Jul 14, 2026': '2026年7月14日'
  });
})();
