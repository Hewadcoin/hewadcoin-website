/* HEWAD COIN — AFN Wallet: isolated member and owner controls. */
(function () {
  'use strict';
  if (window.__HWC_AFN_WALLET__) return;
  window.__HWC_AFN_WALLET__ = true;
  var db = window.hwcSupabase || (typeof hwcSupabase !== 'undefined' ? hwcSupabase : null);
  if (!db || !db.rpc || !db.from) { console.error('HEWAD AFN Wallet: Supabase client unavailable.'); return; }

  var root = document.createElement('section');
  root.id = 'hwcAfnWalletRoot';
  root.setAttribute('aria-label', 'HEWAD COIN AFN Wallet');
  root.innerHTML = `
    <div class="afn-frame">
      <header class="afn-top">
        <button type="button" class="afn-back" id="afnBack">‹ <span>Dashboard</span></button>
        <div class="afn-brand"><i>H</i><span><b>HEWAD</b><small>AFN FINANCIAL DESK</small></span></div>
        <span class="afn-live"><i></i> SECURE WALLET</span>
      </header>
      <main>
        <section class="afn-command">
          <div class="afn-command-copy">
            <span class="afn-overline">PERSONAL FINANCE / AFGHANISTAN</span>
            <h1>AFN <em>Wallet</em></h1>
            <p>Your Afghan Afghani account, connected to the HEWAD digital asset economy.</p>
            <div class="afn-balance-line"><span>AVAILABLE BALANCE</span><b id="afnBalance">— AFN</b></div>
            <div class="afn-command-foot"><span>Reserved <b id="afnReserved">—</b></span><span>Updated <b id="afnUpdated">—</b></span></div>
          </div>
          <div class="afn-orbit" aria-hidden="true"><div class="afn-orbit-ring"></div><div class="afn-orbit-core"><b>AFN</b><small>HDC ECONOMY</small></div><span class="afn-orbit-dot"></span></div>
        </section>
        <section class="afn-stat-strip">
          <div><span>HDC AVAILABLE</span><b id="afnHdc">— HDC</b><small>Ready to convert</small></div>
          <div><span>HDC → AFN</span><b id="afnHdcRate">—</b><small>Current platform rate</small></div>
          <div><span>AFN → HDC</span><b id="afnAfnRate">—</b><small>Reverse conversion</small></div>
        </section>
        <nav class="afn-ops" aria-label="AFN wallet actions">
          <button type="button" data-afn-view="deposit"><i>＋</i><span>Deposit</span><small>HesabPay</small></button>
          <button type="button" data-afn-view="withdraw"><i>↗</i><span>Withdraw</span><small>Account payout</small></button>
          <button type="button" data-afn-view="convert"><i>⇄</i><span>Convert</span><small>HDC / AFN</small></button>
          <button type="button" data-afn-view="history"><i>⌁</i><span>Activity</span><small>Transactions</small></button>
        </nav>
        <section class="afn-workspace">
          <div class="afn-work-main">
            <div class="afn-section-head"><div><span class="afn-overline">WALLET WORKSPACE</span><h2 id="afnSectionTitle">Account overview</h2></div><span class="afn-section-mark">H / 01</span></div>
            <div id="afnNotice" class="afn-notice" hidden></div>
            <div id="afnKycNotice" class="afn-kyc" hidden>Complete KYC verification and activate your account before making financial transactions.</div>
            <section class="afn-view" data-afn-panel="overview">
              <div class="afn-overview-grid">
                <article class="afn-balance-card"><span class="afn-overline">AFN ACCOUNT</span><strong id="afnOverviewBalance">—</strong><small>Afghan Afghani</small><div class="afn-balance-divider"></div><div class="afn-mini-row"><span>Reserved for withdrawals</span><b id="afnOverviewReserved">—</b></div><div class="afn-mini-row"><span>Wallet status</span><b class="afn-green" id="afnWalletStatus">Checking…</b></div></article>
                <article class="afn-rate-card"><span class="afn-overline">LIVE EXCHANGE REFERENCE</span><div class="afn-rate-big"><b id="afnRateBig">—</b><span>AFN / HDC</span></div><p>Rates are configured by HEWAD administrators. Review the fee and final amount before each conversion.</p><button type="button" class="afn-text-button" data-afn-view="convert">Open conversion desk ↗</button></article>
              </div>
              <div class="afn-latest-head"><b>Latest wallet activity</b><button type="button" class="afn-text-button" data-afn-view="history">View all ↗</button></div>
              <div id="afnLatestActivity" class="afn-activity-list"><div class="afn-empty">Loading account activity…</div></div>
            </section>
            <section class="afn-view" data-afn-panel="deposit" hidden>
              <div class="afn-panel-intro"><span class="afn-step">01 / FUND ACCOUNT</span><h3>Deposit AFN</h3><p>Continue to the secure HesabPay checkout. Your wallet is credited only after the verified payment webhook is received.</p></div>
              <form id="afnDepositForm" class="afn-form">
                <label for="afnDepositAmount">Deposit amount <small>AFN</small></label>
                <div class="afn-input-wrap"><input id="afnDepositAmount" type="number" min="1" step="0.01" inputmode="decimal" placeholder="0.00" required><span>AFN</span></div>
                <div class="afn-presets"><button type="button" data-afn-preset="500">500</button><button type="button" data-afn-preset="1000">1,000</button><button type="button" data-afn-preset="2500">2,500</button><button type="button" data-afn-preset="5000">5,000</button></div>
                <div class="afn-policy-line"><span>Minimum</span><b id="afnDepositMin">— AFN</b><span>Per request maximum</span><b id="afnDepositMax">No limit</b></div>
                <button class="afn-primary" type="submit" id="afnDepositSubmit">Continue to HesabPay <span>↗</span></button>
                <div class="afn-secure-note"><i>✓</i> Secure hosted checkout · Automatic payment verification</div>
              </form>
            </section>
            <section class="afn-view" data-afn-panel="withdraw" hidden>
              <div class="afn-panel-intro"><span class="afn-step">02 / PAYOUT REQUEST</span><h3>Withdraw AFN</h3><p>Enter the HesabPay wallet number or payout account where you want to receive your AFN.</p></div>
              <form id="afnWithdrawForm" class="afn-form">
                <label for="afnWithdrawAmount">Withdrawal amount <small>AFN</small></label>
                <div class="afn-input-wrap"><input id="afnWithdrawAmount" type="number" min="1" step="0.01" inputmode="decimal" placeholder="0.00" required><span>AFN</span></div>
                <label for="afnPayoutAccount">HesabPay number / payout account</label><input id="afnPayoutAccount" class="afn-plain-input" type="text" maxlength="120" placeholder="Enter receiving account" required>
                <div class="afn-fee-box"><div><span>Withdrawal fee</span><b id="afnWithdrawFee">—</b></div><div><span>You receive</span><b id="afnWithdrawNet">—</b></div></div>
                <div class="afn-policy-line"><span>Minimum</span><b id="afnWithdrawMin">— AFN</b><span>24-hour limit</span><b id="afnWithdrawDaily">No limit</b></div>
                <button class="afn-primary" type="submit" id="afnWithdrawSubmit">Submit withdrawal request <span>→</span></button>
                <div class="afn-secure-note"><i>✓</i> Amount is reserved while your request is reviewed.</div>
              </form>
            </section>
            <section class="afn-view" data-afn-panel="convert" hidden>
              <div class="afn-panel-intro"><span class="afn-step">03 / EXCHANGE DESK</span><h3>Convert HDC ↔ AFN</h3><p>Move value between your HEWAD COIN balance and your Afghan Afghani wallet.</p></div>
              <form id="afnConvertForm" class="afn-form">
                <div class="afn-direction"><button type="button" class="active" data-afn-direction="HDC_TO_AFN">HDC <span>→</span> AFN</button><button type="button" data-afn-direction="AFN_TO_HDC">AFN <span>→</span> HDC</button></div>
                <label for="afnConvertAmount">Amount to convert</label><div class="afn-input-wrap"><input id="afnConvertAmount" type="number" min="0.00000001" step="any" inputmode="decimal" placeholder="0.00" required><span id="afnConvertAsset">HDC</span></div>
                <div class="afn-convert-summary"><div><span>Available</span><b id="afnConvertAvailable">—</b></div><div><span>Exchange rate</span><b id="afnConvertRate">—</b></div><div><span>Swap fee</span><b id="afnConvertFee">—</b></div><div class="afn-convert-output"><span>You receive</span><b id="afnConvertOutput">—</b></div></div>
                <button class="afn-primary" type="submit" id="afnConvertSubmit">Review conversion <span>⇄</span></button>
              </form>
              <div id="afnConvertConfirm" class="afn-confirm" hidden><b>Confirm this conversion?</b><p id="afnConvertConfirmText"></p><div><button type="button" class="afn-secondary" id="afnConvertCancel">Cancel</button><button type="button" class="afn-primary" id="afnConvertConfirmButton">Confirm conversion</button></div></div>
            </section>
            <section class="afn-view" data-afn-panel="history" hidden>
              <div class="afn-panel-intro"><span class="afn-step">04 / ACCOUNT LEDGER</span><h3>Wallet activity</h3><p>Deposits, payouts and conversions recorded in your HEWAD account.</p></div>
              <div id="afnFullActivity" class="afn-activity-list"><div class="afn-empty">Loading history…</div></div>
            </section>
            <section class="afn-view" data-afn-panel="admin" hidden>
              <div class="afn-panel-intro"><span class="afn-step">OWNER / ADMIN SETTINGS</span><h3>AFN wallet controls</h3><p>Set the conversion rates, service availability, limits and fees. Changes are enforced by Supabase.</p></div>
              <form id="afnRatesForm" class="afn-form afn-admin-form">
                <h4>Exchange rates</h4><label for="afnAdminUsdRate">1 USDT = AFN</label><input id="afnAdminUsdRate" class="afn-plain-input" type="number" min="0.000001" step="0.000001" required>
                <label for="afnAdminHdcRate">1 HDC = USDT</label><input id="afnAdminHdcRate" class="afn-plain-input" type="number" min="0.00000001" step="0.00000001" required><button class="afn-primary" type="submit">Save exchange rates</button>
              </form>
              <form id="afnPolicyForm" class="afn-form afn-admin-form">
                <h4>Deposit controls</h4><label class="afn-check"><input id="afnDepositEnabled" type="checkbox"> Enable AFN deposits</label>
                <label for="afnAdminDepositMin">Minimum deposit (AFN)</label><input id="afnAdminDepositMin" class="afn-plain-input" type="number" min="0" step="0.01">
                <label for="afnAdminDepositMax">Maximum per deposit (0 = no limit)</label><input id="afnAdminDepositMax" class="afn-plain-input" type="number" min="0" step="0.01">
                <label for="afnAdminDepositDaily">Rolling 24-hour deposit limit (0 = no limit)</label><input id="afnAdminDepositDaily" class="afn-plain-input" type="number" min="0" step="0.01">
                <h4>Withdrawal controls</h4><label class="afn-check"><input id="afnWithdrawEnabled" type="checkbox"> Enable AFN withdrawals</label>
                <label for="afnAdminWithdrawMin">Minimum withdrawal (AFN)</label><input id="afnAdminWithdrawMin" class="afn-plain-input" type="number" min="0" step="0.01">
                <label for="afnAdminWithdrawMax">Maximum per withdrawal (0 = no limit)</label><input id="afnAdminWithdrawMax" class="afn-plain-input" type="number" min="0" step="0.01">
                <label for="afnAdminWithdrawDaily">Rolling 24-hour withdrawal limit (0 = no limit)</label><input id="afnAdminWithdrawDaily" class="afn-plain-input" type="number" min="0" step="0.01">
                <label for="afnAdminWithdrawFee">Withdrawal fee (%)</label><input id="afnAdminWithdrawFee" class="afn-plain-input" type="number" min="0" max="100" step="0.01">
                <label for="afnAdminSwapFee">HDC / AFN conversion fee (%)</label><input id="afnAdminSwapFee" class="afn-plain-input" type="number" min="0" max="100" step="0.01"><button class="afn-primary" type="submit">Save wallet policies</button>
              </form>
            </section>
          </div>
          <aside class="afn-work-side">
            <div class="afn-side-heading"><span class="afn-overline">ACCOUNT SNAPSHOT</span><b>01</b></div>
            <div class="afn-side-item"><span>AFN wallet</span><b id="afnSideBalance">—</b></div><div class="afn-side-item"><span>HDC wallet</span><b id="afnSideHdc">—</b></div><div class="afn-side-item"><span>Swap fee</span><b id="afnSideSwapFee">—</b></div>
            <div class="afn-side-rule"></div><div class="afn-side-heading"><span class="afn-overline">SERVICE STATUS</span><b>02</b></div>
            <div class="afn-service-status"><i id="afnDepositDot"></i><span>HesabPay deposits</span><b id="afnDepositStatus">Checking</b></div><div class="afn-service-status"><i id="afnWithdrawDot"></i><span>AFN withdrawals</span><b id="afnWithdrawStatus">Checking</b></div>
            <div class="afn-side-note">Payments are credited only after server-side verification. Browser redirects alone never update your balance. HesabPay merchant credentials and verified redirect URLs must be configured in Supabase before checkout can start.</div><button type="button" class="afn-admin-link" id="afnAdminLink" hidden>⚙ Admin wallet settings</button>
          </aside>
        </section>
      </main>
      <footer class="afn-footer"><span>HEWAD COIN / FINANCIAL DESK</span><span>SECURE · AUDITED · MEMBER CONTROLLED</span></footer>
    </div>
    <div class="afn-modal" id="afnModal" hidden><div><h3 id="afnModalTitle">Confirm action</h3><p id="afnModalText"></p><button type="button" id="afnModalClose">Close</button></div></div>`;
  document.body.appendChild(root);

  var css = document.createElement('style');
  css.id = 'hwc-afn-wallet-style';
  css.textContent = `
    #hwcAfnWalletRoot{position:fixed;inset:0;z-index:1000001;display:none;overflow:auto;background:#080f0d;color:#f1f3ed;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;padding:env(safe-area-inset-top) 18px calc(22px + env(safe-area-inset-bottom));box-sizing:border-box}
    #hwcAfnWalletRoot.open{display:block}#hwcAfnWalletRoot *{box-sizing:border-box}
    #hwcAfnWalletRoot .afn-frame{width:min(100%,1080px);margin:auto}
    #hwcAfnWalletRoot .afn-top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:17px 0 21px;border-bottom:1px solid #27362f}
    #hwcAfnWalletRoot .afn-back{border:1px solid #35443a;border-radius:8px;padding:9px 12px;background:#111c17;color:#c8d1c8;font-size:11px}
    #hwcAfnWalletRoot .afn-brand{display:flex;align-items:center;gap:10px}
    #hwcAfnWalletRoot .afn-brand i{display:grid;place-items:center;width:39px;height:39px;border:1px solid #d4ad55;border-radius:11px;background:linear-gradient(145deg,#e5c878,#987022);color:#172017;font-size:23px;font-style:normal;font-weight:950}
    #hwcAfnWalletRoot .afn-brand b{display:block;color:#e9c86f;font-size:13px;letter-spacing:3px}
    #hwcAfnWalletRoot .afn-brand small{display:block;margin-top:3px;color:#92a59a;font-size:8px;letter-spacing:2px}
    #hwcAfnWalletRoot .afn-live{display:flex;align-items:center;gap:7px;color:#a7c6b3;font-size:9px;letter-spacing:1px}
    #hwcAfnWalletRoot .afn-live i,#hwcAfnWalletRoot .afn-service-status i{width:7px;height:7px;border-radius:50%;background:#54d49a;box-shadow:0 0 10px #54d49a66}
    #hwcAfnWalletRoot .afn-command{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 245px;gap:25px;align-items:center;overflow:hidden;margin:22px 0 12px;padding:27px 31px;border:1px solid #465b4c;border-radius:5px 28px 5px 28px;background:linear-gradient(110deg,#18392a 0%,#12251c 56%,#111d19 100%);box-shadow:0 18px 45px #0006}
    #hwcAfnWalletRoot .afn-command:after{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:#d5b35f}
    #hwcAfnWalletRoot .afn-overline{color:#c7ad6a;font-size:9px;font-weight:850;letter-spacing:2px}
    #hwcAfnWalletRoot .afn-command h1{margin:8px 0 4px;font-size:36px;letter-spacing:-1px;font-weight:850}
    #hwcAfnWalletRoot .afn-command h1 em{color:#dfbd69;font-style:normal}
    #hwcAfnWalletRoot .afn-command p{max-width:510px;margin:0;color:#b3c2b7;font-size:11px;line-height:1.6}
    #hwcAfnWalletRoot .afn-balance-line{display:flex;align-items:end;justify-content:space-between;gap:12px;max-width:560px;margin-top:23px}
    #hwcAfnWalletRoot .afn-balance-line span{color:#9bb4a3;font-size:9px;letter-spacing:1.5px}
    #hwcAfnWalletRoot .afn-balance-line b{color:#f1d78d;font-size:clamp(24px,5vw,37px);font-variant-numeric:tabular-nums}
    #hwcAfnWalletRoot .afn-command-foot{display:flex;gap:20px;margin-top:11px;color:#93a99a;font-size:9px}
    #hwcAfnWalletRoot .afn-command-foot b{color:#e0e6dc;font-weight:700}
    #hwcAfnWalletRoot .afn-orbit{position:relative;display:grid;place-items:center;width:220px;height:180px;justify-self:center}
    #hwcAfnWalletRoot .afn-orbit-ring{position:absolute;width:168px;height:168px;border:1px solid #d3b66d55;border-radius:50%;box-shadow:0 0 0 13px #d3b66d0b,0 0 0 28px #d3b66d08}
    #hwcAfnWalletRoot .afn-orbit-ring:before,#hwcAfnWalletRoot .afn-orbit-ring:after{content:"";position:absolute;inset:17px;border:1px dashed #c8ad6a55;border-radius:50%}
    #hwcAfnWalletRoot .afn-orbit-ring:after{inset:37px;border-style:solid;border-color:#e5d08d44}
    #hwcAfnWalletRoot .afn-orbit-core{z-index:1;display:grid;place-content:center;width:94px;height:94px;border:1px solid #d9bb6d;border-radius:50%;background:radial-gradient(circle at 35% 25%,#526c4c,#1a3325 65%,#101a15);box-shadow:0 0 32px #d5b35f22;text-align:center}
    #hwcAfnWalletRoot .afn-orbit-core b{color:#f0d78d;font-size:23px;letter-spacing:2px}
    #hwcAfnWalletRoot .afn-orbit-core small{margin-top:4px;color:#a9c0aa;font-size:7px;letter-spacing:1px}
    #hwcAfnWalletRoot .afn-orbit-dot{position:absolute;top:15px;right:40px;width:10px;height:10px;border-radius:50%;background:#e5c36e;box-shadow:0 0 16px #e5c36e}
    #hwcAfnWalletRoot .afn-stat-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:0;border:1px solid #293a31;background:#0e1713}
    #hwcAfnWalletRoot .afn-stat-strip>div{padding:15px 18px;border-right:1px solid #293a31}
    #hwcAfnWalletRoot .afn-stat-strip>div:last-child{border-right:0}
    #hwcAfnWalletRoot .afn-stat-strip span{display:block;color:#8ea397;font-size:8px;letter-spacing:1.5px}
    #hwcAfnWalletRoot .afn-stat-strip b{display:block;margin:6px 0 3px;color:#e9d18d;font-size:17px;font-variant-numeric:tabular-nums}
    #hwcAfnWalletRoot .afn-stat-strip small{color:#778d7e;font-size:9px}
    #hwcAfnWalletRoot .afn-ops{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}
    #hwcAfnWalletRoot .afn-ops button{display:grid;grid-template-columns:39px 1fr;grid-template-rows:1fr 1fr;align-items:center;column-gap:9px;min-width:0;padding:12px;border:1px solid #35443a;border-radius:4px 14px 4px 14px;background:#111b16;color:#e8eee8;text-align:left}
    #hwcAfnWalletRoot .afn-ops button>i{grid-row:1/3;display:grid;place-items:center;width:36px;height:36px;border:1px solid #9c854a;border-radius:10px;background:#202c22;color:#e7c66f;font-size:20px;font-style:normal}
    #hwcAfnWalletRoot .afn-ops button>span{font-size:11px;font-weight:850}
    #hwcAfnWalletRoot .afn-ops button>small{color:#8fa294;font-size:8px}
    #hwcAfnWalletRoot .afn-ops button:hover,#hwcAfnWalletRoot .afn-ops button:focus{border-color:#d5b35f;background:#18271e}
    #hwcAfnWalletRoot .afn-workspace{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:13px;align-items:start}
    #hwcAfnWalletRoot .afn-work-main,#hwcAfnWalletRoot .afn-work-side{min-width:0;border:1px solid #293a31;background:#0d1511}
    #hwcAfnWalletRoot .afn-work-main{padding:20px}#hwcAfnWalletRoot .afn-work-side{padding:18px 16px}
    #hwcAfnWalletRoot .afn-section-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;padding-bottom:13px;border-bottom:1px solid #293a31}
    #hwcAfnWalletRoot .afn-section-head h2{margin:5px 0 0;font-size:18px}
    #hwcAfnWalletRoot .afn-section-mark{color:#738879;font-size:10px;letter-spacing:1px}
    #hwcAfnWalletRoot .afn-overview-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
    #hwcAfnWalletRoot .afn-balance-card,#hwcAfnWalletRoot .afn-rate-card{min-width:0;padding:17px;border:1px solid #35473a;background:linear-gradient(145deg,#14231a,#101914)}
    #hwcAfnWalletRoot .afn-balance-card>strong{display:block;margin:17px 0 3px;color:#f0d78d;font-size:27px;overflow-wrap:anywhere}
    #hwcAfnWalletRoot .afn-balance-card>small{color:#829a89;font-size:9px}
    #hwcAfnWalletRoot .afn-balance-divider{height:1px;margin:14px 0;background:#314237}
    #hwcAfnWalletRoot .afn-mini-row{display:flex;justify-content:space-between;gap:8px;margin-top:8px;color:#94a798;font-size:9px}
    #hwcAfnWalletRoot .afn-mini-row b{color:#d9e4d9}#hwcAfnWalletRoot .afn-green{color:#72dca5!important}
    #hwcAfnWalletRoot .afn-rate-big{margin:18px 0 7px}#hwcAfnWalletRoot .afn-rate-big b{display:block;color:#e9ce7e;font-size:27px}
    #hwcAfnWalletRoot .afn-rate-big span{color:#8ba090;font-size:9px;letter-spacing:1px}
    #hwcAfnWalletRoot .afn-rate-card p{color:#94a598;font-size:10px;line-height:1.6}
    #hwcAfnWalletRoot .afn-text-button{padding:0;border:0;background:none;color:#e5c36e;font-size:10px;font-weight:800}
    #hwcAfnWalletRoot .afn-latest-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:19px 0 8px}
    #hwcAfnWalletRoot .afn-latest-head>b{font-size:12px}
    #hwcAfnWalletRoot .afn-panel-intro{margin-bottom:18px;padding:4px 0 15px;border-bottom:1px solid #2b3b31}
    #hwcAfnWalletRoot .afn-step{color:#d6b760;font-size:9px;font-weight:850;letter-spacing:1.8px}
    #hwcAfnWalletRoot .afn-panel-intro h3{margin:8px 0 5px;font-size:21px}
    #hwcAfnWalletRoot .afn-panel-intro p{max-width:560px;margin:0;color:#96a99b;font-size:10px;line-height:1.65}
    #hwcAfnWalletRoot .afn-form{max-width:580px}
    #hwcAfnWalletRoot .afn-form label{display:block;margin:14px 0 7px;color:#c7d2c8;font-size:10px;font-weight:800}
    #hwcAfnWalletRoot .afn-form label small{float:right;color:#d8bd72}
    #hwcAfnWalletRoot .afn-input-wrap{display:flex;align-items:center;gap:8px;padding:11px 13px;border:1px solid #4b5d4e;background:#09100c}
    #hwcAfnWalletRoot .afn-input-wrap input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:#f2e3b4;font-size:25px;font-weight:750}
    #hwcAfnWalletRoot .afn-input-wrap span{color:#d6b960;font-size:10px;font-weight:900}
    #hwcAfnWalletRoot .afn-plain-input{width:100%;padding:12px;border:1px solid #435446;border-radius:2px;background:#09100c;color:#f1f4ed;font-size:13px}
    #hwcAfnWalletRoot .afn-presets{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}
    #hwcAfnWalletRoot .afn-presets button{padding:7px 12px;border:1px solid #405342;background:#17251b;color:#d9c47e;font-size:10px}
    #hwcAfnWalletRoot .afn-policy-line{display:grid;grid-template-columns:1fr auto;gap:7px 10px;margin:14px 0;padding:11px 12px;border:1px solid #2c3b31;background:#101a14;font-size:9px}
    #hwcAfnWalletRoot .afn-policy-line span{color:#90a193}#hwcAfnWalletRoot .afn-policy-line b{text-align:right;color:#e2d5a6}
    #hwcAfnWalletRoot .afn-primary,#hwcAfnWalletRoot .afn-secondary{display:inline-flex;align-items:center;justify-content:center;gap:12px;min-height:43px;padding:12px 16px;border:0;border-radius:2px 11px 2px 11px;font-size:10px;font-weight:900;cursor:pointer}
    #hwcAfnWalletRoot .afn-primary{width:100%;background:linear-gradient(110deg,#e6cb7c,#bd933d);color:#1b2118}
    #hwcAfnWalletRoot .afn-secondary{background:#26342a;color:#e1e9e0}#hwcAfnWalletRoot .afn-primary:disabled{opacity:.45;cursor:not-allowed}
    #hwcAfnWalletRoot .afn-secure-note{display:flex;align-items:center;gap:7px;margin-top:12px;color:#7f9987;font-size:9px}
    #hwcAfnWalletRoot .afn-secure-note i{display:grid;place-items:center;width:16px;height:16px;border-radius:50%;background:#183b2a;color:#7ce2a9;font-size:10px;font-style:normal}
    #hwcAfnWalletRoot .afn-fee-box{margin:14px 0;padding:12px;border:1px solid #334538;background:#111d15}
    #hwcAfnWalletRoot .afn-fee-box>div,#hwcAfnWalletRoot .afn-convert-summary>div{display:flex;justify-content:space-between;gap:12px;margin:6px 0;font-size:10px}
    #hwcAfnWalletRoot .afn-fee-box span,#hwcAfnWalletRoot .afn-convert-summary span{color:#92a497}
    #hwcAfnWalletRoot .afn-fee-box b,#hwcAfnWalletRoot .afn-convert-summary b{color:#e2d18e;text-align:right}
    #hwcAfnWalletRoot .afn-direction{display:flex;gap:7px;margin:13px 0}
    #hwcAfnWalletRoot .afn-direction button{flex:1;padding:11px;border:1px solid #35483a;background:#111b15;color:#a8b9aa;font-size:10px;font-weight:850}
    #hwcAfnWalletRoot .afn-direction button.active{border-color:#d6b65f;background:#263222;color:#f0d78d}
    #hwcAfnWalletRoot .afn-direction span{padding:0 6px;color:#e4c66f}
    #hwcAfnWalletRoot .afn-convert-summary{margin:14px 0;padding:12px;border:1px solid #314236;background:#101a14}
    #hwcAfnWalletRoot .afn-convert-output{padding-top:10px;border-top:1px solid #304034}
    #hwcAfnWalletRoot .afn-convert-output b{color:#6ee0a2!important;font-size:17px}
    #hwcAfnWalletRoot .afn-confirm{margin-top:13px;padding:15px;border:1px solid #9a7b3d;background:#1b241a}
    #hwcAfnWalletRoot .afn-confirm>p{color:#b4c3b5;font-size:10px;line-height:1.5}
    #hwcAfnWalletRoot .afn-confirm>div{display:flex;gap:8px}#hwcAfnWalletRoot .afn-confirm>div>*{flex:1}
    #hwcAfnWalletRoot .afn-activity-list{display:grid;gap:7px}
    #hwcAfnWalletRoot .afn-activity{display:grid;grid-template-columns:34px minmax(0,1fr) auto;align-items:center;gap:10px;padding:10px;border:1px solid #27372e;background:#101a14}
    #hwcAfnWalletRoot .afn-activity-icon{display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:#1d3023;color:#dfc36f;font-size:15px}
    #hwcAfnWalletRoot .afn-activity-copy{min-width:0}#hwcAfnWalletRoot .afn-activity-copy b{display:block;overflow:hidden;color:#dce7dc;font-size:10px;text-overflow:ellipsis;white-space:nowrap}
    #hwcAfnWalletRoot .afn-activity-copy small{display:block;margin-top:3px;color:#829889;font-size:8px}
    #hwcAfnWalletRoot .afn-activity-amount{text-align:right;color:#e4d28e;font-size:10px;font-weight:850}
    #hwcAfnWalletRoot .afn-activity-amount.positive{color:#6cdda0}#hwcAfnWalletRoot .afn-activity-amount.negative{color:#e9a17f}
    #hwcAfnWalletRoot .afn-empty{padding:22px 10px;text-align:center;color:#7e9585;font-size:10px}
    #hwcAfnWalletRoot .afn-notice,#hwcAfnWalletRoot .afn-kyc{margin:10px 0;padding:11px;border:1px solid #5e5030;background:#211e14;color:#e8d39a;font-size:10px;line-height:1.55}
    #hwcAfnWalletRoot .afn-notice.error{border-color:#713c3c;background:#261718;color:#ffb2a8}
    #hwcAfnWalletRoot .afn-work-side .afn-side-heading{display:flex;justify-content:space-between;margin:2px 0 13px;color:#c5a95e}
    #hwcAfnWalletRoot .afn-side-heading>b{color:#718778;font-size:9px}
    #hwcAfnWalletRoot .afn-side-item{display:flex;justify-content:space-between;gap:8px;margin:12px 0;font-size:9px}
    #hwcAfnWalletRoot .afn-side-item span{color:#91a396}#hwcAfnWalletRoot .afn-side-item b{color:#e5d18d;text-align:right}
    #hwcAfnWalletRoot .afn-side-rule{height:1px;margin:18px 0;background:#2a3b30}
    #hwcAfnWalletRoot .afn-service-status{display:grid;grid-template-columns:9px 1fr auto;align-items:center;gap:7px;margin:12px 0;font-size:9px}
    #hwcAfnWalletRoot .afn-service-status i{background:#647267;box-shadow:none}
    #hwcAfnWalletRoot .afn-service-status i.ready{background:#59d79a;box-shadow:0 0 10px #59d79a66}
    #hwcAfnWalletRoot .afn-service-status i.off{background:#c17e5e}
    #hwcAfnWalletRoot .afn-service-status span{color:#a8b7aa}#hwcAfnWalletRoot .afn-service-status b{color:#d7c27c;font-size:8px}
    #hwcAfnWalletRoot .afn-side-note{margin-top:17px;padding:10px;border-left:2px solid #b9984d;background:#142018;color:#82998a;font-size:9px;line-height:1.6}
    #hwcAfnWalletRoot .afn-admin-link{width:100%;margin-top:14px;padding:10px;border:1px solid #705a2e;background:#211e15;color:#e6c875;font-size:9px}
    #hwcAfnWalletRoot .afn-admin-form{margin:13px 0 19px;padding:15px;border:1px solid #34463a;background:#111b15}
    #hwcAfnWalletRoot .afn-admin-form h4{margin:0 0 10px;color:#e4ca7a;font-size:12px}
    #hwcAfnWalletRoot .afn-admin-form h4:not(:first-child){margin-top:22px;padding-top:14px;border-top:1px solid #334236}
    #hwcAfnWalletRoot .afn-check{display:flex!important;align-items:center;gap:8px}
    #hwcAfnWalletRoot .afn-check input{accent-color:#d8b95e}
    #hwcAfnWalletRoot .afn-footer{display:flex;justify-content:space-between;gap:10px;margin-top:18px;padding:13px 2px;color:#657d6c;font-size:8px;letter-spacing:1.4px}
    #hwcAfnWalletRoot .afn-modal{position:fixed;inset:0;z-index:5;display:grid;place-items:center;padding:16px;background:#000c}
    #hwcAfnWalletRoot .afn-modal[hidden]{display:none}
    #hwcAfnWalletRoot .afn-modal>div{width:min(100%,370px);padding:20px;border:1px solid #816b39;background:#142019}
    #hwcAfnWalletRoot .afn-modal h3{margin:0 0 8px;color:#e8ce82}
    #hwcAfnWalletRoot .afn-modal p{color:#b3c1b5;font-size:11px;line-height:1.6}
    #hwcAfnWalletRoot .afn-modal button{width:100%;padding:11px;border:0;background:#d7b65e;color:#1a2018;font-weight:850}
    #hwcAfnWalletRoot [hidden]{display:none!important}
    @media(max-width:760px){#hwcAfnWalletRoot{padding-left:11px;padding-right:11px}#hwcAfnWalletRoot .afn-command{grid-template-columns:minmax(0,1fr) 120px;padding:20px 17px;gap:5px}#hwcAfnWalletRoot .afn-orbit{width:120px;height:130px;transform:scale(.72)}#hwcAfnWalletRoot .afn-workspace{grid-template-columns:minmax(0,1fr)}#hwcAfnWalletRoot .afn-work-side{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}#hwcAfnWalletRoot .afn-side-rule{display:none}#hwcAfnWalletRoot .afn-side-note{grid-column:1/-1}#hwcAfnWalletRoot .afn-admin-link{grid-column:1/-1}}
    @media(max-width:500px){#hwcAfnWalletRoot{padding-left:11px;padding-right:11px}#hwcAfnWalletRoot .afn-top{padding:12px 0 14px}#hwcAfnWalletRoot .afn-back{padding:8px 9px}#hwcAfnWalletRoot .afn-back span{display:none}#hwcAfnWalletRoot .afn-live{font-size:7px}#hwcAfnWalletRoot .afn-command{grid-template-columns:minmax(0,1fr);padding:19px 16px}#hwcAfnWalletRoot .afn-command h1{font-size:29px}#hwcAfnWalletRoot .afn-orbit{position:absolute;right:-20px;top:14px;opacity:.18;transform:scale(.75)}#hwcAfnWalletRoot .afn-balance-line{align-items:start;flex-direction:column;gap:5px}#hwcAfnWalletRoot .afn-command-foot{gap:12px;flex-wrap:wrap}#hwcAfnWalletRoot .afn-stat-strip{grid-template-columns:1fr 1fr}#hwcAfnWalletRoot .afn-stat-strip>div{padding:12px;border-bottom:1px solid #293a31}#hwcAfnWalletRoot .afn-stat-strip>div:nth-child(2){border-right:0}#hwcAfnWalletRoot .afn-stat-strip>div:last-child{grid-column:1/-1;border-bottom:0}#hwcAfnWalletRoot .afn-stat-strip b{font-size:14px}#hwcAfnWalletRoot .afn-ops{grid-template-columns:1fr 1fr}#hwcAfnWalletRoot .afn-ops button{padding:10px}#hwcAfnWalletRoot .afn-work-main{padding:13px}#hwcAfnWalletRoot .afn-overview-grid{grid-template-columns:1fr}#hwcAfnWalletRoot .afn-work-side{grid-template-columns:1fr 1fr;padding:13px}#hwcAfnWalletRoot .afn-footer{flex-direction:column}#hwcAfnWalletRoot .afn-activity{grid-template-columns:30px minmax(0,1fr) auto;gap:7px}}
  `;
  document.head.appendChild(css);

  var $ = function (id) { return root.querySelector('#' + id); };
  var state = { user: null, profile: null, wallet: null, rates: null, policy: null, direction: 'HDC_TO_AFN', pendingSwap: null, busy: false };
  function esc(value) { return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function fmt(value, digits) { return Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: digits == null ? 2 : digits }); }
  function num(id) { return Number($(id).value || 0); }
  function notice(message, error) { var el = $('afnNotice'); el.hidden = !message; el.className = 'afn-notice' + (error ? ' error' : ''); el.textContent = message || ''; }
  function say(message) { if (typeof window.showNotice === 'function') window.showNotice(message); else window.alert(message); }
  function available(asset) {
    var w = state.wallet || {};
    if (asset === 'AFN') return Math.max(0, Number(w.balance_afn || 0) - Number(w.reserved_afn || 0) - Number(w.staked_afn || 0));
    return Math.max(0, Number(w.balance_hwc || 0) - Number(w.reserved_hwc || 0) - Number(w.staked_hwc || 0));
  }
  function rateHdcAfn() { return Number(state.rates && state.rates.hdc_to_afn || 0); }
  function feeSwap() { return Number(state.rates && state.rates.swap_fee_percent || 1); }
  function showView(view) {
    root.querySelectorAll('[data-afn-panel]').forEach(function (panel) { panel.hidden = panel.getAttribute('data-afn-panel') !== view; });
    var titles = { overview: 'Account overview', deposit: 'Deposit AFN', withdraw: 'Withdraw AFN', convert: 'HDC / AFN exchange', history: 'Wallet activity', admin: 'AFN wallet controls' };
    $('afnSectionTitle').textContent = titles[view] || 'Account overview';
    notice('');
    if (view === 'convert') calcConvert();
    if (view === 'withdraw') calcWithdraw();
  }
  function setDot(id, ready, labelId, on, off) {
    var dot = $(id), label = $(labelId);
    dot.className = ready ? 'ready' : 'off';
    label.textContent = ready ? on : off;
  }
  function renderBalances() {
    var afn = available('AFN'), hdc = available('HDC'), w = state.wallet || {};
    $('afnBalance').textContent = fmt(afn, 2) + ' AFN';
    $('afnHdc').textContent = fmt(hdc, 8) + ' HDC';
    $('afnOverviewBalance').textContent = fmt(afn, 2);
    $('afnReserved').textContent = fmt(w.reserved_afn || 0, 2) + ' AFN';
    $('afnOverviewReserved').textContent = fmt(w.reserved_afn || 0, 2) + ' AFN';
    $('afnSideBalance').textContent = fmt(afn, 2) + ' AFN';
    $('afnSideHdc').textContent = fmt(hdc, 8) + ' HDC';
    $('afnUpdated').textContent = w.updated_at ? new Date(w.updated_at).toLocaleTimeString() : '—';
    $('afnWalletStatus').textContent = state.profile && state.profile.account_status === 'active' ? 'ACTIVE' : 'REVIEW';
    $('afnWalletStatus').className = state.profile && state.profile.account_status === 'active' ? 'afn-green' : '';
  }
  function renderRates() {
    var r = state.rates || {}, p = state.policy || {};
    $('afnHdcRate').textContent = rateHdcAfn() > 0 ? fmt(rateHdcAfn(), 6) + ' AFN' : 'Not set';
    $('afnAfnRate').textContent = Number(r.afn_to_hdc || 0) > 0 ? fmt(r.afn_to_hdc, 6) + ' HDC' : 'Not set';
    $('afnRateBig').textContent = rateHdcAfn() > 0 ? fmt(rateHdcAfn(), 6) : 'Not set';
    $('afnSideSwapFee').textContent = fmt(feeSwap(), 2) + '%';
    $('afnDepositMin').textContent = fmt(p.deposit_min_amount, 2) + ' AFN';
    $('afnDepositMax').textContent = Number(p.deposit_max_amount || 0) > 0 ? fmt(p.deposit_max_amount, 2) + ' AFN' : 'No limit';
    $('afnWithdrawMin').textContent = fmt(p.withdrawal_min_amount, 2) + ' AFN';
    $('afnWithdrawDaily').textContent = Number(p.withdrawal_max_24h_amount || 0) > 0 ? fmt(p.withdrawal_max_24h_amount, 2) + ' AFN' : 'No limit';
    $('afnDepositStatus').textContent = p.deposit_enabled ? 'Enabled*' : 'Paused';
    $('afnWithdrawStatus').textContent = p.withdrawal_enabled ? 'Enabled' : 'Paused';
    setDot('afnDepositDot', !!p.deposit_enabled, 'afnDepositStatus', 'Enabled*', 'Paused');
    setDot('afnWithdrawDot', !!p.withdrawal_enabled, 'afnWithdrawStatus', 'Enabled', 'Paused');
    $('afnDepositSubmit').disabled = !p.deposit_enabled;
    $('afnWithdrawSubmit').disabled = !p.withdrawal_enabled;
    $('afnAdminLink').hidden = window.HEWAD_USER_ROLE !== 'admin';
  }
  function calcWithdraw() {
    var amount = num('afnWithdrawAmount'), p = state.policy || {};
    var fee = Math.round(amount * Number(p.withdrawal_fee_percent || 0)) / 100;
    fee = Math.round(fee * 100) / 100;
    $('afnWithdrawFee').textContent = fmt(fee, 2) + ' AFN (' + fmt(p.withdrawal_fee_percent, 2) + '%)';
    $('afnWithdrawNet').textContent = fmt(Math.max(0, amount - fee), 2) + ' AFN';
  }
  function calcConvert() {
    var amount = num('afnConvertAmount'), hdcRate = rateHdcAfn(), feeRate = feeSwap() / 100;
    var from = state.direction === 'HDC_TO_AFN' ? 'HDC' : 'AFN';
    var to = state.direction === 'HDC_TO_AFN' ? 'AFN' : 'HDC';
    var scale = from === 'AFN' ? 2 : 8;
    var fee = Math.round(amount * feeRate * Math.pow(10, scale)) / Math.pow(10, scale);
    var net = Math.max(0, amount - fee), output = to === 'AFN' ? Math.round(net * hdcRate * 100) / 100 : (hdcRate > 0 ? Math.round((net / hdcRate) * 100000000) / 100000000 : 0);
    $('afnConvertAsset').textContent = from;
    $('afnConvertAvailable').textContent = fmt(available(from), from === 'AFN' ? 2 : 8) + ' ' + from;
    $('afnConvertRate').textContent = hdcRate > 0 ? (from === 'HDC' ? '1 HDC = ' + fmt(hdcRate, 6) + ' AFN' : '1 AFN = ' + fmt(1 / hdcRate, 6) + ' HDC') : 'Unavailable';
    $('afnConvertFee').textContent = fmt(fee, from === 'AFN' ? 2 : 8) + ' ' + from + ' (' + fmt(feeSwap(), 2) + '%)';
    $('afnConvertOutput').textContent = fmt(output, to === 'AFN' ? 2 : 8) + ' ' + to;
    $('afnConvertSubmit').disabled = !(amount > 0 && amount <= available(from) && hdcRate > 0) || state.busy;
    return { amount: amount, from: from, to: to, fee: fee, output: output, rate: hdcRate };
  }
  function renderAdmin() {
    if (window.HEWAD_USER_ROLE !== 'admin') return;
    var r = state.rates || {}, p = state.policy || {};
    $('afnAdminUsdRate').value = Number(r.usd_to_afn || 0);
    $('afnAdminHdcRate').value = Number(r.hdc_to_usdt || 0);
    $('afnDepositEnabled').checked = !!p.deposit_enabled;
    $('afnAdminDepositMin').value = Number(p.deposit_min_amount || 0);
    $('afnAdminDepositMax').value = Number(p.deposit_max_amount || 0);
    $('afnAdminDepositDaily').value = Number(p.deposit_max_24h_amount || 0);
    $('afnWithdrawEnabled').checked = !!p.withdrawal_enabled;
    $('afnAdminWithdrawMin').value = Number(p.withdrawal_min_amount || 0);
    $('afnAdminWithdrawMax').value = Number(p.withdrawal_max_amount || 0);
    $('afnAdminWithdrawDaily').value = Number(p.withdrawal_max_24h_amount || 0);
    $('afnAdminWithdrawFee').value = Number(p.withdrawal_fee_percent || 0);
    $('afnAdminSwapFee').value = feeSwap();
  }
  function activityMarkup(item) {
    var positive = Number(item.amount || 0) > 0;
    var amount = (positive ? '+' : '') + fmt(item.amount, item.asset === 'AFN' ? 2 : 8) + ' ' + item.asset;
    var icon = positive ? '↙' : '↗';
    return '<div class="afn-activity"><span class="afn-activity-icon">' + icon + '</span><div class="afn-activity-copy"><b>' + esc(item.title) + '</b><small>' + esc(item.date ? new Date(item.date).toLocaleString() : '—') + ' · ' + esc(item.status || 'completed') + '</small></div><span class="afn-activity-amount ' + (positive ? 'positive' : 'negative') + '">' + esc(amount) + '</span></div>';
  }
  async function loadActivity(userId) {
    var result = await Promise.all([
      db.from('afn_wallet_deposits').select('id,amount,status,created_at,paid_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(15),
      db.from('withdrawal_requests').select('id,amount,status,created_at,fee_amount,net_amount').eq('user_id', userId).eq('asset', 'AFN').order('created_at', { ascending: false }).limit(15),
      db.from('wallet_transactions').select('id,asset,amount,description,status,created_at').eq('user_id', userId).in('asset', ['AFN', 'HDC']).order('created_at', { ascending: false }).limit(30)
    ]);
    result.forEach(function (r) { if (r.error) throw r.error; });
    var items = [];
    (result[0].data || []).forEach(function (x) {
      if (x.status !== 'paid') items.push({ id: x.id, amount: Number(x.amount), asset: 'AFN', title: 'HesabPay deposit · ' + x.status, status: x.status, date: x.created_at });
    });
    (result[1].data || []).forEach(function (x) {
      if (x.status !== 'completed') items.push({ id: x.id, amount: -Number(x.amount), asset: 'AFN', title: 'AFN withdrawal · ' + x.status, status: x.status, date: x.created_at });
    });
    (result[2].data || []).forEach(function (x) {
      if (/AFN Wallet|HesabPay AFN deposit|Withdrawal completed/i.test(x.description || '') || x.asset === 'AFN') {
        items.push({ id: x.id, amount: Number(x.amount), asset: x.asset, title: x.description || 'Wallet transaction', status: x.status, date: x.created_at });
      }
    });
    items.sort(function (a, b) { return new Date(b.date || 0) - new Date(a.date || 0); });
    $('afnLatestActivity').innerHTML = items.slice(0, 4).map(activityMarkup).join('') || '<div class="afn-empty">No wallet activity yet.</div>';
    $('afnFullActivity').innerHTML = items.slice(0, 30).map(activityMarkup).join('') || '<div class="afn-empty">No AFN wallet activity yet.</div>';
  }
  async function refresh() {
    var auth = await db.auth.getUser();
    if (auth.error || !auth.data.user) throw new Error('Please sign in to use the AFN Wallet.');
    state.user = auth.data.user;
    var responses = await Promise.all([
      db.from('profiles').select('kyc_status,account_status').eq('id', state.user.id).maybeSingle(),
      db.from('wallets').select('balance_afn,reserved_afn,staked_afn,balance_hwc,reserved_hwc,staked_hwc,updated_at').eq('user_id', state.user.id).maybeSingle(),
      db.rpc('hwc_afn_wallet_rates'),
      db.rpc('hwc_get_afn_wallet_policy')
    ]);
    responses.forEach(function (r) { if (r.error) throw r.error; });
    state.profile = responses[0].data || {};
    state.wallet = responses[1].data || {};
    state.rates = responses[2].data || {};
    state.policy = responses[3].data || {};
    var kycReady = state.profile.kyc_status === 'approved' && state.profile.account_status === 'active';
    $('afnKycNotice').hidden = kycReady || window.HEWAD_USER_ROLE === 'admin';
    renderBalances(); renderRates(); renderAdmin(); calcWithdraw(); calcConvert();
    await loadActivity(state.user.id);
  }
  async function open() {
    root.classList.add('open');
    showView('overview'); notice('');
    try {
      await refresh();
      if (new URLSearchParams(window.location.search).has('afn_payment')) {
        notice('You returned from the payment gateway. Your wallet balance updates only after the verified HesabPay webhook arrives.');
      }
    } catch (error) { notice(error && error.message ? error.message : 'Could not load your AFN wallet.', true); }
  }
  function close() { root.classList.remove('open'); $('afnModal').hidden = true; $('afnConvertConfirm').hidden = true; }
  function requestKey() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }

  $('afnBack').addEventListener('click', close);
  $('afnModalClose').addEventListener('click', function () { $('afnModal').hidden = true; });
  root.querySelectorAll('[data-afn-view]').forEach(function (button) {
    button.addEventListener('click', function () { showView(button.getAttribute('data-afn-view')); if (button.getAttribute('data-afn-view') === 'admin') renderAdmin(); });
  });
  root.querySelectorAll('[data-afn-preset]').forEach(function (button) {
    button.addEventListener('click', function () { $('afnDepositAmount').value = button.getAttribute('data-afn-preset'); });
  });
  root.querySelectorAll('[data-afn-direction]').forEach(function (button) {
    button.addEventListener('click', function () {
      state.direction = button.getAttribute('data-afn-direction');
      root.querySelectorAll('[data-afn-direction]').forEach(function (b) { b.classList.toggle('active', b === button); });
      $('afnConvertAmount').value = ''; calcConvert();
    });
  });
  $('afnWithdrawAmount').addEventListener('input', calcWithdraw);
  $('afnConvertAmount').addEventListener('input', calcConvert);
  $('afnAdminLink').addEventListener('click', function () { showView('admin'); renderAdmin(); });

  $('afnDepositForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    if (state.busy) return;
    var amount = Math.round(num('afnDepositAmount') * 100) / 100;
    if (!(amount > 0)) return notice('Enter a valid AFN amount.', true);
    state.busy = true; $('afnDepositSubmit').disabled = true; $('afnDepositSubmit').textContent = 'Connecting to HesabPay…';
    try {
      var result = await db.functions.invoke('hewad-afn-hesabpay-checkout', { body: { amount: amount } });
      if (result.error) throw result.error;
      if (!result.data || result.data.success !== true || !result.data.checkout_url) throw new Error(result.data && result.data.error || 'HesabPay checkout is not available.');
      window.top.location.assign(result.data.checkout_url);
    } catch (error) {
      notice(error && error.message ? error.message : 'HesabPay checkout could not start.', true);
      say('HesabPay checkout could not start. ' + (error && error.message ? error.message : ''));
    } finally {
      state.busy = false; $('afnDepositSubmit').disabled = !state.policy.deposit_enabled; $('afnDepositSubmit').innerHTML = 'Continue to HesabPay <span>↗</span>';
    }
  });

  $('afnWithdrawForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    if (state.busy) return;
    var amount = Math.round(num('afnWithdrawAmount') * 100) / 100;
    var account = $('afnPayoutAccount').value.trim();
    if (!(amount > 0) || !account) return notice('Enter the withdrawal amount and receiving account.', true);
    if (amount > available('AFN')) return notice('Insufficient available AFN balance.', true);
    state.busy = true; $('afnWithdrawSubmit').disabled = true; $('afnWithdrawSubmit').textContent = 'Submitting request…';
    try {
      var result = await db.rpc('hwc_afn_withdraw_request', { p_amount: amount, p_account: account, p_request_key: requestKey() });
      if (result.error) throw result.error;
      notice('Your AFN withdrawal request has been submitted. The amount is reserved until the administrator reviews it.');
      $('afnWithdrawAmount').value = ''; $('afnPayoutAccount').value = ''; await refresh();
    } catch (error) { notice(error && error.message ? error.message : 'Withdrawal request failed.', true); }
    finally { state.busy = false; $('afnWithdrawSubmit').disabled = !state.policy.withdrawal_enabled; $('afnWithdrawSubmit').textContent = 'Submit withdrawal request →'; calcWithdraw(); }
  });

  $('afnConvertForm').addEventListener('submit', function (event) {
    event.preventDefault();
    var x = calcConvert();
    if (!(x.amount > 0) || x.amount > available(x.from)) return notice('Enter an amount within your available ' + x.from + ' balance.', true);
    if (!(x.output > 0)) return notice('The exchange rate is unavailable.', true);
    state.pendingSwap = x;
    $('afnConvertConfirmText').textContent = fmt(x.amount, x.from === 'AFN' ? 2 : 8) + ' ' + x.from + ' will be converted to ' + fmt(x.output, x.to === 'AFN' ? 2 : 8) + ' ' + x.to + ', after a ' + fmt(feeSwap(), 2) + '% fee.';
    $('afnConvertConfirm').hidden = false;
  });
  $('afnConvertCancel').addEventListener('click', function () { state.pendingSwap = null; $('afnConvertConfirm').hidden = true; });
  $('afnConvertConfirmButton').addEventListener('click', async function () {
    if (!state.pendingSwap || state.busy) return;
    state.busy = true; $('afnConvertConfirmButton').disabled = true; $('afnConvertConfirmButton').textContent = 'Processing…';
    try {
      var result = await db.rpc('hwc_afn_swap', { p_direction: state.direction, p_amount: state.pendingSwap.amount });
      if (result.error) throw result.error;
      if (!result.data || result.data.success !== true) throw new Error('Conversion was not completed.');
      $('afnConvertConfirm').hidden = true;
      notice('Conversion successful. ' + fmt(result.data.output, result.data.direction === 'HDC_TO_AFN' ? 2 : 8) + ' ' + (result.data.direction === 'HDC_TO_AFN' ? 'AFN' : 'HDC') + ' credited to your wallet.');
      $('afnConvertAmount').value = ''; state.pendingSwap = null; await refresh();
    } catch (error) { $('afnConvertConfirm').hidden = true; notice(error && error.message ? error.message : 'Conversion failed. No balance was changed.', true); }
    finally { state.busy = false; $('afnConvertConfirmButton').disabled = false; $('afnConvertConfirmButton').textContent = 'Confirm conversion'; calcConvert(); }
  });

  $('afnRatesForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    if (window.HEWAD_USER_ROLE !== 'admin' || state.busy) return;
    state.busy = true;
    try {
      var result = await db.rpc('hwc_admin_set_afn_wallet_rates', { p_usd_to_afn: num('afnAdminUsdRate'), p_hdc_to_usdt: num('afnAdminHdcRate') });
      if (result.error) throw result.error;
      notice('AFN wallet exchange rates saved.'); await refresh();
    } catch (error) { notice(error && error.message ? error.message : 'Could not save exchange rates.', true); }
    finally { state.busy = false; }
  });

  $('afnPolicyForm').addEventListener('submit', async function (event) {
    event.preventDefault();
    if (window.HEWAD_USER_ROLE !== 'admin' || state.busy) return;
    state.busy = true;
    try {
      var result = await db.rpc('hwc_admin_update_afn_wallet_policy', {
        p_deposit_enabled: $('afnDepositEnabled').checked,
        p_deposit_min_amount: num('afnAdminDepositMin'),
        p_deposit_max_amount: num('afnAdminDepositMax'),
        p_deposit_max_24h_amount: num('afnAdminDepositDaily'),
        p_withdrawal_enabled: $('afnWithdrawEnabled').checked,
        p_withdrawal_min_amount: num('afnAdminWithdrawMin'),
        p_withdrawal_max_amount: num('afnAdminWithdrawMax'),
        p_withdrawal_max_24h_amount: num('afnAdminWithdrawDaily'),
        p_withdrawal_fee_percent: num('afnAdminWithdrawFee'),
        p_swap_fee_percent: num('afnAdminSwapFee')
      });
      if (result.error) throw result.error;
      notice('AFN wallet policies saved and enforced by the backend.'); await refresh();
    } catch (error) { notice(error && error.message ? error.message : 'Could not save AFN wallet policies.', true); }
    finally { state.busy = false; }
  });

  function addDashboardTile() {
    if (document.querySelector('[data-hwc-afn-wallet-open]')) return true;
    var grid = document.querySelector('#dashboard .dash-grid') || document.querySelector('#dashboard .dash-grid-container');
    if (!grid) return false;
    var button = document.createElement('button');
    button.type = 'button'; button.className = 'dash-tile'; button.setAttribute('data-hwc-afn-wallet-open', '1');
    button.innerHTML = '<span class="dash-icon" aria-hidden="true">؋</span><span class="dash-label">AFN Wallet</span>';
    button.style.cssText = 'border:1px solid #8f7438;background:linear-gradient(145deg,#1b3527,#111b15);color:#ead18a;';
    grid.appendChild(button);
    return true;
  }
  var tileObserver = null;
  function tryTile() { if (addDashboardTile() && tileObserver) tileObserver.disconnect(); }
  tryTile();
  if (!document.querySelector('[data-hwc-afn-wallet-open]') && document.body) {
    tileObserver = new MutationObserver(tryTile);
    tileObserver.observe(document.body, { childList: true, subtree: true });
  }
  document.addEventListener('click', function (event) {
    var tile = event.target && event.target.closest ? event.target.closest('[data-hwc-afn-wallet-open]') : null;
    if (!tile) return;
    event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); open();
  }, true);
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && root.classList.contains('open')) close(); });
  window.openHwcAfnWallet = open;
})();
