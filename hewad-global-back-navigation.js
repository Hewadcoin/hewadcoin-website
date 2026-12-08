/* HEWAD COIN — safe in-app Back handling.
   Adds one browser-history entry per actual in-app page transition.
   Never hides/removes page controls, never rewrites auth or wallet state. */
(function () {
  'use strict';
  if (window.__HWC_SAFE_BACK__) return;
  window.__HWC_SAFE_BACK__ = true;

  var win = window, doc = document;
  var suppress = false;
  var lastSignature = '';
  var routeStack = [];

  function visible(el) {
    if (!el || !el.isConnected || el.hidden) return false;
    var css;
    try { css = win.getComputedStyle(el); } catch (_) { return false; }
    return css.display !== 'none' && css.visibility !== 'hidden' &&
      (el.getBoundingClientRect().width > 0 || el.getBoundingClientRect().height > 0);
  }

  function signature() {
    var active = [];
    var ids = ['login','signup','resetPassword','dashboardMain','walletPage',
      'supportPage','profilePage','adminPanel','modulePage','hwcFeatureModal',
      'hwcSendHewadModal','hwcAfnWallet','hwcAfnManualDeposit',
      'hwcAdminDepositPage','hwcWalletHome','hwcWalletHdcPage',
      'hwcWalletHistoryPage','hwcPositionManagementView'];
    ids.forEach(function (id) {
      var el = doc.getElementById(id);
      if (el && (visible(el) || el.classList.contains('active') ||
          el.classList.contains('afnw-open') || el.classList.contains('open'))) {
        active.push(id);
      }
    });
    doc.querySelectorAll('#dashboard .dash-subpage.active, #adminPanel .admin-view').forEach(function (el) {
      if (visible(el) && active.indexOf(el.id || el.className) < 0) {
        active.push(el.id || String(el.className));
      }
    });
    return active.join('|') || 'home';
  }

  function clickFirst(selectors, root) {
    root = root || doc;
    for (var i = 0; i < selectors.length; i++) {
      var el = root.querySelector(selectors[i]);
      if (el && !el.disabled && el.isConnected) {
        el.click();
        return true;
      }
    }
    return false;
  }

  function goBackInApp() {
    /* First close a true overlay/modal, without navigating away from its page. */
    var overlay = doc.querySelector('.hwc-feature-modal, .modal.show, .popup.show, dialog[open], #hwcNoticeModal, #hwcConfirmModal');
    if (visible(overlay)) {
      if (clickFirst(['.hwc-feature-close','[data-bs-dismiss="modal"]','[data-dismiss="modal"]','[data-close],.btn-close'], overlay)) return;
      if (overlay.tagName === 'DIALOG' && overlay.close) { overlay.close(); return; }
      overlay.remove();
      return;
    }

    /* Gift and Send Hewad are full dashboard pages with established Home actions. */
    var gift = doc.getElementById('hwcFeatureModal');
    if (gift && (visible(gift) || gift.classList.contains('active'))) {
      if (clickFirst(['[data-hwc-page="home"]'], gift)) return;
      gift.remove();
    }
    var send = doc.getElementById('hwcSendHewadModal');
    if (send && (visible(send) || send.classList.contains('active') || send.classList.contains('open'))) {
      if (clickFirst(['#hwcSendBackHome','#hwcSendClose'], send)) return;
      send.classList.remove('active','open');
      send.hidden = true;
    }

    /* Use the current page's own Back/Home control whenever it has one. */
    var activePage = doc.querySelector('#dashboard .dash-subpage.active, #modulePage.active, #hwcAfnWallet.afnw-open, #hwcAfnManualDeposit.afnw-open, #hwcAdminDepositPage');
    if (activePage) {
      if (clickFirst([
        '[data-hwc-page="home"]','#hwcStakeBack','#hd-back','#hwcWithdrawBack',
        '#hwcSupportHomeBack','#websiteSupportBack','.support-back',
        '.afnw-back','.hwc-wallet-back','[data-wd-back]','[data-wd-back-home]',
        '[data-wd-back-list]','[data-hwc-wallet-back]','[data-deposit-action="back"]',
        '.hdm-back','[data-ref-member-back]','[data-ref-admin-home]',
        '[data-admin-kyc-back]','[data-hwc-admin-back]','.dash-back-home',
        '[data-back]','button.back'
      ], activePage)) return;
    }

    /* Admin subpages return to the Admin home view. */
    var admin = doc.getElementById('adminPanel');
    if (visible(admin) || (admin && admin.classList.contains('active'))) {
      var adminHome = doc.getElementById('adminHome');
      if (adminHome) {
        admin.querySelectorAll('.admin-view').forEach(function (view) {
          view.hidden = view !== adminHome;
          view.style.display = view === adminHome ? 'block' : 'none';
        });
        adminHome.hidden = false;
        adminHome.style.display = 'block';
        return;
      }
    }

    /* Default: return to the dashboard's main menu, not out of the website. */
    var dashboardTab = doc.querySelector('#dashboard [data-tab="dashboard"], #dashboard [data-nav="dashboard"]');
    if (dashboardTab && visible(dashboardTab)) { dashboardTab.click(); return; }
    doc.querySelectorAll('#dashboard .dash-subpage.active').forEach(function (page) {
      if (page.id !== 'dashboardMain') {
        page.classList.remove('active');
        page.hidden = true;
      }
    });
    var main = doc.getElementById('dashboardMain');
    if (main) { main.hidden = false; main.classList.add('active'); }
    var card = doc.getElementById('memberCard');
    if (card) card.hidden = false;
    win.scrollTo(0, 0);
  }

  function recordTransition() {
    var next = signature();
    if (next === lastSignature) return;
    var previous = lastSignature;
    lastSignature = next;
    if (suppress) return;
    /* Ignore initial auth/login visibility changes; track only transitions
       after the dashboard has been entered. */
    if (previous === 'home' && next.indexOf('login') >= 0) return;
    if (next === 'home' || next.indexOf('dashboardMain') >= 0 && next.indexOf('dash-subpage') < 0) {
      routeStack = ['home'];
      return;
    }
    routeStack.push(next);
    try { win.history.pushState({ hwcSafeBack: true, depth: routeStack.length - 1 }, '', win.location.href); } catch (_) {}
  }

  lastSignature = signature();
  routeStack = [lastSignature];
  var observer = new MutationObserver(function () { recordTransition(); });
  observer.observe(doc.body, {
    subtree: true, childList: true, attributes: true,
    attributeFilter: ['class','hidden','style','aria-hidden']
  });

  win.addEventListener('popstate', function () {
    if (routeStack.length <= 1) return;
    routeStack.pop();
    var expected = routeStack[routeStack.length - 1] || 'home';
    var current = signature();
    if (current !== expected) {
      suppress = true;
      goBackInApp();
      win.setTimeout(function () {
        lastSignature = signature();
        suppress = false;
      }, 180);
    } else {
      lastSignature = current;
    }
  });

  /* When a visible in-app Back control is tapped, consume its matching
     history entry too, so the next Android Back does not skip a page. */
  doc.addEventListener('click', function (event) {
    var back = event.target && event.target.closest ? event.target.closest(
      '#hwcStakeBack,#hd-back,#hwcWithdrawBack,#hwcSendBackHome,#hwcSendClose,' +
      '#hwcFeatureModal [data-hwc-page="home"],#hwcFeatureModal .hwc-feature-close,' +
      '.afnw-back,.hwc-wallet-back,.support-back,#hwcSupportHomeBack,#websiteSupportBack,' +
      '[data-wd-back],[data-wd-back-home],[data-wd-back-list],[data-hwc-page="home"],' +
      '[data-admin-home],[data-hwc-staking-back],.dash-back-home,[data-back],button.back,' +
      '[data-ref-member-back],[data-ref-admin-home],[data-admin-kyc-back],[data-hwc-admin-back],' +
      '[data-hwc-wallet-back],[data-deposit-action="back"],.hdm-back'
    ) : null;
    if (!back) return;
    win.setTimeout(function () {
      var current = signature();
      if (routeStack.length > 1 && current !== routeStack[routeStack.length - 1]) {
        routeStack.pop();
        lastSignature = current;
        try { win.history.back(); } catch (_) {}
      } else {
        lastSignature = current;
      }
    }, 120);
  }, true);

  win.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !event.defaultPrevented) goBackInApp();
  }, true);

  console.info('HEWAD COIN safe in-app Back navigation initialized.');
})();
