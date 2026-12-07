/* HEWAD COIN — consistent Home navigation and page spacing.
   Additive UI-only patch. Existing feature routes and financial operations remain untouched. */
(function () {
  'use strict';
  if (window.__HWC_PAGE_LAYOUT_UNIFIER__) return;
  var doc = document;
  var dashboard = doc.getElementById('dashboard');
  if (!dashboard) return;
  window.__HWC_PAGE_LAYOUT_UNIFIER__ = true;

  var style = doc.createElement('style');
  style.id = 'hwc-page-layout-unifier-style';
  style.textContent = [
    '#dashboard .dash-shell{padding-top:0!important;row-gap:8px!important}',
    '#dashboard .dash-top{position:sticky!important;top:env(safe-area-inset-top,0px)!important;margin:0!important;z-index:1200!important}',
    '#dashboard .dash-subpage.active,#dashboard #modulePage.active,#dashboard #walletPage.active,#dashboard #supportPage.active,#dashboard #profilePage.active,#dashboard #adminPanel.active{margin-top:0!important;padding-top:10px!important;scroll-margin-top:calc(68px + env(safe-area-inset-top,0px))!important}',
    '#dashboard #modulePage.active{padding-left:0!important;padding-right:0!important}',
    '#dashboard .hwc-page-home-button{display:inline-flex!important;align-items:center;justify-content:center;gap:7px;min-height:36px;margin:0 0 10px!important;padding:7px 13px!important;border:1px solid rgba(220,177,73,.55)!important;border-radius:10px!important;background:linear-gradient(145deg,#282116,#111216)!important;color:#f6d477!important;font-size:13px!important;font-weight:800!important;line-height:1.2!important;box-shadow:0 3px 10px rgba(0,0,0,.2)!important;cursor:pointer}',
    'body.theme-light #dashboard .hwc-page-home-button{background:linear-gradient(145deg,#fff,#f3f4f6)!important;border-color:#e3d4ac!important;color:#8b6819!important}',
    '#dashboard .dash-subpage.active>.hwc-page-home-button+ h2,#dashboard #modulePage.active>.hwc-page-home-button+ h2{margin-top:0!important}',
    '#dashboard .dash-subpage.active>.dash-back-home,#dashboard #modulePage.active>.dash-back-home{margin-top:0!important}',
    '#dashboard .dash-subpage.active h2:first-of-type,#dashboard #modulePage.active h2:first-of-type{scroll-margin-top:calc(68px + env(safe-area-inset-top,0px))!important}',
    '@media(max-width:560px){#dashboard .dash-shell{padding-top:0!important}#dashboard .dash-subpage.active,#dashboard #modulePage.active,#dashboard #walletPage.active,#dashboard #supportPage.active,#dashboard #profilePage.active,#dashboard #adminPanel.active{padding-top:8px!important}}'
  ].join('');
  doc.head.appendChild(style);

  function isVisible(el) {
    if (!el || el.hidden) return false;
    var cs = window.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' &&
      (el.classList.contains('active') || el.classList.contains('afnw-open') || el.getAttribute('aria-hidden') === 'false');
  }
  function activePageRoots() {
    var selectors = [
      '#modulePage.active', '.dash-subpage.active:not(#dashboardMain)',
      '#walletPage.active', '#supportPage.active', '#profilePage.active',
      '#adminPanel.active', '#hwcAfnWallet.afnw-open',
      '[data-hwc-page-active="true"]'
    ];
    var found = [];
    selectors.forEach(function (selector) {
      doc.querySelectorAll(selector).forEach(function (el) {
        if (dashboard.contains(el) && isVisible(el) && found.indexOf(el) < 0) found.push(el);
      });
    });
    return found;
  }
  function homeButtonFor(root) {
    var existing = root.querySelector(':scope > .hwc-page-home-button');
    if (existing) return existing;
    var legacy = root.querySelector(':scope > .dash-back-home');
    if (legacy) {
      legacy.classList.add('hwc-page-home-button');
      legacy.textContent = '⌂  Home';
      legacy.setAttribute('aria-label', 'Home');
      return legacy;
    }
    var button = doc.createElement('button');
    button.type = 'button';
    button.className = 'hwc-page-home-button';
    button.textContent = '⌂  Home';
    button.setAttribute('aria-label', 'Return to Home');
    button.addEventListener('click', function (event) {
      event.preventDefault();
      event.stopPropagation();
      goHome();
    });
    root.insertBefore(button, root.firstChild);
    return button;
  }
  function goHome() {
    var win = window;
    /* Prefer the app's own Home route so its active-state and cleanup logic run. */
    var home = dashboard.querySelector('.hwc-mobile-nav-btn[data-hwc-nav-action="home"],[data-tab="dashboard"],[data-nav="dashboard"]');
    if (home) { home.click(); return; }

    ['closeHwcConvertPage', 'closeHwcAfnWalletPage', 'closeHwcMiningPage', 'closeHwcGiftPage'].forEach(function (name) {
      if (typeof win[name] === 'function') {
        try { win[name](); } catch (error) { console.warn('Home navigation cleanup:', name, error); }
      }
    });
    var module = doc.getElementById('modulePage');
    if (module) {
      module.classList.remove('active');
      module.hidden = true;
      module.removeAttribute('data-hwc-active-module');
    }
    ['walletPage', 'supportPage', 'profilePage', 'adminPanel'].forEach(function (id) {
      var page = doc.getElementById(id);
      if (page) { page.classList.remove('active'); page.hidden = true; }
    });
    doc.querySelectorAll('.dash-subpage.active').forEach(function (page) {
      if (page.id !== 'dashboardMain') { page.classList.remove('active'); page.hidden = true; }
    });
    var main = doc.getElementById('dashboardMain');
    if (main) { main.hidden = false; main.classList.add('active'); }
    var mobileHome = dashboard.querySelector('.hwc-mobile-nav-btn[data-hwc-nav-action="home"]');
    if (mobileHome) mobileHome.classList.add('active');
    dashboard.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  function sync() {
    activePageRoots().forEach(homeButtonFor);
  }
  sync();
  var observer = new MutationObserver(sync);
  observer.observe(dashboard, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['class', 'hidden', 'style', 'aria-hidden', 'data-hwc-active-module']
  });
  window.addEventListener('hewad-page-changed', sync);
  console.info('HEWAD COIN unified page layout initialized.');
})();