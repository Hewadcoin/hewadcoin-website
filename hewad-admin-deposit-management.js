/* HEWAD COIN — Admin Deposit Management. Isolated from existing wallet/deposit modules. */
(function () {
  'use strict';
  if (window.__HWC_ADMIN_DEPOSIT_MANAGEMENT__) return;

  // The main app declares hwcSupabase as a top-level const (not window.hwcSupabase).
  // Resolve that shared lexical binding first; window.supabase is only the SDK namespace.
  var db = (typeof hwcSupabase !== 'undefined' && hwcSupabase) || window.hwcSupabase || null;
  var panel = document.getElementById('adminPanel');
  var home = document.getElementById('adminHome');
  if (!db || !panel || !home) {
    console.warn('HEWAD admin deposits: required app elements are not ready; initialization can be retried.');
    return;
  }
  window.__HWC_ADMIN_DEPOSIT_MANAGEMENT__ = true;

  var state = {
    allowed: false,
    section: 'home',
    page: 'home',
    asset: 'USD',
    category: '',
    rows: [],
    summaries: {},
    selected: null,
    selectedSummary: null,
    statsPeriod: 'today',
    loading: false
  };

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var fmt = function (value, digits) {
    var n = Number(value || 0);
    return Number.isFinite(n) ? n.toLocaleString(undefined, {
      minimumFractionDigits: digits == null ? 2 : digits,
      maximumFractionDigits: digits == null ? 2 : digits
    }) : '0';
  };
  var money = function (value, asset) {
    return asset === 'USD' ? '$' + fmt(value, 2) : fmt(value, 2) + ' AFN';
  };
  var dateText = function (value) {
    if (!value) return '—';
    var d = new Date(value);
    return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
  };
  var dateKey = function (value) {
    var d = new Date(value);
    return Number.isNaN(d.getTime()) ? 'Unknown date' : d.toLocaleDateString(undefined, {
      year: 'numeric', month: 'long', day: '2-digit'
    });
  };
  var notice = function (message) {
    if (typeof window.showNotice === 'function') window.showNotice(message);
    else window.alert(message);
  };
  var nowMinusDays = function (days) {
    return new Date(Date.now() - days * 86400000).toISOString();
  };

  var root = document.createElement('section');
  root.id = 'hwcAdminDepositPage';
  root.className = 'hwc-admin-page';
  root.hidden = true;
  root.style.display = 'none';
  panel.appendChild(root);

  var style = document.createElement('style');
  style.id = 'hwc-admin-deposit-style';
  style.textContent = [
    '#hwcAdminDepositPage{color:#f5f2e8;padding:4px 0 24px;font-family:inherit}',
    '#hwcAfnManualDeposit #amdAdminOpen{display:none!important}',
    '#hwcAdminDepositPage .hdm-hero{padding:17px;border:1px solid #665126;border-radius:16px;background:radial-gradient(circle at 90% 0%,#55421d 0,transparent 48%),linear-gradient(135deg,#20232a,#111319);margin:8px 0 14px}',
    '#hwcAdminDepositPage .hdm-kicker{font-size:9px;letter-spacing:2px;color:#e8c66e;font-weight:850}',
    '#hwcAdminDepositPage h2{color:#f0cf78;font-size:19px;margin:8px 0 12px}',
    '#hwcAdminDepositPage h3{color:#f0cf78;font-size:14px;margin:4px 0 10px}',
    '#hwcAdminDepositPage .hdm-muted{color:#aeb0b8;font-size:11px;line-height:1.5}',
    '#hwcAdminDepositPage .hdm-grid{display:grid;grid-template-columns:1fr;gap:9px;margin:12px 0}',
    '#hwcAdminDepositPage .hdm-option{display:flex;align-items:center;gap:12px;width:100%;padding:14px;border:1px solid #51452d;border-radius:14px;background:linear-gradient(135deg,#1b1d23,#121419);color:#f7f3e8;text-align:left;cursor:pointer}',
    '#hwcAdminDepositPage .hdm-option:active{transform:scale(.99)}',
    '#hwcAdminDepositPage .hdm-ico{width:42px;height:42px;flex:0 0 42px;display:grid;place-items:center;border-radius:12px;background:#302718;color:#f1c75c;font-size:21px}',
    '#hwcAdminDepositPage .hdm-option strong{display:block;font-size:13px}',
    '#hwcAdminDepositPage .hdm-option small{display:block;margin-top:4px;color:#aeb0b8;font-size:10px;line-height:1.4}',
    '#hwcAdminDepositPage .hdm-arrow{margin-left:auto;color:#d9b24f;font-size:20px}',
    '#hwcAdminDepositPage .hdm-back{border:0;background:transparent;color:#edc75d;padding:8px 0;font-weight:800;cursor:pointer}',
    '#hwcAdminDepositPage .hdm-card{padding:13px;margin:10px 0;border:1px solid #39332a;border-radius:13px;background:#15171c}',
    '#hwcAdminDepositPage .hdm-record{display:block;width:100%;padding:12px 0;border:0;border-bottom:1px solid #34363d;background:transparent;color:#f7f2e5;text-align:left;cursor:pointer}',
    '#hwcAdminDepositPage .hdm-record:last-child{border-bottom:0}',
    '#hwcAdminDepositPage .hdm-row{display:flex;justify-content:space-between;align-items:center;gap:10px}',
    '#hwcAdminDepositPage .hdm-pill{display:inline-block;padding:4px 8px;border-radius:20px;background:#3a321e;color:#f2d27d;font-size:10px;font-weight:800}',
    '#hwcAdminDepositPage .hdm-pill.good{background:#123e30;color:#65e0ac}',
    '#hwcAdminDepositPage .hdm-pill.bad{background:#4a2025;color:#ff8790}',
    '#hwcAdminDepositPage .hdm-pill.info{background:#17354d;color:#83c9ff}',
    '#hwcAdminDepositPage .hdm-user-grid{display:grid;grid-template-columns:1fr;gap:6px;margin:10px 0}',
    '#hwcAdminDepositPage .hdm-user-grid>div{display:flex;justify-content:space-between;gap:12px;padding:8px 9px;border-radius:8px;background:#101217;border:1px solid #2b2e35;font-size:11px}',
    '#hwcAdminDepositPage .hdm-user-grid span{color:#aeb0b8;flex:0 0 40%}',
    '#hwcAdminDepositPage .hdm-user-grid b{text-align:right;overflow-wrap:anywhere}',
    '#hwcAdminDepositPage .hdm-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}',
    '#hwcAdminDepositPage .hdm-btn{border:0;border-radius:9px;padding:10px 13px;background:#d8ad3e;color:#241900;font-weight:850;cursor:pointer}',
    '#hwcAdminDepositPage .hdm-btn.secondary{background:#343840;color:#fff}',
    '#hwcAdminDepositPage .hdm-btn.approve{background:#13794f;color:#fff;flex:1}',
    '#hwcAdminDepositPage .hdm-btn.reject{background:#8b3038;color:#fff;flex:1}',
    '#hwcAdminDepositPage .hdm-btn:disabled{opacity:.5;cursor:not-allowed}',
    '#hwcAdminDepositPage .hdm-proof{display:block;width:100%;max-height:440px;object-fit:contain;border-radius:10px;background:#080d13;margin-top:8px}',
    '#hwcAdminDepositPage .hdm-stats-tabs{display:flex;gap:7px;overflow:auto;margin:12px 0}',
    '#hwcAdminDepositPage .hdm-stats-tabs button{white-space:nowrap;border:1px solid #494b51;border-radius:20px;background:#202229;color:#eee;padding:8px 11px;cursor:pointer}',
    '#hwcAdminDepositPage .hdm-stats-tabs button.active{background:#d8ad3e;color:#241900;border-color:#d8ad3e}',
    '#hwcAdminDepositPage .hdm-stat-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '#hwcAdminDepositPage .hdm-stat{padding:12px;border:1px solid #39332a;border-radius:12px;background:#15171c}',
    '#hwcAdminDepositPage .hdm-stat small{display:block;color:#aeb0b8;font-size:10px}',
    '#hwcAdminDepositPage .hdm-stat strong{display:block;margin-top:7px;color:#f0cf78;font-size:19px;font-variant-numeric:tabular-nums}',
    '#hwcAdminDepositPage .hdm-table-wrap{overflow-x:auto;margin-top:12px;border:1px solid #39332a;border-radius:10px}',
    '#hwcAdminDepositPage table{width:100%;min-width:560px;border-collapse:collapse;font-size:10px}',
    '#hwcAdminDepositPage th,#hwcAdminDepositPage td{padding:9px 8px;border-bottom:1px solid #34363d;text-align:left;white-space:nowrap}',
    '#hwcAdminDepositPage th{color:#e8c66e;background:#202229}',
    '#hwcAdminDepositPage td{color:#e8e8e8}',
    '#hwcAdminDepositPage .hdm-empty{padding:22px 12px;text-align:center;color:#aeb0b8;font-size:12px;border:1px dashed #49433a;border-radius:12px;margin:12px 0}',
    '#hwcAdminDepositPage .hdm-note{padding:10px;border-radius:10px;background:#282316;color:#e9cc7c;font-size:11px;line-height:1.5;margin:10px 0}',
    '@media(min-width:560px){#hwcAdminDepositPage .hdm-grid{grid-template-columns:1fr 1fr}#hwcAdminDepositPage .hdm-user-grid{grid-template-columns:1fr 1fr}}'
  ].join('');
  document.head.appendChild(style);

  function pageHeading(backLabel, title, subtitle) {
    return '<button class="hdm-back" type="button" data-deposit-action="back">' + esc(backLabel || '‹ Control Panel') + '</button>' +
      '<div class="hdm-hero"><div class="hdm-kicker">HEWAD COIN · ADMIN CONTROL</div><h2>' + esc(title) + '</h2>' +
      (subtitle ? '<div class="hdm-muted">' + esc(subtitle) + '</div>' : '') + '</div>';
  }

  function showRoot() {
    panel.querySelectorAll('.admin-view,.hwc-admin-page').forEach(function (el) {
      el.hidden = true;
      el.style.display = 'none';
    });
    root.hidden = false;
    root.style.display = 'block';
    window.scrollTo(0, 0);
  }

  function showAdminHome() {
    state.page = 'home';
    root.hidden = true;
    root.style.display = 'none';
    panel.querySelectorAll('.admin-view,.hwc-admin-page').forEach(function (el) {
      el.hidden = true;
      el.style.display = 'none';
    });
    home.hidden = false;
    home.style.display = 'block';
    window.scrollTo(0, 0);
  }

  function injectEntry() {
    if (!state.allowed || !home) return;
    var grid = home.querySelector('.hwc-admin-grid') || home.querySelector('.admin-menu');
    if (!grid || document.getElementById('hwcAdminDepositEntry')) return;
    var button = document.createElement('button');
    button.id = 'hwcAdminDepositEntry';
    button.type = 'button';
    button.className = grid.classList.contains('hwc-admin-grid') ? 'hwc-admin-option' : 'admin-menu-card';
    button.setAttribute('data-hwc-deposit-entry', '1');
    button.innerHTML = grid.classList.contains('hwc-admin-grid')
      ? '<span class="ico">⇩</span><span><strong>Deposit Management</strong><small>Dollar and Afghani deposits, review queues and statistics</small></span><span class="arrow">›</span>'
      : '<span class="admin-menu-icon">⇩</span><span class="admin-menu-copy"><strong>Deposit Management</strong><small>Dollar and Afghani deposits, review queues and statistics</small></span><span class="admin-chevron">›</span>';
    grid.appendChild(button);
  }

  async function getAuthenticatedUser() {
    if (!db || !db.auth) throw new Error('Authentication client unavailable.');
    if (typeof db.auth.getUser === 'function') {
      try {
        var result = await db.auth.getUser();
        if (result && !result.error && result.data && result.data.user) return result.data.user;
      } catch (error) {
        console.warn('Deposit Management getUser check failed; trying session fallback.', error);
      }
    }
    if (typeof db.auth.getSession === 'function') {
      var sessionResult = await db.auth.getSession();
      if (sessionResult && !sessionResult.error && sessionResult.data && sessionResult.data.session) {
        return sessionResult.data.session.user || null;
      }
    }
    // The main admin panel already holds the authenticated app user. Use it only
    // as a fallback; checkAccess still validates the immutable owner ID + email
    // or the database permission RPC before granting access.
    // The main app declares hwcCurrentUser with top-level let, so it is not a window property.
    var appUser = (typeof hwcCurrentUser !== 'undefined' && hwcCurrentUser) || window.hwcCurrentUser;
    if (appUser && appUser.id) return appUser;
    return null;
  }

  async function checkAccess() {
    var isOwner = false;
    try {
      var user = await getAuthenticatedUser();
      if (!user) {
        // Session restoration can briefly return no user even while the main
        // Control Panel has already authenticated the administrator. Keep the
        // static entry visible; access is still re-checked before opening.
        state.allowed = false;
        return;
      }
      // The project owner is explicitly authorized by immutable Supabase Auth identity.
      // Keep the database permission RPC for all delegated admins; exact owner fallback
      // prevents a transient permission-RPC failure from locking the owner out of the UI.
      isOwner = user.id === '2d92f1b7-5134-4026-837f-fb3056923a04' &&
        String(user.email || '').toLowerCase() === 'hewadcoin@gmail.com';
      var result = await db.rpc('admin_mgmt_has_permission', { p_permission: 'deposit_management' });
      if (result.error && !isOwner) throw result.error;
      state.allowed = result.data === true || isOwner;
      if (state.allowed) injectEntry();
      else {
        var entry = $('hwcAdminDepositEntry');
        if (entry) entry.remove();
      }
    } catch (error) {
      // Preserve the exact immutable owner fallback if the permission RPC itself
      // rejects (for example, a transient network failure). Delegated admins
      // must still pass the database permission check.
      state.allowed = isOwner;
      if (state.allowed) injectEntry();
      // On a transient RPC/network error, do not delete the static Control
      // Panel entry. The open action performs this permission check again.
      console.warn('HEWAD deposit permission check failed:', error && error.message ? error.message : error);
    }
  }

  window.openHwcAdminDepositManagement = async function () {
    await checkAccess();
    if (!state.allowed) {
      notice('You do not have permission to access Deposit Management.');
      return;
    }
    renderHome();
  };

  function renderHome() {
    state.page = 'home';
    root.innerHTML = pageHeading('‹ Control Panel', 'DEPOSIT MANAGEMENT', 'Select the deposit currency. Dollar deposits are automatic; Afghani deposits require manual administrator review.') +
      '<div class="hdm-grid">' +
      '<button class="hdm-option" type="button" data-deposit-action="dollar"><span class="hdm-ico">$</span><span><strong>DOLLAR DEPOSIT</strong><small>USDT · Automatic deposits · USD reports</small></span><span class="hdm-arrow">›</span></button>' +
      '<button class="hdm-option" type="button" data-deposit-action="afn"><span class="hdm-ico">؋</span><span><strong>AFGHANI DEPOSIT</strong><small>Manual requests · Approval and rejection</small></span><span class="hdm-arrow">›</span></button>' +
      '</div>';
    showRoot();
  }

  function renderDollarHome() {
    state.section = 'dollar';
    state.page = 'dollar';
    root.innerHTML = pageHeading('‹ Deposit Management', 'DOLLAR DEPOSIT', 'USDT · BNB Smart Chain (BEP20) · Automatic wallet credit') +
      '<div class="hdm-grid">' +
      '<button class="hdm-option" type="button" data-deposit-action="dollar-confirmed"><span class="hdm-ico">✓</span><span><strong>CONFIRMED DEPOSITS</strong><small>Confirmed USD deposit records · 30-day history</small></span><span class="hdm-arrow">›</span></button>' +
      '<button class="hdm-option" type="button" data-deposit-action="dollar-stats"><span class="hdm-ico">▥</span><span><strong>ALL STATISTICS</strong><small>Deposit and withdrawal reports</small></span><span class="hdm-arrow">›</span></button>' +
      '</div>';
    showRoot();
  }

  function renderAfnHome() {
    state.section = 'afn';
    state.page = 'afn';
    root.innerHTML = pageHeading('‹ Deposit Management', 'AFGHANI DEPOSIT', 'AFN · Manual HesabPay payment review · HDC is credited only after approval') +
      '<div class="hdm-grid">' +
      '<button class="hdm-option" type="button" data-deposit-action="afn-request"><span class="hdm-ico">▤</span><span><strong>REQUEST</strong><small>New, not-yet-viewed requests</small></span><span class="hdm-arrow">›</span></button>' +
      '<button class="hdm-option" type="button" data-deposit-action="afn-confirmed"><span class="hdm-ico">✓</span><span><strong>CONFIRMED</strong><small>Approved deposits · 3-month history</small></span><span class="hdm-arrow">›</span></button>' +
      '<button class="hdm-option" type="button" data-deposit-action="afn-rejected"><span class="hdm-ico">×</span><span><strong>REJECTED</strong><small>Rejected deposits · 30-day history</small></span><span class="hdm-arrow">›</span></button>' +
      '<button class="hdm-option" type="button" data-deposit-action="afn-pending"><span class="hdm-ico">◷</span><span><strong>PENDING</strong><small>Requests already opened by an administrator</small></span><span class="hdm-arrow">›</span></button>' +
      '</div>' +
      '<div class="hdm-card"><div class="hdm-row"><strong>FUNDING QUEUE</strong><button class="hdm-btn secondary" type="button" data-deposit-action="afn-funding">Open Funding ›</button></div><div class="hdm-muted">Requests that were not opened within 24 hours are automatically moved here.</div></div>' +
      '<div class="hdm-card"><div class="hdm-row"><strong>ALL STATISTICS</strong><button class="hdm-btn secondary" type="button" data-deposit-action="afn-stats">Open statistics ›</button></div><div class="hdm-muted">Daily, weekly, previous-month and previous-year deposit and withdrawal totals.</div></div>';
    showRoot();
  }

  function getUserSummaries(userIds, asset) {
    var ids = Array.from(new Set((userIds || []).filter(Boolean)));
    if (!ids.length) return Promise.resolve({});
    return db.rpc('hwc_admin_deposit_user_details', { p_user_ids: ids, p_asset: asset }).then(function (result) {
      if (result.error) throw result.error;
      var map = {};
      (result.data || []).forEach(function (row) { map[row.user_id] = row; });
      return map;
    });
  }

  async function loadRows(section, category) {
    state.section = section;
    state.page = 'list';
    state.category = category;
    state.asset = section === 'dollar' ? 'USD' : 'AFN';
    state.selected = null;
    state.selectedSummary = null;
    state.loading = true;
    root.innerHTML = pageHeading(section === 'dollar' ? '‹ Dollar Deposit' : '‹ Afghani Deposit', 'Loading deposits…', '');
    showRoot();

    try {
      var rows = [];
      if (section === 'dollar') {
        var q = db.from('deposit_requests')
          .select('id,user_id,asset,amount,status,payment_method,reference,proof_path,created_at,network,deposit_address,confirmations,credited_at')
          .eq('asset', 'USD')
          .eq('payment_method', 'USDT_BEP20')
          .in('status', ['approved', 'completed'])
          .gte('created_at', nowMinusDays(30))
          .order('created_at', { ascending: false })
          .limit(300);
        var result = await q;
        if (result.error) throw result.error;
        rows = result.data || [];
      } else {
        var aq = db.from('afn_hdc_deposit_requests')
          .select('id,user_id,amount_afn,fee_afn,net_amount_afn,hdc_rate_afn,hdc_amount,payment_method,recipient_number,transaction_id,receipt_path,status,admin_note,created_at,reviewed_at,admin_viewed_at,funding_at,reviewed_by')
          .order('created_at', { ascending: false })
          .limit(500);
        if (category === 'request') {
          aq = aq.eq('status', 'pending').is('admin_viewed_at', null).is('funding_at', null).gt('created_at', nowMinusDays(1));
        } else if (category === 'pending') {
          aq = aq.eq('status', 'pending').not('admin_viewed_at', 'is', null).is('funding_at', null);
        } else if (category === 'funding') {
          aq = aq.eq('status', 'pending').not('funding_at', 'is', null);
        } else if (category === 'confirmed') {
          aq = aq.eq('status', 'approved').gte('created_at', nowMinusDays(90));
        } else if (category === 'rejected') {
          aq = aq.eq('status', 'rejected').gte('created_at', nowMinusDays(30));
        }
        var ar = await aq;
        if (ar.error) throw ar.error;
        rows = ar.data || [];
      }

      state.rows = rows;
      state.summaries = await getUserSummaries(rows.map(function (r) { return r.user_id; }), state.asset);
      renderList();
    } catch (error) {
      root.innerHTML = pageHeading(section === 'dollar' ? '‹ Dollar Deposit' : '‹ Afghani Deposit', 'Could not load deposits', '') +
        '<div class="hdm-empty">' + esc(error && error.message ? error.message : 'An unexpected error occurred.') + '</div>';
    } finally {
      state.loading = false;
    }
  }

  function recordAmount(row) {
    return state.asset === 'USD' ? money(row.amount, 'USD') : money(row.amount_afn, 'AFN');
  }

  function renderList() {
    var title = state.section === 'dollar' ? 'CONFIRMED DOLLAR DEPOSITS' : ({
      request: 'REQUEST',
      confirmed: 'CONFIRMED',
      rejected: 'REJECTED',
      pending: 'PENDING',
      funding: 'FUNDING'
    }[state.category] || 'AFGHANI DEPOSITS');
    var subtitle = state.section === 'dollar'
      ? 'Only the last 30 days of deposit detail are shown. Statistics remain available for older transactions.'
      : state.category === 'confirmed'
        ? 'Approved AFN deposits · last 3 months'
        : state.category === 'rejected'
          ? 'Rejected AFN deposits · last 30 days'
          : state.category === 'funding'
            ? 'Unopened requests automatically moved here after 24 hours'
            : state.category === 'pending'
              ? 'Requests opened by an administrator and awaiting a decision'
              : 'New AFN requests, grouped by date and listed in submission order';

    var html = pageHeading(state.section === 'dollar' ? '‹ Dollar Deposit' : '‹ Afghani Deposit', title, subtitle) +
      '<div class="hdm-row"><span class="hdm-pill info">' + state.rows.length + ' RECORD(S)</span><button class="hdm-btn secondary" type="button" data-deposit-action="refresh">Refresh</button></div>';

    if (!state.rows.length) {
      html += '<div class="hdm-empty">No records found in this section.</div>';
      root.innerHTML = html;
      showRoot();
      return;
    }

    var groups = {};
    state.rows.forEach(function (row) {
      var key = dateKey(row.created_at);
      if (!groups[key]) groups[key] = [];
      groups[key].push(row);
    });

    Object.keys(groups).forEach(function (day) {
      html += '<div class="hdm-card"><h3>' + esc(day) + '</h3>';
      groups[day].forEach(function (row) {
        var summary = state.summaries[row.user_id] || {};
        var name = summary.full_name || summary.email || 'Member';
        var date = new Date(row.created_at);
        var clock = Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString();
        var status = row.status || 'pending';
        var statusClass = status === 'approved' || status === 'completed' ? 'good' : status === 'rejected' ? 'bad' : 'info';
        html += '<button class="hdm-record" type="button" data-deposit-action="open-record" data-deposit-id="' + esc(row.id) + '">' +
          '<span class="hdm-row"><strong>' + esc(name) + '</strong><span class="hdm-pill ' + statusClass + '">' + esc(status.toUpperCase()) + '</span></span>' +
          '<span class="hdm-row" style="margin-top:7px"><span class="hdm-muted">' + esc(clock) + ' · ' + esc(row.id.slice(0, 8).toUpperCase()) + '</span><strong>' + esc(recordAmount(row)) + '</strong></span>' +
          (state.section === 'afn' ? '<span class="hdm-muted" style="display:block;margin-top:4px">Calculated: ' + esc(fmt(row.hdc_amount, 8)) + ' HDC</span>' : '') +
          '</button>';
      });
      html += '</div>';
    });
    root.innerHTML = html;
    showRoot();
  }

  async function openRecord(id) {
    var row = state.rows.find(function (r) { return String(r.id) === String(id); });
    if (!row) return;
    state.selected = row;

    if (state.section === 'afn' && row.status === 'pending' && !row.admin_viewed_at) {
      var seen = await db.rpc('hwc_admin_mark_afn_deposit_viewed', { p_request_id: row.id });
      if (seen.error) {
        notice(seen.error.message || 'Could not mark this request as viewed.');
        return;
      }
      row.admin_viewed_at = seen.data && seen.data.admin_viewed_at || new Date().toISOString();
      if (state.category === 'request') state.category = 'pending';
    }

    var map = await getUserSummaries([row.user_id], state.asset);
    state.selectedSummary = map[row.user_id] || {};
    renderDetail();
  }

  function field(label, value) {
    return '<div><span>' + esc(label) + '</span><b>' + esc(value == null || value === '' ? '—' : value) + '</b></div>';
  }

  async function renderDetail() {
    state.page = 'detail';
    var row = state.selected;
    var summary = state.selectedSummary || {};
    if (!row) return;

    var isAfn = state.section === 'afn';
    var amount = isAfn ? row.amount_afn : row.amount;
    var status = String(row.status || '').toUpperCase();
    var walletTransfer = isAfn
      ? (row.status === 'approved' ? 'Transferred · HDC credited' : 'Not transferred')
      : ((row.credited_at || row.status === 'approved' || row.status === 'completed') ? 'Transferred · automatic' : 'Not confirmed');
    var balance = isAfn ? money(summary.current_balance, 'AFN') : money(summary.current_balance, 'USD');
    var withdrawn = money(summary.withdrawn_amount, state.asset);
    var proofHtml = '';

    if (isAfn && row.receipt_path) {
      var signed = await db.storage.from('afn-hdc-deposit-proofs').createSignedUrl(row.receipt_path, 300);
      if (!signed.error && signed.data && signed.data.signedUrl) {
        proofHtml = '<div class="hdm-card"><h3>PAYMENT SCREENSHOT</h3><a href="' + esc(signed.data.signedUrl) + '" target="_blank" rel="noopener"><img class="hdm-proof" src="' + esc(signed.data.signedUrl) + '" alt="User payment screenshot"></a></div>';
      } else {
        proofHtml = '<div class="hdm-card"><h3>PAYMENT SCREENSHOT</h3><div class="hdm-empty">The private receipt could not be opened.</div></div>';
      }
    } else if (!isAfn) {
      proofHtml = '<div class="hdm-card"><h3>BLOCKCHAIN DEPOSIT</h3>' +
        '<div class="hdm-user-grid">' + field('Network', row.network || 'BSC') +
        field('Deposit Address', row.deposit_address || '—') +
        field('Transaction Hash', row.reference || '—') +
        field('Confirmations', row.confirmations == null ? '—' : row.confirmations) + '</div></div>';
    }

    var details = '<div class="hdm-card"><h3>USER INFORMATION</h3><div class="hdm-user-grid">' +
      field('Name', summary.full_name) +
      field('Email', summary.email) +
      field('Country', summary.country) +
      field('Phone', summary.phone) +
      field('Deposit Status', status) +
      field(isAfn ? 'Deposit Amount' : 'Dollar Amount', money(amount, state.asset)) +
      field('Wallet Transfer', walletTransfer) +
      field(isAfn ? 'Current AFN Balance' : 'Current USD Balance', balance) +
      field('Current HDC Balance', fmt(summary.current_hdc_balance, 8) + ' HDC') +
      field('Withdrawals Count', fmt(summary.withdrawals_count, 0)) +
      field(isAfn ? 'Withdrawn AFN' : 'Withdrawn USD', withdrawn) +
      field('Staked Coins', fmt(summary.staked_hdc, 8) + ' HDC') +
      field('Deposit Date', dateText(row.created_at)) +
      (isAfn ? field('Calculated HDC', fmt(row.hdc_amount, 8) + ' HDC') +
        field('HDC Rate', '1 HDC = ' + fmt(row.hdc_rate_afn, 8) + ' AFN') +
        field('Payment Method', row.payment_method || 'HesabPay') +
        field('Recipient Number', row.recipient_number || '0766484932') +
        field('Transaction ID', row.transaction_id || '—') +
        field('Reviewed At', dateText(row.reviewed_at)) +
        field('Funding Queue Time', dateText(row.funding_at)) +
        field('Admin Note', row.admin_note || '—') :
        field('Payment Method', row.payment_method || 'USDT_BEP20') +
        field('Credited At', dateText(row.credited_at))) +
      '</div></div>';

    var actions = '';
    if (isAfn && row.status === 'pending') {
      actions = '<div class="hdm-actions"><button class="hdm-btn approve" type="button" data-deposit-action="approve">CONFIRM DEPOSIT</button><button class="hdm-btn reject" type="button" data-deposit-action="reject">REJECT DEPOSIT</button></div>' +
        '<div class="hdm-note">On confirmation, the exact HDC amount calculated and stored when the request was submitted is credited once. Rejected requests cannot be approved later.</div>';
    }

    root.innerHTML = pageHeading('‹ ' + (state.category || 'Deposits').toUpperCase(), 'DEPOSIT DETAILS', 'Full user and transaction information') +
      details + proofHtml + actions;
    showRoot();
  }

  async function reviewSelected(decision) {
    var row = state.selected;
    if (!row || row.status !== 'pending' || state.section !== 'afn') return;
    var noteText = '';
    if (decision === 'approve') {
      if (!window.confirm('Confirm this AFN deposit? The previously calculated HDC amount will be credited to the user wallet.')) return;
    } else {
      noteText = window.prompt('Enter the reason for rejecting this deposit:', '') || '';
      if (!noteText.trim()) {
        notice('A rejection reason is required.');
        return;
      }
    }
    try {
      var result = await db.rpc('hwc_admin_review_afn_hdc_deposit', {
        p_request_id: row.id,
        p_decision: decision,
        p_admin_note: noteText || null
      });
      if (result.error) throw result.error;
      if (!result.data || result.data.success !== true) throw new Error('The deposit review did not complete.');
      notice(decision === 'approve'
        ? 'Deposit confirmed. The stored HDC amount was credited to the wallet.'
        : 'Deposit rejected. This request can no longer be approved.');
      await loadRows('afn', state.category || 'pending');
    } catch (error) {
      notice(error && error.message ? error.message : 'Could not review this deposit.');
    }
  }

  function renderStatsHome(asset) {
    state.asset = asset;
    state.section = asset === 'USD' ? 'dollar' : 'afn';
    state.page = 'stats';
    state.statsPeriod = 'today';
    var title = asset === 'USD' ? 'DOLLAR STATISTICS' : 'AFGHANI STATISTICS';
    root.innerHTML = pageHeading(asset === 'USD' ? '‹ Dollar Deposit' : '‹ Afghani Deposit', title, 'Deposit and withdrawal totals. Detailed history is shown for the selected period; summary data is retained.') +
      '<div class="hdm-stats-tabs">' +
      '<button class="active" type="button" data-deposit-period="today">TODAY</button>' +
      '<button type="button" data-deposit-period="week">THIS WEEK</button>' +
      '<button type="button" data-deposit-period="month">LAST MONTH</button>' +
      '<button type="button" data-deposit-period="year">LAST YEAR</button>' +
      '</div><div id="hdmStatsContent"><div class="hdm-empty">Loading statistics…</div></div>';
    showRoot();
    loadStats('today');
  }

  async function loadStats(period) {
    state.statsPeriod = period;
    root.querySelectorAll('[data-deposit-period]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-deposit-period') === period);
    });
    var host = $('hdmStatsContent');
    if (!host) return;
    host.innerHTML = '<div class="hdm-empty">Loading statistics…</div>';
    try {
      var result = await db.rpc('hwc_admin_deposit_statistics', { p_asset: state.asset, p_period: period });
      if (result.error) throw result.error;
      var rows = result.data || [];
      var totals = rows.reduce(function (acc, r) {
        acc.dc += Number(r.deposits_count || 0);
        acc.da += Number(r.deposits_amount || 0);
        acc.wc += Number(r.withdrawals_count || 0);
        acc.wa += Number(r.withdrawals_amount || 0);
        return acc;
      }, { dc: 0, da: 0, wc: 0, wa: 0 });
      var symbol = state.asset === 'USD' ? '$' : '';
      var depositAmount = state.asset === 'USD' ? '$' + fmt(totals.da, 2) : fmt(totals.da, 2) + ' AFN';
      var withdrawalAmount = state.asset === 'USD' ? '$' + fmt(totals.wa, 2) : fmt(totals.wa, 2) + ' AFN';
      var html = '<div class="hdm-stat-grid">' +
        '<div class="hdm-stat"><small>DEPOSIT COUNT</small><strong>' + fmt(totals.dc, 0) + '</strong></div>' +
        '<div class="hdm-stat"><small>DEPOSIT TOTAL</small><strong>' + esc(depositAmount) + '</strong></div>' +
        '<div class="hdm-stat"><small>WITHDRAWAL COUNT</small><strong>' + fmt(totals.wc, 0) + '</strong></div>' +
        '<div class="hdm-stat"><small>WITHDRAWAL TOTAL</small><strong>' + esc(withdrawalAmount) + '</strong></div>' +
        '</div><div class="hdm-table-wrap"><table><thead><tr><th>Date</th><th>Deposits</th><th>Deposit Total</th><th>Withdrawals</th><th>Withdrawal Total</th></tr></thead><tbody>';
      rows.forEach(function (r) {
        var d = new Date(r.stat_date + 'T12:00:00');
        html += '<tr><td>' + esc(d.toLocaleDateString()) + '</td><td>' + fmt(r.deposits_count, 0) +
          '</td><td>' + esc(money(r.deposits_amount, state.asset)) + '</td><td>' + fmt(r.withdrawals_count, 0) +
          '</td><td>' + esc(money(r.withdrawals_amount, state.asset)) + '</td></tr>';
      });
      html += '</tbody></table></div><div class="hdm-note">Dollar deposit details are retained for 30 days, AFN confirmed details for 3 months and AFN rejected details for 1 month. Financial statistics remain available beyond these periods.</div>';
      host.innerHTML = html;
    } catch (error) {
      host.innerHTML = '<div class="hdm-empty">' + esc(error && error.message ? error.message : 'Statistics could not be loaded.') + '</div>';
    }
  }

  function handleAction(action, button) {
    if (action === 'back') {
      if (state.page === 'home') showAdminHome();
      else if (state.page === 'dollar' || state.page === 'afn') renderHome();
      else if (state.page === 'stats') state.section === 'dollar' ? renderDollarHome() : renderAfnHome();
      else if (state.page === 'list') state.section === 'dollar' ? renderDollarHome() : renderAfnHome();
      else if (state.page === 'detail') loadRows(state.section, state.category || 'confirmed');
      else renderHome();
      return;
    }
    if (action === 'dollar') return renderDollarHome();
    if (action === 'afn') return renderAfnHome();
    if (action === 'dollar-confirmed') return loadRows('dollar', 'confirmed');
    if (action === 'dollar-stats') return renderStatsHome('USD');
    if (action === 'afn-request') return loadRows('afn', 'request');
    if (action === 'afn-confirmed') return loadRows('afn', 'confirmed');
    if (action === 'afn-rejected') return loadRows('afn', 'rejected');
    if (action === 'afn-pending') return loadRows('afn', 'pending');
    if (action === 'afn-funding') return loadRows('afn', 'funding');
    if (action === 'afn-stats') {
      state.category = 'stats';
      return renderStatsHome('AFN');
    }
    if (action === 'refresh') return loadRows(state.section, state.category);
    if (action === 'open-record') {
      state.page = 'detail';
      return openRecord(button.getAttribute('data-deposit-id'));
    }
    if (action === 'approve') return reviewSelected('approve');
    if (action === 'reject') return reviewSelected('reject');
  }

  root.addEventListener('click', function (event) {
    var button = event.target.closest('[data-deposit-action],[data-deposit-period]');
    if (!button) return;
    if (button.hasAttribute('data-deposit-period')) {
      loadStats(button.getAttribute('data-deposit-period'));
      return;
    }
    handleAction(button.getAttribute('data-deposit-action'), button);
  });

  document.addEventListener('click', function (event) {
    var target = event.target && event.target.nodeType === 1 ? event.target : event.target && event.target.parentElement;
    if (!target || !target.closest) return;
    var entry = target.closest('[data-hwc-deposit-entry]');
    if (entry) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      renderHome();
      return;
    }
    if (target.closest('.admin-nav-btn,[data-hwc-page],[data-admin-open],[data-admin-home],[data-admin-kyc-back]') && !target.closest('#hwcAdminDepositPage')) {
      root.hidden = true;
      root.style.display = 'none';
    }
  }, true);

  var observer = new MutationObserver(function () {
    if (state.allowed) injectEntry();
  });
  observer.observe(home, { childList: true, subtree: true });

  window.addEventListener('hewad-admin-authorized', function () {
    checkAccess().then(injectEntry);
  });
  var nav = document.querySelector('.admin-nav-btn');
  if (nav) nav.addEventListener('click', function () { setTimeout(checkAccess, 100); }, true);
  // Re-evaluate when Supabase finishes restoring or changing the signed-in session.
  if (db.auth && typeof db.auth.onAuthStateChange === 'function') {
    db.auth.onAuthStateChange(function () { setTimeout(checkAccess, 0); });
  }

  checkAccess();
  setTimeout(checkAccess, 800);
  setTimeout(checkAccess, 2000);

  console.info('HEWAD admin Deposit Management initialized.');
})();