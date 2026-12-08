/* HEWAD COIN — unified in-app Back navigation.
   Runs inside the application iframe so Android/browser Back and the visible
   Back control share the same history stack. Does not touch auth or business data. */
(function () {
  'use strict';
  if (window.__HWC_GLOBAL_BACK__) return;
  window.__HWC_GLOBAL_BACK__ = true;

  var doc = document;
  var win = window;
  var busy = false;
  var suppressRouteRecord = false;
  var nativeBackInProgress = false;
  var routeIndex = 0;
  var lastSignature = '';
  var routeStates = [];
  var routeActions = [];
  var lastNavigationElement = null;
  var rootState = { hwcGlobalBack: true, index: 0 };
  try {
    win.history.replaceState(rootState, '', win.location.href);
  } catch (_) {}

  /* The floating Back button was removed because it overlapped the member card.
     Android/browser system Back remains handled by the shared history logic below. */
  var backButton = null;

  function visible(el) {
    if (!el || !el.isConnected) return false;
    var cs;
    try { cs = win.getComputedStyle(el); } catch (_) { return false; }
    return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' &&
      (el.getBoundingClientRect().width > 0 || el.getBoundingClientRect().height > 0);
  }

  function activeModal() {
    var selectors = [
      '[role="dialog"]', 'dialog[open]', '.modal.show', '.modal.active',
      '.popup.show', '.popup.active', '.swal2-container',
      '#hwcNoticeModal', '#hwcConfirmModal', '#kycScreen',
      '#hwcAfnManualDeposit.afnw-open'
    ];
    for (var i = selectors.length - 1; i >= 0; i--) {
      var nodes = doc.querySelectorAll(selectors[i]);
      for (var j = nodes.length - 1; j >= 0; j--) {
        if (visible(nodes[j])) return nodes[j];
      }
    }
    return null;
  }

  function closeModal(modal) {
    if (!modal) return false;
    var close = modal.querySelector(
      '[data-bs-dismiss="modal"],[data-dismiss="modal"],[data-close],.btn-close,' +
      '.modal-close,[aria-label="Close"],[aria-label="close"],button.close'
    );
    if (close && visible(close)) { close.click(); return true; }
    if (modal.id === 'kycScreen') {
      var kycClose = doc.getElementById('closeKyc');
      if (kycClose) { kycClose.click(); return true; }
    }
    if (modal.tagName === 'DIALOG' && typeof modal.close === 'function') {
      modal.close(); return true;
    }
    modal.dispatchEvent(new win.KeyboardEvent('keydown', {
      key: 'Escape', code: 'Escape', bubbles: true, cancelable: true
    }));
    doc.dispatchEvent(new win.KeyboardEvent('keydown', {
      key: 'Escape', code: 'Escape', bubbles: true, cancelable: true
    }));
    return true;
  }

  function findPageBack() {
    /* Page-specific controls are hidden from users, but retained as internal
       action endpoints so the single native Back handler can preserve each
       module's established close/return behavior. */
    var selectors = [
      '#hwcStakeBack', '#hd-back', '#hwcWithdrawBack', '#hwcSendBackHome', '#hwcSendClose', '#hwcFeatureModal .hwc-feature-close', '#hwcSupportHomeBack', '#websiteSupportBack', '.support-back',
      '#hwcAfnWallet .afnw-back', '#hwcAfnManualDeposit [data-afnw]',
      '[data-ref-member-back]', '[data-ref-admin-home]',
      '#hwcGlobalBackLegacy', '[data-hwc-staking-back]',
      '[data-wd-back]', '[data-wd-back-home]', '[data-wd-back-list]',
      '[data-hwc-page="home"]', '[data-admin-home]',
      '[data-admin-kyc-back]', '[data-hwc-admin-back]',
      '#adminPanel .dash-back-home', '#modulePage.active .dash-back-home',
      '#walletPage .dash-back-home', '.dash-subpage.active .dash-back-home',
      '#hwcAfnWallet .afnw-back', '#hwcAdminDepositPage [data-deposit-action="back"]',
      '#hwcAdminDepositPage .hdm-back', '#walletPage [data-hwc-wallet-back]', '#walletPage .hwc-wallet-back'
    ];
    function usable(node) { return !!(node && node.isConnected && !node.disabled); }
    function belongsToActivePage(node) {
      if (!node || !node.isConnected ||
          node.closest('.dash-bottom-nav,.dash-nav,.hwc-mobile-nav,.hwc-stake-bottom')) return false;
      var hosts = doc.querySelectorAll(
        '#modulePage.active,.dash-subpage.active,#hwcAfnWallet.afnw-open,' +
        '#hwcAfnManualDeposit.afnw-open,#hwcAdminDepositPage,#hwcWalletHome,' +
        '#hwcWalletHdcPage,#hwcWalletHistoryPage,#hwcPositionManagementView'
      );
      for (var h = hosts.length - 1; h >= 0; h--) {
        var host = hosts[h];
        if (host.contains(node) && (visible(host) || host.classList.contains('active') ||
            host.classList.contains('afnw-open'))) return true;
      }
      var adminPanel = doc.getElementById('adminPanel');
      if (adminPanel && visible(adminPanel)) {
        var adminView = node.closest('#adminPanel .admin-view');
        if (adminView && visible(adminView)) return true;
      }
      return false;
    }
    for (var i = 0; i < selectors.length; i++) {
      var list = doc.querySelectorAll(selectors[i]);
      for (var j = list.length - 1; j >= 0; j--) {
        if (usable(list[j]) && belongsToActivePage(list[j])) return list[j];
      }
    }
    var active = doc.querySelector('#modulePage.active,.dash-subpage.active');
    if (active) {
      var local = active.querySelector('.dash-back-home,[data-back],button.back');
      if (usable(local)) return local;
    }
    /* Find page-owned return controls even without a known data attribute. */
    var containers = doc.querySelectorAll(
      '#modulePage.active,.dash-subpage.active,#adminPanel.active .admin-view'
    );
    var returnLabel = /^(?:[←‹↩↶]\s*)?(?:(?:back|return)(?:\s+to)?\s+.+|go\s+back|(?:back|home|dashboard|control panel|بېرته|شاته|کور|ډشبورډ|بازگشت|خانه|داشبورد)(?:\s+(?:home|page|screen))?)$/;
    for (var c = containers.length - 1; c >= 0; c--) {
      var controls = containers[c].querySelectorAll('button,a,[role="button"]');
      for (var k = controls.length - 1; k >= 0; k--) {
        var candidate = controls[k];
        if (!usable(candidate) ||
            candidate.closest('.dash-bottom-nav,.dash-nav,.hwc-mobile-nav,.hwc-stake-bottom')) continue;
        var text = String(candidate.getAttribute('aria-label') || candidate.getAttribute('title') ||
          candidate.innerText || candidate.textContent || '').replace(/\s+/g,' ').trim().toLowerCase();
        if (returnLabel.test(text)) return candidate;
      }
    }
    return null;
  }

  function isHome() {
    var dashboard = doc.getElementById('dashboard');
    var main = doc.getElementById('dashboardMain');
    var login = doc.getElementById('login');
    var signup = doc.getElementById('signup');
    var recovery = doc.getElementById('resetPassword');
    var wallet = doc.getElementById('walletPage');
    var profile = doc.getElementById('profilePage');
    var admin = doc.getElementById('adminPanel');
    var afn = doc.getElementById('hwcAfnWallet');
    var module = doc.getElementById('modulePage');
    if (visible(login) || visible(signup) || visible(recovery)) return true;
    return !!(visible(dashboard) && visible(main) &&
      (!wallet || !wallet.classList.contains('active')) &&
      (!profile || !profile.classList.contains('active')) &&
      (!admin || !admin.classList.contains('active')) &&
      (!afn || !afn.classList.contains('afnw-open')) &&
      (!module || !module.classList.contains('active')) &&
      !doc.querySelector('.dash-subpage.active'));
  }

  function pageSignature() {
    var ids = [
      'login','signup','resetPassword','dashboard','dashboardMain','walletPage',
      'supportPage','profilePage','adminPanel','adminHome','adminUsers','adminKyc',
      'adminKycList','adminNotifications','adminSupportHome','modulePage',
      'hwcAfnWallet','hwcAfnManualDeposit','hwcAdminDepositPage',
      'hwcWalletHome','hwcWalletHdcPage','hwcWalletHistoryPage'
    ];
    var values = [];
    ids.forEach(function (id) {
      var el = doc.getElementById(id);
      if (!el) return;
      var active = visible(el) || el.classList.contains('active') ||
        el.classList.contains('afnw-open');
      if (active) values.push(id + ':' + (el.getAttribute('data-hwc-active-module') || ''));
    });
    doc.querySelectorAll('.dash-subpage.active,.admin-view').forEach(function (el) {
      if (el.id && visible(el)) values.push(el.id);
    });
    return values.join('|') || 'home';
  }

  function backHost() {
    var module = doc.getElementById('modulePage');
    if (visible(module) && module.classList.contains('active')) return module;
    var customIds = ['hwcWalletHome','hwcWalletHdcPage','hwcWalletHistoryPage',
      'hwcAfnWallet','hwcAfnManualDeposit','hwcAdminDepositPage'];
    for (var i = customIds.length - 1; i >= 0; i--) {
      var custom = doc.getElementById(customIds[i]);
      if (visible(custom)) return custom;
    }
    var pm = doc.getElementById('hwcPositionManagementView');
    if (visible(pm)) return pm;
    var adminPanel = doc.getElementById('adminPanel');
    if (visible(adminPanel)) {
      var adminViews = adminPanel.querySelectorAll('.admin-view');
      for (var j = adminViews.length - 1; j >= 0; j--) {
        if (visible(adminViews[j]) && adminViews[j].id !== 'adminHome') return adminViews[j];
      }
    }
    var subpages = doc.querySelectorAll('.dash-subpage.active');
    for (var k = subpages.length - 1; k >= 0; k--) {
      var subpage = subpages[k];
      if (subpage.id !== 'walletPage' && subpage.id !== 'supportPage' &&
          subpage.id !== 'profilePage' && visible(subpage)) return subpage;
    }
    return null;
  }

  function updateButton() {
    /* Remove visible in-page Back/Home buttons. Keep the original controls
       mounted off-screen so native Android/browser Back can invoke each
       page's existing return action without rewriting page/business logic. */
    doc.querySelectorAll('[data-hwc-global-back]').forEach(function (node) {
      if (node && node.parentNode) node.parentNode.removeChild(node);
    });
    var selectors = [
      '#hwcStakeBack','#hd-back','#hwcWithdrawBack','#hwcSendBackHome','#hwcSendClose','#hwcFeatureModal .hwc-feature-close','.afnw-back','.hwc-wallet-back','#hwcSupportHomeBack','#websiteSupportBack','.support-back',
      '[data-wd-back]','[data-wd-back-home]','[data-wd-back-list]',
      '[data-hwc-page="home"]','[data-admin-home]','[data-admin-kyc-back]',
      '[data-hwc-admin-back]','[data-hwc-staking-back]','.dash-back-home',
      '[data-hwc-wallet-back]','[data-deposit-action="back"]','.hdm-back',
      '[data-ref-member-back]','[data-ref-admin-home]'
    ].join(',');
    var marked = new Set();
    doc.querySelectorAll(selectors).forEach(function (node) {
      if (node.closest('.dash-bottom-nav,.dash-nav,.hwc-mobile-nav,.hwc-stake-bottom')) return;
      marked.add(node);
    });
    /* Catch page-specific Back/Return buttons that do not expose a common
       data attribute, while excluding the persistent app navigation. */
    doc.querySelectorAll('#dashboard button,#dashboard a,#dashboard [role="button"]').forEach(function (node) {
      if (node.closest('.dash-bottom-nav,.dash-nav,.hwc-mobile-nav,.hwc-stake-bottom')) return;
      var label = String(node.getAttribute('aria-label') || node.getAttribute('title') ||
        node.innerText || node.textContent || '').replace(/\s+/g,' ').trim().toLowerCase();
      if (/^(?:[←‹↩↶]\s*)?(?:(?:back|return)(?:\s+to)?\s+.+|go\s+back|(?:back|home|dashboard|control panel|بېرته|شاته|کور|ډشبورډ|بازگشت|خانه|داشبورد)(?:\s+(?:home|page|screen))?)$/.test(label) ||
          /^(?:[←‹↩↶]\s*)?back$/.test(label)) marked.add(node);
    });
    marked.forEach(function (node) {
      /* Avoid writing unchanged attributes: this script observes class and
         aria-hidden mutations, so redundant writes can retrigger the observer. */
      if (!node.classList.contains('hwc-native-back-hidden')) {
        node.classList.add('hwc-native-back-hidden');
      }
      if (node.getAttribute('aria-hidden') !== 'true') {
        node.setAttribute('aria-hidden','true');
      }
      if (node.getAttribute('tabindex') !== '-1') {
        node.setAttribute('tabindex','-1');
      }
    });
  }
  if (!doc.getElementById('hwc-native-back-hidden-style')) {
    var backStyle = doc.createElement('style');
    backStyle.id = 'hwc-native-back-hidden-style';
    backStyle.textContent = '.hwc-native-back-hidden{display:none!important;visibility:hidden!important;position:absolute!important;width:0!important;height:0!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;opacity:0!important;overflow:hidden!important;pointer-events:none!important;}';
    (doc.head || doc.documentElement).appendChild(backStyle);
  }

  function runBack() {
    if (busy) return;
    busy = true;
    try {
      var modal = activeModal();
      if (modal) {
        closeModal(modal);
        return;
      }
      if (isHome()) {
        /* Keep a same-origin guard entry so Android Back cannot leave the app. */
        try { win.history.pushState(rootState, '', win.location.href); } catch (_) {}
        routeIndex = 0;
        return;
      }
      var target = findPageBack();
      if (target) {
        target.click();
      } else {
        var adminPanel = doc.getElementById('adminPanel');
        if (visible(adminPanel)) {
          var adminHome = doc.getElementById('adminHome');
          if (adminHome) {
            adminPanel.querySelectorAll('.admin-view').forEach(function (view) {
              view.hidden = view !== adminHome;
              view.style.display = view === adminHome ? 'block' : 'none';
            });
            adminHome.hidden = false;
            adminHome.style.display = 'block';
          }
        } else {
          var dashboardTab = doc.querySelector('#dashboard [data-tab="dashboard"],#dashboard [data-nav="dashboard"]');
          if (dashboardTab && visible(dashboardTab)) dashboardTab.click();
          else {
            var dash = doc.getElementById('dashboardMain');
            var views = doc.querySelectorAll('.dash-subpage.active');
            views.forEach(function (el) { el.classList.remove('active'); el.hidden = true; });
            if (dash) { dash.hidden = false; dash.classList.add('active'); }
          }
        }
      }
    } finally {
      win.setTimeout(function () { busy = false; updateButton(); }, 80);
    }
  }

  win.addEventListener('popstate', function (event) {
    if (nativeBackInProgress) { nativeBackInProgress = false; updateButton(); return; }
    if (busy) return;
    var destinationIndex = event.state && event.state.hwcGlobalBack === true ? Number(event.state.index || 0) : null;
    if (destinationIndex !== null && destinationIndex > routeIndex) {
      var forwardAction = routeActions[destinationIndex];
      routeIndex = destinationIndex;
      if (forwardAction && forwardAction.isConnected) {
        suppressRouteRecord = true;
        busy = true;
        forwardAction.click();
        win.setTimeout(function () {
          lastSignature = pageSignature();
          suppressRouteRecord = false;
          busy = false;
          updateButton();
        }, 180);
      } else {
        updateButton();
        console.warn('HEWAD COIN: Forward history entry has no reusable in-app action.');
      }
      return;
    }
    if (activeModal()) {
      /* Modal Back consumes one browser step but preserves the current page entry. */
      runBack();
      try { win.history.pushState({ hwcGlobalBack: true, index: routeIndex }, '', win.location.href); } catch (_) {}
      return;
    }
    if (routeIndex > 0) routeIndex--;
    runBack();
    /* At the app boundary, restore a same-origin history guard instead of exiting. */
    if (routeIndex <= 0) {
      routeIndex = 0;
      win.setTimeout(function () {
        try { win.history.pushState(rootState, '', win.location.href); } catch (_) {}
      }, 0);
    }
  });

  /* Observe actual page changes rather than every button click. This avoids adding
     history entries for form submissions, filters, copy actions, and other controls. */
  lastSignature = pageSignature();
  var observer = new MutationObserver(function () {
    updateButton();
    var next = pageSignature();
    if (next === lastSignature) return;
    lastSignature = next;
    if (suppressRouteRecord || busy) return;
    if (isHome()) return;
    routeIndex++;
    routeStates.push(next);
    routeActions[routeIndex] = lastNavigationElement;
    lastNavigationElement = null;
    try {
      win.history.pushState({ hwcGlobalBack: true, index: routeIndex }, '', win.location.href);
    } catch (_) {}
  });
  observer.observe(doc.body, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['class','hidden','style','aria-hidden','data-hwc-active-module']
  });

  /* Remember the control that caused each real route change so browser Forward
     can replay the same in-app destination without changing its route semantics. */
  doc.addEventListener('click', function (event) {
    var target = event.target && event.target.closest ? event.target.closest('button,a,[role="button"],[data-tab],[data-nav],[data-action],[data-hwc-page],[data-hwc-wallet-action],[data-admin-open]') : null;
    if (!target || target === backButton || target.matches('[data-hwc-global-back]') || target.closest('#hwcGlobalBackButton')) return;
    if (target.matches('#hwcStakeBack,#hd-back,#hwcWithdrawBack,.afnw-back,.hwc-wallet-back,.support-back,#hwcSupportHomeBack,#websiteSupportBack,[data-wd-back],[data-wd-back-home],[data-wd-back-list],[data-hwc-page="home"],[data-admin-home],[data-hwc-staking-back],.dash-back-home,[data-ref-member-back],[data-ref-admin-home],[data-admin-kyc-back],[data-hwc-admin-back],[data-hwc-wallet-back],[data-deposit-action="back"],.hdm-back')) return;
    lastNavigationElement = target;
  }, true);

  /* If an app-local legacy back control is used, synchronize the same history stack. */
  doc.addEventListener('click', function (event) {
    var node = event.target && event.target.closest ? event.target.closest(
      '#hwcStakeBack,#hd-back,#hwcWithdrawBack,#hwcSendBackHome,#hwcSendClose,#hwcFeatureModal .hwc-feature-close,.afnw-back,.hwc-wallet-back,.support-back,#hwcSupportHomeBack,#websiteSupportBack,[data-wd-back],' +
      '[data-wd-back-home],[data-wd-back-list],[data-hwc-page="home"],' +
      '[data-admin-home],[data-hwc-staking-back],.dash-back-home,' +
      '[data-ref-member-back],[data-ref-admin-home],[data-admin-kyc-back],[data-hwc-admin-back],' +
      '[data-hwc-wallet-back],[data-deposit-action="back"],.hdm-back'
    ) : null;
    if (!node || node === backButton || busy) return;
    win.setTimeout(function () {
      lastSignature = pageSignature();
      if (routeIndex > 0) {
        routeIndex--;
        nativeBackInProgress = true;
        try { win.history.back(); } catch (_) { nativeBackInProgress = false; }
      }
      updateButton();
    }, 100);
  }, true);

  doc.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    var modal = activeModal();
    if (modal) closeModal(modal);
  }, true);

  updateButton();
  console.info('HEWAD COIN unified Back navigation initialized.');
})();
