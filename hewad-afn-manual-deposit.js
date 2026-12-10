/* HEWAD COIN — Manual AFN payment receipt flow. Isolated from USDT/BSC deposits. */
(function () {
  'use strict';
  if (window.__HWC_AFN_MANUAL_DEPOSIT__) return;
  window.__HWC_AFN_MANUAL_DEPOSIT__ = true;

  var db = window.hwcSupabase || (typeof hwcSupabase !== 'undefined' ? hwcSupabase : null) || null;
  if (!db || !db.rpc || !db.storage) {
    console.error('HEWAD AFN deposit: Supabase client is not ready.');
    window.__HWC_AFN_MANUAL_DEPOSIT__ = false;
    return;
  }

  var RECIPIENT = '0766484932';
  var BUCKET = 'afn-hdc-deposit-proofs';
  var FEE_AFN = 0;
  var state = { step: 1, user: null, rate: 0, amount: 0, receipt: null, transactionId: '', request: null, busy: false, admin: false };

  var root = document.createElement('section');
  root.id = 'hwcAfnManualDeposit';
  root.setAttribute('aria-label', 'HEWAD COIN AFN Deposit');
  root.innerHTML = `
    <div class="amd-shell">
      <header class="amd-header">
        <button type="button" class="amd-back" id="amdBack">← <span>Dashboard</span></button>
        <div class="amd-brand"><span class="amd-logo">H</span><span><b>HEWAD COIN</b><small>AFN PAYMENT DESK</small></span></div>
        <button type="button" class="amd-admin-link" id="amdAdminOpen" hidden>Admin review</button>
      </header>
      <main>
        <section class="amd-progress-card">
          <h1>افغاني حساب ته پیسې جمع کړئ</h1>
          <div class="amd-progress" aria-label="Deposit steps">
            <div class="amd-step" data-amd-step="1"><b class="amd-step-number">1</b><span>حساب انتخاب</span></div>
            <i class="amd-arrow" aria-hidden="true">➜</i>
            <div class="amd-step" data-amd-step="2"><b class="amd-step-number">2</b><span>پیسې لېږل</span></div>
            <i class="amd-arrow" aria-hidden="true">➜</i>
            <div class="amd-step" data-amd-step="3"><b class="amd-step-number">3</b><span>تایید</span></div>
          </div>
        </section>

        <div class="amd-notice" id="amdNotice" role="status" hidden></div>
        <section class="amd-panel" id="amdStepOne">
          <div class="amd-panel-title"><span>01</span><div><h2>د تادیې حساب انتخاب کړئ</h2><p>د افغانیو د تادیې لپاره HesabPay وټاکئ.</p></div></div>
          <div class="amd-payment-choice">
            <span class="amd-hesab-icon">H</span>
            <div><b>HesabPay</b><small>AFN · Afghan Afghani</small></div>
            <strong>✓</strong>
          </div>
          <form id="amdAmountForm">
            <label for="amdAmount">د افغانیو مقدار ولیکئ</label>
            <div class="amd-amount-input"><input id="amdAmount" type="number" min="1" max="1000000000" step="0.01" inputmode="decimal" placeholder="1,000" required><span>AFN</span></div>
            <div class="amd-presets"><button type="button" data-amd-preset="500">500</button><button type="button" data-amd-preset="1000">1,000</button><button type="button" data-amd-preset="2000">2,000</button><button type="button" data-amd-preset="5000">5,000</button></div>
            <div class="amd-calculation">
              <div><span>یو کوین قیمت</span><b class="amd-white" id="amdCoinPrice">د نرخ لوستل…</b></div>
              <div><span>فیس</span><b class="amd-red" id="amdFee">0 AFN</b></div>
              <div><span>مقدار</span><b class="amd-green" id="amdAmountSummary">0 AFN</b></div>
            </div>
            <div class="amd-receive"><span>تاسو ته رسېدونکي HDC</span><b id="amdHdcExpected">— HDC</b></div>
            <button type="submit" class="amd-primary" id="amdContinue">د HesabPay له لارې پیسې ورکړئ <span>→</span></button>
          </form>
        </section>

        <section class="amd-panel" id="amdStepTwo" hidden>
          <div class="amd-panel-title"><span>02</span><div><h2>پیسې ولېږئ</h2><p>لاندې HesabPay شمېرې ته ټاکل شوې اندازه ولېږئ.</p></div></div>
          <div class="amd-hesab-card">
            <div class="amd-hesab-heading"><span class="amd-hesab-icon">H</span><div><b>HesabPay</b><small>OFFICIAL PAYMENT NUMBER</small></div></div>
            <div class="amd-recipient"><strong id="amdRecipientNumber">0766484932</strong><button type="button" id="amdCopyNumber">کاپي <span>▣</span></button></div>
            <div class="amd-payment-amount"><span>د تادیې مقدار</span><b id="amdPaymentAmount">0 AFN</b></div>
          </div>
          <label class="amd-upload-label" for="amdReceipt">د تادیې سکرین‌شاټ پورته کړئ</label>
          <label class="amd-upload" for="amdReceipt" id="amdUploadBox">
            <span class="amd-upload-icon">⇧</span><b id="amdUploadTitle">د رسید انځور انتخاب کړئ</b><small>JPG، PNG یا WEBP · تر 5MB پورې</small>
            <input id="amdReceipt" type="file" accept="image/jpeg,image/png,image/webp">
          </label>
          <div class="amd-preview" id="amdPreview" hidden><img id="amdPreviewImage" alt="Payment receipt preview"><div><b id="amdFileName"></b><small>رسید انتخاب شو</small></div><button type="button" id="amdRemoveReceipt" aria-label="Remove receipt">×</button></div>
          <div class="amd-hint" id="amdAiAnalysis" hidden aria-live="polite">د رسید AI تحلیل پیل کېږي…</div>
          <div class="amd-hint">د پیسو له لېږلو وروسته د تادیې رسید حتمي پورته کړئ. ستاسو HDC به د اډمین له تایید مخکې نه اضافه کېږي.</div>
          <div class="amd-actions"><button type="button" class="amd-secondary" id="amdBackOne">بېرته</button><button type="button" class="amd-primary" id="amdToConfirm" disabled>بل پړاو <span>→</span></button></div>
        </section>

        <section class="amd-panel" id="amdStepThree" hidden>
          <div class="amd-panel-title"><span>03</span><div><h2>د غوښتنې وروستی تایید</h2><p>له استولو مخکې ټول معلومات وګورئ.</p></div></div>
          <div class="amd-review-summary">
            <div><span>تادیاتي حساب</span><b>HesabPay</b></div>
            <div><span>د ترلاسه کوونکي شمېره</span><b>0766484932</b></div>
            <div><span>یو کوین قیمت</span><b class="amd-white" id="amdReviewRate">—</b></div>
            <div><span>فیس</span><b class="amd-red" id="amdReviewFee">0 AFN</b></div>
            <div><span>مقدار</span><b class="amd-green" id="amdReviewAmount">— AFN</b></div>
            <div><span>اټکلي HDC</span><b class="amd-green" id="amdReviewHdc">— HDC</b></div>
            <div><span>رسید</span><b id="amdReviewReceipt">—</b></div>
          </div>
          <div class="amd-hint">په تایید سره ستاسو غوښتنه اډمین ته استول کېږي. د اډمین تر منظورۍ وروسته به HDC ستاسو حساب ته اضافه شي.</div>
          <div class="amd-actions"><button type="button" class="amd-secondary" id="amdBackTwo">بېرته</button><button type="button" class="amd-primary" id="amdSubmit" >غوښتنه واستوئ <span>✓</span></button></div>
        </section>

        <section class="amd-panel amd-success" id="amdSuccess" hidden>
          <div class="amd-success-icon">✓</div>
          <h2>مبارک مو شه!</h2>
          <h3>ستاسو غوښتنه واستول شوه</h3>
          <p>ستاسو د افغانیو د تادیې رسید په بریالیتوب سره ثبت شو او د ادارې د کتنې لپاره واستول شو.</p>
          <div class="amd-review-summary">
            <div><span>د غوښتنې شمېره</span><b id="amdRequestId">—</b></div>
            <div><span>مقدار</span><b id="amdSuccessAmount">— AFN</b></div>
            <div><span>اټکلي HDC</span><b id="amdSuccessHdc" class="amd-green">— HDC</b></div>
            <div><span>وضعیت</span><b class="amd-pending">د ادارې تایید ته منتظر</b></div>
          </div>
          <p class="amd-small-note">یادونه: HDC به یوازې د اډمین له تایید وروسته ستاسو والټ ته اضافه شي.</p>
          <button type="button" class="amd-primary" id="amdDone">بېرته ډیشبورډ ته</button>
        </section>

        <section class="amd-panel" id="amdAdminPanel" hidden>
          <div class="amd-panel-title"><span>ADMIN</span><div><h2>د AFN Deposit غوښتنې</h2><p>رسیدونه وګورئ او غوښتنې تایید یا رد کړئ.</p></div></div>
          <button type="button" class="amd-secondary" id="amdAdminRefresh">تازه کول</button>
          <div id="amdAdminList" class="amd-admin-list"><div class="amd-empty">غوښتنې لوستل کېږي…</div></div>
          <button type="button" class="amd-secondary" id="amdAdminClose">بېرته Deposit ته</button>
        </section>
      </main>
      <footer class="amd-footer">HEWAD COIN · AFN PAYMENT SYSTEM</footer>
    </div>`;

  document.body.appendChild(root);
  var style = document.createElement('style');
  style.id = 'hwc-afn-manual-deposit-style';
  style.textContent = `
    #hwcAfnManualDeposit{position:fixed;inset:0;z-index:1000002;display:none;overflow:auto;background:#0b1420;color:#f4f8fc;padding:calc(12px + env(safe-area-inset-top)) 14px calc(20px + env(safe-area-inset-bottom));font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif}
    #hwcAfnManualDeposit.amd-open{display:block}#hwcAfnManualDeposit *{box-sizing:border-box}
    #hwcAfnManualDeposit .amd-shell{width:min(100%,760px);margin:0 auto}
    #hwcAfnManualDeposit .amd-header{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:7px 0 16px;border-bottom:1px solid #26394d}
    #hwcAfnManualDeposit .amd-back,#hwcAfnManualDeposit .amd-admin-link{border:1px solid #31506b;border-radius:9px;background:#13263a;color:#d8eaff;padding:9px 11px;font-size:12px}
    #hwcAfnManualDeposit .amd-brand{display:flex;align-items:center;gap:9px}
    #hwcAfnManualDeposit .amd-logo{display:grid;place-items:center;width:37px;height:37px;border-radius:10px;background:linear-gradient(145deg,#f0d47b,#a77c24);color:#172334;font-size:22px;font-weight:950}
    #hwcAfnManualDeposit .amd-brand b{display:block;color:#edcf75;font-size:12px;letter-spacing:2px}
    #hwcAfnManualDeposit .amd-brand small{display:block;color:#91a9bf;font-size:8px;letter-spacing:1.3px;margin-top:3px}
    #hwcAfnManualDeposit .amd-progress-card{margin:17px 0 14px;padding:17px 13px 14px;border-radius:18px;background:linear-gradient(130deg,#087d55,#075d43);box-shadow:0 12px 30px #0004}
    #hwcAfnManualDeposit .amd-progress-card h1{margin:0 0 18px;text-align:center;color:#fff;font-size:19px;font-weight:850}
    #hwcAfnManualDeposit .amd-progress{display:grid;grid-template-columns:minmax(0,1fr) 24px minmax(0,1fr) 24px minmax(0,1fr);align-items:center;gap:3px}
    #hwcAfnManualDeposit .amd-step{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;min-width:0;color:#e8fff3;text-align:center;font-size:11px;font-weight:750}
    #hwcAfnManualDeposit .amd-step-number{display:grid;place-items:center;width:37px;height:37px;border-radius:50%;background:#d93645;color:#fff;border:2px solid #ff8790;font-size:15px;box-shadow:0 3px 12px #003d2c66}
    #hwcAfnManualDeposit .amd-step.done .amd-step-number{background:#eafff3;border-color:#fff;color:#078253;font-size:0}
    #hwcAfnManualDeposit .amd-step.done .amd-step-number:after{content:"✓";font-size:21px;font-weight:950}
    #hwcAfnManualDeposit .amd-step.active .amd-step-number{outline:3px solid #a4f0c8;outline-offset:2px}
    #hwcAfnManualDeposit .amd-arrow{color:#e2fff0;font-style:normal;font-size:18px;text-align:center}
    #hwcAfnManualDeposit .amd-panel{padding:18px 16px;margin:0 0 14px;border:1px solid #263d53;border-radius:17px;background:linear-gradient(155deg,#14283c,#101e2d);box-shadow:0 12px 30px #0003}
    #hwcAfnManualDeposit .amd-panel-title{display:flex;align-items:center;gap:12px;margin-bottom:18px}
    #hwcAfnManualDeposit .amd-panel-title>span{display:grid;place-items:center;flex:0 0 39px;height:39px;border-radius:12px;background:#0a754f;color:#dffff0;font-size:12px;font-weight:900}
    #hwcAfnManualDeposit .amd-panel-title h2{margin:0;color:#fff;font-size:17px}
    #hwcAfnManualDeposit .amd-panel-title p{margin:4px 0 0;color:#9fb4c8;font-size:11px;line-height:1.5}
    #hwcAfnManualDeposit .amd-payment-choice{display:flex;align-items:center;gap:11px;padding:13px;border:1px solid #237fbd;border-radius:13px;background:#102f4b;margin-bottom:18px}
    #hwcAfnManualDeposit .amd-hesab-icon{display:grid;place-items:center;width:43px;height:43px;border-radius:12px;background:#087dd9;color:#fff;font-size:23px;font-weight:900}
    #hwcAfnManualDeposit .amd-payment-choice b,#hwcAfnManualDeposit .amd-hesab-heading b{display:block;color:#fff;font-size:14px}
    #hwcAfnManualDeposit .amd-payment-choice small,#hwcAfnManualDeposit .amd-hesab-heading small{display:block;margin-top:4px;color:#b8d9f2;font-size:9px;letter-spacing:.8px}
    #hwcAfnManualDeposit .amd-payment-choice strong{margin-left:auto;color:#43dfa3;font-size:21px}
    #hwcAfnManualDeposit label{display:block;margin:13px 0 8px;color:#e7f0f8;font-size:12px;font-weight:750}
    #hwcAfnManualDeposit label small{color:#91a8bd;font-weight:500}
    #hwcAfnManualDeposit .amd-amount-input{display:flex;align-items:center;border:1px solid #385a76;border-radius:11px;background:#0d1b29;overflow:hidden}
    #hwcAfnManualDeposit .amd-amount-input input{width:100%;min-width:0;padding:14px;border:0;outline:0;background:transparent;color:#fff;font-size:20px;font-weight:800}
    #hwcAfnManualDeposit .amd-amount-input>span{padding:0 14px;color:#7cc6ff;font-size:12px;font-weight:800}
    #hwcAfnManualDeposit .amd-presets{display:flex;flex-wrap:wrap;gap:7px;margin:9px 0 14px}
    #hwcAfnManualDeposit .amd-presets button{padding:7px 11px;border:1px solid #34536c;border-radius:8px;background:#172e43;color:#cde6fa;font-size:11px}
    #hwcAfnManualDeposit .amd-calculation{padding:4px 13px;border:1px solid #2a4054;border-radius:12px;background:#0e1d2b}
    #hwcAfnManualDeposit .amd-calculation>div{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #2a3d50}
    #hwcAfnManualDeposit .amd-calculation>div:last-child{border-bottom:0}
    #hwcAfnManualDeposit .amd-calculation span{color:#a9bfd2;font-size:12px}
    #hwcAfnManualDeposit .amd-calculation b{font-size:14px;font-variant-numeric:tabular-nums;text-align:right}
    #hwcAfnManualDeposit .amd-white{color:#fff}#hwcAfnManualDeposit .amd-red{color:#ff5967}#hwcAfnManualDeposit .amd-green{color:#36dda0}
    #hwcAfnManualDeposit .amd-receive{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:12px 0 15px;padding:13px;border-radius:11px;background:#0d3b32}
    #hwcAfnManualDeposit .amd-receive span{color:#b6ead7;font-size:11px}
    #hwcAfnManualDeposit .amd-receive b{color:#41e3a6;font-size:17px;text-align:right}
    #hwcAfnManualDeposit .amd-primary{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:46px;padding:12px 15px;border:0;border-radius:11px;background:linear-gradient(135deg,#16a875,#087d57);color:#fff;font-size:13px;font-weight:850;cursor:pointer}
    #hwcAfnManualDeposit .amd-primary:disabled{opacity:.45;cursor:not-allowed}
    #hwcAfnManualDeposit .amd-primary span{font-size:17px}
    #hwcAfnManualDeposit .amd-secondary{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 16px;border:1px solid #3c5369;border-radius:10px;background:#172b3e;color:#d9e8f5;font-size:12px;font-weight:750;cursor:pointer}
    #hwcAfnManualDeposit .amd-actions{display:flex;gap:9px;margin-top:16px}
    #hwcAfnManualDeposit .amd-actions .amd-primary{flex:1}
    #hwcAfnManualDeposit .amd-hesab-card{padding:16px;border-radius:15px;background:linear-gradient(140deg,#087dd9,#07549c);box-shadow:0 12px 24px #001c3b55}
    #hwcAfnManualDeposit .amd-hesab-heading{display:flex;align-items:center;gap:10px;margin-bottom:14px}
    #hwcAfnManualDeposit .amd-recipient{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:11px 12px;border-radius:10px;background:#fff}
    #hwcAfnManualDeposit .amd-recipient strong{color:#102d49;font-size:clamp(19px,5vw,24px);letter-spacing:1px}
    #hwcAfnManualDeposit .amd-recipient button{padding:8px 10px;border:0;border-radius:8px;background:#e3f2ff;color:#075eaa;font-size:11px;font-weight:850}
    #hwcAfnManualDeposit .amd-payment-amount{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:13px;color:#dcefff;font-size:12px}
    #hwcAfnManualDeposit .amd-payment-amount b{color:#fff;font-size:18px}
    #hwcAfnManualDeposit .amd-upload-label{margin-top:19px}
    #hwcAfnManualDeposit .amd-upload{display:flex;flex-direction:column;align-items:center;gap:7px;padding:22px 12px;border:1px dashed #268bd0;border-radius:13px;background:#102b43;text-align:center;cursor:pointer}
    #hwcAfnManualDeposit .amd-upload-icon{display:grid;place-items:center;width:45px;height:45px;border-radius:50%;background:#0d694d;color:#52e6ac;font-size:27px;font-weight:900}
    #hwcAfnManualDeposit .amd-upload b{color:#eaf5ff;font-size:12px}
    #hwcAfnManualDeposit .amd-upload small{color:#91aec7;font-size:10px}
    #hwcAfnManualDeposit .amd-upload input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
    #hwcAfnManualDeposit .amd-preview{display:flex;align-items:center;gap:10px;margin-top:10px;padding:9px;border:1px solid #2d4c62;border-radius:10px;background:#0e1c2a}
    #hwcAfnManualDeposit .amd-preview img{width:52px;height:52px;object-fit:cover;border-radius:8px}
    #hwcAfnManualDeposit .amd-preview div{min-width:0;flex:1}
    #hwcAfnManualDeposit .amd-preview b{display:block;overflow:hidden;color:#fff;font-size:11px;text-overflow:ellipsis;white-space:nowrap}
    #hwcAfnManualDeposit .amd-preview small{display:block;margin-top:4px;color:#44dda3;font-size:10px}
    #hwcAfnManualDeposit .amd-preview button{width:30px;height:30px;border:0;border-radius:8px;background:#48242b;color:#ff8b95;font-size:20px}
    #hwcAfnManualDeposit .amd-text-input{width:100%;padding:12px;border:1px solid #36536b;border-radius:10px;outline:0;background:#0d1b29;color:#fff;font-size:13px}
    #hwcAfnManualDeposit .amd-hint{margin-top:13px;padding:11px;border-left:3px solid #1a9d70;border-radius:7px;background:#10332d;color:#b8e6d5;font-size:11px;line-height:1.65}
    #hwcAfnManualDeposit .amd-review-summary{display:grid;gap:0;padding:5px 13px;border:1px solid #2c4358;border-radius:12px;background:#0e1d2b}
    #hwcAfnManualDeposit .amd-review-summary>div{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:11px 0;border-bottom:1px solid #2a3d50}
    #hwcAfnManualDeposit .amd-review-summary>div:last-child{border-bottom:0}
    #hwcAfnManualDeposit .amd-review-summary span{color:#9fb6c9;font-size:11px}
    #hwcAfnManualDeposit .amd-review-summary b{max-width:65%;color:#f1f6fa;font-size:11px;text-align:right;overflow-wrap:anywhere}
    #hwcAfnManualDeposit .amd-review-summary b.amd-green{color:#36dda0}
    #hwcAfnManualDeposit .amd-review-summary b.amd-red{color:#ff5967}
    #hwcAfnManualDeposit .amd-review-summary b.amd-pending{color:#f3c75f}
    #hwcAfnManualDeposit .amd-success{text-align:center;padding-top:27px}
    #hwcAfnManualDeposit .amd-success-icon{display:grid;place-items:center;width:72px;height:72px;margin:0 auto 15px;border:2px solid #49dfa9;border-radius:50%;background:#104d3b;color:#51e5ad;font-size:43px;font-weight:900;box-shadow:0 0 25px #36dda044}
    #hwcAfnManualDeposit .amd-success h2{margin:0;color:#fff;font-size:25px}
    #hwcAfnManualDeposit .amd-success h3{margin:8px 0;color:#45e2a8;font-size:16px}
    #hwcAfnManualDeposit .amd-success p{color:#b7cbdc;font-size:12px;line-height:1.7}
    #hwcAfnManualDeposit .amd-success .amd-review-summary{text-align:left;margin:18px 0}
    #hwcAfnManualDeposit .amd-small-note{font-size:10px!important;color:#8faec5!important}
    #hwcAfnManualDeposit .amd-notice{margin:12px 0;padding:11px 13px;border:1px solid #a64d57;border-radius:10px;background:#3a2028;color:#ffdce0;font-size:12px;line-height:1.5}
    #hwcAfnManualDeposit .amd-footer{padding:15px 0;color:#66839c;text-align:center;font-size:9px;letter-spacing:1.5px}
    #hwcAfnManualDeposit .amd-admin-list{display:grid;gap:12px;margin:14px 0}
    #hwcAfnManualDeposit .amd-admin-item{padding:13px;border:1px solid #2c465b;border-radius:12px;background:#0d1c2a}
    #hwcAfnManualDeposit .amd-admin-item h3{margin:0 0 8px;color:#fff;font-size:13px}
    #hwcAfnManualDeposit .amd-admin-item p{margin:4px 0;color:#a9bfd2;font-size:11px}
    #hwcAfnManualDeposit .amd-admin-item a{display:inline-block;margin:8px 0;color:#71c2ff;font-size:12px}
    #hwcAfnManualDeposit .amd-admin-actions{display:flex;gap:8px;margin-top:10px}
    #hwcAfnManualDeposit .amd-admin-actions button{flex:1}
    #hwcAfnManualDeposit .amd-approve{background:#0b8059!important}
    #hwcAfnManualDeposit .amd-reject{background:#8b2937!important}
    #hwcAfnManualDeposit .amd-empty{padding:20px;text-align:center;color:#91a9bd;font-size:12px}
    @media(max-width:420px){#hwcAfnManualDeposit{padding-left:10px;padding-right:10px}#hwcAfnManualDeposit .amd-panel{padding:15px 12px}#hwcAfnManualDeposit .amd-progress-card{padding:15px 9px}#hwcAfnManualDeposit .amd-step{font-size:10px}#hwcAfnManualDeposit .amd-step-number{width:34px;height:34px}#hwcAfnManualDeposit .amd-arrow{font-size:15px}}
  `;
  document.head.appendChild(style);

  function $(id) { return document.getElementById(id); }
  function fmt(value, digits) {
    return Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: digits == null ? 2 : digits });
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function notice(message, error) {
    var box = $('amdNotice');
    box.textContent = message || '';
    box.hidden = !message;
    box.style.borderColor = error ? '#a64d57' : '#238b68';
    box.style.background = error ? '#3a2028' : '#10332d';
  }
  function showStep(step) {
    state.step = step;
    root.setAttribute('data-hwc-back-route', 'step-' + step);
    ['amdStepOne','amdStepTwo','amdStepThree','amdSuccess','amdAdminPanel'].forEach(function (id) { $(id).hidden = true; });
    $('amdStepOne').hidden = step !== 1;
    $('amdStepTwo').hidden = step !== 2;
    $('amdStepThree').hidden = step !== 3;
    root.querySelectorAll('[data-amd-step]').forEach(function (el) {
      var n = Number(el.getAttribute('data-amd-step'));
      el.classList.toggle('done', n < step);
      el.classList.toggle('active', n === step);
    });
    notice('');
    if (step === 2) {
      $('amdPaymentAmount').textContent = fmt(state.amount,2) + ' AFN';
      $('amdRecipientNumber').textContent = RECIPIENT;
    }
    if (step === 3) renderReview();
  }
  function recalc() {
    var amount = Number($('amdAmount').value || 0);
    state.amount = Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : 0;
    var hdc = state.rate > 0 ? Math.round(((state.amount - FEE_AFN) / state.rate) * 1e8) / 1e8 : 0;
    $('amdCoinPrice').textContent = state.rate > 0 ? '1 HDC = ' + fmt(state.rate,8) + ' AFN' : 'نرخ نشته';
    $('amdFee').textContent = fmt(FEE_AFN,2) + ' AFN';
    $('amdAmountSummary').textContent = fmt(state.amount,2) + ' AFN';
    $('amdHdcExpected').textContent = hdc > 0 ? fmt(hdc,8) + ' HDC' : '— HDC';
    $('amdContinue').disabled = !(state.amount > 0 && state.rate > 0 && !state.busy);
    return hdc;
  }
  function renderReview() {
    var hdc = recalc();
    $('amdReviewRate').textContent = '1 HDC = ' + fmt(state.rate,8) + ' AFN';
    $('amdReviewFee').textContent = fmt(FEE_AFN,2) + ' AFN';
    $('amdReviewAmount').textContent = fmt(state.amount,2) + ' AFN';
    $('amdReviewHdc').textContent = fmt(hdc,8) + ' HDC';
    $('amdReviewReceipt').textContent = state.receipt ? state.receipt.name : '—';
  }
  async function loadRate() {
    var auth = await db.auth.getUser();
    if (auth.error || !auth.data.user) throw new Error('د AFN Deposit لپاره لومړی خپل حساب ته ننوځئ.');
    state.user = auth.data.user;
    state.admin = String(window.HEWAD_USER_ROLE || '').toLowerCase() === 'admin';
    var result = await db.rpc('hwc_afn_wallet_rates');
    if (result.error) throw result.error;
    state.rate = Number(result.data && result.data.hdc_to_afn || 0);
    if (!(state.rate > 0)) throw new Error('د HDC/AFN نرخ د ادارې له خوا نه دی تنظیم شوی.');
    $('amdAdminOpen').hidden = !state.admin;
    recalc();
  }
  async function open() {
    var backLabel=$('amdBack').querySelector('span');
    if(backLabel)backLabel.textContent=window.__HWC_WALLET_RETURN_TO==='wallet'?'Wallet':'Dashboard';
    root.classList.add('amd-open');
    state.step = 1; state.receipt = null; state.request = null; state.transactionId = '';
    $('amdAmount').value = '';
    clearReceipt();
    showStep(1);
    try { await loadRate(); }
    catch (error) { notice(error && error.message ? error.message : 'د AFN سیستم پرانیستل نه شول.', true); }
  }
  function close() {
    root.classList.remove('amd-open');
    root.removeAttribute('data-hwc-back-route');
    window.__HWC_WALLET_RETURN_TO = '';
  }
  function clearReceipt() {
    state.receipt = null;
    state.proofHash = null;
    state.analysisText = null;
    state.requestId = null;
    var analysisPanel=$('amdAiAnalysis');if(analysisPanel){analysisPanel.hidden=true;analysisPanel.textContent='';}
    $('amdReceipt').value = '';
    $('amdPreview').hidden = true;
    $('amdUploadTitle').textContent = 'د رسید انځور انتخاب کړئ';
    $('amdToConfirm').disabled = true;
  }
  function readReceipt(file) {
    if (!file) return clearReceipt();
    var allowed = ['image/jpeg','image/png','image/webp'];
    if (allowed.indexOf(file.type) < 0) { clearReceipt(); return notice('یوازې JPG، PNG یا WEBP انځورونه منل کېږي.', true); }
    if (file.size > 5 * 1024 * 1024) { clearReceipt(); return notice('د سکرین‌شاټ اندازه باید تر 5MB کمه وي.', true); }
    state.receipt = file;
    $('amdUploadTitle').textContent = 'رسید انتخاب شو';
    $('amdFileName').textContent = file.name;
    $('amdPreview').hidden = false;
    $('amdToConfirm').disabled = false;
    var reader = new FileReader();
    reader.onload = function () { $('amdPreviewImage').src = String(reader.result || ''); };
    reader.readAsDataURL(file);
    notice('');
  }
  async function analyzeAfnReceipt(file) {
    var panel=$('amdAiAnalysis'); if(!panel)return;
    panel.hidden=false; panel.textContent='🤖 د افغانیو د رسید AI تحلیل روان دی…';
    try {
      var digestBytes=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
      var proofHash=Array.from(new Uint8Array(digestBytes)).map(function(x){return x.toString(16).padStart(2,'0');}).join('');
      var priorProofs=await db.from('afn_deposit_proof_fingerprints').select('request_id,amount_afn,created_at').eq('proof_sha256',proofHash).limit(5);
      if(priorProofs.error)console.warn('Could not check prior AFN proof fingerprints',priorProofs.error);
      var duplicateRows=priorProofs.data||[];
      var duplicateNote=duplicateRows.length?'This exact file SHA-256 fingerprint matches '+duplicateRows.length+' previously submitted AFN deposit proof record(s): '+JSON.stringify(duplicateRows)+'. Flag as exact duplicate for admin review; do not reject.':'No exact-file duplicate was found in the fingerprint history. This does not rule out edited/re-encoded copies.';
      state.proofHash=proofHash;
      var dataUrl=await new Promise(function(resolve,reject){var reader=new FileReader();reader.onload=function(){resolve(String(reader.result||''));};reader.onerror=reject;reader.readAsDataURL(file);});
      var parts=String(dataUrl).split(',');
      if(parts.length!==2)throw new Error('د عکس لوستل ممکن نه شول.');
      var result=await db.functions.invoke('hewad-ai-web',{body:{
        message:'Analyze this AFN (Afghan Afghani) deposit receipt image only. Claimed deposit amount: '+String(state.amount||$('amdAmount').value||'not yet selected')+' AFN. Duplicate-file check: '+duplicateNote+'. Extract visible amount, currency, transaction date/time/reference and recipient if readable. Compare visible amount with the claimed amount. Describe possible editing/manipulation indicators cautiously. You cannot verify actual payment or image history from this image. Do not approve or reject anything; provide findings only.',
        image:{mime_type:file.type,data:parts[1]}
      }});
      if(result.error)throw result.error;
      state.analysisText=String(result.data&&result.data.answer||'');
      if(state.requestId&&state.user){var savedAnalysis=await db.from('afn_deposit_proof_fingerprints').update({analysis_summary:state.analysisText}).eq('user_id',state.user.id).eq('request_id',state.requestId);if(savedAnalysis.error)console.warn('AFN AI analysis summary could not be attached to request',savedAnalysis.error);}
      panel.textContent='🤖 د رسید د عکس تحلیل (یوازې د مرستې لپاره):\n'+(duplicateRows.length?'⚠️ عین فایل مخکې ثبت شوی؛ اډمین ته یې وښایئ.\n':'د عین فایل تکرار ونه موندل شو.\n')+(state.analysisText||'تحلیل ترلاسه نه شو.');
    } catch(error) {
      panel.textContent='🤖 د عکس تحلیل اوس ممکن نه شو. رسید ثبتولای شئ؛ وروستۍ کتنه د اډمین په لاس کې ده.';
      console.warn('HEWAD AFN receipt AI analysis failed',error);
    }
  }
  function renderSuccess(result) {
    root.setAttribute('data-hwc-back-route', 'success');
    $('amdStepOne').hidden = true; $('amdStepTwo').hidden = true; $('amdStepThree').hidden = true;
    $('amdSuccess').hidden = false;
    root.querySelectorAll('[data-amd-step]').forEach(function (el) {
      el.classList.add('done'); el.classList.remove('active');
    });
    $('amdRequestId').textContent = String(result.request_id || '').slice(0,8).toUpperCase();
    $('amdSuccessAmount').textContent = fmt(result.amount_afn,2) + ' AFN';
    $('amdSuccessHdc').textContent = fmt(result.hdc_amount,8) + ' HDC';
  }
  async function submitRequest() {
    if (state.busy || !state.receipt || !state.user) return;
    state.busy = true; $('amdSubmit').disabled = true; $('amdSubmit').textContent = 'غوښتنه استول کېږي…';
    var requestId = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);});
    var ext = state.receipt.type === 'image/png' ? 'png' : state.receipt.type === 'image/webp' ? 'webp' : 'jpg';
    state.requestId = requestId;
    var path = state.user.id + '/' + requestId + '.' + ext;
    try {
      var upload = await db.storage.from(BUCKET).upload(path, state.receipt, { contentType: state.receipt.type, upsert: false });
      if (upload.error) throw upload.error;
      var result = await db.rpc('hwc_afn_hdc_deposit_submit', {
        p_request_id: requestId,
        p_amount_afn: state.amount,
        p_transaction_id: null,
        p_receipt_path: path
      });
      if (result.error) throw result.error;
      if (!result.data || result.data.success !== true) throw new Error('ستاسو غوښتنه ثبت نه شوه.');
      state.request = result.data;
      try{var finalHash=state.proofHash;if(!finalHash){var finalDigest=await crypto.subtle.digest('SHA-256',await state.receipt.arrayBuffer());finalHash=Array.from(new Uint8Array(finalDigest)).map(function(x){return x.toString(16).padStart(2,'0');}).join('');}var fingerprint=await db.from('afn_deposit_proof_fingerprints').insert({user_id:state.user.id,request_id:requestId,amount_afn:state.amount,proof_sha256:finalHash,file_size:state.receipt.size,analysis_summary:state.analysisText||null});if(fingerprint.error)console.warn('AFN proof fingerprint could not be saved',fingerprint.error);}catch(hashError){console.warn('AFN proof fingerprint could not be computed',hashError);}
      renderSuccess(result.data);
    } catch (error) {
      notice(error && error.message ? error.message : 'غوښتنه ونه لېږل شوه. بیا هڅه وکړئ.', true);
    } finally {
      state.busy = false; $('amdSubmit').disabled = false; $('amdSubmit').innerHTML = 'غوښتنه واستوئ <span>✓</span>';
    }
  }
  async function openAdmin() {
    if (!state.admin) return;
    root.setAttribute('data-hwc-back-route', 'admin');
    $('amdStepOne').hidden = true; $('amdStepTwo').hidden = true; $('amdStepThree').hidden = true; $('amdSuccess').hidden = true;
    $('amdAdminPanel').hidden = false;
    await loadAdminRequests();
  }
  async function loadAdminRequests() {
    var list = $('amdAdminList');
    list.innerHTML = '<div class="amd-empty">غوښتنې لوستل کېږي…</div>';
    try {
      var result = await db.from('afn_hdc_deposit_requests')
        .select('id,user_id,amount_afn,fee_afn,net_amount_afn,hdc_rate_afn,hdc_amount,transaction_id,receipt_path,status,admin_note,created_at')
        .order('created_at',{ascending:false}).limit(60);
      if (result.error) throw result.error;
      var rows = result.data || [];
      if (!rows.length) { list.innerHTML = '<div class="amd-empty">تر اوسه د AFN Deposit غوښتنه نشته.</div>'; return; }
      var profiles = await db.from('profiles').select('id,first_name,last_name,username,mobile_number').in('id', rows.map(function(x){return x.user_id;}));
      var pmap = {};
      (profiles.data || []).forEach(function(p){pmap[p.id]=p;});
      var cards = await Promise.all(rows.map(async function(row){
        var signed = await db.storage.from(BUCKET).createSignedUrl(row.receipt_path,300);
        var profile = pmap[row.user_id] || {};
        var name = [profile.first_name,profile.last_name].filter(Boolean).join(' ') || profile.username || profile.mobile_number || row.user_id;
        var url = signed.data && signed.data.signedUrl || '';
        return '<article class="amd-admin-item" data-amd-request="'+esc(row.id)+'"><h3>'+esc(name)+'</h3>'+
          '<p><b>'+fmt(row.amount_afn,2)+' AFN</b> · '+fmt(row.hdc_amount,8)+' HDC</p>'+
          '<p>1 HDC = '+fmt(row.hdc_rate_afn,8)+' AFN · فیس '+fmt(row.fee_afn,2)+' AFN</p>'+
          '<p>Transaction ID: '+esc(row.transaction_id || '—')+'</p>'+
          '<p>حالت: '+esc(row.status)+' · '+esc(new Date(row.created_at).toLocaleString())+'</p>'+
          (url?'<a href="'+esc(url)+'" target="_blank" rel="noopener">د تادیې رسید وګورئ ↗</a>':'<p>رسید نه شو پرانیستلای</p>')+
          (row.status==='pending'?'<div class="amd-admin-actions"><button type="button" class="amd-primary amd-approve" data-amd-review="approve">تایید</button><button type="button" class="amd-primary amd-reject" data-amd-review="reject">رد</button></div>':'<p>د اډمین یادونه: '+esc(row.admin_note || '—')+'</p>')+
          '</article>';
      }));
      list.innerHTML = cards.join('');
    } catch (error) {
      list.innerHTML = '<div class="amd-empty">'+esc(error && error.message ? error.message : 'د غوښتنو لوستل ناکام شول.')+'</div>';
    }
  }
  async function reviewRequest(id, decision) {
    var note = window.prompt(decision === 'approve' ? 'اختیاري یادونه:' : 'د ردولو دلیل ولیکئ:','') || '';
    if (decision === 'reject' && !note.trim()) { window.alert('د ردولو دلیل اړین دی.'); return; }
    try {
      var result = await db.rpc('hwc_admin_review_afn_hdc_deposit',{p_request_id:id,p_decision:decision,p_admin_note:note});
      if (result.error) throw result.error;
      window.alert(decision === 'approve' ? 'غوښتنه تایید شوه او HDC کاروونکي ته اضافه شو.' : 'غوښتنه رد شوه.');
      await loadAdminRequests();
    } catch (error) { window.alert(error && error.message ? error.message : 'د غوښتنې بیاکتنه ناکامه شوه.'); }
  }

  $('amdAmount').addEventListener('input', recalc);
  $('amdAmountForm').addEventListener('submit', function(event){
    event.preventDefault();
    if (!(state.amount > 0) || !(state.rate > 0)) return notice('د افغانیو معتبر مقدار ولیکئ او د نرخ لوستل تایید کړئ.',true);
    showStep(2);
  });
  root.querySelectorAll('[data-amd-preset]').forEach(function(button){
    button.addEventListener('click',function(){$('amdAmount').value=button.getAttribute('data-amd-preset');recalc();});
  });
  $('amdReceipt').addEventListener('change',function(){var file=this.files&&this.files[0];readReceipt(file);if(file)analyzeAfnReceipt(file);});
  $('amdRemoveReceipt').addEventListener('click',clearReceipt);
  $('amdCopyNumber').addEventListener('click',async function(){
    try { await navigator.clipboard.writeText(RECIPIENT); notice('د HesabPay شمېره کاپي شوه.'); }
    catch(error) { var field=document.createElement('textarea');field.value=RECIPIENT;document.body.appendChild(field);field.select();try{document.execCommand('copy');notice('د HesabPay شمېره کاپي شوه.');}catch(e){notice('شمېره په لاس کاپي کړئ: '+RECIPIENT,true);}field.remove(); }
  });
  $('amdBack').addEventListener('click',close);
  $('amdBackOne').addEventListener('click',function(){showStep(1);});
  $('amdToConfirm').addEventListener('click',function(){showStep(3);});
  $('amdBackTwo').addEventListener('click',function(){showStep(2);});
  $('amdSubmit').addEventListener('click',submitRequest);
  $('amdDone').addEventListener('click',close);
  $('amdAdminOpen').addEventListener('click',openAdmin);
  $('amdAdminRefresh').addEventListener('click',loadAdminRequests);
  $('amdAdminClose').addEventListener('click',function(){showStep(1);});
  window.hwcAfnManualDepositBack = function () {
    if (!root.classList.contains('amd-open')) return false;
    if (!$('amdAdminPanel').hidden) { showStep(1); return true; }
    if (!$('amdSuccess').hidden) { close(); return true; }
    if (state.step === 3) { showStep(2); return true; }
    if (state.step === 2) { showStep(1); return true; }
    close();
    return true;
  };
  $('amdAdminList').addEventListener('click',function(event){
    var button=event.target.closest('[data-amd-review]');
    if(!button)return;
    var card=button.closest('[data-amd-request]');
    if(card)reviewRequest(card.getAttribute('data-amd-request'),button.getAttribute('data-amd-review'));
  });
  document.addEventListener('keydown',function(event){if(event.key==='Escape'&&root.classList.contains('amd-open'))close();});

  function addDashboardTile(){
    var tiles=Array.prototype.slice.call(document.querySelectorAll('#dashboard .dash-tile'));
    var matches=tiles.filter(function(tile){
      var label=tile.querySelector('.dash-tile-name,.dash-label');
      var text=String(label?(label.textContent||''):(tile.textContent||'')).replace(/\s+/g,' ').trim().toLowerCase();
      return text==='afn wallet';
    });
    var afnWalletIcon = '<svg viewBox="0 0 64 64" width="34" height="34" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Afghanistan wallet emblem"><path d="M32 3 56 12v18c0 15-10 26-24 32C18 56 8 45 8 30V12z" fill="#17202b" stroke="#f2cf70" stroke-width="3"/><path d="M11 15 53 15v9H11z" fill="#17202b"/><path d="M10 24h44v10H10z" fill="#b8323c"/><path d="M10 34h44v10H10z" fill="#237a50"/><path d="M32 17v5m-9 10h18m-15 0v8m12-8v8m-19 2h26m-21 0v5m16-5v5" fill="none" stroke="#fff7df" stroke-width="2.2" stroke-linecap="round"/><path d="M25 32q7-12 14 0" fill="none" stroke="#fff7df" stroke-width="2.2"/><circle cx="32" cy="31" r="2" fill="#fff7df"/></svg>';
    if(matches.length){
      matches.forEach(function(tile){
        tile.setAttribute('data-hwc-afn-manual-deposit-open','1');
        var icon=tile.querySelector('.dash-tile-icon');
        if(icon){icon.innerHTML=afnWalletIcon;icon.setAttribute('aria-label','Afghanistan wallet emblem');}
      });
      return true;
    }
    var alreadyAdded=document.querySelector('#dashboard [data-hwc-afn-manual-deposit-open]');
    if(alreadyAdded)return true;
    var grid=document.querySelector('#dashboard .dash-grid')||document.querySelector('#dashboard .dash-grid-container');
    if(!grid)return false;
    var button=document.createElement('button');
    button.type='button';button.className='dash-tile';button.setAttribute('data-hwc-afn-manual-deposit-open','1');
    button.innerHTML='<span class="dash-tile-icon" aria-hidden="true">'+afnWalletIcon+'</span><span class="dash-tile-name">AFN Wallet</span>';
    
    grid.appendChild(button);return true;
  }
  var observer=null;
  function tryTile(){if(addDashboardTile()&&observer)observer.disconnect();}
  tryTile();
  if(!document.querySelector('[data-hwc-afn-manual-deposit-open]')){
    observer=new MutationObserver(tryTile);
    observer.observe(document.body,{childList:true,subtree:true});
  }
  window.addEventListener('click',function(event){
    var node=event.target&&(event.target.nodeType===1?event.target:event.target.parentElement);
    var tile=node&&node.closest?node.closest('[data-hwc-afn-manual-deposit-open]'):null;
    if(!tile)return;
    event.preventDefault();event.stopPropagation();event.stopImmediatePropagation();
    open();
  },true);
  window.openHwcAfnManualDeposit=open;
})();