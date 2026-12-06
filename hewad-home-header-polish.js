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
  var navButtons = Array.prototype.slice.call(document.querySelectorAll('#dashboard .dash-nav-btn[data-tab],.hwc-mobile-nav-btn[data-hwc-nav-action]'));
  if (!header || !brand || !mark || !title || !actions || !navButtons.length) return;
  window.__HWC_HOME_HEADER_POLISH__ = true;

  var style = document.createElement('style');
  style.id = 'hwc-home-header-polish-style';
  style.textContent = [
    '.dash-top{position:fixed;top:env(safe-area-inset-top,0px);left:50%;transform:translateX(-50%);width:min(100%,560px);min-height:58px;z-index:2147483002;padding:7px 14px 8px;margin:0;background:linear-gradient(180deg,rgba(8,8,10,.98),rgba(8,8,10,.92));border-bottom:1px solid #292a30;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}',
    '.dash-shell{padding-top:76px!important}',
    'body.theme-light .dash-top{background:linear-gradient(180deg,rgba(255,255,255,.97),rgba(255,255,255,.86))}',
    '.dash-brand{min-height:42px}',
    '.dash-brand>span:not(.dash-brand-mark){font-size:17px;letter-spacing:1.3px;font-weight:950}',
    '.dash-brand-mark{position:relative;isolation:isolate;overflow:hidden;transform:none!important;background:#d9a52e!important;border:2px solid #f5d77b!important;box-shadow:none!important;text-shadow:none!important;color:#171006!important}',
    '.dash-brand-mark:before{content:none!important}',
    '.dash-brand-mark:after{content:none!important}',
    '.dash-brand-mark>span{position:relative;z-index:2;display:block;font-family:Georgia,serif;font-weight:900;transform:none!important;color:#171006}',
    '.dash-top.hwc-subpage-header{display:flex!important}',
    '.dash-top.hwc-subpage-header .dash-brand{gap:10px}',
    '.dash-top.hwc-subpage-header .dash-brand>span:not(.dash-brand-mark){font-size:16px;letter-spacing:1.1px}',
    '.dash-top-actions[hidden],.dash-brand-mark[hidden]{display:none!important}',
    '.dash-top.hwc-subpage-header .dash-top-actions{display:flex!important}',
    '.dash-top-actions>button[aria-label="Menu"],.dash-top-actions>button[aria-label="Log out"]{display:none!important}',
    '.dash-tile[data-action="Gift"] .dash-tile-icon{position:static;transform:none!important;box-shadow:none!important;text-shadow:none!important;background:none!important;border:0!important;border-radius:0!important;font-family:inherit;font-size:27px;color:inherit;width:48px;height:48px;flex:0 0 48px}',
    '.dash-tile[data-action="Gift"] .dash-tile-icon:before{content:none!important}',
    '.dash-tile[data-action="Gift"] .dash-tile-icon:after{content:none!important}',
    '.hwc-gift-brand-orb{position:relative;isolation:isolate;overflow:hidden;transform:none!important;border:2px solid #d9a52e;background:#17130b;box-shadow:none!important;filter:none!important}',
    '.hwc-gift-brand-orb:before{content:none!important}',
    '.hwc-gift-brand-orb:after{content:none!important}',
    '.hwc-gift-brand-orb svg{position:relative;z-index:1;filter:none!important;transform:none!important}',
    '@media(max-width:420px){.dash-top{padding-top:7px;padding-bottom:8px}.dash-brand>span:not(.dash-brand-mark){font-size:15px}}'
  ].join('');
  document.head.appendChild(style);

  /* Keep the H brand mark simple, flat, and upright. */
  mark.innerHTML = '<span aria-hidden="true">H</span>';
  var giftTile = dashboard.querySelector('.dash-tile[data-action="Gift"] .dash-tile-icon');
  if (giftTile) {
    var giftButton = giftTile.closest('.dash-tile');
    if (giftButton) { giftButton.hidden = false; giftButton.style.display = 'flex'; giftButton.style.visibility = 'visible'; }
    giftTile.textContent = '🎁';
    giftTile.setAttribute('aria-label', 'Gift');
    giftTile.title = 'Gift';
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
    actions.hidden = false;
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