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

  var style = doc.createElement('style');
  style.id = 'hwc-global-back-style';
  style.textContent =
    '#hwcGlobalBackButton{position:fixed;top:calc(env(safe-area-inset-top,0px) + 70px);left:12px;z-index:2147483000;display:none;min-width:62px;height:34px;padding:0 13px;border:1px solid rgba(218,181,91,.55);border-radius:9px;background:rgba(19,23,28,.96);color:#f1d27d;font:700 13px/1 Arial, sans-serif;box-shadow:0 3px 12px #0005;cursor:pointer;touch-action:manipulation}#hwcGlobalBackButton:focus-visible{outline:2px solid #f1d27d;outline-offset:2px}body.theme-light #hwcGlobalBackButton{background:#fff;color:#755516;border-color:#b18a36}';
  (doc.head || doc.documentElement).appendChild(style);

  var backButton = doc.createElement('button');
  backButton.type = 'button';
  backButton.id = 'hwcGlobalBackButton';
  backButton.textContent = 'Back';
  backButton.setAttribute('aria-label', 'Back');
  doc.body.appendChild(backButton);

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
    var selectors = [
      '#hwcStakeBack', '#hd-back', '#hwcWithdrawBack',
      '#hwcAfnWallet .afnw-back', '#hwcAfnManualDeposit [data-afnw]',
      '#hwcGlobalBackLegacy', '[data-hwc-staking-back]',
      '[data-wd-back]', '[data-wd-back-home]', '[data-wd-back-list]',
      '[data-hwc-page="home"]', '[data-admin-home]',
      '[data-admin-kyc-back]', '[data-hwc-admin-back]',
      '#adminPanel .dash-back-home', '#modulePage.active .dash-back-home',
      '#walletPage .dash-back-home', '.dash-subpage.active .dash-back-home',
      '#hwcAfnWallet .afnw-back', '#hwcAdminDepositPage [data-deposit-action="back"]',
      '#hwcAdminDepositPage .hdm-back', '#walletPage [data-hwc-wallet-back]', '#walletPage .hwc-wallet-back'
    ];
    for (var i = 0; i < selectors.length; i++) {
      var list = doc.querySelectorAll(selectors[i]);
      for (var j = list.length - 1; j >= 0; j--) {
        if (visible(list[j])) return list[j];
      }
    }
    var active = doc.querySelector('#modulePage.active,.dash-subpage.active');
    if (active) {
      var local = active.querySelector('.dash-back-home,[data-back],button.back');
      if (visible(local)) return local;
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
      'hwcAfnWallet','hwcAfnManualDeposit','hwcAdminDepositPage',\n      'hwcWalletHome','hwcWalletHdcPage','hwcWalletHistoryPage'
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

  function updateButton() {
    var modal = activeModal();
    var show = !modal && !isHome();
    backButton.style.display = show ? 'block' : 'none';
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
        var dashboardTab = doc.querySelector('#dashboard [data-tab="dashboard"],#dashboard [data-nav="dashboard"]');
        if (dashboardTab && visible(dashboardTab)) dashboardTab.click();
        else {
          var dash = doc.getElementById('dashboardMain');
          var views = doc.querySelectorAll('.dash-subpage.active');
          views.forEach(function (el) { el.classList.remove('active'); el.hidden = true; });
          if (dash) { dash.hidden = false; dash.classList.add('active'); }
        }
      }
    } finally {
      win.setTimeout(function () { busy = false; updateButton(); }, 80);
    }
  }

  backButton.addEventListener('click', function () {
    /* Let popstate perform the one shared action when a route entry exists. */
    if (routeIndex > 0) {
      try { win.history.back(); } catch (_) { runBack(); }
    } else {
      runBack();
    }
  });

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
    if (!target || target === backButton || target.closest('#hwcGlobalBackButton')) return;
    if (target.matches('#hwcStakeBack,#hd-back,#hwcWithdrawBack,.afnw-back,.hwc-wallet-back,[data-wd-back],[data-wd-back-home],[data-wd-back-list],[data-hwc-page="home"],[data-admin-home],[data-hwc-staking-back],.dash-back-home')) return;
    lastNavigationElement = target;
  }, true);

  /* If an app-local legacy back control is used, synchronize the same history stack. */
  doc.addEventListener('click', function (event) {
    var node = event.target && event.target.closest ? event.target.closest(
      '#hwcStakeBack,#hd-back,#hwcWithdrawBack,.afnw-back,.hwc-wallet-back,[data-wd-back],' +
      '[data-wd-back-home],[data-wd-back-list],[data-hwc-page="home"],' +
      '[data-admin-home],[data-hwc-staking-back],.dash-back-home'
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
