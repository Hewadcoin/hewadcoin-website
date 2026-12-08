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
  #walletPage .hwc-wallet-heading{display:flex;align-items:center;justify-content:space-between;gap:4px;margin:0 0 10px}
  #walletPage .hwc-wallet-heading>div{min-width:0;display:flex;flex-direction:column;gap:0}
  #walletPage .hwc-wallet-heading h2{margin:0!important;padding:0!important;line-height:1!important;color:#e8bd4a;font-size:20px;font-weight:900;letter-spacing:1.1px}
  #walletPage .hwc-wallet-kicker{display:block;margin:0!important;padding:0!important;line-height:1!important;color:#a99a73;font-size:9px;font-weight:800;letter-spacing:1.7px}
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
  #walletPage .hwc-wallet-section-title{margin:0 1px 10px;color:#e7c56c;font-size:13px;font-weight:900;letter-spacing:1.2px}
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
  #walletPage .hwc-wallet-history-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0}
  #walletPage .hwc-wallet-history-stat{padding:11px 9px;border:1px solid #423923;border-radius:12px;background:linear-gradient(145deg,#242116,#121418)}
  #walletPage .hwc-wallet-history-stat small{display:block;color:#aaa18c;font-size:8px;font-weight:900;letter-spacing:1px}
  #walletPage .hwc-wallet-history-stat strong{display:block;margin-top:5px;color:#f0cf73;font-size:19px;font-weight:950;font-variant-numeric:tabular-nums}
  #walletPage .hwc-wallet-history-tools{display:flex;gap:7px;flex-wrap:nowrap;overflow-x:auto;padding:2px 0 8px;margin:10px 0;scrollbar-width:none}
  #walletPage .hwc-wallet-history-tools::-webkit-scrollbar{display:none}
  #walletPage .hwc-wallet-filter{flex:0 0 auto;padding:8px 12px;border:1px solid #494235;border-radius:20px;background:#151619;color:#bcb5a5;font-size:9px;font-weight:900}
  #walletPage .hwc-wallet-filter.active{border-color:#d6ad48;background:linear-gradient(145deg,#3b301a,#211c13);color:#f5d77f}
  #walletPage .hwc-wallet-history-list{display:flex;flex-direction:column;gap:10px}
  #walletPage .hwc-wallet-detail-panel{margin-top:8px;padding:9px 10px;border:1px solid #403a2d;border-radius:10px;background:#11151b;color:#f5f1e7}
  #walletPage .hwc-wallet-detail-title{margin:0 0 6px;color:#e8bd4a;font-size:10px;font-weight:850;letter-spacing:.4px}
  #walletPage .hwc-wallet-detail-table{width:100%;border-collapse:collapse;table-layout:fixed}
  #walletPage .hwc-wallet-detail-table th,#walletPage .hwc-wallet-detail-table td{padding:5px 4px;border-bottom:1px solid #ffffff18;font-size:10px;line-height:1.35;vertical-align:top;overflow-wrap:anywhere}
  #walletPage .hwc-wallet-detail-table tr:last-child th,#walletPage .hwc-wallet-detail-table tr:last-child td{border-bottom:0}
  #walletPage .hwc-wallet-detail-table th{width:43%;text-align:left;color:#bdb39b;font-weight:650}
  #walletPage .hwc-wallet-detail-table td{text-align:right;color:#f5f1e7;font-weight:750;font-variant-numeric:tabular-nums}

  #walletPage .hwc-wallet-history-row{position:relative;padding:13px;border:1px solid #403a2d;border-radius:15px;background:linear-gradient(145deg,#20201d,#14161a 72%,#101216);box-shadow:0 7px 17px #0005;overflow:hidden}
  #walletPage .hwc-wallet-history-row:before{content:"";position:absolute;inset:0 auto 0 0;width:3px;background:#c99e3b}
  #walletPage .hwc-wallet-history-row.incoming:before{background:#28bf79}
  #walletPage .hwc-wallet-history-row.outgoing:before{background:#e07862}
  #walletPage .hwc-wallet-history-top{display:flex;align-items:center;gap:10px;min-width:0}
  #walletPage .hwc-wallet-history-icon{display:grid;place-items:center;flex:0 0 39px;width:39px;height:39px;border:1px solid #5a4a2b;border-radius:12px;background:linear-gradient(145deg,#302819,#171819);font-size:19px}
  #walletPage .hwc-wallet-history-heading{flex:1;min-width:0}
  #walletPage .hwc-wallet-history-type{display:block;color:#f0d17b;font-size:10px;font-weight:950;letter-spacing:.55px;line-height:1.4}
  #walletPage .hwc-wallet-history-subtype{display:block;margin-top:3px;color:#9f9b90;font-size:9px;line-height:1.4;overflow-wrap:anywhere}
  #walletPage .hwc-wallet-history-amount{flex:0 0 auto;max-width:48%;color:#f6f2e8;font-size:clamp(12px,3.5vw,15px);font-weight:950;text-align:right;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
  #walletPage .hwc-wallet-history-row.incoming .hwc-wallet-history-amount{color:#4bd58e}
  #walletPage .hwc-wallet-history-row.outgoing .hwc-wallet-history-amount{color:#f08b79}
  #walletPage .hwc-wallet-history-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:11px;padding-top:9px;border-top:1px solid #ffffff10}
  #walletPage .hwc-wallet-history-detail{color:#aaa69b;font-size:9px;line-height:1.55;overflow-wrap:anywhere}
  #walletPage .hwc-wallet-history-date{color:#c1b9a6;font-size:9px;font-weight:750}
  #walletPage .hwc-wallet-status{display:inline-flex;padding:4px 8px;border:1px solid #4b473b;border-radius:20px;color:#d2c49b;font-size:8px;font-weight:950;text-transform:uppercase}
  #walletPage .hwc-wallet-status.completed,#walletPage .hwc-wallet-status.approved{border-color:#246544;background:#10251b;color:#54d48e}
  #walletPage .hwc-wallet-status.pending{border-color:#8a6b2d;background:#2a2111;color:#eac76c}
  #walletPage .hwc-wallet-status.rejected{border-color:#7a3d37;background:#2a1716;color:#f08070}
  #walletPage .hwc-wallet-empty{padding:25px 14px;border:1px dashed #5a4a2b;border-radius:14px;background:#151510;color:#c6b991;text-align:center;font-size:11px;line-height:1.7}
  #walletPage .hwc-wallet-loading{padding:22px 10px;color:#c8b77f;text-align:center;font-size:11px}
  @media(max-width:360px){#walletPage .hwc-wallet-history-amount{font-size:11px}#walletPage .hwc-wallet-history-icon{width:34px;height:34px;flex-basis:34px}}
  @media(max-width:360px){#walletPage .hwc-wallet-wrap{padding-left:8px;padding-right:8px}#walletPage .hwc-wallet-balance{padding:10px 11px}#walletPage .hwc-wallet-service{min-height:80px;padding:10px}}
  `;

  style.textContent += `
  /* Transaction History follows the site's selected theme; keep all history
     surfaces and text in the same light/dark palette. */
  body.theme-dark #hwcWalletHistoryPage{color:#f5f1e7!important;background:transparent!important}
  body.theme-light #hwcWalletHistoryPage{color:#20242b!important;background:transparent!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-subtitle{color:#76530b!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-description{color:#596575!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-stat{background:linear-gradient(145deg,#fff,#f0f2f5)!important;border-color:#d7dce3!important;box-shadow:0 4px 12px #18223010!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-stat small{color:#687386!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-stat strong{color:#76530b!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-filter{background:#fff!important;border-color:#d4d9e1!important;color:#465163!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-filter.active{background:linear-gradient(145deg,#fff5d7,#f4e8c7)!important;border-color:#c49a36!important;color:#76530b!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-row{background:linear-gradient(145deg,#fff,#f2f4f7)!important;border-color:#d8dde5!important;box-shadow:0 5px 14px #17203312!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-icon{background:linear-gradient(145deg,#fff5dc,#f2e8ce)!important;border-color:#dfd0a8!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-type{color:#76530b!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-subtype{color:#5c6675!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-amount{color:#20242b!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-row.incoming .hwc-wallet-history-amount{color:#16834f!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-row.outgoing .hwc-wallet-history-amount{color:#bd5147!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-meta{border-top-color:#202b3a18!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-detail{color:#596575!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-date{color:#4d5868!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-status{background:#f5f6f8!important;border-color:#d2d8e0!important;color:#4b5666!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-status.completed,body.theme-light #hwcWalletHistoryPage .hwc-wallet-status.approved{background:#e8f7ee!important;border-color:#9bd3b1!important;color:#167447!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-status.pending{background:#fff6df!important;border-color:#e4c77a!important;color:#8a6411!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-status.rejected{background:#fff0ee!important;border-color:#e3aaa3!important;color:#a13e35!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-empty{background:#fff!important;border-color:#d5dbe3!important;color:#596575!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-loading{color:#76530b!important}
  body.theme-dark #hwcWalletHistoryPage .hwc-wallet-history-toggle{background:transparent!important;color:#f5f1e7!important;border:0!important}
  body.theme-dark #hwcWalletHistoryPage .hwc-wallet-detail-panel{background:#11151b!important;border:1px solid #403a2d!important;color:#f5f1e7!important}
  body.theme-dark #hwcWalletHistoryPage .hwc-wallet-detail-title{color:#f0cf73!important}
  body.theme-dark #hwcWalletHistoryPage .hwc-wallet-detail-table th{color:#c9bea4!important}
  body.theme-dark #hwcWalletHistoryPage .hwc-wallet-detail-table td{color:#f5f1e7!important}
  body.theme-dark #hwcWalletHistoryPage .hwc-wallet-detail-table th,body.theme-dark #hwcWalletHistoryPage .hwc-wallet-detail-table td{border-color:#ffffff18!important}
  body.theme-dark #hwcWalletHistoryPage .hwc-wallet-detail-note{color:#aaa69b!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-toggle{background:transparent!important;color:#20242b!important;border:0!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-detail-panel{background:linear-gradient(145deg,#fff,#f2f4f7)!important;border:1px solid #d8dde5!important;color:#20242b!important;box-shadow:0 4px 12px #17203310!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-detail-title{color:#76530b!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-detail-table th{color:#596575!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-detail-table td{color:#20242b!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-detail-table th,body.theme-light #hwcWalletHistoryPage .hwc-wallet-detail-table td{border-color:#202b3a18!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-detail-note{color:#596575!important}
  body.theme-light #hwcWalletHistoryPage .hwc-wallet-history-toggle:focus-visible{outline:2px solid #c49a36!important;outline-offset:-3px}
  `;

  document.head.appendChild(style);

  page.innerHTML = `
    <div class="hwc-wallet-wrap" id="hwcWalletHome">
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
      <h2 class="hwc-wallet-subtitle">TRANSACTION HISTORY</h2>
      <p class="hwc-wallet-description">✨ Complete HEWAD COIN activity — deposits, conversions, transfers, mining, staking, fees and withdrawals.</p>
      <div class="hwc-wallet-history-summary">
        <div class="hwc-wallet-history-stat"><small>ALL RECORDS</small><strong id="hwcWalletTransactionCount">0</strong></div>
        <div class="hwc-wallet-history-stat"><small>INCOMING</small><strong id="hwcWalletIncomingCount">0</strong></div>
        <div class="hwc-wallet-history-stat"><small>OUTGOING</small><strong id="hwcWalletOutgoingCount">0</strong></div>
      </div>
      <div class="hwc-wallet-history-tools">
        <button class="hwc-wallet-filter active" type="button" data-hwc-wallet-filter="ALL">✨ ALL</button>
        <button class="hwc-wallet-filter" type="button" data-hwc-wallet-filter="INCOME">📥 INCOME</button>
        <button class="hwc-wallet-filter" type="button" data-hwc-wallet-filter="OUTGOING">📤 OUTGOING</button>
        <button class="hwc-wallet-filter" type="button" data-hwc-wallet-filter="HDC">🟢 HDC</button>
        <button class="hwc-wallet-filter" type="button" data-hwc-wallet-filter="AFN">🇦🇫 AFN</button>
        <button class="hwc-wallet-filter" type="button" data-hwc-wallet-filter="USD">💵 USD</button>
        <button class="hwc-wallet-filter" type="button" id="hwcWalletHistoryRefresh">↻ REFRESH</button>
      </div>
      <div class="hwc-wallet-history-list" id="hwcWalletHistoryList"><div class="hwc-wallet-loading">Loading your activity…</div></div>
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
      if (!db || !db.auth || typeof db.auth.getSession !== 'function') {
        throw new Error('Secure wallet connection is not ready. Please refresh.');
      }
      /* The wallet module is also loaded on the public login screen. A missing
         session there is normal: do not call getUser() or emit a console error. */
      var sessionResult = await db.auth.getSession();
      if (sessionResult.error) throw sessionResult.error;
      var session = sessionResult.data && sessionResult.data.session;
      if (!session || !session.user) return;
      var user = session.user;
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
    if (s === 'approved' || s === 'completed' || s === 'confirmed' || s === 'credited') return 'COMPLETED';
    if (s === 'rejected' || s === 'failed' || s === 'cancelled') return s.toUpperCase();
    if (s === 'pending' || s === 'processing') return 'PENDING';
    return s.replace(/_/g, ' ').toUpperCase();
  }
  async function loadAllWalletRows(makeQuery) {
    var all = [], offset = 0, pageSize = 1000, rows = [];
    do { var result = await makeQuery().range(offset, offset + pageSize - 1); if (result.error) throw result.error; rows = result.data || []; all = all.concat(rows); offset += rows.length; } while (rows.length === pageSize);
    return all;
  }
  async function loadHistory() {
    if (state.busy) return;
    state.busy = true;
    $('hwcWalletHistoryList').innerHTML = '<div class="hwc-wallet-loading">⏳ Loading your complete transaction history…</div>';
    try {
      var user = await getUser();
      var rows = await loadAllWalletRows(function () { return db.from('wallet_transactions').select('id,asset,amount,transaction_type,status,description,reference,created_at').eq('user_id', user.id).order('created_at', { ascending: false }); });
      state.history = rows.map(function (r) {
        var amount = Number(r.amount || 0), desc = String(r.description || '').trim(), type = String(r.transaction_type || '').toLowerCase(), search = (desc + ' ' + type).toLowerCase();
        var icon = '💠', label = desc || type.replace(/_/g, ' ').toUpperCase() || 'WALLET ACTIVITY';
        if (/fee/.test(search)) { icon = '🧾'; label = 'TRANSACTION FEE'; }
        else if (/convert/.test(search)) { icon = '🔄'; label = 'ASSET CONVERSION'; }
        else if (/mining/.test(search)) { icon = '⛏️'; label = 'MINING REWARD'; }
        else if (/staking.*profit|profit.*staking/.test(search)) { icon = '📈'; label = 'STAKING PROFIT'; }
        else if (/staking.*loss|loss.*staking/.test(search)) { icon = '📉'; label = 'STAKING LOSS'; }
        else if (/staking|principal locked/.test(search)) { icon = '🔒'; label = 'STAKING'; }
        else if (/transfer.*sent|sent.*transfer/.test(search)) { icon = '📤'; label = 'HDC TRANSFER SENT'; }
        else if (/received|transfer/.test(search)) { icon = '📥'; label = 'TRANSFER RECEIVED'; }
        else if (/deposit|hesabpay/.test(search)) { icon = '💳'; label = 'DEPOSIT'; }
        else if (/withdraw/.test(search)) { icon = '🏧'; label = 'WITHDRAWAL'; }
        else if (amount > 0 || type === 'credit') { icon = '💰'; label = 'FUNDS RECEIVED'; }
        else if (amount < 0 || type === 'debit') { icon = '💸'; label = 'WALLET PAYMENT'; }
        var asset = String(r.asset || 'ASSET').toUpperCase(); if (asset === 'HWC') asset = 'HDC';
        return {id:r.id,reference:r.reference,asset:asset,amount:amount,description:desc || type.replace(/_/g,' '),status:r.status,created_at:r.created_at,icon:icon,label:label,direction:amount>0?'INCOME':amount<0?'OUTGOING':(type==='credit'||type==='deposit'?'INCOME':'OUTGOING')};
      });
      renderHistory();
    } catch (error) {
      console.error('HEWAD Wallet transaction history:', error);
      $('hwcWalletHistoryList').innerHTML = '<div class="hwc-wallet-empty">⚠️ '+esc(error.message || 'Transaction history could not be loaded.')+'<br><br><button type="button" class="hwc-wallet-copy" id="hwcWalletHistoryRetry">↻ TRY AGAIN</button></div>';
    } finally { state.busy = false; }
  }
  function detailRow(label, value) {
    return '<tr><th>'+esc(label)+'</th><td>'+esc(value == null || value === '' ? '—' : value)+'</td></tr>';
  }
  function transactionDetails(r) {
    var rows = [], date = r.created_at ? new Date(r.created_at).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : 'Date unavailable';
    var desc = String(r.description || '').toLowerCase(), amount = Number(r.amount || 0);
    rows.push(['🧾 Transaction', r.label]);
    rows.push(['💰 Amount', (amount < 0 ? '−' : amount > 0 ? '+' : '') + fmt(Math.abs(amount),8) + ' ' + r.asset]);
    rows.push(['📅 Date', date]);
    rows.push(['📌 Status', statusText(r.status)]);
    if (/convert|conversion/.test(desc) || state.history.some(function(x){return x.reference && x.reference===r.reference && /asset conversion/i.test(x.description);})) {
      var refRows = r.reference ? state.history.filter(function(x){return x.reference===r.reference;}) : [r];
      var netRow = refRows.find(function(x){return /amount \(after fee\)/i.test(x.description);});
      var feeRow = refRows.find(function(x){return /conversion fee/i.test(x.description);});
      var receivedRow = refRows.find(function(x){return /conversion received/i.test(x.description);});
      var net = netRow ? Math.abs(Number(netRow.amount||0)) : null;
      var fee = feeRow ? Math.abs(Number(feeRow.amount||0)) : null;
      var received = receivedRow ? Math.abs(Number(receivedRow.amount||0)) : null;
      if (netRow && receivedRow) rows.push(['🔄 Conversion', netRow.asset + ' → ' + receivedRow.asset]);
      if (net != null && fee != null) rows.push(['🧮 Original amount', fmt(net+fee,8)+' '+(netRow?netRow.asset:r.asset)]);
      if (fee != null) rows.push(['💸 Conversion fee', fmt(fee,8)+' '+(feeRow?feeRow.asset:r.asset)]);
      if (net != null) rows.push(['✅ After fee', fmt(net,8)+' '+(netRow?netRow.asset:r.asset)]);
      if (received != null) rows.push(['📥 Received', fmt(received,8)+' '+receivedRow.asset]);
      if (net > 0 && received > 0) rows.push(['📊 Rate', '1 '+netRow.asset+' = '+fmt(received/net,8)+' '+receivedRow.asset]);
    } else if (/transfer/.test(desc) || /transfer/.test(String(r.label||'').toLowerCase())) {
      var feeMatch = String(r.description||'').match(/fee of\s*([0-9,.]+)\s*HDC/i);
      var transferFee = feeMatch ? Number(feeMatch[1].replace(/,/g,'')) : null;
      if (transferFee != null) rows.push(['💸 Transfer fee', fmt(transferFee,8)+' HDC']);
      if (r.direction === 'OUTGOING' && transferFee != null) rows.push(['📥 Recipient gets', fmt(Math.max(0,Math.abs(amount)-transferFee),8)+' HDC']);
    }
    return '<section class="hwc-wallet-detail-panel" id="hwcTxDetails-'+esc(r.id)+'"><h4 class="hwc-wallet-detail-title">📋 DETAILS</h4><table class="hwc-wallet-detail-table"><tbody>'+rows.map(function(x){return detailRow(x[0],x[1]);}).join('')+'</tbody></table></section>';
  }

  function renderHistory() {
    var rows = state.history.filter(function (r) {
      if (state.filter === 'INCOME' || state.filter === 'OUTGOING') return r.direction === state.filter;
      if (state.filter === 'HDC') return r.asset === 'HDC';
      if (state.filter === 'AFN') return r.asset === 'AFN';
      if (state.filter === 'USD') return r.asset === 'USD' || r.asset === 'USDT';
      return true;
    });
    $('hwcWalletTransactionCount').textContent = fmt(state.history.length, 0);
    $('hwcWalletIncomingCount').textContent = fmt(state.history.filter(function (r) { return r.direction === 'INCOME'; }).length, 0);
    $('hwcWalletOutgoingCount').textContent = fmt(state.history.filter(function (r) { return r.direction === 'OUTGOING'; }).length, 0);
    document.querySelectorAll('#hwcWalletHistoryPage [data-hwc-wallet-filter]').forEach(function (button) { button.classList.toggle('active', button.getAttribute('data-hwc-wallet-filter') === state.filter); });
    if (!rows.length) { $('hwcWalletHistoryList').innerHTML = '<div class="hwc-wallet-empty">✨ No transactions found for this selection.</div>'; return; }
    $('hwcWalletHistoryList').innerHTML = rows.map(function (r) {
      var amount = Number(r.amount || 0), sign = amount > 0 ? '+' : amount < 0 ? '−' : '', amountText = sign + fmt(Math.abs(amount), 8) + ' ' + r.asset;
      var status = String(r.status || 'unknown').toLowerCase();
      var date = r.created_at ? new Date(r.created_at).toLocaleString('en-GB', {day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}) : 'Date unavailable';
      return '<article class="hwc-wallet-history-row '+(r.direction==='INCOME'?'incoming':'outgoing')+'"><button type="button" class="hwc-wallet-history-toggle" data-hwc-tx-toggle="'+esc(r.id)+'" aria-expanded="false" aria-controls="hwcTxDetails-'+esc(r.id)+'"><div class="hwc-wallet-history-top"><span class="hwc-wallet-history-icon">'+esc(r.icon)+'</span><div class="hwc-wallet-history-heading"><strong class="hwc-wallet-history-type">'+esc(r.label)+'</strong><span class="hwc-wallet-history-subtype">'+esc(r.description)+' · '+esc(r.asset)+'</span></div><strong class="hwc-wallet-history-amount">'+esc(amountText)+'</strong></div><div class="hwc-wallet-history-meta"><span class="hwc-wallet-history-date">🕒 '+esc(date)+'</span><span class="hwc-wallet-status '+esc(status)+'">'+esc(statusText(status))+'</span></div>'+'<span class="hwc-wallet-expand-hint">📂 VIEW DETAILS　⌄</span></button><div data-hwc-tx-panel="'+esc(r.id)+'" hidden>'+transactionDetails(r)+'</div></article>';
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
        await ensureScript('hewad-bsc-deposit-wallet-retry', 'hewad-bsc-deposit.js?v=20261205-usdt-metrics-fullwidth-3', 'openHwcDepositPage');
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
    var txToggle = event.target && event.target.closest ? event.target.closest('[data-hwc-tx-toggle]') : null;
    if (txToggle) {
      var txId = txToggle.getAttribute('data-hwc-tx-toggle'), panel = page.querySelector('[data-hwc-tx-panel="'+txId+'"]'), opening = txToggle.getAttribute('aria-expanded') !== 'true';
      if (panel) { panel.hidden = !opening; txToggle.setAttribute('aria-expanded', opening ? 'true' : 'false'); var hint=txToggle.querySelector('.hwc-wallet-expand-hint'); if(hint)hint.textContent=opening?'📂 HIDE DETAILS　⌃':'📂 VIEW DETAILS　⌄'; }
      return;
    }
    if (event.target && event.target.id === 'hwcWalletHistoryRefresh') loadHistory();
    if (event.target && event.target.id === 'hwcWalletHistoryRetry') loadHistory();
    var filter = event.target && event.target.closest ? event.target.closest('[data-hwc-wallet-filter]') : null;
    if (filter) { state.filter = filter.getAttribute('data-hwc-wallet-filter') || 'ALL'; renderHistory(); }
  });

  document.addEventListener('click', function (event) {
    var transactionTile = event.target && event.target.closest ? event.target.closest('#dashboard [data-action="Transactions"], #dashboard [data-service="transactions"]') : null;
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