/* HEWAD COIN — Deposit / Withdraw unified yellow tabs. Presentation only; existing financial RPCs remain unchanged. */
(function () {
  'use strict';
  var app = document.getElementById('hwc-app');
  var host = app && app.querySelector('#app-content');
  if (!app || !host || app.dataset.hwcWalletTabsLoaded === '1') return;
  app.dataset.hwcWalletTabsLoaded = '1';

  var copy = {
    en: {
      usdtDeposit:'USDT Deposit', hdcDeposit:'Hewad Coin Deposit', afnDeposit:'AFN Deposit', history:'History', historyEmpty:'No deposit history yet.', historyError:'Deposit history is temporarily unavailable.', usdDepositType:'Dollar deposit', hdcReceivedType:'Hewad Coin received',
      usdtWithdraw:'USDT Withdraw', hdcWithdraw:'Hewad Coin Withdraw', afnWithdraw:'AFN Withdraw',
      coming:'COMING SOON', hdcIntro:'Share either your account email or referral code with the sender. They can send HDC using Send Hewad.',
      email:'Account Email Address', referral:'Referral Code', copy:'Copy', copied:'Copied',
      loading:'Loading account details…', unavailable:'Account details are temporarily unavailable.',
      hdcWithdrawNote:'Use Send Hewad to transfer HDC internally to a verified HEWAD COIN member.',
      afnNote:'AFN deposit and withdrawal services are not available yet. This option will be enabled in a future update.',
      soon:'This service is being prepared.'
    },
    ps: {
      usdtDeposit:'د USDT ډیپازېټ', hdcDeposit:'د هيواد کوين ډیپازېټ', afnDeposit:'د افغانیو ډیپازېټ', history:'تاریخچه', historyEmpty:'تر اوسه د ډیپازېټ تاریخچه نشته.', historyError:'د ډیپازېټ تاریخچه لنډمهاله نه ښکاري.', usdDepositType:'د ډالرو ډیپازېټ', hdcReceivedType:'هيواد کوين ترلاسه شو',
      usdtWithdraw:'د USDT ویډرا', hdcWithdraw:'د هيواد کوين ویډرا', afnWithdraw:'د افغانیو ویډرا',
      coming:'ژر راځي', hdcIntro:'خپل برېښنالیک یا ریفرل کوډ لېږونکي ته ورکړئ. هغه د Send Hewad له لارې HDC درلېږلی شي.',
      email:'د اکاونټ برېښنالیک', referral:'ریفرل کوډ', copy:'کاپي', copied:'کاپي شو',
      loading:'د اکاونټ معلومات لوډېږي…', unavailable:'د اکاونټ معلومات لنډمهاله نه ښکاري.',
      hdcWithdrawNote:'د تایید شوي HEWAD COIN غړي ته د HDC لېږد لپاره Send Hewad وکاروئ.',
      afnNote:'د افغانیو ډیپازېټ او ویډرا لا فعال نه دي. دا اختیار به په راتلونکې تازه‌کونه کې فعال شي.',
      soon:'دا خدمت د چمتو کېدو په حال کې دی.'
    },
    fa: {
      usdtDeposit:'واریز USDT', hdcDeposit:'واریز هیواد کوین', afnDeposit:'واریز افغانی', history:'تاریخچه', historyEmpty:'هنوز سابقه واریزی ثبت نشده است.', historyError:'تاریخچه واریز موقتاً در دسترس نیست.', usdDepositType:'واریز دالر', hdcReceivedType:'دریافت هيواد کوين',
      usdtWithdraw:'برداشت USDT', hdcWithdraw:'برداشت هیواد کوین', afnWithdraw:'برداشت افغانی',
      coming:'به‌زودی', hdcIntro:'ایمیل حساب یا کد معرفی خود را با فرستنده شریک کنید. او می‌تواند از طریق Send Hewad برای شما HDC بفرستد.',
      email:'ایمیل حساب', referral:'کد معرفی', copy:'کپی', copied:'کپی شد',
      loading:'اطلاعات حساب بارگذاری می‌شود…', unavailable:'اطلاعات حساب موقتاً در دسترس نیست.',
      hdcWithdrawNote:'برای انتقال داخلی HDC به عضو تأییدشده از Send Hewad استفاده کنید.',
      afnNote:'خدمات واریز و برداشت افغانی هنوز فعال نیست. این گزینه در به‌روزرسانی آینده فعال خواهد شد.',
      soon:'این خدمت در حال آماده‌سازی است.'
    },
    ar: {
      usdtDeposit:'إيداع USDT', hdcDeposit:'إيداع هيواد كوين', afnDeposit:'إيداع AFN', history:'السجل', historyEmpty:'لا يوجد سجل إيداع بعد.', historyError:'سجل الإيداع غير متاح مؤقتاً.', usdDepositType:'إيداع الدولار', hdcReceivedType:'استلام هيواد كوين',
      usdtWithdraw:'سحب USDT', hdcWithdraw:'سحب هيواد كوين', afnWithdraw:'سحب AFN',
      coming:'قريباً', hdcIntro:'شارك بريد حسابك الإلكتروني أو رمز الإحالة مع المرسل. يمكنه إرسال HDC إليك عبر Send Hewad.',
      email:'البريد الإلكتروني للحساب', referral:'رمز الإحالة', copy:'نسخ', copied:'تم النسخ',
      loading:'جارٍ تحميل بيانات الحساب…', unavailable:'بيانات الحساب غير متاحة مؤقتاً.',
      hdcWithdrawNote:'استخدم Send Hewad لتحويل HDC داخلياً إلى عضو موثّق.',
      afnNote:'خدمات إيداع وسحب AFN غير متاحة بعد. سيتم تفعيل هذا الخيار في تحديث مستقبلي.',
      soon:'هذه الخدمة قيد الإعداد.'
    }
  };
  function words() { return copy[document.documentElement.lang] || copy.en; }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
  function button(label, key, active) {
    return '<button type="button" class="hwc-wallet-tab' + (active ? ' active' : '') +
      '" data-wallet-tab="' + key + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
      escapeHtml(label) + '</button>';
  }
  function soonPanel(message) {
    return '<section class="hwc-wallet-state"><span class="hwc-wallet-coming">' +
      escapeHtml(words().coming) + '</span><p>' + escapeHtml(message) + '</p></section>';
  }
  function copyValue(value, buttonEl) {
    if (!value) return;
    var done = function () {
      if (buttonEl) {
        var old = buttonEl.textContent;
        buttonEl.textContent = words().copied;
        window.setTimeout(function () { if (buttonEl.isConnected) buttonEl.textContent = old; }, 1500);
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(done).catch(function () { fallbackCopy(value, done); });
    } else fallbackCopy(value, done);
  }
  function fallbackCopy(value, done) {
    var field = document.createElement('textarea');
    field.value = value; field.style.position = 'fixed'; field.style.opacity = '0';
    document.body.appendChild(field); field.select();
    try { if (document.execCommand('copy')) done(); } finally { field.remove(); }
  }
  function getHdcDepositPanel() {
    var x = words();
    var panel = document.createElement('section');
    panel.className = 'hwc-wallet-state hwc-hdc-receive';
    panel.innerHTML = '<p>' + escapeHtml(x.hdcIntro) + '</p>' +
      '<div class="hwc-wallet-detail"><span>' + escapeHtml(x.referral) + '</span><strong data-hdc-referral>—</strong><button type="button" data-copy-field="referral">' + escapeHtml(x.copy) + '</button></div>' +
      '<div class="hwc-wallet-detail"><span>' + escapeHtml(x.email) + '</span><strong data-hdc-email>—</strong><button type="button" data-copy-field="email">' + escapeHtml(x.copy) + '</button></div>';
    loadMemberReceiveDetails(panel);
    panel.addEventListener('click', function (event) {
      var b = event.target.closest('[data-copy-field]');
      if (!b) return;
      var field = b.getAttribute('data-copy-field');
      var target = panel.querySelector(field === 'email' ? '[data-hdc-email]' : '[data-hdc-referral]');
      copyValue(target && target.textContent !== '—' ? target.textContent : '', b);
    });
    return panel;
  }
  function loadMemberReceiveDetails(panel) {
    var user = window.hwcCurrentUser;
    var email = user && user.email ? String(user.email) : '';
    var emailNode = panel.querySelector('[data-hdc-email]');
    var referralNode = panel.querySelector('[data-hdc-referral]');
    if (emailNode) emailNode.textContent = email || '—';
    if (!user || !user.id || !window.hwcSupabase) {
      if (referralNode) referralNode.textContent = words().unavailable;
      return;
    }
    if (referralNode) referralNode.textContent = words().loading;
    window.hwcSupabase.from('profiles').select('referral_code').eq('id', user.id).maybeSingle()
      .then(function (result) {
        if (!panel.isConnected || !referralNode) return;
        referralNode.textContent = !result.error && result.data && result.data.referral_code
          ? String(result.data.referral_code) : words().unavailable;
      }).catch(function () {
        if (panel.isConnected && referralNode) referralNode.textContent = words().unavailable;
      });
  }

  function getDepositHistoryPanel() {
    var x = words(), panel = document.createElement('section');
    panel.className = 'hwc-wallet-state hwc-wallet-history hwc-wallet-tab-panel';
    panel.hidden = true;
    panel.innerHTML = '<p>' + escapeHtml(x.loading) + '</p>';
    var user = window.hwcCurrentUser, client = window.hwcSupabase;
    if (!user || !user.id || !client) { panel.innerHTML = '<p>' + escapeHtml(x.unavailable) + '</p>'; return panel; }
    var userId = user.id;
    Promise.all([
      client.from('wallet_transactions').select('asset,amount,status,created_at').eq('user_id', userId).eq('asset', 'USD').eq('transaction_type', 'deposit').order('created_at', {ascending:false}).limit(50),
      client.from('wallet_transactions').select('asset,amount,status,created_at,description').eq('user_id', userId).eq('asset', 'HDC').eq('transaction_type', 'credit').ilike('description', '%HDC received%').order('created_at', {ascending:false}).limit(50)
    ]).then(function (results) {
      if (!panel.isConnected || !window.hwcCurrentUser || window.hwcCurrentUser.id !== userId) return;
      var rows = [];
      results.forEach(function (result, index) {
        if (!result.error && Array.isArray(result.data)) result.data.forEach(function (row) { rows.push({row:row,label:index === 0 ? x.usdDepositType : x.hdcReceivedType}); });
      });
      rows.sort(function (a,b) { return new Date(b.row.created_at || 0) - new Date(a.row.created_at || 0); });
      var html = rows.map(function (item) {
        var row=item.row, stamp=row.created_at?new Date(row.created_at).toLocaleString():'';
        var status=String(row.status||'pending').replace(/[_-]/g,' ');
        return '<article class="hwc-wallet-history-row"><div><strong>'+escapeHtml(item.label)+'</strong><small>'+escapeHtml(stamp)+' · '+escapeHtml(status)+'</small></div><b>'+escapeHtml((Number(row.amount||0)>0?'+':'')+Number(row.amount||0).toLocaleString('en-US',{maximumFractionDigits:8})+' '+String(row.asset||''))+'</b></article>';
      }).join('');
      var failed=results.every(function(result){return !!result.error;});
      panel.innerHTML=failed?'<p>'+escapeHtml(x.historyError)+'</p>':(html||'<p>'+escapeHtml(x.historyEmpty)+'</p>');
    }).catch(function(){if(panel.isConnected)panel.innerHTML='<p>'+escapeHtml(x.historyError)+'</p>';});
    return panel;
  }

  function installTabs(page, type) {
    if (!page || page.dataset.hwcWalletTabs === '1') return;
    var header = page.querySelector(type === 'withdraw' ? '.hwcu-head' : '.app-page-head');
    if (!header) return;
    var x = words();
    var pageTitle = page.querySelector(type === 'withdraw' ? '.hwcu-head h1' : '.app-page-title');
    if (type === 'deposit' && pageTitle) pageTitle.textContent = x.usdtDeposit;
    var body = document.createElement('div');
    body.className = 'hwc-wallet-tab-body';
    var children = Array.prototype.slice.call(page.children);
    children.forEach(function (child) {
      if (child !== header) body.appendChild(child);
    });
    var tabs = document.createElement('nav');
    tabs.className = 'hwc-wallet-tabs';
    tabs.setAttribute('aria-label', type === 'withdraw' ? 'Withdrawal currency' : 'Deposit currency');
    tabs.setAttribute('data-wallet-type', type);
    if (type === 'withdraw') {
      tabs.innerHTML = button(x.usdtWithdraw, 'usdt', true) +
        button(x.hdcWithdraw, 'hdc', false) + button(x.afnWithdraw, 'afn', false);
    } else {
      tabs.innerHTML = button(x.usdtDeposit, 'usdt', true) +
        button(x.hdcDeposit, 'hdc', false) + button(x.afnDeposit, 'afn', false) + button(x.history, 'history', false);
    }
    var hdc = type === 'deposit' ? getHdcDepositPanel() : soonPanel(x.hdcWithdrawNote);
    hdc.classList.add('hwc-wallet-tab-panel');
    hdc.hidden = true;
    var afn = soonPanel(x.afnNote);
    afn.classList.add('hwc-wallet-tab-panel');
    afn.hidden = true;
    var historyPanel = type === 'deposit' ? getDepositHistoryPanel() : null;
    var balanceCard = type === 'withdraw' ? body.querySelector('.hwcu-balance') : null;
    if (balanceCard) body.removeChild(balanceCard);
    if (balanceCard) page.appendChild(balanceCard);
    page.appendChild(tabs);
    page.appendChild(body);
    page.appendChild(hdc);
    page.appendChild(afn);
    if (historyPanel) page.appendChild(historyPanel);
    page.dataset.hwcWalletTabs = '1';
    tabs.addEventListener('click', function (event) {
      var tab = event.target.closest('[data-wallet-tab]');
      if (!tab) return;
      var selected = tab.getAttribute('data-wallet-tab');
      if (type === 'withdraw' && selected === 'hdc') {
        if (typeof window.hwcOpenSendHewad === 'function') window.hwcOpenSendHewad();
        return;
      }
      tabs.querySelectorAll('[data-wallet-tab]').forEach(function (item) {
        var active = item === tab;
        item.classList.toggle('active', active);
        item.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      body.hidden = selected !== 'usdt';
      hdc.hidden = selected !== 'hdc';
      afn.hidden = selected !== 'afn';
      if (historyPanel) historyPanel.hidden = selected !== 'history';
    });
  }
  function applyStyles() {
    if (document.getElementById('hwc-wallet-tabs-style')) return;
    var style = document.createElement('style');
    style.id = 'hwc-wallet-tabs-style';
    style.textContent = [
      '#hwc-app .app-page.deposit-page{box-sizing:border-box;width:100%;max-width:none!important;min-height:calc(100dvh - 110px);margin:0;padding:14px 12px 24px!important;border:0!important;border-radius:0!important;background:var(--app-bg)!important;color:var(--app-text)!important;box-shadow:none!important}',
      '#hwc-app .hwc-withdraw-upgrade,#hwc-app .hwcu-page{box-sizing:border-box;width:100%;max-width:none!important;min-height:calc(100dvh - 110px);margin:0;padding:14px 12px 24px!important;border:0!important;border-radius:0!important;background:#f2c94c!important;box-shadow:none!important}',
      '#hwc-app .hwc-withdraw-upgrade{max-width:none!important}',
      '#hwc-app .hwcu-page{display:flex!important;flex-direction:column;gap:12px}',
      '#hwc-app .hwcu-page .hwcu-card,#hwc-app .hwcu-page .hwcu-form,#hwc-app .hwcu-page .hwcu-balance,#hwc-app .hwcu-page .hwcu-options,#hwc-app .hwcu-page .hwcu-summary{background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding-left:0!important;padding-right:0!important}',
      '#hwc-app .hwcu-page .hwcu-balance{padding:12px 14px!important;background:rgba(255,255,255,.18)!important;border:1px solid rgba(40,31,8,.28)!important;border-radius:12px!important}',
      '#hwc-app .app-page.deposit-page .deposit-panel,#hwc-app .app-page.deposit-page .wallet-address-panel{background:var(--app-panel)!important;color:var(--app-text)!important;border:1px solid var(--app-line)!important;border-radius:12px!important;box-shadow:none!important;padding:13px!important}',
      '#hwc-app .app-page.deposit-page .deposit-label,#hwc-app .app-page.deposit-page .deposit-value,#hwc-app .app-page.deposit-page .wallet-address-head strong{color:var(--app-text)!important}',
      '#hwc-app .app-page.deposit-page .wallet-network-tag{border-color:var(--app-line)!important;color:var(--app-text)!important}',
      '#hwc-app .app-page.deposit-page .wallet-address-value{background:var(--app-bg)!important;color:var(--app-text)!important;border-color:var(--app-line)!important}',
      '#hwc-app .app-page.deposit-page .wallet-copy{background:transparent!important;color:var(--app-text)!important;border-color:var(--app-line)!important}',
      '#hwc-app .hwc-wallet-tabs[data-wallet-type="deposit"] .hwc-wallet-tab{border-color:var(--app-line)!important;background:var(--app-panel)!important;color:var(--app-text)!important}',
      '#hwc-app .hwc-wallet-tabs[data-wallet-type="deposit"] .hwc-wallet-tab.active{background:var(--app-text)!important;color:var(--app-bg)!important;border-color:var(--app-text)!important}',
      '#hwc-app .hwc-wallet-tab-panel.hwc-wallet-state{border:1px solid var(--app-line);border-radius:12px;background:var(--app-panel);color:var(--app-text);padding:14px!important}',
      '#hwc-app .hwc-wallet-tab-panel .hwc-wallet-detail{border-color:var(--app-line)}',
      '#hwc-app .hwc-wallet-tab-panel .hwc-wallet-detail button{border-color:var(--app-line);background:transparent;color:var(--app-text)}',
      '#hwc-app .hwc-wallet-history-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 0;border-bottom:1px solid var(--app-line)}',
      '#hwc-app .hwc-wallet-history-row>div{display:grid;gap:4px;min-width:0}',
      '#hwc-app .hwc-wallet-history-row strong{font-size:12px;overflow-wrap:anywhere}',
      '#hwc-app .hwc-wallet-history-row small{font-size:10px;color:var(--app-muted)}',
      '#hwc-app .hwc-wallet-history-row>b{font-size:12px;white-space:nowrap;direction:ltr}',
      '#hwc-app .hwc-wallet-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;width:100%;margin:0 0 12px}',
      '#hwc-app .hwc-wallet-tab{min-width:0;min-height:38px;padding:5px 2px;border:1px solid rgba(40,31,8,.35);border-radius:8px;background:rgba(255,255,255,.18);color:#17130b;font-size:clamp(8px,2.45vw,11px);font-weight:900;line-height:1.2;overflow-wrap:anywhere}',
      '#hwc-app .hwc-wallet-tab.active{background:#17130b;color:#f7d978;border-color:#17130b}',
      '#hwc-app .hwc-wallet-tab-body{display:grid;gap:12px;min-width:0}',
      '#hwc-app .hwc-wallet-state{display:grid;gap:14px;align-content:start;min-height:180px;padding:16px 2px;color:inherit}',
      '#hwc-app .hwc-wallet-state p{margin:0;font-size:13px;line-height:1.8}',
      '#hwc-app .hwc-wallet-coming{justify-self:start;padding:8px 12px;border:1px solid currentColor;border-radius:7px;font-size:12px;font-weight:950;letter-spacing:.8px}',
      '#hwc-app .hwc-wallet-detail{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px 10px;align-items:center;padding:10px 0;border-bottom:1px solid rgba(30,25,10,.25)}',
      '#hwc-app .hwc-wallet-detail span{grid-column:1/-1;font-size:11px;font-weight:800}',
      '#hwc-app .hwc-wallet-detail strong{min-width:0;overflow-wrap:anywhere;direction:ltr;text-align:left;font-size:13px}',
      '#hwc-app .hwc-wallet-detail button{min-height:34px;padding:5px 12px;border:1px solid currentColor;border-radius:7px;background:transparent;color:inherit;font-weight:850}',
      '#hwc-app .hwcu-head h1,#hwc-app .deposit-page .app-page-title{color:inherit!important}',
      '#hwc-app .hwcu-page,#hwc-app .hwcu-page *{color:inherit}',
      '#hwc-app[data-theme="dark"] .app-page.deposit-page,#hwc-app[data-theme="dark"] .hwc-withdraw-upgrade,#hwc-app[data-theme="dark"] .hwcu-page{color:#fff!important}',
      '#hwc-app[data-theme="light"] .app-page.deposit-page,#hwc-app[data-theme="light"] .hwc-withdraw-upgrade,#hwc-app[data-theme="light"] .hwcu-page{color:#17130b!important}',
      '#hwc-app .hwcu-page input{background:rgba(255,255,255,.2)!important;color:inherit!important;border-color:rgba(40,31,8,.4)!important}',
      '#hwc-app .app-page.send-page{box-sizing:border-box;width:100%;max-width:none!important;min-height:calc(100dvh - 110px);margin:0;padding:14px 12px 24px!important;background:#f2c94c!important;color:#17130b!important}',
      '#hwc-app[data-page="send"][data-hdc-withdraw="true"] .hwc-withdraw-upgrade,#hwc-app[data-page="send"][data-hdc-withdraw="true"] .hwcu-page,#hwc-app[data-page="send"][data-hdc-withdraw="true"] .app-page.send-page{background:var(--app-bg,#111)!important;background-color:var(--app-bg,#111)!important;background-image:none!important;color:var(--app-text,#fff)!important;border-color:var(--app-line,#333)!important;box-shadow:none!important}',
      '#hwc-app[data-page="send"][data-hdc-withdraw="true"][data-theme="light"] .hwc-withdraw-upgrade,#hwc-app[data-page="send"][data-hdc-withdraw="true"][data-theme="light"] .hwcu-page,#hwc-app[data-page="send"][data-hdc-withdraw="true"][data-theme="light"] .app-page.send-page{background:#fff!important;background-color:#fff!important;color:#171717!important;border-color:#ddd!important}',
      '#hwc-app[data-page="send"][data-hdc-withdraw="true"] .hwc-withdraw-upgrade *,#hwc-app[data-page="send"][data-hdc-withdraw="true"] .hwcu-page *{box-shadow:none!important}',
      '#hwc-app[data-hdc-withdraw="true"] .app-page.send-page{background:var(--app-bg)!important;color:var(--app-text)!important;border:1px solid var(--app-line)!important;border-radius:12px!important;box-shadow:none!important}',
      '#hwc-app .send-page .send-balance-card,#hwc-app .send-page .send-form-card,#hwc-app .send-page .send-review-card,#hwc-app .send-page .send-success-card{background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;padding-left:2px!important;padding-right:2px!important}',
      '#hwc-app[data-theme="dark"] .app-page.send-page{color:#fff!important}',
      '#hwc-app[data-theme="light"] .app-page.send-page{color:#17130b!important}',
      '#hwc-app[data-hdc-withdraw="true"][data-theme="dark"] .app-page.send-page{background:#111!important;color:#fff!important;border-color:#333!important}',
      '#hwc-app[data-hdc-withdraw="true"][data-theme="light"] .app-page.send-page{background:#fff!important;color:#171717!important;border-color:#ddd!important}',
      '#hwc-app .send-page .send-form-card input,#hwc-app .send-page .send-form-card select{background:rgba(255,255,255,.2)!important;color:inherit!important;border-color:rgba(40,31,8,.4)!important}',
      '#hwc-app .hwcu-page .hwcu-primary{background:#17130b!important;color:#f7d978!important}',
      '#hwc-app .deposit-page .wallet-address-value{background:rgba(255,255,255,.22)!important;color:inherit!important;border-color:rgba(40,31,8,.35)!important}',
      '#hwc-app .deposit-page .deposit-label,#hwc-app .deposit-page .deposit-value{color:inherit!important}',
      '#hwc-app[data-page="send"][data-hdc-withdraw="true"] .app-page.send-page{background:#111!important;background-color:#111!important;background-image:none!important;color:#fff!important;border:1px solid #333!important;box-shadow:none!important}',
      '#hwc-app[data-page="send"][data-hdc-withdraw="true"][data-theme="light"] .app-page.send-page{background:#fff!important;background-color:#fff!important;background-image:none!important;color:#171717!important;border-color:#ddd!important}',
      '#hwc-app[data-page="send"][data-hdc-withdraw="true"] .app-page.send-page .wd-balance-line,#hwc-app[data-page="send"][data-hdc-withdraw="true"] .app-page.send-page .wd-method-row,#hwc-app[data-page="send"][data-hdc-withdraw="true"] .app-page.send-page .wd-form,#hwc-app[data-page="send"][data-hdc-withdraw="true"] .app-page.send-page .wd-transfer-summary{background:transparent!important;color:inherit!important;border-color:var(--app-line,#444)!important;box-shadow:none!important}',
      '#hwc-app[data-page="send"][data-hdc-withdraw="true"] .app-page.send-page input,#hwc-app[data-page="send"][data-hdc-withdraw="true"] .app-page.send-page select{background:var(--app-panel,#222)!important;color:var(--app-text,#fff)!important;border-color:var(--app-line,#444)!important}',
      '#hwc-app[data-page="send"][data-hdc-withdraw="true"][data-theme="light"] .app-page.send-page input,#hwc-app[data-page="send"][data-hdc-withdraw="true"][data-theme="light"] .app-page.send-page select{background:#f5f5f5!important;color:#171717!important;border-color:#ddd!important}',
      '@media(max-width:350px){#hwc-app .hwc-wallet-tab{font-size:8px;padding-inline:2px}}'
    ].join('');
    document.head.appendChild(style);
  }
  function scan() {
    applyStyles();
    // Deposit already has its complete, authoritative HTML renderer and its own currency tabs.
    // Do not move/rebuild that DOM from this presentation-only script.
    var withdraw = host.querySelector('.hwc-withdraw-upgrade .hwcu-page');
    if (withdraw) installTabs(withdraw, 'withdraw');
  }
  // Only app-page replacements matter here. Watching every descendant mutation caused
  // unnecessary rescans while Deposit builds its address, QR code and history panels.
  var observer = new MutationObserver(scan);
  observer.observe(host, {childList:true, subtree:false});
  scan();

})();