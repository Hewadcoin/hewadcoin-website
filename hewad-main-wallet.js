/* HEWAD COIN — Main Wallet hub. Existing AFN/USDT pages are opened unchanged.
   Reads existing Supabase wallet/profile/transaction data only; no balance writes. */
(function () {
  'use strict';
  if (window.__HWC_MAIN_WALLET__) return;
  var page = document.getElementById('walletPage');
  if (!page) return;
  window.__HWC_MAIN_WALLET__ = true;
  var db = null;
  try { db = typeof hwcSupabase !== 'undefined' ? hwcSupabase : (window.hwcSupabase || null); } catch (_) {}
  var state = { history: [], filter: 'ALL', busy: false, receive: null };
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); };
  var fmt = function (v, d) { return Number(v || 0).toLocaleString('en-US', { minimumFractionDigits:d, maximumFractionDigits:d }); };
  var say = function (m) { if (typeof window.showNotice === 'function') window.showNotice(m); else window.alert(m); };

  var style = document.createElement('style');
  style.id = 'hwc-main-wallet-style';
  style.textContent = `
  #walletPage{padding-bottom:92px!important}
  #walletPage .hwc-wallet-wrap{width:100%;max-width:760px;margin:0 auto;padding:4px 10px 24px;color:#f5f1e7}
  #walletPage .hwc-wallet-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 14px}
  #walletPage .hwc-wallet-heading h2{margin:0;color:#e8bd4a;font-size:20px;font-weight:900;letter-spacing:1.1px}
  #walletPage .hwc-wallet-kicker{color:#a99a73;font-size:9px;font-weight:800;letter-spacing:1.7px}
  #walletPage .hwc-wallet-balances{display:grid;grid-template-columns:1fr;gap:9px;margin-bottom:18px}
  #walletPage .hwc-wallet-balance{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:66px;padding:12px 15px;border:1px solid #51452d;border-radius:14px;background:linear-gradient(145deg,#242321 0%,#15171a 62%,#101114 100%);box-shadow:0 7px 16px #0006,inset 0 1px 0 #ffffff12,inset 0 -2px 0 #0008;overflow:hidden}
  #walletPage .hwc-wallet-balance:before{content:"";position:absolute;inset:0 auto 0 0;width:3px;background:#c99e35}
  #walletPage .hwc-wallet-balance.hdc:before{background:#27b66e}
  #walletPage .hwc-wallet-balance.usd:before{background:#22c55e}
  #walletPage .hwc-wallet-balance.afn:before{background:#d8d9dc}
  #walletPage .hwc-wallet-asset{display:flex;align-items:center;gap:10px;min-width:0}
  #walletPage .hwc-wallet-asset-icon{display:grid;place-items:center;width:35px;height:35px;flex:0 0 35px;border:1px solid #574a2d;border-radius:10px;background:linear-gradient(145deg,#302919,#171717);color:#e8bd4a;font-size:17px;font-weight:900;box-shadow:inset 0 1px 0 #ffffff16}
  #walletPage .hwc-wallet-balance.hdc .hwc-wallet-asset-icon{color:#43d28b;border-color:#276445;background:linear-gradient(145deg,#183d2b,#101c16)}
  #walletPage .hwc-wallet-balance.usd .hwc-wallet-asset-icon{color:#22c55e}
  #walletPage .hwc-wallet-balance.afn .hwc-wallet-asset-icon{color:#f1f1f1}
  #walletPage .hwc-wallet-asset-copy small{display:block;color:#a8a39a;font-size:10px;font-weight:800;letter-spacing:1.4px}
  #walletPage .hwc-wallet-asset-copy b{display:block;margin-top:3px;color:#fff;font-size:11px;font-weight:700}
  #walletPage .hwc-wallet-amount{min-width:0;color:#f3d37c;font-size:clamp(16px,4.2vw,21px);font-weight:900;letter-spacing:-.3px;text-align:right;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
  #walletPage .hwc-wallet-balance.hdc .hwc-wallet-amount{color:#45d48d}
  #walletPage .hwc-wallet-balance.usd .hwc-wallet-amount{color:#22c55e}
  #walletPage .hwc-wallet-balance.afn .hwc-wallet-amount{color:#f7f7f7}
  #walletPage .hwc-wallet-section-title{margin:17px 1px 10px;color:#e7c56c;font-size:13px;font-weight:900;letter-spacing:1.2px}
  #walletPage .hwc-wallet-services{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  #walletPage .hwc-wallet-service{display:flex;min-width:0;min-height:86px;flex-direction:column;align-items:flex-start;justify-content:center;gap:8px;padding:13px;border:1px solid #51452d;border-radius:14px;background:linear-gradient(145deg,#22201a,#131519 75%);color:#f5f1e7;text-align:left;box-shadow:0 6px 15px #0005,inset 0 1px 0 #ffffff10;cursor:pointer}
  #walletPage .hwc-wallet-service:active{transform:translateY(1px);filter:brightness(1.1)}
  #walletPage .hwc-wallet-service-icon{display:grid;place-items:center;width:31px;height:31px;border-radius:9px;background:#302817;color:#e8bd4a;font-size:17px;font-weight:900}
  #walletPage .hwc-wallet-service strong{font-size:12px;font-weight:900;letter-spacing:.3px}
  #walletPage .hwc-wallet-service small{color:#aaa18c;font-size:9px;line-height:1.4}
  #walletPage .hwc-wallet-subview{width:100%}
  #walletPage .hwc-wallet-dashboard-back{display:inline-flex;align-items:center;min-height:34px;margin:0 0 12px;padding:6px 11px;border:1px solid #54472c;border-radius:9px;background:#171612;color:#e9c66b;font-size:11px;font-weight:850}
  #walletPage .hwc-wallet-back{min-height:34px;margin:0 0 13px;padding:6px 11px;border:1px solid #54472c;border-radius:9px;background:#171612;color:#e9c66b;font-size:11px;font-weight:800}
  #walletPage .hwc-wallet-subtitle{margin:0 0 5px;color:#e8bd4a;font-size:18px;font-weight:900;letter-spacing:.7px}
  #walletPage .hwc-wallet-description{margin:0 0 15px;color:#aaa69b;font-size:11px;line-height:1.65}
  #walletPage .hwc-wallet-receive-options{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:13px 0}
  #walletPage .hwc-wallet-receive-option{min-height:70px;padding:12px;border:1px solid #55472d;border-radius:12px;background:linear-gradient(145deg,#252116,#131519);color:#f2d27b;text-align:center;font-size:11px;font-weight:900}
  #walletPage .hwc-wallet-receive-option.active{border-color:#d3a83d;background:linear-gradient(145deg,#3b301a,#211c13);box-shadow:inset 0 0 0 1px #d3a83d55}
  #walletPage .hwc-wallet-receive-result{margin-top:10px}
  #walletPage .hwc-wallet-receive-card{margin:10px 0;padding:14px;border:1px solid #4b4029;border-radius:14px;background:linear-gradient(145deg,#211e17,#111419);box-shadow:0 7px 18px #0005}
  #walletPage .hwc-wallet-receive-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
  #walletPage .hwc-wallet-receive-head b{color:#e9c66b;font-size:12px}
  #walletPage .hwc-wallet-receive-head span{color:#8e8878;font-size:9px;font-weight:800;letter-spacing:1px}
  #walletPage .hwc-wallet-copy-row{display:flex;align-items:center;gap:8px;min-width:0}
  #walletPage .hwc-wallet-copy-value{flex:1;min-width:0;padding:11px 10px;border:1px solid #3c3b36;border-radius:9px;background:#090b0f;color:#f4f0e5;font-size:12px;font-weight:800;overflow-wrap:anywhere;direction:ltr;text-align:left}
  #walletPage .hwc-wallet-copy{flex:0 0 auto;min-height:39px;padding:8px 12px;border:1px solid #80652d;border-radius:9px;background:linear-gradient(145deg,#3a301a,#241e12);color:#f1d27a;font-size:10px;font-weight:900}
  #walletPage .hwc-wallet-verified{color:#4bd28e;font-size:10px;font-weight:800}
  #walletPage .hwc-wallet-unverified{color:#f08b72;font-size:10px;font-weight:800}
  #walletPage .hwc-wallet-note{margin-top:13px;padding:11px;border:1px solid #3a493c;border-radius:10px;background:#111c16;color:#b8c9bd;font-size:10px;line-height:1.65}
  #walletPage .hwc-wallet-history-tools{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0}
  #walletPage .hwc-wallet-filter{padding:7px 11px;border:1px solid #484033;border-radius:8px;background:#151619;color:#bcb5a5;font-size:10px;font-weight:850}
  #walletPage .hwc-wallet-filter.active{border-color:#c89d39;background:#2c2415;color:#f1d27a}
  #walletPage .hwc-wallet-history-list{display:flex;flex-direction:column;gap:8px}
  #walletPage .hwc-wallet-history-row{padding:12px;border:1px solid #39342a;border-radius:11px;background:linear-gradient(145deg,#1b1b1a,#111317)}
  #walletPage .hwc-wallet-history-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
  #walletPage .hwc-wallet-history-type{color:#e8c66b;font-size:10px;font-weight:900;letter-spacing:.7px}
  #walletPage .hwc-wallet-history-amount{color:#fff;font-size:14px;font-weight:900;font-variant-numeric:tabular-nums}
  #walletPage .hwc-wallet-history-detail{margin-top:5px;color:#aaa69b;font-size:10px;line-height:1.5;overflow-wrap:anywhere}
  #walletPage .hwc-wallet-status{display:inline-block;margin-top:7px;padding:3px 7px;border:1px solid #4b473b;border-radius:20px;color:#d2c49b;font-size:9px;font-weight:850;text-transform:uppercase}
  #walletPage .hwc-wallet-status.completed,#walletPage .hwc-wallet-status.approved{border-color:#246544;color:#54d48e}
  #walletPage .hwc-wallet-status.pending{border-color:#8a6b2d;color:#eac76c}
  #walletPage .hwc-wallet-status.rejected{border-color:#7a3d37;color:#f08070}
  #walletPage .hwc-wallet-empty{padding:22px 12px;border:1px dashed #494234;border-radius:11px;color:#aaa69b;text-align:center;font-size:11px}
  #walletPage .hwc-wallet-loading{padding:18px 10px;color:#aaa69b;text-align:center;font-size:11px}
  @media(max-width:360px){#walletPage .hwc-wallet-wrap{padding-left:8px;padding-right:8px}#walletPage .hwc-wallet-balance{padding:10px 11px}#walletPage .hwc-wallet-service{min-height:80px;padding:10px}}
  `;
  document.head.appendChild(style);

  page.innerHTML = `
    <div class="hwc-wallet-wrap" id="hwcWalletHome">
      <button class="hwc-wallet-back hwc-wallet-dashboard-back" type="button" data-hwc-wallet-action="dashboard">← DASHBOARD</button>
      <div class="hwc-wallet-heading"><div><div class="hwc-wallet-kicker">HEWAD COIN</div><h2>MY WALLET</h2></div><span class="hwc-wallet-asset-icon" aria-hidden="true">▣</span></div>
      <div class="hwc-wallet-section-title">HEWAD COIN BALANCES</div>
      <div class="hwc-wallet-balances" aria-label="Wallet balances">
        <div class="hwc-wallet-balance usd"><div class="hwc-wallet-asset"><span class="hwc-wallet-asset-icon">$</span><span class="hwc-wallet-asset-copy"><small>USD</small><b>US Dollar</b></span></div><strong class="hwc-wallet-amount" id="walletUsdBalance">$0.00</strong></div>
        <div class="hwc-wallet-balance afn"><div class="hwc-wallet-asset"><span class="hwc-wallet-asset-icon">؋</span><span class="hwc-wallet-asset-copy"><small>AFN</small><b>Afghan Afghani</b></span></div><strong class="hwc-wallet-amount" id="walletAfnBalance">0.00 AFN</strong></div>
        <div class="hwc-wallet-balance hdc"><div class="hwc-wallet-asset"><span class="hwc-wallet-asset-icon">H</span><span class="hwc-wallet-asset-copy"><small>HDC</small><b>HEWAD COIN</b></span></div><strong class="hwc-wallet-amount" id="walletHwcBalance">0.0000 HDC</strong></div>
      </div>
      <div class="hwc-wallet-section-title">WALLET SERVICES</div>
      <div class="hwc-wallet-services">
        <button class="hwc-wallet-service" type="button" data-hwc-wallet-action="hdc"><span class="hwc-wallet-service-icon">H</span><strong>DEPOSIT HDC</strong><small>Card Number or Email Address</small></button>
        <button class="hwc-wallet-service" type="button" data-hwc-wallet-action="afn"><span class="hwc-wallet-service-icon">؋</span><strong>DEPOSIT AFN</strong><small>HesabPay · Afghan Afghani</small></button>
        <button class="hwc-wallet-service" type="button" data-hwc-wallet-action="usdt"><span class="hwc-wallet-service-icon">₮</span><strong>DEPOSIT USDT</strong><small>BEP20 · BSC Network</small></button>
        <button class="hwc-wallet-service" type="button" data-hwc-wallet-action="history"><span class="hwc-wallet-service-icon">↔</span><strong>TRANSACTIONS</strong><small>AFN · HDC · USDT deposit history</small></button>
      </div>
    </div>
    <div class="hwc-wallet-wrap hwc-wallet-subview" id="hwcWalletHdcPage" hidden>
      <button class="hwc-wallet-back" type="button" data-hwc-wallet-action="home">← WALLET</button>
      <h2 class="hwc-wallet-subtitle">RECEIVE HDC</h2>
      <p class="hwc-wallet-description">Share either your HEWAD COIN Card Number or verified Email Address with the sender. They can send HDC to you using the existing Send Hewad service.</p>
      <div class="hwc-wallet-receive-options">
        <button class="hwc-wallet-receive-option" type="button" data-hwc-receive-choice="card">▤<br>CARD NUMBER</button>
        <button class="hwc-wallet-receive-option" type="button" data-hwc-receive-choice="email">✉<br>EMAIL ADDRESS</button>
      </div>
      <div class="hwc-wallet-receive-card hwc-wallet-receive-result" id="hwcWalletReceiveResult" hidden>
        <div class="hwc-wallet-receive-head"><b id="hwcWalletReceiveTitle">RECEIVE DETAILS</b><span>HEWAD COIN</span></div>
        <div class="hwc-wallet-copy-row"><div class="hwc-wallet-copy-value" id="hwcWalletReceiveValue"></div><button class="hwc-wallet-copy" type="button" id="hwcWalletCopySelected" data-hwc-copy-selected>COPY</button></div>
        <div id="hwcWalletReceiveStatus" class="hwc-wallet-description"></div>
      </div>
      <div class="hwc-wallet-note">When another eligible member completes an HDC transfer to your Card Number or Email Address, the received HDC is credited to your wallet automatically. The existing 1% transfer fee and account-verification rules remain unchanged.</div>
    </div>
    <div class="hwc-wallet-wrap hwc-wallet-subview" id="hwcWalletHistoryPage" hidden>
      <button class="hwc-wallet-back" type="button" data-hwc-wallet-action="home">← WALLET</button>
      <h2 class="hwc-wallet-subtitle">TRANSACTIONS</h2>
      <p class="hwc-wallet-description">Deposit records for AFN, HDC and USDT. Daily staking profit/loss history is not shown here.</p>
      <div class="hwc-wallet-history-tools">
        <button class="hwc-wallet-filter active" type="button" data-hwc-wallet-filter="ALL">ALL</button>
        <button class="hwc-wallet-filter" type="button" data-hwc-wallet-filter="AFN">AFN</button>
        <button class="hwc-wallet-filter" type="button" data-hwc-wallet-filter="HDC">HDC</button>
        <button class="hwc-wallet-filter" type="button" data-hwc-wallet-filter="USDT">USDT</button>
        <button class="hwc-wallet-filter" type="button" id="hwcWalletHistoryRefresh">↻ REFRESH</button>
      </div>
      <div class="hwc-wallet-history-list" id="hwcWalletHistoryList"><div class="hwc-wallet-loading">Loading transactions…</div></div>
    </div>
  `;

  function showView(view) {
    $('hwcWalletHome').hidden = view !== 'home';
    $('hwcWalletHdcPage').hidden = view !== 'hdc';
    $('hwcWalletHistoryPage').hidden = view !== 'history';
    if (view === 'home') refreshBalances();
    if (view === 'hdc') loadReceiveDetails();
    if (view === 'history') loadHistory();
  }

  async function getUser() {
    if (!db) { try { db = typeof hwcSupabase !== 'undefined' ? hwcSupabase : (window.hwcSupabase || null); } catch (_) {} }
    if (!db || !db.auth) throw new Error('Secure wallet connection is not ready. Please refresh.');
    var result = await db.auth.getUser();
    if (result.error) throw result.error;
    var user = result.data && result.data.user;
    if (!user) throw new Error('Please sign in first.');
    return user;
  }

  async function refreshBalances() {
    try {
      var user = await getUser();
      var result = await db.from('wallets').select('balance_hwc,balance_usd,balance_afn').eq('user_id', user.id).maybeSingle();
      if (result.error) throw result.error;
      var w = result.data || {};
      $('walletUsdBalance').textContent = '$' + fmt(w.balance_usd, 2);
      $('walletAfnBalance').textContent = fmt(w.balance_afn, 2) + ' AFN';
      $('walletHwcBalance').textContent = fmt(w.balance_hwc, 4) + ' HDC';
    } catch (error) {
      console.error('HEWAD Wallet balance refresh:', error);
      say(error.message || 'Wallet balances could not be loaded.');
    }
  }

  async function copyText(value) {
    if (!value) throw new Error('This account detail is not available yet.');
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(value); return; }
    var field = document.createElement('textarea');
    field.value = value; field.style.position = 'fixed'; field.style.opacity = '0';
    document.body.appendChild(field); field.select();
    var copied = document.execCommand('copy'); field.remove();
    if (!copied) throw new Error('Copy was blocked. Please select and copy the text manually.');
  }

  async function loadReceiveDetails() {
    state.receive = null;
    $('hwcWalletReceiveResult').hidden = true;
    document.querySelectorAll('#hwcWalletHdcPage [data-hwc-receive-choice]').forEach(function (b) { b.classList.remove('active'); });
    try {
      var user = await getUser();
      var result = await db.from('profiles').select('card_number,kyc_status,account_status,email_verified').eq('id', user.id).maybeSingle();
      if (result.error) throw result.error;
      var profile = result.data || {};
      state.receive = {
        card: String(profile.kyc_status || '').toLowerCase() === 'approved' ? String(profile.card_number || '') : '',
        email: String(user.email || ''),
        emailVerified: profile.email_verified === true && !!user.email_confirmed_at,
        approved: String(profile.kyc_status || '').toLowerCase() === 'approved',
        active: String(profile.account_status || '').toLowerCase() === 'active'
      };
    } catch (error) {
      state.receive = { error: error.message || 'Could not load member details.', card: '', email: '', emailVerified: false, approved: false, active: false };
      say(error.message || 'Could not load member details.');
    }
  }

  function selectReceiveChoice(kind) {
    var r = state.receive || {};
    var cardChoice = kind === 'card';
    var value = cardChoice ? r.card : r.email;
    var title = cardChoice ? 'YOUR CARD NUMBER' : 'YOUR EMAIL ADDRESS';
    $('hwcWalletReceiveTitle').textContent = title;
    $('hwcWalletReceiveValue').textContent = value || (cardChoice ? (r.approved ? 'CARD NUMBER PENDING' : 'KYC REQUIRED') : 'EMAIL NOT AVAILABLE');
    var status = '';
    if (r.error) status = r.error;
    else if (cardChoice && !r.card) status = r.approved ? 'Your member card number is not available yet.' : 'Approved KYC is required for a member card number.';
    else if (!r.emailVerified) status = 'Email is not verified. HDC receiving is unavailable until email verification is complete.';
    else if (!r.active) status = 'Your account is not active. HDC receiving is currently unavailable.';
    else status = cardChoice ? 'Share this card number with the sender.' : 'Share this verified email address with the sender.';
    $('hwcWalletReceiveStatus').textContent = status;
    $('hwcWalletReceiveStatus').className = 'hwc-wallet-description ' + ((value && r.emailVerified && r.active) ? 'hwc-wallet-verified' : 'hwc-wallet-unverified');
    $('hwcWalletCopySelected').disabled = !(value && r.emailVerified && r.active);
    $('hwcWalletCopySelected').dataset.value = value || '';
    $('hwcWalletReceiveResult').hidden = false;
    document.querySelectorAll('#hwcWalletHdcPage [data-hwc-receive-choice]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-hwc-receive-choice') === kind);
    });
  }

  function statusText(status) {
    var s = String(status || 'unknown').toLowerCase();
    if (s === 'approved' || s === 'completed' || s === 'confirmed' || s === 'credited') return 'CREDITED';
    if (s === 'rejected') return 'REJECTED';
    if (s === 'pending') return 'PENDING';
    return s.toUpperCase();
  }

  async function loadAllWalletRows(makeQuery) {
    var all = [], offset = 0, pageSize = 1000, rows = [];
    do {
      var result = await makeQuery().range(offset, offset + pageSize - 1);
      if (result.error) throw result.error;
      rows = result.data || [];
      all = all.concat(rows);
      offset += rows.length;
    } while (rows.length === pageSize);
    return all;
  }

  async function loadHistory() {
    if (state.busy) return;
    state.busy = true;
    $('hwcWalletHistoryList').innerHTML = '<div class="hwc-wallet-loading">Loading AFN, HDC and USDT transactions…</div>';
    try {
      var user = await getUser();
      var results = await Promise.all([
        loadAllWalletRows(function () { return db.from('afn_hdc_deposit_requests').select('id,amount_afn,hdc_amount,status,transaction_id,created_at').eq('user_id', user.id).order('created_at', { ascending: false }); }),
        loadAllWalletRows(function () { return db.from('deposit_requests').select('id,asset,amount,status,payment_method,reference,created_at,confirmations').eq('user_id', user.id).eq('payment_method', 'USDT_BEP20').order('created_at', { ascending: false }); }),
        loadAllWalletRows(function () { return db.from('wallet_transactions').select('id,asset,amount,transaction_type,status,description,reference,created_at').eq('user_id', user.id).eq('asset', 'HDC').eq('transaction_type', 'credit').ilike('description', '%HDC received%').order('created_at', { ascending: false }); })
      ]);
      var failed = results.find(function (r) { return r && r.error; });
      if (failed) throw failed.error;
      var rows = [];
      (results[0].data || []).forEach(function (r) {
        rows.push({ type:'AFN', amount:fmt(r.amount_afn,2)+' AFN', detail:fmt(r.hdc_amount,8)+' HDC expected/credited · HesabPay', status:r.status, created_at:r.created_at, id:r.id });
      });
      (results[1].data || []).forEach(function (r) {
        rows.push({ type:'USDT', amount:fmt(r.amount,8)+' USDT', detail:'BEP20 · BSC'+(r.confirmations != null ? ' · '+r.confirmations+' confirmations' : ''), status:r.status, created_at:r.created_at, id:r.id });
      });
      (results[2].data || []).forEach(function (r) {
        rows.push({ type:'HDC', amount:'+'+fmt(r.amount,8)+' HDC', detail:'Received through HEWAD COIN member transfer', status:r.status, created_at:r.created_at, id:r.id });
      });
      rows.sort(function (a,b) { return new Date(b.created_at || 0) - new Date(a.created_at || 0); });
      state.history = rows;
      renderHistory();
    } catch (error) {
      console.error('HEWAD Wallet transaction history:', error);
      $('hwcWalletHistoryList').innerHTML = '<div class="hwc-wallet-empty">'+esc(error.message || 'Transaction history could not be loaded.')+'<br><br><button type="button" class="hwc-wallet-copy" id="hwcWalletHistoryRetry">TRY AGAIN</button></div>';
    } finally { state.busy = false; }
  }

  function renderHistory() {
    var rows = state.filter === 'ALL' ? state.history : state.history.filter(function (r) { return r.type === state.filter; });
    document.querySelectorAll('#hwcWalletHistoryPage [data-hwc-wallet-filter]').forEach(function (button) {
      button.classList.toggle('active', button.getAttribute('data-hwc-wallet-filter') === state.filter);
    });
    if (!rows.length) {
      $('hwcWalletHistoryList').innerHTML = '<div class="hwc-wallet-empty">No '+(state.filter === 'ALL' ? '' : state.filter+' ')+'deposit transactions yet.</div>';
      return;
    }
    $('hwcWalletHistoryList').innerHTML = rows.map(function (r) {
      var status = String(r.status || 'unknown').toLowerCase();
      return '<article class="hwc-wallet-history-row"><div class="hwc-wallet-history-top"><span class="hwc-wallet-history-type">'+esc(r.type)+' DEPOSIT</span><strong class="hwc-wallet-history-amount">'+esc(r.amount)+'</strong></div><div class="hwc-wallet-history-detail">'+esc(r.detail)+'<br>'+esc(r.created_at ? new Date(r.created_at).toLocaleString('en-GB') : 'Date unavailable')+'<br>ID: '+esc(r.id)+'</div><span class="hwc-wallet-status '+esc(status)+'">'+esc(statusText(status))+'</span></article>';
    }).join('');
  }

  function ensureScript(id, src, globalName) {
    return new Promise(function (resolve, reject) {
      if (typeof window[globalName] === 'function') return resolve(window[globalName]);
      var script = document.createElement('script');
      script.id = id; script.src = src;
      script.onload = function () { typeof window[globalName] === 'function' ? resolve(window[globalName]) : reject(new Error('The deposit page did not initialize.')); };
      script.onerror = function () { reject(new Error('The deposit page failed to load.')); };
      document.body.appendChild(script);
    });
  }

  async function openAfnDeposit() {
    try {
      window.__HWC_WALLET_RETURN_TO = 'wallet';
      var open = typeof window.openHwcAfnManualDeposit === 'function' ? window.openHwcAfnManualDeposit :
        await ensureScript('hewad-afn-manual-deposit-wallet-retry', 'hewad-afn-manual-deposit.js?v=20261203-wallet-return-3', 'openHwcAfnManualDeposit');
      open();
    } catch (error) { window.__HWC_WALLET_RETURN_TO = ''; say(error.message || 'AFN deposit page could not open.'); }
  }
  async function openUsdtDeposit() {
    try {
      window.__HWC_WALLET_RETURN_TO = 'wallet';
      var open = typeof window.openHwcDepositPage === 'function' ? window.openHwcDepositPage :
        await ensureScript('hewad-bsc-deposit-wallet-retry', 'hewad-bsc-deposit.js?v=20261203-wallet-return-4', 'openHwcDepositPage');
      open();
    } catch (error) { window.__HWC_WALLET_RETURN_TO = ''; say(error.message || 'USDT deposit page could not open.'); }
  }

  function openWalletTab() {
    var dash = document.getElementById('dashboard');
    if (!dash) return;
    dash.querySelectorAll('.dash-subpage').forEach(function (el) { el.classList.toggle('active', el.id === 'walletPage'); });
    dash.querySelectorAll('[data-tab]').forEach(function (el) { el.classList.toggle('active', el.getAttribute('data-tab') === 'wallet'); });
    window.scrollTo(0, 0);
  }

  /* Explicit entry point used by the redesigned bottom navigation. */
  window.openHwcMainWallet = function () {
    window.__HWC_WALLET_RETURN_TO = '';
    openWalletTab();
    showView('home');
  };

  page.addEventListener('click', function (event) {
    var action = event.target && event.target.closest ? event.target.closest('[data-hwc-wallet-action]') : null;
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      var name = action.getAttribute('data-hwc-wallet-action');
      if (name === 'dashboard') {
        var dash = document.getElementById('dashboard');
        if (dash) dash.querySelectorAll('.dash-subpage').forEach(function (el) { el.classList.toggle('active', el.id === 'dashboardMain'); });
        document.querySelectorAll('.dash-bottom-nav [data-hwc-nav-action]').forEach(function (btn) { btn.classList.toggle('active', btn.getAttribute('data-hwc-nav-action') === 'home'); });
        window.scrollTo(0, 0);
        return;
      }
      if (name === 'home') return showView('home');
      if (name === 'afn') return openAfnDeposit();
      if (name === 'usdt') return openUsdtDeposit();
      if (name === 'hdc') return showView('hdc');
      if (name === 'history') return showView('history');
    }
    var receiveChoice = event.target && event.target.closest ? event.target.closest('[data-hwc-receive-choice]') : null;
    if (receiveChoice) { selectReceiveChoice(receiveChoice.getAttribute('data-hwc-receive-choice')); return; }
    var copy = event.target && event.target.closest ? event.target.closest('[data-hwc-copy-selected]') : null;
    if (copy) {
      copyText(copy.dataset.value).then(function () { say('HDC receiving detail copied.'); })
        .catch(function (error) { say(error.message || 'Copy failed.'); });
    }
    if (event.target && event.target.id === 'hwcWalletHistoryRefresh') loadHistory();
    if (event.target && event.target.id === 'hwcWalletHistoryRetry') loadHistory();
    var filter = event.target && event.target.closest ? event.target.closest('[data-hwc-wallet-filter]') : null;
    if (filter) { state.filter = filter.getAttribute('data-hwc-wallet-filter') || 'ALL'; renderHistory(); }
  });

  document.addEventListener('click', function (event) {
    var transactionTile = event.target && event.target.closest ? event.target.closest('#dashboard [data-action="Transactions"]') : null;
    if (!transactionTile) return;
    event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
    openWalletTab(); showView('history');
  }, true);

  document.addEventListener('click', function (event) {
    var target = event.target && event.target.closest ? event.target.closest('#dashboard [data-nav="wallet"],#dashboard [data-tab="wallet"]') : null;
    if (!target) return;
    var label = String(target.innerText || target.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (label === 'afn wallet') return;
    Promise.resolve().then(function () { refreshBalances(); });
  }, true);

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && page.classList.contains('active') && !$('hwcWalletHome').hidden) refreshBalances();
  });
  refreshBalances();
})();