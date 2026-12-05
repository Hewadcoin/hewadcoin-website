(function () {
  'use strict';
  if (window.__HWC_HOME_HEADER_POLISH__) return;
  var dashboard = document.getElementById('dashboard');
  if (!dashboard) return;
  var header = dashboard.querySelector('.dash-top');
  var brand = dashboard.querySelector('.dash-brand');
  var mark = brand && brand.querySelector('.dash-brand-mark');
  var title = brand && Array.prototype.find.call(brand.children, function (node) {
    return !node.classList.contains('dash-brand-mark');
  });
  var actions = dashboard.querySelector('.dash-top-actions');
  var navButtons = Array.prototype.slice.call(dashboard.querySelectorAll('.dash-nav-btn[data-tab],.hwc-mobile-nav-btn[data-hwc-nav-action]'));
  if (!header || !brand || !mark || !title || !actions || !navButtons.length) return;
  window.__HWC_HOME_HEADER_POLISH__ = true;

  var style = document.createElement('style');
  style.id = 'hwc-home-header-polish-style';
  style.textContent = [
    '.dash-top{position:sticky;top:0;z-index:1200;padding:8px 2px 9px;margin:0 0 12px;background:linear-gradient(180deg,rgba(8,8,10,.97),rgba(8,8,10,.82));backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}',
    'body.theme-light .dash-top{background:linear-gradient(180deg,rgba(255,255,255,.97),rgba(255,255,255,.86))}',
    '.dash-brand{min-height:42px}',
    '.dash-brand>span:not(.dash-brand-mark){font-size:17px;letter-spacing:1.3px;font-weight:950}',
    '.dash-brand-mark{position:relative;isolation:isolate;overflow:hidden;transform:perspective(650px) rotateX(13deg) rotateY(-9deg);background:radial-gradient(circle at 28% 18%,#fffbd0 0%,#f6d879 13%,#d7a12e 35%,#8d5b0b 67%,#3d2604 83%,#e8bb4e 100%)!important;border:2px solid #ffebaa!important;box-shadow:inset 0 2px 5px #fff9d7,inset 0 -7px 10px #482900,0 4px 0 #684307,0 9px 17px #000b,0 0 19px #e5ad386b!important;text-shadow:0 1px 0 #fff7c8,0 2px 0 #a56c10,0 4px 5px #3b2200}',
    '.dash-brand-mark:before{content:"";position:absolute;inset:3px;border:1px solid rgba(255,244,190,.85);border-radius:50%;box-shadow:inset 0 2px 3px #fff8c7,0 1px 2px #402600;pointer-events:none}',
    '.dash-brand-mark:after{content:"";position:absolute;inset:3px 7px 48% 7px;border-radius:50%;background:linear-gradient(180deg,rgba(255,255,235,.72),rgba(255,255,255,0));pointer-events:none}',
    '.dash-brand-mark>span{position:relative;z-index:2;display:block;font-family:Georgia,serif;font-weight:900;transform:translateY(-1px);color:#3c2605}',
    '.dash-top.hwc-subpage-header{display:flex!important}',
    '.dash-top.hwc-subpage-header .dash-brand{gap:10px}',
    '.dash-top.hwc-subpage-header .dash-brand>span:not(.dash-brand-mark){font-size:16px;letter-spacing:1.1px}',
    '.dash-top-actions[hidden],.dash-brand-mark[hidden]{display:none!important}',
    '.dash-top.hwc-subpage-header .dash-top-actions{display:none!important}',
    '.dash-tile[data-action="Gift"] .dash-tile-icon{position:relative;isolation:isolate;display:grid;place-items:center;width:46px;height:46px;flex:0 0 46px;border-radius:50%;font-size:24px;font-family:Georgia,serif;font-weight:950;color:#3a2504;background:radial-gradient(circle at 28% 18%,#fffbd0 0%,#f3d36e 15%,#d49a27 39%,#805009 73%,#3a2303 88%,#e8bb4e 100%);border:2px solid #ffebaa;box-shadow:inset 0 2px 4px #fff8d1,inset 0 -5px 8px #482900,0 3px 0 #684307,0 7px 12px #0009;text-shadow:0 1px 0 #fff7c8,0 2px 3px #603d06;transform:perspective(500px) rotateX(10deg) rotateY(-8deg)}',
    '.dash-tile[data-action="Gift"] .dash-tile-icon:before{content:"";position:absolute;inset:3px;border:1px solid rgba(255,245,196,.82);border-radius:50%;box-shadow:inset 0 2px 3px #fff7c6;pointer-events:none}',
    '.dash-tile[data-action="Gift"] .dash-tile-icon:after{content:"";position:absolute;inset:3px 7px 53%;border-radius:50%;background:linear-gradient(180deg,rgba(255,255,245,.68),transparent);pointer-events:none}',
    '.hwc-gift-brand-orb{position:relative;isolation:isolate;overflow:hidden;transform:perspective(650px) rotateX(11deg) rotateY(-9deg);border:2px solid #ffebaa;background:radial-gradient(circle at 28% 18%,#fffbd0 0%,#f4d576 15%,#d49a27 39%,#805009 73%,#3a2303 88%,#e8bb4e 100%);box-shadow:inset 0 3px 6px #fff8d1,inset 0 -9px 13px #482900,0 6px 0 #684307,0 12px 22px #000b,0 0 25px #e5ad386b;filter:drop-shadow(0 0 16px rgba(232,189,74,.28))}',
    '.hwc-gift-brand-orb:before{content:"";position:absolute;z-index:2;inset:4px;border:1px solid rgba(255,245,196,.9);border-radius:50%;box-shadow:inset 0 2px 4px #fff7c6;pointer-events:none}',
    '.hwc-gift-brand-orb:after{content:"";position:absolute;z-index:3;inset:5px 12px 54%;border-radius:50%;background:linear-gradient(180deg,rgba(255,255,245,.72),transparent);pointer-events:none}',
    '.hwc-gift-brand-orb svg{position:relative;z-index:1;filter:drop-shadow(0 2px 2px #382100);transform:scale(.91)}',
    '@media(max-width:420px){.dash-top{padding-top:7px;padding-bottom:8px}.dash-brand>span:not(.dash-brand-mark){font-size:15px}}'
  ].join('');
  document.head.appendChild(style);

  /* Keep the existing H brand mark, but give it a raised metallic face. */
  mark.innerHTML = '<span aria-hidden="true">H</span>';
  var giftTile = dashboard.querySelector('.dash-tile[data-action="Gift"] .dash-tile-icon');
  if (giftTile) {
    var giftButton = giftTile.closest('.dash-tile');
    if (giftButton) { giftButton.hidden = false; giftButton.style.display = 'flex'; giftButton.style.visibility = 'visible'; }
    giftTile.textContent = 'H';
    giftTile.setAttribute('aria-label', 'HEWAD COIN 3D logo');
    giftTile.title = 'HEWAD COIN Gift';
  }

  function currentTab() {
    /* The active content panel is the source of truth. This avoids showing
       Home controls when a subpage is open but its nav button state lags. */
    var pageIds = ['dashboardMain', 'walletPage', 'supportPage', 'profilePage', 'adminPanel'];
    var activePage = pageIds.map(function (id) { return document.getElementById(id); })
      .find(function (page) { return page && page.classList.contains('active'); });
    if (activePage) return activePage.id === 'dashboardMain' ? 'dashboard' : activePage.id.replace(/Page$/, '').replace('adminPanel', 'control');
    var active = navButtons.find(function (button) { return button.classList.contains('active'); });
    return active ? String(active.getAttribute('data-tab') || active.getAttribute('data-hwc-nav-action') || 'unknown') : 'unknown';
  }
  function pageTitle(tab) {
    if (tab === 'dashboard') return 'HEWAD COIN';
    var button = navButtons.find(function (item) { return (item.getAttribute('data-tab') || item.getAttribute('data-hwc-nav-action')) === tab; });
    if (button) {
      var label = button.querySelector('span:last-child');
      if (label && label.textContent.trim()) return label.textContent.trim().toUpperCase();
    }
    return ({ wallet: 'WALLET', support: 'SUPPORT', profile: 'PROFILE', control: 'CONTROL' })[tab] || 'HEWAD COIN';
  }
  function syncHeader() {
    var tab = currentTab();
    var isHome = tab === 'dashboard';
    title.textContent = 'HEWAD COIN';
    mark.hidden = false;
    actions.hidden = !isHome;
    header.classList.toggle('hwc-subpage-header', !isHome);
    header.hidden = false;
    header.classList.toggle('hwc-home-header', isHome);
    brand.setAttribute('aria-label', pageTitle(tab));
    /* Do not alter the member card or any page content; only the Home controls
       (language, notifications, and theme) are limited to the Home screen. */
  }
  navButtons.forEach(function (button) {
    button.addEventListener('click', function () { window.setTimeout(syncHeader, 0); });
  });
  var observer = new MutationObserver(syncHeader);
  navButtons.forEach(function (button) { observer.observe(button, { attributes: true, attributeFilter: ['class'] }); });
  ['dashboardMain', 'walletPage', 'supportPage', 'profilePage', 'adminPanel'].forEach(function (id) {
    var page = document.getElementById(id);
    if (page) observer.observe(page, { attributes: true, attributeFilter: ['class'] });
  });
  document.addEventListener('hewad-language-changed', syncHeader);
  /* Re-sync after the app router changes visible screens or replaces nav state. */
  var dashboardObserver = new MutationObserver(syncHeader);
  dashboardObserver.observe(dashboard, { attributes: true, attributeFilter: ['class'] });
  syncHeader();
})();