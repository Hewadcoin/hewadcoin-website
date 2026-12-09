/* HEWAD COIN — Profile landing cards and dedicated Profile subpages.
   Reuses the current auth, referral, Telegram-link, support and KYC services. */
(function () {
  'use strict';
  if (window.__hewadProfileUpgradeV1) return;
  window.__hewadProfileUpgradeV1 = true;

  const db = window.hwcSupabase || (typeof hwcSupabase !== 'undefined' ? hwcSupabase : null);
  const $ = id => document.getElementById(id);
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));
  const notice = message => {
    if (typeof window.showNotice === 'function') window.showNotice(message);
    else alert(message);
  };
  const user = async () => {
    if (!db) throw new Error('Secure database connection is unavailable.');
    const result = await db.auth.getUser();
    if (result.error) throw result.error;
    if (!result.data.user) throw new Error('Please sign in again.');
    return result.data.user;
  };
  const rpc = async (name, args) => {
    const result = await db.rpc(name, args || {});
    if (result.error) throw result.error;
    return result.data;
  };
  const fmtDate = value => value ? new Date(value).toLocaleString() : '—';
  const fmtCoins = value => Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 8 });

  const style = document.createElement('style');
  style.id = 'hewad-profile-upgrade-v1';
  style.textContent = `
    #profilePage{overflow-y:auto!important;overscroll-behavior:contain}
    #profilePage .hewad-profile-wrap{max-width:560px;margin:0 auto;padding:8px 0 18px}
    #profilePage .hewad-profile-heading{margin-bottom:10px}
    #profilePage .hewad-profile-heading h2{font-size:19px;margin:3px 0}
    #profilePage .hewad-profile-heading p{font-size:10px;margin:0}
    #profilePage .hewad-profile-mark{width:38px;height:38px}
    #profilePage .hewad-profile-hero{padding:12px!important;margin-bottom:10px!important}
    #profilePage .profile-user{gap:3px!important}
    #profilePage .profile-avatar-wrap{width:150px!important;height:150px!important;flex:0 0 150px!important;border:3px solid #20a568!important;border-radius:50%!important;overflow:hidden!important} #profilePage .profile-avatar-wrap img{width:100%;height:100%;object-fit:cover} #profilePage .profile-photo-actions{display:none!important}
    #profilePage .profile-user h3{font-size:14px!important;margin:3px 0!important}
    #profilePage .profile-user p{font-size:10px!important;margin:0!important}
    #profilePage .profile-photo-actions{display:flex!important;gap:4px!important;margin-top:5px!important;flex-wrap:wrap!important}#profilePage .profile-action-btn{min-height:25px!important;padding:4px 7px!important;font-size:8px!important}
    #profilePage .hewad-balance-heading{margin:8px 0 5px!important;font-size:9px!important}
    #profilePage .hewad-profile-balances{gap:6px!important}
    #profilePage .hewad-profile-balances>div{padding:7px!important}
    #profilePage .hewad-profile-balances small{font-size:8px!important}
    #profilePage .hewad-profile-balances strong{font-size:12px!important}
    #profilePage .hewad-profile-section-label{margin:9px 2px 7px!important;font-size:9px!important}
    #profilePage .hwcp-primary-list{display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-auto-flow:row!important;gap:10px!important;width:100%!important;padding:0!important;background:transparent!important;border:0!important}
    #profilePage .hwcp-primary-list .hewad-profile-row{box-sizing:border-box!important;width:100%!important;min-width:0!important;min-height:72px!important;padding:12px 14px!important;border:1.5px solid #b58b36!important;border-radius:15px!important;background:linear-gradient(110deg,#242a34 0%,#171c25 58%,#202016 100%)!important;box-shadow:0 4px 14px #0005,inset 0 0 0 1px #ffffff08!important;display:flex!important;align-items:center!important;gap:12px!important}
    #profilePage .hwcp-primary-list .hewad-profile-row:nth-child(4n+1){border-color:#d7ad4b!important}
    #profilePage .hwcp-primary-list .hewad-profile-row:nth-child(4n+2){border-color:#4bb58a!important}
    #profilePage .hwcp-primary-list .hewad-profile-row:nth-child(4n+3){border-color:#55a9d8!important}
    #profilePage .hwcp-primary-list .hewad-profile-row:nth-child(4n){border-color:#a78be0!important}
    #profilePage .hwcp-primary-list .hewad-profile-copy{flex:1 1 auto!important;min-width:0!important}
    #profilePage .hwcp-primary-list .hewad-profile-copy strong{display:block!important;font-size:12px!important;font-weight:900!important;color:#f2d17e!important;letter-spacing:.2px!important}
    #profilePage .hwcp-primary-list .hewad-profile-copy small{display:block!important;margin-top:4px!important;font-size:10px!important;line-height:1.4!important;color:#c6cbd4!important}
    #profilePage .hwcp-primary-list .hewad-profile-icon{width:38px!important;height:38px!important;flex:0 0 38px!important;display:grid!important;place-items:center!important;border-radius:11px!important;background:#3a321f!important;color:#f5d77f!important;font-size:19px!important}
    #profilePage .hwcp-primary-list .hewad-profile-row>b{flex:0 0 auto!important;font-size:9px!important;max-width:90px!important;color:#9fe0b5!important;overflow-wrap:anywhere;text-align:right!important}
    #profilePage .hewad-profile-footer{margin:10px 0 0!important;font-size:8px!important}
    #hewadProfileExtraCards{display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-auto-flow:row!important;gap:10px!important;margin-top:10px!important;width:100%!important}
    .hewad-profile-extra-card{box-sizing:border-box!important;width:100%!important;min-width:0!important;display:flex!important;align-items:center!important;gap:12px!important;min-height:72px!important;padding:12px 14px!important;border:1.5px solid #b58b36!important;border-radius:15px!important;background:linear-gradient(110deg,#242a34 0%,#171c25 58%,#202016 100%)!important;color:#f2d17e!important;text-align:left!important;box-shadow:0 4px 14px #0005,inset 0 0 0 1px #ffffff08!important}
    #hewadProfileExtraCards [data-hwcp-open="settings"]{background:linear-gradient(110deg,#762d31,#351a1d)!important;border:1.5px solid #43c47b!important;box-shadow:0 4px 16px #22a45b25!important}
    #hewadProfileExtraCards [data-hwcp-open="about"]{border-color:#59a8d6!important}
    #hewadProfileExtraCards [data-hwcp-open="account"]{border-color:#a78be0!important}
    #hewadProfileExtraCards [data-hwcp-open="settings"] .hewad-profile-icon{background:#1b5738!important;color:#b8f5ce!important}
    .hewad-profile-extra-card .hewad-profile-icon{display:grid!important;place-items:center!important;width:38px!important;height:38px!important;flex:0 0 38px!important;border-radius:11px!important;background:#39301e!important;color:#f4d27c!important;font-size:19px!important}
    .hewad-profile-extra-card strong{display:block!important;font-size:12px!important;font-weight:900!important;color:#f2d17e!important}
    .hewad-profile-extra-card small{display:block!important;margin-top:4px!important;color:#c6cbd4!important;font-size:10px!important;line-height:1.4!important}
    #hewadProfileDetail{max-width:560px;margin:0 auto;padding:4px 0 22px}
    #hewadProfileDetail .hwcp-head{display:flex;align-items:center;gap:10px;margin:0 0 12px}
    /* Keep the original photo controls side by side without changing their colors or handlers. */
    #hewadProfileDetail #hwcpPhotoControlsMount{width:100%;min-width:0}
    #hewadProfileDetail #hwcpPhotoControlsMount .profile-photo-actions{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center!important;justify-content:center!important;gap:8px!important;width:100%!important;margin:8px auto 0!important}
    #hewadProfileDetail #hwcpPhotoControlsMount .profile-action-btn{flex:1 1 0!important;min-width:0!important;width:auto!important;white-space:nowrap!important;display:inline-flex!important;align-items:center!important;justify-content:center!important}
    #profilePage .hewad-profile-heading{display:flex!important;align-items:baseline!important;flex-wrap:nowrap!important;gap:6px!important}
    #profilePage .hewad-profile-heading h2,#profilePage .hewad-profile-heading p{display:inline!important;white-space:nowrap!important;margin:0!important;min-width:0!important}
    #profilePage .hewad-profile-heading h2{flex:0 0 auto!important}
    #profilePage .hewad-profile-heading p{flex:1 1 auto!important;overflow:hidden!important;text-overflow:ellipsis!important}
    #hewadProfileDetail .hwcp-back{width:38px;height:38px;border:1px solid #715b2c;border-radius:11px;background:#1b1d22;color:#f2d17e;font-size:21px}
    #hewadProfileDetail .hwcp-title{font-size:17px;font-weight:900;color:#f2d17e}
    #hewadProfileDetail .hwcp-card{margin:10px 0;padding:14px;border:1px solid #51452f;border-radius:15px;background:linear-gradient(145deg,#20232b,#12161c);color:#f5f5f5}
    #hewadProfileDetail .hwcp-card h3{margin:0 0 9px;color:#f2d17e;font-size:13px}
    #hewadProfileDetail .hwcp-muted{color:#b5bbc5;font-size:10px;line-height:1.6}
    #hewadProfileDetail .hwcp-row{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-bottom:1px solid #343840;font-size:11px}
    #hewadProfileDetail .hwcp-row:last-child{border-bottom:0}
    #hewadProfileDetail .hwcp-row b{color:#f3d78c;text-align:right;overflow-wrap:anywhere}
    #hewadProfileDetail .hwcp-btn{width:100%;min-height:43px;margin:6px 0;padding:10px 12px;border:0;border-radius:11px;background:linear-gradient(135deg,#f0d17e,#bd8c2c);color:#241900;font-size:11px;font-weight:900}
    #hewadProfileDetail .hwcp-btn.secondary{background:#303640;color:#f3e6c5;border:1px solid #505660}
    #hewadProfileDetail .hwcp-btn.danger{background:#87363b;color:#fff}
    #hewadProfileDetail input{width:100%;min-height:42px;margin:5px 0 10px;padding:10px;border:1px solid #555b66;border-radius:10px;background:#0d1015;color:#fff;font-size:12px}
    #hewadProfileDetail .hwcp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
    #hewadProfileDetail .hwcp-choice{display:flex;align-items:center;gap:9px;width:100%;padding:12px;margin:6px 0;border:1px solid #5a4b2d;border-radius:12px;background:#1b2028;color:#fff;text-align:left}
    #hewadProfileDetail .hwcp-choice.active{border-color:#e1bd5f;background:#382e1b}
    #hewadProfileDetail .hwcp-choice b{margin-left:auto;color:#f2d17e}
    #hewadProfileDetail .hwcp-status{display:inline-block;padding:4px 9px;border-radius:20px;background:#333;color:#f3d27c;font-size:9px}
    #hewadProfileDetail .hwcp-status.good{background:#17452e;color:#9be1b5}
    #hewadProfileDetail .hwcp-status.bad{background:#51272b;color:#ffb2b2}
    @media(max-height:700px){#profilePage .hewad-profile-hero{padding:8px!important}#profilePage .profile-avatar-wrap{width:150px!important;height:150px!important}#profilePage .hwcp-primary-list .hewad-profile-row,#hewadProfileExtraCards .hewad-profile-extra-card{min-height:56px!important;padding:7px!important}}
    #profilePage .hewad-profile-card{--hewad-profile-accent:#2998e8;border:1.5px solid var(--hewad-profile-accent)!important;border-radius:16px!important;padding:9px!important;background:#11151b!important;color:#f5f7fa!important}
    #profilePage .hewad-profile-blue{--hewad-profile-accent:#2998e8}
    #profilePage .hewad-profile-green{--hewad-profile-accent:#20a568}
    #profilePage .hewad-profile-yellow{--hewad-profile-accent:#d9ad30}
    #profilePage .hewad-profile-orange{--hewad-profile-accent:#f07828}
    #profilePage .hewad-profile-red{--hewad-profile-accent:#dc4545}
    #profilePage .hewad-profile-card .hewad-profile-row{width:100%!important;min-height:58px!important;background:transparent!important;color:inherit!important;border:0!important;border-bottom:1px solid #ffffff18!important;border-radius:0!important;box-shadow:none!important}
    #profilePage .hewad-profile-card .hewad-profile-row:last-child{border-bottom:0!important}
    #profilePage .hewad-profile-card .hewad-profile-copy strong{color:var(--hewad-profile-accent)!important}
    #profilePage .hewad-profile-card .hewad-profile-icon{background:color-mix(in srgb,var(--hewad-profile-accent) 17%,transparent)!important;color:var(--hewad-profile-accent)!important}
    #profilePage .hewad-profile-hero{border:1.5px solid #2998e8!important;background:#11151b!important}
    #profilePage .hewad-profile-status-badge{display:inline-flex;align-items:center;justify-content:center;margin-top:5px;padding:4px 10px;border-radius:20px;background:#1b5638;color:#a9efc4;font-size:9px;font-weight:900;letter-spacing:.5px}
    #profilePage .hewad-profile-status-badge[data-status="inactive"],#profilePage .hewad-profile-status-badge[data-status="suspended"],#profilePage .hewad-profile-status-badge[data-status="blocked"]{background:#54272b;color:#ffb7b7}
    #profilePage .hewad-profile-status-badge[data-status="unknown"],#profilePage .hewad-profile-status-badge[data-status="unavailable"]{background:#343a43;color:#d4d9e0}
    body.theme-light #profilePage .hewad-profile-card,body.theme-light #profilePage .hewad-profile-hero{background:#fff!important;color:#20242b!important}
    body.theme-light #profilePage .hewad-profile-card .hewad-profile-row{color:#20242b!important;border-bottom-color:#e8ebef!important}
    body.theme-light #profilePage .hewad-profile-heading p{color:#626b78!important}
    body.theme-light #hewadProfileDetail .hwcp-card,body.theme-light .hewad-profile-extra-card{background:linear-gradient(145deg,#fff,#f5f2e9)!important;color:#20232a!important;border-color:#d8c89d!important}
    body.theme-light #hewadProfileDetail .hwcp-muted,body.theme-light .hewad-profile-extra-card small{color:#5d6570!important}
    body.theme-light #hewadProfileDetail .hwcp-row{border-color:#e0e4ea!important}
    body.theme-light #hewadProfileDetail .hwcp-choice{background:#fff;color:#20232a;border-color:#d8c89d}
    body.theme-light #hewadProfileDetail .hwcp-choice.active{background:#fff4d7;border-color:#bb8a2d}
    /* Approved premium treatment for every Profile inner page. */
    #hewadProfileDetail .hwcp-card{position:relative;overflow:hidden;border:1px solid rgba(215,173,75,.42);background:linear-gradient(145deg,rgba(39,48,61,.92),rgba(12,16,22,.96));box-shadow:0 14px 32px rgba(0,0,0,.36),inset 0 1px 0 rgba(255,255,255,.11);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);animation:hwcpProfileCardIn .32s ease both}
    #hewadProfileDetail .hwcp-card:before{content:"";position:absolute;inset:0 0 auto;height:1px;background:linear-gradient(90deg,transparent,rgba(245,218,145,.6),transparent);pointer-events:none}
    #hewadProfileDetail .hwcp-card>*{position:relative;z-index:1}
    #hewadProfileDetail .hwcp-row{transition:background .18s ease,padding .18s ease}
    #hewadProfileDetail .hwcp-row:hover{background:rgba(220,185,100,.055);padding-inline:6px}
    #hewadProfileDetail .hwcp-btn{box-shadow:0 7px 18px rgba(0,0,0,.2),inset 0 1px rgba(255,255,255,.25);transition:transform .18s ease,filter .18s ease,box-shadow .18s ease}
    #hewadProfileDetail .hwcp-btn:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.06);box-shadow:0 10px 22px rgba(0,0,0,.3),inset 0 1px rgba(255,255,255,.3)}
    #hewadProfileDetail .hwcp-btn:active:not(:disabled){transform:translateY(0) scale(.99)}
    #hewadProfileDetail .hwcp-btn:disabled{opacity:.58;cursor:wait}
    #hewadProfileDetail .hwcp-choice{box-shadow:0 7px 18px rgba(0,0,0,.16),inset 0 1px rgba(255,255,255,.06);transition:transform .18s ease,border-color .18s ease}
    #hewadProfileDetail .hwcp-choice:hover{transform:translateY(-1px);border-color:#d8b65c}
    @keyframes hwcpProfileCardIn{from{opacity:0;transform:translateY(8px) scale(.992)}to{opacity:1;transform:translateY(0) scale(1)}}
    body.theme-light #hewadProfileDetail .hwcp-card{background:linear-gradient(145deg,rgba(255,255,255,.98),rgba(246,242,230,.96));box-shadow:0 12px 26px rgba(35,40,48,.10),inset 0 1px #fff}
    body.theme-light #hewadProfileDetail .hwcp-card:before{background:linear-gradient(90deg,transparent,rgba(183,138,45,.55),transparent)}
    @media(prefers-reduced-motion:reduce){#hewadProfileDetail .hwcp-card,#hewadProfileDetail .hwcp-row,#hewadProfileDetail .hwcp-btn,#hewadProfileDetail .hwcp-choice{animation:none!important;transition:none!important}}
    #hewadProfileDetail .hwcp-kyc-access-screen{box-sizing:border-box;width:100vw;max-width:100vw;margin-left:calc(50% - 50vw);height:calc(100dvh - 132px);min-height:440px;max-height:780px;padding:2px 10px 5px;display:flex;flex-direction:column;gap:6px;overflow:hidden}
    #hewadProfileDetail .hwcp-kyc-access-screen .hwcp-head{flex:0 0 auto;margin:0 0 2px}
    #hewadProfileDetail .hwcp-kyc-status-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border:1px solid #2e9b61;border-radius:10px;background:linear-gradient(100deg,#102c20,#17251f);font-size:10px;font-weight:900;letter-spacing:.5px}
    #hewadProfileDetail .hwcp-kyc-status-strip b{color:#9ce5b6}
    #hewadProfileDetail .hwcp-kyc-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px;flex:0 0 auto}
    #hewadProfileDetail .hwcp-kyc-meta .hwcp-row{padding:4px 2px;font-size:9px;line-height:1.2}
    #hewadProfileDetail .hwcp-kyc-service-heading{flex:0 0 auto;margin:2px 2px 0;color:#d8b65c;font-size:10px;font-weight:900;letter-spacing:1px}
    #hewadProfileDetail .hwcp-kyc-service-list{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
    #hewadProfileDetail .hwcp-kyc-service-row{box-sizing:border-box;flex:1 1 0;min-height:20px;max-height:28px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:2px 9px;border-bottom:1px solid #ffffff18;font-size:10px;line-height:1.1}
    #hewadProfileDetail .hwcp-kyc-service-row:last-child{border-bottom:0}
    #hewadProfileDetail .hwcp-kyc-service-row strong{flex:0 0 auto;font-size:8px;letter-spacing:.35px;color:#ffaaaa}
    #hewadProfileDetail .hwcp-kyc-service-row strong.unlocked{color:#8ee0ad}
    #hewadProfileDetail .hwcp-kyc-access-screen .hwcp-btn{flex:0 0 auto;min-height:34px;margin:2px 0 0;padding:7px 10px;font-size:10px}
    body.theme-light #hewadProfileDetail .hwcp-kyc-status-strip{background:linear-gradient(100deg,#e9f8ee,#f5fbf6);border-color:#69bd88;color:#1b3a27}
    body.theme-light #hewadProfileDetail .hwcp-kyc-service-row{border-bottom-color:#e6e9ed}
    @media(max-height:700px){#hewadProfileDetail .hwcp-kyc-access-screen{height:calc(100dvh - 104px);min-height:0;gap:3px;padding-top:0}#hewadProfileDetail .hwcp-kyc-service-row{min-height:17px;max-height:22px;font-size:9px;padding:1px 7px}#hewadProfileDetail .hwcp-kyc-meta .hwcp-row{padding:2px;font-size:8px}#hewadProfileDetail .hwcp-kyc-status-strip{padding:5px 8px}}
  `;
  document.head.appendChild(style);

  const statusBadge = $('profileAccountStatus');
  if (statusBadge) {
    (async function syncAccountStatus() {
      try {
        const currentUser = await user();
        const result = await db.from('profiles').select('account_status').eq('id', currentUser.id).maybeSingle();
        if (result.error) throw result.error;
        const status = String(result.data?.account_status || '').trim();
        const normalized = status.toLowerCase();
        statusBadge.textContent = status ? status.replace(/[_-]+/g, ' ').toUpperCase() : 'STATUS NOT SET';
        statusBadge.dataset.status = normalized || 'unknown';
      } catch (error) {
        statusBadge.textContent = 'STATUS UNAVAILABLE';
        statusBadge.dataset.status = 'unavailable';
        console.warn('Profile account status could not be loaded:', error);
      }
    })();
  }
  const wrap = $('profilePage') && $('profilePage').querySelector('.hewad-profile-wrap');
  if (!wrap) return;
  const detail = document.createElement('section');
  detail.id = 'hewadProfileDetail';
  detail.className = 'dash-subpage hwcp-profile-detail-page';
  const profilePage = $('profilePage');
  if (!profilePage || !profilePage.parentNode) return;
  profilePage.insertAdjacentElement('afterend', detail);
  let lastPage = 'home';
  let otpSent = false;
  let telegramExpiryTimer = null;
  let profileTelegramLoadPromise = null;
  let supportAiWasHidden = null;
  let supportDescriptionOriginal = null;
  let supportPageObserver = null;

  function showDetail(title, body) {
    document.querySelectorAll('#dashboard .dash-subpage').forEach(node => node.classList.remove('active'));
    detail.classList.add('active');
    detail.innerHTML = '<div class="hwcp-head"><button class="hwcp-back" type="button" data-hwcp-back aria-label="Back">‹</button><div class="hwcp-title">' + esc(title) + '</div></div>' + body;
    detail.scrollTop = 0;
    const profilePage = $('profilePage'); if (profilePage) profilePage.scrollTop = 0;
  }
  function backLanding() {
    const photoControls = $('profilePhotoControlsHost') && $('profilePhotoControlsHost').querySelector('.profile-photo-actions');
    const photoHost = $('profilePhotoControlsHost');
    if (photoControls && photoHost && photoControls.parentNode !== photoHost) { photoControls.style.display = ''; photoHost.appendChild(photoControls); }
    if (telegramExpiryTimer) { clearInterval(telegramExpiryTimer); telegramExpiryTimer = null; }
    detail.classList.remove('active');
    detail.innerHTML = '';
    const profilePage = $('profilePage');
    if (profilePage) profilePage.classList.add('active');
    otpSent = false;
    if (profilePage) profilePage.scrollTop = 0;
  }
  function row(label, value) {
    return '<div class="hwcp-row"><span>' + esc(label) + '</span><b>' + esc(value == null || value === '' ? '—' : value) + '</b></div>';
  }
  function supportPage(restrictChoices) {
    const page = $('supportPage');
    const home = $('supportHome');
    const website = $('supportWebsiteView');
    if (!page || !home) return false;
    document.querySelectorAll('#dashboard .dash-subpage').forEach(node => node.classList.remove('active'));
    page.classList.add('active');
    home.hidden = false;
    if (website) website.hidden = true;
    const ai = page.querySelector('[data-support-action="ai"]');
    const description = page.querySelector('.support-page-heading p');
    if (restrictChoices) {
      if (ai) {
        if (supportAiWasHidden === null) supportAiWasHidden = ai.hidden;
        ai.hidden = true;
      }
      if (description) {
        if (supportDescriptionOriginal === null) supportDescriptionOriginal = description.textContent;
        description.textContent = 'Choose one of the three official ways to contact HEWAD COIN support.';
      }
    } else {
      if (ai && supportAiWasHidden !== null) ai.hidden = supportAiWasHidden;
      if (description && supportDescriptionOriginal !== null) description.textContent = supportDescriptionOriginal;
      supportAiWasHidden = null;
      supportDescriptionOriginal = null;
    }
    if (restrictChoices && !supportPageObserver) {
      supportPageObserver = new MutationObserver(() => {
        if (!page.classList.contains('active')) {
          const currentAi = page.querySelector('[data-support-action="ai"]');
          if (currentAi && supportAiWasHidden !== null) currentAi.hidden = supportAiWasHidden;
          const currentDescription = page.querySelector('.support-page-heading p');
          if (currentDescription && supportDescriptionOriginal !== null) currentDescription.textContent = supportDescriptionOriginal;
          supportAiWasHidden = null;
          supportDescriptionOriginal = null;
          supportPageObserver.disconnect();
          supportPageObserver = null;
        }
      });
      supportPageObserver.observe(page, { attributes: true, attributeFilter: ['class'] });
    }
    return true;
  }
  function goSupport(action, restrictChoices = true) {
    if (!supportPage(restrictChoices)) return notice('Support page is not available.');
    const button = $('supportPage')?.querySelector('[data-support-action="' + action + '"]');
    if (button) button.click();
    else notice('This support channel is not configured yet.');
  }
  function renderChangeSupport(requestType) {
    if (!supportPage(true)) return notice('Support page is not available.');
    const description = $('supportPage')?.querySelector('.support-page-heading p');
    const label = requestType === 'mobile' ? 'mobile number' : 'email address';
    if (description) description.textContent = 'Choose Email, Telegram, or Website Support to request a change to your ' + label + '.';
  }
  async function openProfileTelegram() {
    if (typeof window.openHwcTelegram === 'function') return window.openHwcTelegram();
    if (!profileTelegramLoadPromise) {
      profileTelegramLoadPromise = new Promise((resolve, reject) => {
        const existing = Array.from(document.scripts).find(script => (script.src || '').includes('hewad-gift-telegram.js'));
        if (existing) {
          if (typeof window.openHwcTelegram === 'function') return resolve();
          existing.addEventListener('load', resolve, { once: true });
          existing.addEventListener('error', reject, { once: true });
          return;
        }
        const script = document.createElement('script');
        script.src = 'hewad-gift-telegram.js?v=20261208-profile-telegram-placement-1';
        script.onload = resolve;
        script.onerror = reject;
        document.body.appendChild(script);
      }).finally(() => { profileTelegramLoadPromise = null; });
    }
    try {
      await profileTelegramLoadPromise;
      if (typeof window.openHwcTelegram === 'function') return window.openHwcTelegram();
    } catch (_) {}
    return renderTelegram();
  }

  async function renderKyc() {
    showDetail('KYC Verification', '<div class="hwcp-kyc-access-screen"><div class="hwcp-muted">Loading your live verification status…</div></div>');
    try {
      const u = await user();
      const [profileResult, applicationResult] = await Promise.all([
        db.from('profiles').select('kyc_status,account_status').eq('id', u.id).maybeSingle(),
        db.from('kyc_applications').select('status,rejection_reason,created_at').eq('user_id', u.id).order('created_at', { ascending:false }).limit(1).maybeSingle()
      ]);
      if (profileResult.error) throw profileResult.error;
      if (applicationResult.error) throw applicationResult.error;
      const status = String(applicationResult.data?.status || profileResult.data?.kyc_status || 'not_verified').toLowerCase();
      const approved = status === 'approved';
      const accountStatus = String(profileResult.data?.account_status || '—');
      const accountRestricted = ['blocked','suspended','inactive'].includes(accountStatus.trim().toLowerCase());
      const accessUnlocked = approved && !accountRestricted;
      const label = approved ? 'Verified' : status === 'pending' ? 'Pending review' : status === 'rejected' ? 'Rejected' : 'Not verified';
      const profileKycBadge = $('profileKycStatus');
      if (profileKycBadge) profileKycBadge.textContent = label;
      const services = ['Deposit','Withdraw','Claim','Staking','Send Hewad','Swap','Mining','Gift','Binance UID','Wallet','Referral'];
      const serviceRows = services.map(name =>
        '<div class="hwcp-kyc-service-row"><span>' + esc(name) + '</span><strong class="' + (accessUnlocked ? 'unlocked' : '') + '">' +
        (accessUnlocked ? '✓ UNLOCKED' : '× LOCKED') + '</strong></div>'
      ).join('');
      const button = approved ? '' : '<button type="button" class="hwcp-btn" data-hwcp-start-kyc>Start / Continue KYC Verification</button>';
      detail.innerHTML = '<section class="hwcp-kyc-access-screen">' +
        '<div class="hwcp-head"><button class="hwcp-back" type="button" data-hwcp-back>‹</button><div class="hwcp-title">KYC Verification</div></div>' +
        '<div class="hwcp-kyc-status-strip"><span>KYC STATUS</span><b>' + (accessUnlocked ? '✓ APPROVED' : '● ' + esc(label.toUpperCase())) + '</b></div>' +
        '<div class="hwcp-kyc-meta">' + row('Account Status', accountStatus) + row('Last Submitted', fmtDate(applicationResult.data?.created_at)) +
        (applicationResult.data?.rejection_reason ? row('Review Note', applicationResult.data.rejection_reason) : '') + '</div>' +
        '<div class="hwcp-kyc-service-heading">' + (accessUnlocked ? 'UNLOCKED SERVICES' : 'SERVICE ACCESS') + '</div>' +
        '<div class="hwcp-kyc-service-list">' + serviceRows + '</div>' + button +
        '</section>';
    } catch (error) {
      detail.innerHTML = '<div class="hwcp-card"><h3>Unable to load KYC</h3><p class="hwcp-muted">' + esc(error.message || error) + '</p><button class="hwcp-btn secondary" data-hwcp-reload-kyc>Try again</button></div>';
    }
  }
  async function renderInvited() {
    showDetail('Invited Users', '<div class="hwcp-card"><div class="hwcp-muted">Loading your leader network overview…</div></div>');
    try {
      const leaderData = await rpc('hwc_member_leader_profile', {});
      const hasLeader = !!(leaderData && leaderData.has_leader && leaderData.user_id);
      const total = hasLeader ? Math.max(0, Number(leaderData.total_invited_members) || 0) : 0;
      const active = hasLeader ? Math.min(total, Math.max(0, Number(leaderData.active_members) || 0)) : 0;
      const inactive = Math.max(0, total - active);
      const activeRate = total ? Math.round((active / total) * 100) : 0;
      const fmtUsd = value => '$' + Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const metric = (label, value, last) =>
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 2px;' +
        (last ? '' : 'border-bottom:1px solid #28563f;') + '">' +
        '<span style="color:#b9e5cb;font-size:10px;letter-spacing:.25px">' + label + '</span>' +
        '<b style="color:#f4fff8;font-size:12px;text-align:right;overflow-wrap:anywhere">' + value + '</b></div>';
      const metrics = [
        ['LEADER REFERRAL CODE', hasLeader ? esc(leaderData.referral_code || '—') : '—'],
        ['TOTAL INVITED MEMBERS', hasLeader ? fmtCoins(total) : '—'],
        ['ACTIVE MEMBERS', hasLeader ? fmtCoins(active) : '—'],
        ['INACTIVE MEMBERS', hasLeader ? fmtCoins(inactive) : '—'],
        ['ACTIVE RATE', hasLeader ? activeRate + '%' : '—'],
        ['TOTAL INVESTED (USD)', hasLeader && leaderData.total_invested_usd != null ? fmtUsd(leaderData.total_invested_usd) : '—'],
        ['TOTAL STAKED (HDC)', hasLeader && leaderData.total_staked_hdc != null ? fmtCoins(leaderData.total_staked_hdc) + ' HDC' : '—'],
        ['TOTAL POSITIONS', hasLeader && leaderData.total_positions != null ? fmtCoins(leaderData.total_positions) : '—']
      ];
      const leaderCard = '<section class="hwcp-leader-card" style="margin:10px 0;padding:12px 14px;border:1.5px solid #16a34a;border-radius:15px;background:linear-gradient(145deg,#10291f,#0d1d17);color:#f4fff8;box-shadow:0 8px 20px #0003">' +
        '<div style="font-size:11px;font-weight:900;letter-spacing:1.2px;color:#a9e8c3;padding:2px 0 7px">LEADER NETWORK</div>' +
        metrics.map((item, index) => metric(item[0], item[1], index === metrics.length - 1)).join('') +
        (!hasLeader ? '<div style="margin-top:10px;color:#f2d17e;font-size:10px">No assigned leader information is available yet.</div>' : '') +
        '</section>';
      detail.innerHTML = '<div class="hwcp-head"><button class="hwcp-back" data-hwcp-back>‹</button><div class="hwcp-title">Invited Users</div></div>' + leaderCard;
    } catch (error) {
      detail.innerHTML = '<div class="hwcp-card"><h3>Unable to load leader information</h3><p class="hwcp-muted">' + esc(error.message || error) + '</p></div>';
    }
  }

  async function renderTelegram() {
    if (telegramExpiryTimer) { clearInterval(telegramExpiryTimer); telegramExpiryTimer = null; }
    showDetail('Telegram Link', '<div class="hwcp-card"><div class="hwcp-muted">Checking Telegram connection…</div></div>');
    try {
      const status = await rpc('hwc_get_telegram_link_status', {});
      const telegramBadge = $('telegramStatus');
      if (telegramBadge) telegramBadge.textContent = status?.linked ? 'Connected' : 'Not Connected';
      if (status?.linked) {
        detail.innerHTML = '<div class="hwcp-head"><button class="hwcp-back" data-hwcp-back>‹</button><div class="hwcp-title">Telegram Link</div></div>' +
          '<div class="hwcp-card"><h3><span class="hwcp-status good">✓ Connected</span></h3>' +
          row('Telegram Username', status.telegram_username || '—') + row('Linked At', fmtDate(status.linked_at)) +
          '<p class="hwcp-muted">Your HEWAD COIN account is connected to the official Telegram bot.</p>' +
          '<button class="hwcp-btn danger" data-hwcp-unlink-telegram>SEPARATE</button></div>';
        return;
      }
      detail.innerHTML = '<div class="hwcp-head"><button class="hwcp-back" data-hwcp-back>‹</button><div class="hwcp-title">Telegram Link</div></div>' +
        '<div class="hwcp-card"><h3>Connect to the official Telegram bot</h3>' +
        '<p class="hwcp-muted">Connect your HEWAD COIN account to the official bot @Hewadcoinbot. Generate a one-time code, open the bot and send the code there. The code expires after 60 seconds.</p>' +
        '<div id="hwcpTelegramCode" class="hwcp-title" style="text-align:center;font-size:28px;letter-spacing:5px">••••</div>' +
        '<div id="hwcpTelegramExpiry" class="hwcp-muted" style="text-align:center">No active code</div>' +
        '<button class="hwcp-btn secondary" data-hwcp-open-telegram>TELEGRAM BOT</button>' +
        '<button class="hwcp-btn" data-hwcp-generate-telegram>GENERATE CODE</button>' +
        '<button class="hwcp-btn secondary" data-hwcp-refresh-telegram>Refresh Connection Status</button></div>';
    } catch (error) {
      detail.innerHTML = '<div class="hwcp-head"><button class="hwcp-back" data-hwcp-back>‹</button><div class="hwcp-title">Telegram Link</div></div><div class="hwcp-card"><h3>Unable to check Telegram</h3><p class="hwcp-muted">' + esc(error.message || error) + '</p><button class="hwcp-btn secondary" data-hwcp-refresh-telegram>Try Again</button></div>';
    }
  }

  function applyTheme(selected) {
    let effective = selected;
    if (selected === 'system') {
      effective = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    document.body.classList.toggle('theme-light', effective === 'light');
    document.body.classList.toggle('theme-dark', effective !== 'light');
    document.documentElement.setAttribute('data-hwc-theme', selected);
    try { localStorage.setItem('hwc_theme', selected); } catch (_) {}
    const label = $('themeLabel');
    if (label) label.textContent = selected === 'system' ? 'System' : selected === 'light' ? 'White / Light' : 'Dark';
    const head = $('hwcThemeButton');
    if (head) {
      head.textContent = effective === 'light' ? '☀' : '☾';
      head.setAttribute('aria-label', effective === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
    }
  }
  function renderTheme() {
    const selected = (() => { try { return localStorage.getItem('hwc_theme') || 'dark'; } catch (_) { return 'dark'; } })();
    showDetail('Theme', '<div class="hwcp-card"><h3>Choose your display theme</h3>' +
      [['system','◐','System','Follow your device appearance'],['dark','☾','Dark','Dark interface'],['light','☀','White / Light','Light interface']].map(x =>
        '<button class="hwcp-choice ' + (selected === x[0] ? 'active' : '') + '" data-hwcp-theme="' + x[0] + '"><span>' + x[1] + '</span><span><strong>' + x[2] + '</strong><small class="hwcp-muted" style="display:block">' + x[3] + '</small></span><b>' + (selected === x[0] ? '✓' : '') + '</b></button>'
      ).join('') + '</div>');
  }

  async function renderMemberProfile() {
    showDetail('MY PROFILE','<div class="hwcp-card"><div class="hwcp-muted">Loading your profile…</div></div>');
    try {
      const u=await user();
      const r=await db.from('profiles').select('first_name,last_name,mobile_number').eq('id',u.id).maybeSingle();
      if(r.error) throw r.error;
      const p=r.data||{}, a=$('profileAvatar');
      const photo=a&&!a.hidden&&a.getAttribute('src')?'<img src="'+esc(a.getAttribute('src'))+'" alt="Profile photo" style="width:100%;height:100%;object-fit:cover">':'<span style="font-size:64px">👤</span>';
      detail.innerHTML='<div class="hwcp-head"><button class="hwcp-back" type="button" data-hwcp-back>‹</button><div class="hwcp-title">MY PROFILE</div></div>'+
       '<div class="hwcp-card" style="text-align:center;padding:18px"><div id="hwcpMemberPhotoPreview" style="width:150px;height:150px;margin:0 auto 12px;border:3px solid #20a568;border-radius:50%;display:grid;place-items:center;overflow:hidden">'+photo+'</div><div id="hwcpPhotoControlsMount"></div></div>'+
       '<div class="hwcp-card"><h3>PERSONAL INFORMATION</h3>'+row('FIRST NAME',p.first_name||'—')+row('LAST NAME',p.last_name||'—')+row('EMAIL ADDRESS',u.email||'—')+row('MOBILE NUMBER',p.mobile_number||'Add your mobile number')+'<button class="hwcp-btn" type="button" data-hwcp-edit-profile>CHANGE</button></div>';
      const photoControls = $('profilePhotoControlsHost') && $('profilePhotoControlsHost').querySelector('.profile-photo-actions');
      const photoMount = $('hwcpPhotoControlsMount');
      if (photoControls && photoMount) { photoControls.style.display = ''; photoMount.appendChild(photoControls); }
    } catch(e){detail.innerHTML='<div class="hwcp-head"><button class="hwcp-back" type="button" data-hwcp-back>‹</button><div class="hwcp-title">MY PROFILE</div></div><div class="hwcp-card"><h3>Unable to load profile</h3><p class="hwcp-muted">'+esc(e.message||e)+'</p></div>';}
  }
  function renderEditMemberProfile(v) {
    v=v||{};
    detail.innerHTML='<div class="hwcp-head"><button class="hwcp-back" type="button" data-hwcp-back>‹</button><div class="hwcp-title">EDIT PROFILE</div></div><div class="hwcp-card"><h3>PERSONAL INFORMATION</h3>'+
      '<label class="hwcp-muted">FIRST NAME</label><input id="hwcpEditFirstName" class="hwcp-input" maxlength="80" value="'+esc(v.first_name||'')+'">'+
      '<label class="hwcp-muted">LAST NAME</label><input id="hwcpEditLastName" class="hwcp-input" maxlength="80" value="'+esc(v.last_name||'')+'">'+
      '<label class="hwcp-muted">EMAIL ADDRESS · FIXED</label><div class="hwcp-row"><b>'+esc(v.email||'—')+'</b></div>'+
      '<label class="hwcp-muted">MOBILE NUMBER</label><input id="hwcpEditMobile" class="hwcp-input" type="tel" maxlength="30" placeholder="Add your mobile number" value="'+esc(v.mobile_number||'')+'">'+
      '<button class="hwcp-btn" type="button" data-hwcp-save-profile>SAVE CHANGES</button></div>';
  }
  async function renderSettings() {
    showDetail('Account Settings', '<div class="hwcp-card"><div class="hwcp-muted">Loading your account settings…</div></div>');
    try {
      const u = await user();
      const result = await db.from('profiles').select('first_name,last_name,mobile_number').eq('id', u.id).maybeSingle();
      if (result.error) throw result.error;
      const profile = result.data || {};
      const fullName = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || '—';
      const currentPhone = profile.mobile_number || u.phone || 'Not added';
      detail.innerHTML = '<div class="hwcp-head"><button class="hwcp-back" type="button" data-hwcp-back aria-label="Back">‹</button><div class="hwcp-title">Account Settings</div></div>' +
        '<div class="hwcp-card"><h3>Personal Account</h3>' + row('Full Name', fullName) + row('Account Email', u.email || '—') + row('Mobile Number', currentPhone) + row('Account ID', u.id) + '</div>' +
        '<div class="hwcp-card"><h3>Account Security</h3><p class="hwcp-muted">Change your password through the secure email-verification process.</p><button class="hwcp-btn" data-hwcp-password>🔒 Change Password</button><div class="hwcp-row"><span>Email verification</span><b>' + (u.email_confirmed_at ? 'Verified' : 'Not verified') + '</b></div><div class="hwcp-row"><span>Phone verification</span><b>' + (u.phone_confirmed_at ? 'Verified' : 'Not verified') + '</b></div></div>' +
        '<div class="hwcp-card"><h3>Change Email Address</h3><p class="hwcp-muted">To request an email address change, choose one of the official support channels.</p><button class="hwcp-btn" data-hwcp-change-request="email">✉️ Request Email Change</button></div>' +
        '<div class="hwcp-card"><h3>Change Mobile Number</h3><p class="hwcp-muted">To request a mobile number change, choose one of the official support channels.</p><button class="hwcp-btn" data-hwcp-change-request="mobile">📱 Request Mobile Number Change</button></div>';
    } catch (error) {
      detail.innerHTML = '<div class="hwcp-head"><button class="hwcp-back" type="button" data-hwcp-back>‹</button><div class="hwcp-title">Account Settings</div></div><div class="hwcp-card"><h3>Unable to load account settings</h3><p class="hwcp-muted">' + esc(error.message || error) + '</p><button class="hwcp-btn secondary" data-hwcp-reload-settings>Try again</button></div>';
    }
  }
  function renderAbout() {
    showDetail('About HEWAD COIN', '<div class="hwcp-card" style="text-align:center;padding:22px 16px"><div style="font-size:34px;font-weight:950;letter-spacing:2px;color:#f2d17e">HEWAD COIN</div><h3 style="margin-top:8px">Your Future, Your Choice.</h3><p class="hwcp-muted">A digital-asset member platform designed to bring account services and digital-asset tools together in one place.</p></div>' +
      '<div class="hwcp-card"><h3>Who We Are</h3><p class="hwcp-muted">HEWAD COIN provides a digital platform where members can access account, wallet, verification and other available digital-asset services.</p></div>' +
      '<div class="hwcp-card"><h3>Our Mission</h3><p class="hwcp-muted">To offer an accessible, clear and user-friendly digital platform, with a focus on secure account access and transparent service information.</p></div>' +
      '<div class="hwcp-card"><h3>Our Vision</h3><p class="hwcp-muted">To keep improving the platform through technology, responsible practices and better member experiences.</p></div>');
  }
  function renderTerms() {
    showDetail('Terms & Conditions', '<div class="hwcp-card"><h3>01 · Acceptance of Terms</h3><p class="hwcp-muted">By accessing or using HEWAD COIN, you agree to these terms and the conditions shown within each service.</p></div>' +
      '<div class="hwcp-card"><h3>02 · Account Responsibility</h3><p class="hwcp-muted">Keep your login credentials secure, provide accurate account and verification information, and take responsibility for activity carried out through your account.</p></div>' +
      '<div class="hwcp-card"><h3>03 · Platform Usage</h3><p class="hwcp-muted">Use the platform lawfully and do not misuse services, interfere with platform security or provide misleading information.</p></div>' +
      '<div class="hwcp-card"><h3>04 · Financial Activities</h3><p class="hwcp-muted">Deposits, withdrawals, transfers, staking, mining, gifts and referral rewards are governed by the rules displayed in their respective service pages. Fees, eligibility requirements, limits and processing times may apply. Staking outcomes may include profit or loss; returns are not fixed or guaranteed.</p></div>' +
      '<div class="hwcp-card"><h3>05 · Security & Compliance</h3><p class="hwcp-muted">The platform may apply identity checks or restrict accounts when reasonably needed for security, fraud prevention or compliance.</p></div>' +
      '<div class="hwcp-card"><h3>06 · Updates to These Terms</h3><p class="hwcp-muted">Terms may be updated when services or requirements change. The current version will be published on this page. Contact official support if you have questions.</p></div>');
  }

  function renderPrivacy() {
    showDetail('Privacy Policy', '<div class="hwcp-card"><h3>01 · Information We Use</h3><p class="hwcp-muted">HEWAD COIN uses account and identity information to authenticate members, review verification requests, prevent fraud and provide requested services.</p></div>' +
      '<div class="hwcp-card"><h3>02 · How Information Is Used</h3><p class="hwcp-muted">Information supports account access, identity checks, transaction processing, platform security and member support.</p></div>' +
      '<div class="hwcp-card"><h3>03 · Data Protection</h3><p class="hwcp-muted">Reasonable security measures are used to help protect account and personal information. No online system can guarantee absolute security.</p></div>' +
      '<div class="hwcp-card"><h3>04 · Records & Retention</h3><p class="hwcp-muted">Financial and transaction records may be retained in anonymized form for accounting, reconciliation, security and audit requirements. Personal profile details are not included in the retained deletion receipt.</p></div>' +
      '<div class="hwcp-card"><h3>05 · Account Deletion</h3><p class="hwcp-muted">When a permanent deletion request completes, the account login and personal profile information are removed. The deletion history keeps only its reference ID and deletion date.</p></div>' +
      '<div class="hwcp-card"><h3>06 · Policy Updates</h3><p class="hwcp-muted">Any changes to this policy will be published on this page. Contact official HEWAD COIN support with privacy questions.</p></div>');
  }

  function renderContact() {
    showDetail('Contact Us', '<div class="hwcp-card" style="text-align:center;padding:18px 14px"><div style="font-size:28px;color:#f2d17e">◉</div><h3>We\'re here to help</h3><p class="hwcp-muted">Choose an official channel to contact the HEWAD COIN support team.</p></div>' +
      '<button class="hwcp-btn secondary" data-hwcp-contact-channel="telegram">✈️ Telegram Support</button>' +
      '<button class="hwcp-btn secondary" data-hwcp-contact-channel="email">✉️ Email Support</button>' +
      '<button class="hwcp-btn secondary" data-hwcp-contact-channel="website">💬 Support Message</button>');
  }

  function renderAccount() {
    showDetail('Account', '<div class="hwcp-card"><h3>Account actions</h3><p class="hwcp-muted">Sign out of this device or request permanent deletion of this account.</p><button class="hwcp-btn secondary" data-hwcp-logout>↪ Logout</button><button class="hwcp-btn danger" data-hwcp-delete>🗑️ Delete Account</button></div>');
  }

  async function renderDelete() {
    otpSent = false;
    let currentEmail = '';
    try { currentEmail = String((await user()).email || ''); } catch (_) {}
    showDetail('Delete Account', '<div class="hwcp-card"><h3>Permanent account deletion</h3><p class="hwcp-muted">Your request remains pending for 24 hours. After that, the account and personal information are permanently deleted. Anonymized financial records are retained. The deletion cannot be reversed.</p>' +
      '<div id="hwcpDeleteStatus" class="hwcp-muted">Checking current request…</div>' +
      '<label class="hwcp-muted" for="hwcpDeleteEmail">Verified account email</label><input id="hwcpDeleteEmail" type="email" autocomplete="email" value="' + esc(currentEmail) + '">' +
      '<button class="hwcp-btn secondary" data-hwcp-send-otp>Send Email Verification Code</button>' +
      '<div id="hwcpOtpFields" hidden><label class="hwcp-muted" for="hwcpDeleteOtp">Email verification code</label><input id="hwcpDeleteOtp" inputmode="numeric" autocomplete="one-time-code" placeholder="Enter the code from your email">' +
      '<label class="hwcp-muted" for="hwcpDeletePassword">Current password</label><input id="hwcpDeletePassword" type="password" autocomplete="current-password" placeholder="Enter your current password">' +
      '<label class="hwcp-muted"><input id="hwcpDeleteConfirm" type="checkbox" style="width:auto;min-height:auto;margin-right:7px"> I understand this account will be permanently deleted after 24 hours.</label>' +
      '<button class="hwcp-btn danger" data-hwcp-confirm-delete>Confirm Permanent Deletion Request</button></div></div>');
    try {
      const status = await rpc('hwc_account_deletion_get_status', {});
      const box = $('hwcpDeleteStatus');
      if (status.status && status.status !== 'none') {
        box.innerHTML = '<span class="hwcp-status">Request ' + esc(status.status) + '</span><p>Reference: <b>' + esc(status.request_reference) + '</b></p><p>Requested: ' + esc(fmtDate(status.requested_at)) + '</p><p>Scheduled: ' + esc(fmtDate(status.execute_after)) + '</p><p>Your request is already registered. No additional request is needed.</p>';
        const send = detail.querySelector('[data-hwcp-send-otp]');
        if (send) send.hidden = true;
        const email = $('hwcpDeleteEmail'); if (email) email.hidden = true;
      } else {
        box.textContent = 'No deletion request is currently registered.';
      }
    } catch (error) {
      const box = $('hwcpDeleteStatus'); if (box) box.textContent = error.message || 'Could not load request status.';
    }
  }

  document.addEventListener('click', async function (event) {
    const target = event.target.closest && event.target.closest('#profilePage #kycProfileRow,#profilePage #invitedByRow,#profilePage #telegramLink,#profilePage #themeToggle,[data-hwcp-open],[data-profile-action]');
    if (!target) return;
    if (target.id === 'kycProfileRow') {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      // The four-step production KYC flow is loaded after this file. Invoke it
      // directly instead of trapping members in the legacy status-only page.
      if (typeof window.openHwcKyc === 'function') window.openHwcKyc();
      else await renderKyc();
      return;
    }
    if (target.id === 'invitedByRow') { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); await renderInvited(); return; }
    if (target.id === 'telegramLink') { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); await openProfileTelegram(); return; }
    if (target.id === 'themeToggle') { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); renderTheme(); return; }
    if (target.hasAttribute('data-hwcp-open')) {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      const page = target.getAttribute('data-hwcp-open');
      if (page === 'profile') renderMemberProfile();
      if (page === 'settings') renderSettings();
      else if (page === 'about') renderAbout();
      else if (page === 'account') renderAccount();
      return;
    }
    const action = target.getAttribute('data-profile-action');
    if (action === 'Change Password') {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      const old = wrap.querySelector('[data-profile-action="Change Password"]');
      if (old) old.click();
      return;
    }
    if (action === 'Change Email' || action === 'Change Email Address') {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      renderChangeSupport('email');
      return;
    }
    if (action === 'Change Phone Number' || action === 'Change Mobile Number') {
      event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation();
      renderChangeSupport('mobile');
      return;
    }
    if (action === 'About Us' || action === 'About Hewad Coin') { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); renderAbout(); return; }
    if (action === 'Terms & Conditions') { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); renderTerms(); return; }
    if (action === 'Contact Us') { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); renderContact(); return; }
    if (action === 'Privacy Policy') { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); renderPrivacy(); return; }
    if (action === 'Logout') { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); renderAccount(); return; }
    if (action === 'Delete Account') { event.preventDefault(); event.stopPropagation(); event.stopImmediatePropagation(); renderDelete(); return; }
  }, true);

  document.addEventListener('click', function (event) {
    const channel = event.target.closest && event.target.closest('#hewadProfileDetail [data-hwcp-contact-channel]');
    if (!channel) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const selected = channel.getAttribute('data-hwcp-contact-channel');
    if (selected === 'telegram' || selected === 'email' || selected === 'website') goSupport(selected, true);
  }, true);

  document.addEventListener('click', async function (event) {
    const contact = event.target.closest && event.target.closest('#hewadProfileDetail [data-hwcp-contact-leader]');
    if (!contact) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const leaderId = contact.getAttribute('data-hwcp-contact-leader');
    if (typeof window.openHwcPersonalChat !== 'function') {
      notice('Personal Chat is still loading. Please try again.');
      return;
    }
    await window.openHwcPersonalChat('leader', leaderId);
  }, true);

  function syncMemberPhotoPreview() {
    const preview = $('hwcpMemberPhotoPreview'), avatar = $('profileAvatar');
    if (!preview) return;
    if (avatar && !avatar.hidden && avatar.getAttribute('src')) preview.innerHTML = '<img src="' + esc(avatar.getAttribute('src')) + '" alt="Profile photo" style="width:100%;height:100%;object-fit:cover">';
    else preview.innerHTML = '<span style="font-size:64px">👤</span>';
  }
  $('profilePhotoInput')?.addEventListener('change', syncMemberPhotoPreview);
  $('removeProfilePhoto')?.addEventListener('click', syncMemberPhotoPreview);

  document.addEventListener('click', async function (event) {
    const target = event.target.closest && event.target.closest('#hewadProfileDetail [data-hwcp-back]');
    if (target) { event.preventDefault(); backLanding(); return; }
    if (event.target.closest && event.target.closest('[data-hwcp-edit-profile]')) {
      const u=await user(), r=await db.from('profiles').select('first_name,last_name,mobile_number').eq('id',u.id).maybeSingle();
      if(r.error){notice(r.error.message||'Could not load profile.');return;}
      renderEditMemberProfile(Object.assign({},r.data||{},{email:u.email||''}));return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-save-profile]')) {
      const b=event.target.closest('[data-hwcp-save-profile]');b.disabled=true;
      try {
        const u=await user(), payload={first_name:($('hwcpEditFirstName')?.value||'').trim(),last_name:($('hwcpEditLastName')?.value||'').trim(),mobile_number:($('hwcpEditMobile')?.value||'').trim()};
        const r=await db.from('profiles').update(payload).eq('id',u.id);if(r.error)throw r.error;
        notice('Profile information saved successfully.');await renderMemberProfile();
      } catch(e){notice(e.message||'Could not save profile.');b.disabled=false;} return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-start-kyc]')) {
      if (typeof window.openHwcKyc === 'function') window.openHwcKyc();
      else notice('The secure KYC module is still loading.');
      return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-reload-kyc]')) { await renderKyc(); return; }
    if (event.target.closest && event.target.closest('[data-hwcp-reload-settings]')) { await renderSettings(); return; }
    if (event.target.closest && event.target.closest('[data-hwcp-change-request]')) {
      const requestType = event.target.closest('[data-hwcp-change-request]').dataset.hwcpChangeRequest;
      renderChangeSupport(requestType);
      return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-unlink-telegram]')) {
      if (!window.confirm('Separate your Telegram account from HEWAD COIN? You can connect it again later.')) return;
      const button = event.target.closest('[data-hwcp-unlink-telegram]');
      button.disabled = true;
      try {
        const result = await rpc('hwc_unlink_telegram_account', {});
        if (!result?.success) throw new Error('No Telegram connection was found to separate.');
        notice('Telegram account separated successfully.');
        await renderTelegram();
      } catch (error) {
        notice(error.message || 'Could not separate the Telegram account.');
        button.disabled = false;
      }
      return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-refresh-telegram]')) { await renderTelegram(); return; }
    if (event.target.closest && event.target.closest('[data-hwcp-theme]')) {
      const selected = event.target.closest('[data-hwcp-theme]').dataset.hwcpTheme;
      applyTheme(selected); renderTheme(); return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-generate-telegram]')) {
      const button = event.target.closest('[data-hwcp-generate-telegram]');
      button.disabled = true;
      try {
        const result = await rpc('hwc_create_telegram_link_code', {});
        const codeRow = Array.isArray(result) ? result[0] : result;
        const code = codeRow?.link_code || '';
        const codeBox = $('hwcpTelegramCode');
        const expiryBox = $('hwcpTelegramExpiry');
        if (!code) throw new Error('The Telegram service did not return a link code.');
        if (codeBox) codeBox.textContent = code;
        const expiresAt = codeRow?.expires_at ? new Date(codeRow.expires_at).getTime() : Date.now() + 60000;
        if (telegramExpiryTimer) clearInterval(telegramExpiryTimer);
        const tick = () => {
          const seconds = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
          if (expiryBox) expiryBox.textContent = seconds ? 'Code expires in ' + seconds + ' seconds' : 'Code expired — generate a new code';
          if (!seconds && telegramExpiryTimer) { clearInterval(telegramExpiryTimer); telegramExpiryTimer = null; }
        };
        tick();
        telegramExpiryTimer = setInterval(tick, 1000);
        try { await navigator.clipboard.writeText(code); notice('Telegram code copied. Send it to the official bot before it expires.'); }
        catch (_) { notice('Your Telegram code is ' + code + '. Send it to the official bot before it expires.'); }
      } catch (error) { notice(error.message || 'Could not generate a Telegram code.'); }
      finally { button.disabled = false; }
      return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-open-telegram]')) {
      window.open('https://t.me/Hewadcoinbot', '_blank', 'noopener,noreferrer'); return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-password]')) {
      const old = wrap.querySelector('[data-profile-action="Change Password"]');
      if (old) old.click(); else notice('Password-change module is unavailable.');
      return;
    }
    const supportButton = event.target.closest && event.target.closest('[data-hwcp-support]');
    if (supportButton) {
      const action = supportButton.dataset.hwcpSupport;
      const restrictChoices = !supportButton.hasAttribute('data-hwcp-support-full');
      backLanding();
      goSupport(action, restrictChoices);
      return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-privacy]')) { renderPrivacy(); return; }
    if (event.target.closest && event.target.closest('[data-hwcp-logout]')) {
      if (!confirm('Sign out of your HEWAD COIN account?')) return;
      try { await db.auth.signOut(); window.location.reload(); }
      catch (error) { notice(error.message || 'Logout failed.'); }
      return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-delete]')) { await renderDelete(); return; }
    if (event.target.closest && event.target.closest('[data-hwcp-send-otp]')) {
      const email = String($('hwcpDeleteEmail')?.value || '').trim().toLowerCase();
      if (!email) return notice('Enter your verified account email.');
      const send = event.target.closest('[data-hwcp-send-otp]');
      send.disabled = true;
      try {
        const result = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
        if (result.error) throw result.error;
        otpSent = true;
        const fields = $('hwcpOtpFields'); if (fields) fields.hidden = false;
        notice('A verification code has been sent to your email.');
      } catch (error) { notice(error.message || 'Could not send the email code.'); }
      finally { send.disabled = false; }
      return;
    }
    if (event.target.closest && event.target.closest('[data-hwcp-confirm-delete]')) {
      const email = String($('hwcpDeleteEmail')?.value || '').trim().toLowerCase();
      const otp = String($('hwcpDeleteOtp')?.value || '').trim();
      const password = String($('hwcpDeletePassword')?.value || '');
      const confirmed = $('hwcpDeleteConfirm')?.checked;
      if (!otpSent || !otp) return notice('Send and enter the email verification code first.');
      if (!password) return notice('Enter your current password.');
      if (!confirmed) return notice('Please confirm that you understand permanent deletion.');
      if (!confirm('Are you sure? Your account will be permanently deleted after the 24-hour waiting period.')) return;
      const button = event.target.closest('[data-hwcp-confirm-delete]'); button.disabled = true;
      try {
        const result = await db.functions.invoke('hewad-account-deletion-request', { body: { email, otp, password } });
        if (result.error) throw result.error;
        const request = result.data?.request || {};
        otpSent = false;
        detail.innerHTML = '<div class="hwcp-head"><button class="hwcp-back" data-hwcp-back>‹</button><div class="hwcp-title">Deletion Request Registered</div></div>' +
          '<div class="hwcp-card"><h3><span class="hwcp-status">24-hour waiting period</span></h3>' + row('Reference ID', request.request_reference || '—') + row('Request Time', fmtDate(request.requested_at)) + row('Scheduled Deletion', fmtDate(request.execute_after)) + '<p class="hwcp-muted">Your account remains scheduled for permanent deletion. The request cannot be reversed.</p></div>';
      } catch (error) {
        notice(error.message || 'The deletion request failed.');
        button.disabled = false;
      }
      return;
    }
  }, true);

  window.addEventListener('storage', event => {
    if (event.key === 'hwc_theme' && event.newValue) applyTheme(event.newValue);
  });
  const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)');
  if (mq && mq.addEventListener) mq.addEventListener('change', () => {
    try { if (localStorage.getItem('hwc_theme') === 'system') applyTheme('system'); } catch (_) {}
  });
  const initialTheme = (() => { try { return localStorage.getItem('hwc_theme') || 'dark'; } catch (_) { return 'dark'; } })();
  applyTheme(initialTheme);
})();