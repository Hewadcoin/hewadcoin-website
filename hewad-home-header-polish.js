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
    '.dash-top{position:sticky!important;top:env(safe-area-inset-top,0px)!important;left:auto!important;transform:none!important;width:100%!important;min-height:58px;z-index:1200!important;flex:0 0 auto;align-self:stretch;overflow:visible!important;padding:7px 14px 8px;margin:0 0 12px!important;background:linear-gradient(180deg,rgba(8,8,10,.98),rgba(8,8,10,.92));border-bottom:1px solid #292a30;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}',
    '#dashboard .dash-top{border-radius:0 0 18px 18px!important}',
    '#dashboard .dash-top{box-sizing:border-box;max-width:100%;}',
    '#dashboard .dash-top-actions{position:relative;z-index:2;}',
    '#dashboard .dash-top .hwc-dashboard-language-menu{z-index:1300!important;}',
    '#dashboard .dash-top-actions{align-items:center;gap:8px!important}',
    '#dashboard .dash-top-actions>button{width:40px!important;height:40px!important;min-width:40px!important;border-radius:13px!important;border:1px solid rgba(220,177,73,.48)!important;background:linear-gradient(145deg,#252016,#111216)!important;color:#f6d477!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.09),0 4px 12px rgba(0,0,0,.28)!important;display:grid;place-items:center}',
    '#dashboard .dash-brand-mark{border-radius:13px!important;box-shadow:inset 0 1px 3px rgba(255,255,255,.3),0 4px 12px rgba(0,0,0,.28)!important}',
    '#dashboard .dash-brand>span:not(.dash-brand-mark){letter-spacing:1.05px!important}',
    '#dashboard .dash-subpage-card,#dashboard .profile-panel,#dashboard .admin-panel,#dashboard .profile-row,#dashboard .profile-balances>div{border-radius:18px!important;box-shadow:0 8px 24px rgba(0,0,0,.16)}',
    '#dashboard .dash-subpage.active{animation:hwcPageEnter .18s ease-out both}',
    '@keyframes hwcPageEnter{from{opacity:.86;transform:translateY(4px)}to{opacity:1;transform:translateY(0)}}',
    '#dashboard .dash-subpage{scroll-margin-top:78px}',
    '#dashboard #modulePage{max-height:none;overflow:visible}',
    'body.theme-light #dashboard .dash-top-actions>button{background:linear-gradient(145deg,#fff,#f3f4f6)!important;border-color:#e3d4ac!important;color:#8b6819!important;box-shadow:0 3px 10px rgba(20,24,32,.08)!important}',

    '.dash-shell{padding-top:18px!important}',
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
    '#dashboard .dash-shell{display:flex;flex-direction:column;gap:16px!important;padding-left:clamp(12px,3vw,22px)!important;padding-right:clamp(12px,3vw,22px)!important}',
    '#dashboard .dash-shell>*{min-width:0}',
    '#dashboard #memberCard{margin:0!important;flex:0 0 auto}',
    '#dashboard .dash-top{width:100%;max-width:100%;box-sizing:border-box;padding-left:12px!important;padding-right:14px!important;margin:0!important;gap:8px!important}',
    '#dashboard .dash-brand{flex:1 1 auto;min-width:0;gap:7px!important}',
    '#dashboard .dash-brand>span:not(.dash-brand-mark){min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#dashboard .dash-top-actions{flex:0 0 auto;min-width:0;gap:6px!important;margin-right:2px!important}',
    '#dashboard .dash-top-actions>button,#dashboard .hwc-dashboard-language-trigger,#dashboard #hewadHeaderThemeToggle{flex:0 0 36px!important;width:36px!important;min-width:36px!important;height:36px!important}',
    '#dashboard .dash-subpage{position:relative!important;margin-top:14px!important;padding:clamp(18px,2.5vh,26px) 0 calc(110px + env(safe-area-inset-bottom))!important;scroll-margin-top:calc(78px + env(safe-area-inset-top,0px));box-sizing:border-box;min-height:calc(100dvh - 78px - 72px - env(safe-area-inset-bottom,0px))}',
    '#dashboard #modulePage{position:relative!important;margin-top:14px!important;padding-top:clamp(18px,2.5vh,26px)!important;scroll-margin-top:calc(78px + env(safe-area-inset-top,0px));box-sizing:border-box}',
    '#dashboard .dash-shell{scroll-padding-top:calc(78px + env(safe-area-inset-top,0px));scroll-padding-bottom:calc(90px + env(safe-area-inset-bottom,0px))}',
    '@media(max-width:420px){#dashboard .dash-top{padding-left:10px!important;padding-right:16px!important}#dashboard .dash-top-actions{gap:5px!important}#dashboard .dash-brand>span:not(.dash-brand-mark){font-size:14px!important;letter-spacing:.5px!important}#dashboard .dash-brand-mark{width:34px!important;height:34px!important;flex-basis:34px!important}}',
    '@media(min-width:700px){#dashboard .dash-shell{gap:20px!important}}'
  ].join('');
  style.textContent += [

    /* One shared vertical rhythm for every in-app page. The sticky brand bar
       owns the top edge; page wrappers and local Back controls must not add
       different, cumulative margins on different modules. */
    '#dashboard .dash-top{margin-bottom:0!important}',

    '#dashboard #modulePage[data-hwc-active-module="deposit"].active{padding-top:0!important;margin-top:0!important;top:calc(env(safe-area-inset-top,0px) + 58px)!important}',
    '#dashboard #modulePage[data-hwc-active-module="deposit"].active>.dash-back-home{min-height:30px!important;height:30px!important;margin:0 0 4px!important;padding:4px 10px!important}',
    '#dashboard #modulePage[data-hwc-active-module="deposit"].active>.hwc-deposit{padding-top:0!important;gap:8px!important}',

    '#dashboard .dash-shell{row-gap:12px!important}',
    '#dashboard .dash-subpage.active,#dashboard #modulePage.active,#dashboard #walletPage.active,#dashboard #supportPage.active,#dashboard #profilePage.active,#dashboard #adminPanel.active{margin-top:0!important;padding-top:12px!important;scroll-margin-top:calc(70px + env(safe-area-inset-top,0px))!important}',
    '#dashboard #modulePage.active{padding-left:0!important;padding-right:0!important}',
    '#dashboard .dash-subpage.active>.dash-back-home,#dashboard .dash-subpage.active>[data-back],#dashboard #modulePage.active>.dash-back-home,#dashboard #walletPage.active .dash-back-home,#dashboard #profilePage.active .dash-back-home,#dashboard #supportPage.active .dash-back-home,#dashboard #adminPanel.active .dash-back-home,#dashboard .admin-view:not([hidden]) .dash-back-home,#dashboard .afnw-open .afnw-back,#dashboard #hwcAfnWallet.afnw-open .afnw-back{display:inline-flex!important;align-items:center;justify-content:center;min-height:38px;margin:0 0 12px!important;padding:8px 13px!important;border-radius:10px!important;line-height:1.2!important;vertical-align:middle}',
    '#dashboard .dash-subpage.active>h2:first-child,#dashboard #modulePage.active>h2:first-child,#dashboard .dash-subpage.active>.hwc-page-title{margin:0 0 12px!important}',
    '#dashboard #modulePage[data-hwc-active-module="withdraw"].active{margin-top:0!important;padding-top:4px!important;scroll-margin-top:calc(62px + env(safe-area-inset-top,0px))!important}',
        '#dashboard #modulePage[data-hwc-active-module="withdraw"].active>.dash-back-home{display:inline-flex!important;align-items:center;min-height:32px!important;height:32px!important;margin:0 0 5px!important;padding:5px 11px!important;font-size:12px!important;line-height:20px!important}',
        '#dashboard #modulePage[data-hwc-active-module="withdraw"].active>h2{margin:0 0 8px!important}',
        '#dashboard #modulePage[data-hwc-active-module="deposit"].active{scroll-margin-top:calc(62px + env(safe-area-inset-top,0px))!important}',
        '#dashboard #modulePage[data-hwc-active-module="deposit"].active>.dash-back-home{min-height:32px!important;height:32px!important;margin:0 0 5px!important;padding:5px 11px!important;font-size:12px!important}',
        '#dashboard #modulePage[data-hwc-active-module="deposit"].active>.dash-back-home:before{content:""}',
    '#dashboard .dash-subpage.active .dash-back-home+ h2,#dashboard #modulePage.active .dash-back-home+ h2{margin:0 0 12px!important}',
    '#dashboard #dashboardMain.active .dash-back-home{display:none!important}',
    '#dashboard .dash-subpage.active [id*="back" i],#dashboard .dash-subpage.active [class*="back" i],#dashboard #modulePage.active [id*="back" i],#dashboard #modulePage.active [class*="back" i],#dashboard .admin-view:not([hidden]) [id*="back" i],#dashboard .admin-view:not([hidden]) [class*="back" i]{scroll-margin-top:calc(70px + env(safe-area-inset-top,0px))!important}',
    '@media(max-width:560px){#dashboard .dash-subpage.active,#dashboard #modulePage.active,#dashboard #walletPage.active,#dashboard #supportPage.active,#dashboard #profilePage.active,#dashboard #adminPanel.active{padding-top:10px!important}#dashboard .dash-subpage.active>.dash-back-home,#dashboard #modulePage.active>.dash-back-home,#dashboard #walletPage.active .dash-back-home,#dashboard #profilePage.active .dash-back-home,#dashboard #supportPage.active .dash-back-home{margin-bottom:10px!important}}'

  ].join('');
  document.head.appendChild(style);


  /* Keep only one in-page Home/Dashboard return control on the active module.
     The persistent bottom navigation Home tab is intentionally untouched. */
  function dedupeHomeReturns() {
    var roots = [];
    var module = document.querySelector('#modulePage.active');
    if (module) roots.push(module);
    document.querySelectorAll('.dash-subpage.active').forEach(function (page) { roots.push(page); });
    roots.forEach(function (root) {
      var controls = Array.prototype.slice.call(root.querySelectorAll(
        '.dash-back-home,[data-hwc-page="home"],[data-back-home],[data-hwc-home-return]'
      )).filter(function (node) {
        if (node.closest('.dash-bottom-nav,.dash-top,.hwc-stake-bottom')) return false;
        var label = String(node.textContent || node.getAttribute('aria-label') || '').trim().toLowerCase();
        return /home|dashboard/.test(label) || node.matches('[data-hwc-page="home"],[data-back-home],[data-hwc-home-return]');
      });
      var kept = false;
      controls.forEach(function (node) {
        if (!node.isConnected) return;
        if (!kept) {
          node.hidden = false;
          node.removeAttribute('data-hwc-duplicate-home-return');
          kept = true;
        } else {
          node.hidden = true;
          node.setAttribute('data-hwc-duplicate-home-return', '1');
        }
      });
    });
  }
  var homeReturnObserver = new MutationObserver(dedupeHomeReturns);
  homeReturnObserver.observe(dashboard, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['class', 'hidden', 'style', 'data-hwc-active-module']
  });
  dedupeHomeReturns();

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