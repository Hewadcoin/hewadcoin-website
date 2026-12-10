/* HEWAD COIN — unified browser / Android Back navigation.
   UI routing only. Financial, authentication, database and permission logic are untouched. */
(function () {
  'use strict';
  if (window.__HWC_SAFE_BACK_V2__) return;
  window.__HWC_SAFE_BACK_V2__ = true;

  var doc = document;
  var host = window;
  try { if (window.parent && window.parent !== window) host = window.parent; } catch (_) {}
  var navKey = 'hwcBackNavigation';
  var currentIndex = 0;
  var lastSignature = '';
  var suppress = false;
  var scanTimer = 0;
  var routeStates = Object.create(null);

  function visible(el) {
    if (!el || !el.isConnected || el.hidden) return false;
    try {
      var css = window.getComputedStyle(el);
      var rect = el.getBoundingClientRect();
      return css.display !== 'none' && css.visibility !== 'hidden' &&
        (rect.width > 0 || rect.height > 0);
    } catch (_) { return false; }
  }

  function signature() {
    var screen = doc.querySelector('.screen.active');
    if (screen && screen.id !== 'dashboard') return screen.id || 'auth';
    var dashboard = doc.getElementById('dashboard');
    if (!dashboard || !dashboard.classList.contains('active')) return screen ? screen.id : 'home';

    var parts = ['dashboard'];
    var ids = [
      'dashboardMain','walletPage','supportPage','profilePage','adminPanel',
      'notificationsPage','modulePage','hwcAfnWallet','hwcAfnManualDeposit',
      'hwcAdminDepositPage','hwcWalletHome','hwcWalletHdcPage','hwcWalletHistoryPage',
      'hwcPositionManagementView','hwcFeatureModal','hwcSendHewadModal'
    ];
    ids.forEach(function (id) {
      var el = doc.getElementById(id);
      if (el && (visible(el) || el.classList.contains('active') ||
          el.classList.contains('afnw-open') || el.classList.contains('open'))) {
        var value = id;
        if (id === 'modulePage' && el.getAttribute('data-hwc-active-module')) {
          value += ':' + el.getAttribute('data-hwc-active-module');
        }
        parts.push(value);
      }
    });
    doc.querySelectorAll('#dashboard .dash-subpage.active, #dashboard .admin-view, #dashboard .admin-page')
      .forEach(function (el) {
        if (!visible(el)) return;
        var value = el.id || String(el.className || '').trim().replace(/\s+/g, '.');
        if (value && parts.indexOf(value) < 0) parts.push(value);
      });
    ['.hwc-feature-modal','.modal.show','.popup.show','dialog[open]',
      '#hwcNoticeModal','#hwcConfirmModal'].forEach(function (selector) {
      var el = doc.querySelector(selector);
      if (visible(el)) parts.push('overlay:' + (el.id || selector));
    });
    return parts.join('|');
  }

  function getState() {
    try { return host.history.state || {}; } catch (_) { return {}; }
  }

  function writeState(sig, index, replace) {
    try {
      var old = getState();
      var next = {};
      if (old && typeof old === 'object') {
        Object.keys(old).forEach(function (key) { next[key] = old[key]; });
      }
      next[navKey] = { version: 2, index: index, signature: sig };
      if (replace) host.history.replaceState(next, '', host.location.href);
      else host.history.pushState(next, '', host.location.href);
      routeStates[index] = sig;
      return true;
    } catch (error) {
      console.warn('HEWAD COIN could not update browser history:', error);
      return false;
    }
  }

  function isDashboard(sig) { return String(sig).indexOf('dashboard|') === 0; }
  function isAuth(sig) { return /^(home|signup|login|reset)$/.test(String(sig)); }
  function hasOverlay(sig) { return String(sig).indexOf('overlay:') >= 0; }
  function isStandaloneFeature(sig) {
    return /(?:^|\|)(?:hwcFeatureModal|hwcSendHewadModal)(?:\||$)/.test(String(sig || ''));
  }

  /* Feature modules call these hooks directly. This avoids relying only on a
     delayed MutationObserver inside the iframe for Android/iOS Back history. */
  function recordStandaloneOpen() {
    /* A Back event restores the previous screen by invoking the feature's
       normal close action. Do not create a fresh history entry during restore. */
    if (suppress) return;
    var next = signature();
    if (!isStandaloneFeature(next) || next === lastSignature) return;
    lastSignature = next;
    currentIndex += 1;
    writeState(next, currentIndex, false);
  }
  function recordStandaloneClose() {
    var previous = lastSignature;
    var next = signature();
    /* popstate already consumed the feature entry. The close callback runs
       inside restoreSignature(); calling history.back() again would skip the
       actual previous in-app page (or leave the website). */
    if (suppress) {
      lastSignature = next;
      return;
    }
    if (!isStandaloneFeature(previous) || isStandaloneFeature(next)) return;
    lastSignature = next;
    if (currentIndex > 0) {
      try { host.history.back(); return; } catch (_) {}
    }
    scheduleScan();
  }
  window.hwcRecordStandaloneOpen = recordStandaloneOpen;
  window.hwcRecordStandaloneClose = recordStandaloneClose;

  function clickFirst(selectors, root) {
    root = root || doc;
    for (var i = 0; i < selectors.length; i++) {
      var el = root.matches && root.matches(selectors[i]) ? root : root.querySelector(selectors[i]);
      if (el && !el.disabled && el.isConnected) {
        el.click();
        return true;
      }
    }
    return false;
  }

  function closeOverlay() {
    var overlays = doc.querySelectorAll('.hwc-feature-modal, .modal.show, .popup.show, dialog[open], #hwcNoticeModal, #hwcConfirmModal');
    var overlay = Array.prototype.find.call(overlays, visible);
    if (!overlay) return false;
    if (clickFirst(['.hwc-feature-close','.btn-close','[data-bs-dismiss="modal"]',
      '[data-dismiss="modal"]','[data-close]','[aria-label="Close"]'], overlay)) return true;
    if (overlay.tagName === 'DIALOG' && typeof overlay.close === 'function') {
      overlay.close();
      return true;
    }
    overlay.hidden = true;
    overlay.classList.remove('show','open','active');
    overlay.style.setProperty('display', 'none', 'important');
    return true;
  }

  function targetRoot(sig) {
    sig = String(sig || '');
    if (sig.indexOf('walletPage') >= 0) return 'wallet';
    if (sig.indexOf('supportPage') >= 0) return 'support';
    if (sig.indexOf('profilePage') >= 0) return 'profile';
    if (sig.indexOf('adminPanel') >= 0) return 'control';
    if (sig.indexOf('dashboardMain') >= 0) return 'dashboard';
    return '';
  }

  function setAdminViewFromSignature(sig) {
    var panel = doc.getElementById('adminPanel');
    if (!panel) return false;
    var tokens = String(sig).split('|');
    var wanted = 'adminHome';
    for (var i = tokens.length - 1; i >= 0; i--) {
      if (/^admin(?!Panel$)[A-Za-z0-9_-]+$/.test(tokens[i]) && doc.getElementById(tokens[i])) {
        wanted = tokens[i];
        break;
      }
    }
    var views = panel.querySelectorAll('.admin-view,.admin-page');
    Array.prototype.forEach.call(views, function (view) {
      var active = view.id === wanted;
      view.hidden = !active;
      view.style.display = active ? 'block' : 'none';
    });
    var home = doc.getElementById(wanted);
    if (home) { home.hidden = false; home.style.display = 'block'; }
    return !!home;
  }

  function goToRoot(sig) {
    var root = targetRoot(sig);
    if (root) {
      var nav = doc.querySelector(
        '[data-tab="' + root + '"], [data-nav="' + root + '"], [data-hwc-nav-action="' + (root === 'dashboard' ? 'home' : root) + '"]'
      );
      if (nav) nav.click();
      else if (typeof window.openHwcMainWallet === 'function' && root === 'wallet') window.openHwcMainWallet();
      if (root === 'control') setAdminViewFromSignature(sig);
      return true;
    }
    if (/^(home|signup|login|reset)$/.test(String(sig))) {
      if (typeof window.showScreen === 'function') window.showScreen(sig);
      else {
        var auth = doc.getElementById(sig);
        if (auth) {
          doc.querySelectorAll('.screen').forEach(function (el) { el.classList.remove('active'); });
          auth.classList.add('active');
        }
      }
      return true;
    }
    return false;
  }

  function goBackInApp(expected) {
    if (hasOverlay(signature()) && !hasOverlay(expected)) {
      if (closeOverlay()) return;
    }

    var gift = doc.getElementById('hwcFeatureModal');
    if (gift && (visible(gift) || gift.classList.contains('active'))) {
      if (clickFirst(['[data-hwc-page="home"]','.hwc-feature-close'], gift)) return;
      /* The Gift success view replaces its original page controls. Keep system
         Back reliable even after redemption has replaced that original markup. */
      gift.remove();
      var giftHome = doc.getElementById('dashboardMain');
      if (giftHome) { giftHome.hidden = false; giftHome.classList.add('active'); }
      var giftCard = doc.getElementById('memberCard');
      if (giftCard) giftCard.hidden = false;
      return;
    }

    var send = doc.getElementById('hwcSendHewadModal');
    if (send && (visible(send) || send.classList.contains('active') || send.classList.contains('open'))) {
      if (clickFirst(['#hwcSendBackHome','#hwcSendClose'], send)) return;
      send.classList.remove('active','open');
      send.hidden = true;
    }

    var pageCandidates = doc.querySelectorAll(
      '#modulePage.active, #hwcAfnManualDeposit.afnw-open, #hwcAfnWallet.afnw-open, ' +
      '#hwcAdminDepositPage, #hwcPositionManagementView, #dashboard .dash-subpage.active'
    );
    var activePage = Array.prototype.find.call(pageCandidates, visible);
    var backSelectors = [
      '#hwcStakeBack','#hd-back','#hwcWithdrawBack','#hwcSupportHomeBack',
      '#websiteSupportBack','.support-back','.afnw-back','.hwc-wallet-back',
      '[data-wd-back]','[data-wd-back-home]','[data-wd-back-list]',
      '[data-hwc-wallet-back]','[data-deposit-action="back"]','.hdm-back',
      '[data-ref-member-back]','[data-ref-admin-home]','[data-admin-kyc-back]',
      '[data-hwc-admin-back]','[data-hwc-staking-back]','.hwc-admin-back',
      '.hwc-pm-back','.dash-back-home','[data-back]','button.back',
      '[data-admin-home]','[data-hwc-page="home"]'
    ];
    if (activePage && clickFirst(backSelectors, activePage)) {
      if (signature() === expected) return;
    }

    if (String(expected).indexOf('adminPanel') >= 0) {
      var control = doc.querySelector('[data-tab="control"],[data-nav="control"],[data-hwc-nav-action="control"]');
      if (control) control.click();
      setAdminViewFromSignature(expected);
      return;
    }

    if (goToRoot(expected)) return;

    /* Safe fallback for an unknown or directly opened nested screen. */
    var homeTab = doc.querySelector('[data-tab="dashboard"],[data-nav="dashboard"],[data-hwc-nav-action="home"]');
    if (homeTab) homeTab.click();
    else {
      doc.querySelectorAll('#dashboard .dash-subpage.active').forEach(function (page) {
        page.classList.remove('active');
        page.hidden = true;
      });
      var main = doc.getElementById('dashboardMain');
      if (main) { main.hidden = false; main.classList.add('active'); }
      var card = doc.getElementById('memberCard');
      if (card) card.hidden = false;
    }
  }

  function restoreSignature(expected) {
    if (signature() === expected) {
      lastSignature = expected;
      suppress = false;
      return;
    }
    suppress = true;
    goBackInApp(expected);
    window.setTimeout(function () {
      var actual = signature();
      if (actual !== expected && targetRoot(expected)) goToRoot(expected);
      lastSignature = signature();
      suppress = false;
    }, 180);
  }

  function onHostPopState(event) {
    var meta = event && event.state && event.state[navKey];
    if (!meta || meta.version !== 2 || typeof meta.index !== 'number') {
      currentIndex = 0;
      lastSignature = signature();
      return;
    }
    var targetIndex = Math.max(0, meta.index);
    var targetSig = String(meta.signature || routeStates[targetIndex] || 'dashboard|dashboardMain');
    if (targetIndex !== currentIndex) {
      currentIndex = targetIndex;
      restoreSignature(targetSig);
    } else {
      lastSignature = signature();
    }
  }

  function recordTransition() {
    if (suppress) return;
    var next = signature();
    if (next === lastSignature) return;
    var previous = lastSignature;
    lastSignature = next;

    /* Login success replaces the login entry instead of allowing Back to reopen
       an authenticated login screen. Logout clears the in-app route stack. */
    if (isDashboard(next) && isAuth(previous)) {
      writeState(next, currentIndex, true);
      return;
    }
    if (/^login$/.test(next) && isDashboard(previous)) {
      currentIndex = 0;
      routeStates = Object.create(null);
      writeState(next, 0, true);
      return;
    }

    /* Closing Send Hewad or Gift through an in-page control must consume its
       dedicated history entry too; otherwise the next Android Back reopens it. */
    if (isStandaloneFeature(previous) && !isStandaloneFeature(next) && currentIndex > 0) {
      try { host.history.back(); } catch (_) {}
      return;
    }

    /* Closing a modal with its own Close control consumes the modal history entry. */
    if (hasOverlay(previous) && !hasOverlay(next) && currentIndex > 0) {
      try { host.history.back(); } catch (_) {}
      return;
    }

    currentIndex += 1;
    writeState(next, currentIndex, false);
  }

  function scheduleScan() {
    if (suppress || scanTimer) return;
    scanTimer = window.setTimeout(function () {
      scanTimer = 0;
      recordTransition();
    }, 70);
  }

  /* Hide redundant in-page Back/Home controls. They remain in the DOM so the
     system Back handler can invoke their existing, page-specific actions. */
  var controlSelector = 'button,a,[role="button"],input[type="button"],input[type="submit"]';
  function hideRedundantControls(root) {
    root = root || doc;
    if (root.nodeType === 3) root = root.parentElement || doc;
    var candidates;
    if (root === doc) {
      candidates = doc.querySelectorAll(controlSelector);
    } else {
      candidates = [];
      if (root.matches && root.matches(controlSelector)) candidates.push(root);
      if (root.querySelectorAll) {
        Array.prototype.forEach.call(root.querySelectorAll(controlSelector), function (node) {
          candidates.push(node);
        });
      }
    }
    var markedSelector = '#hwcStakeBack,#hd-back,#hwcWithdrawBack,#hwcSupportHomeBack,' +
      '#websiteSupportBack,#hwcNotificationsBack,#hwcSendBackHome,' +
      '.dash-back-home,.hwc-page-home-button,.hwc-admin-back,.hwc-pm-back,' +
      '.afnw-back,.hwc-wallet-back,.support-back,[data-back],[data-back-home],' +
      '[data-hwc-home-return],[data-wd-back],[data-wd-back-home],[data-wd-back-list],' +
      '[data-ref-member-back],[data-ref-admin-home],[data-admin-kyc-back],' +
      '[data-hwc-admin-back],[data-hwc-wallet-back],[data-deposit-action="back"],' +
      '[data-hwc-staking-back],[data-hwc-page="home"]';
    Array.prototype.forEach.call(candidates, function (node) {
      /* Prevent our own hide mutations from being re-applied by MutationObserver. */
      if (node.hasAttribute('data-hwc-system-back-hidden')) return;
      if (node.closest('.dash-bottom-nav,.dash-top,.dash-nav,.dash-tile,.hwc-mobile-nav,.hwc-stake-bottom')) return;
      if (node.hasAttribute('data-tab') || node.hasAttribute('data-nav') || node.hasAttribute('data-hwc-nav-action')) return;
      var label = String(node.getAttribute('aria-label') || node.getAttribute('title') ||
        node.value || node.innerText || node.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
      var marked = node.matches(markedSelector);
      var isReturn = /^(?:[←‹↩↶]\s*)?(?:back|go\s+back|return|previous(?:\s+page|\s+screen)?|(?:go\s+)?back\s+to\s+(?:home|dashboard|wallet|login|signup)|return\s+to\s+(?:home|dashboard|wallet|login|signup)|home(?:\s+(?:page|screen))?|dashboard(?:\s+(?:page|screen))?)$/i.test(label);
      if (!marked && !isReturn) return;
      node.setAttribute('data-hwc-system-back-hidden', '1');
      node.hidden = true;
      node.style.setProperty('display', 'none', 'important');
    });
  }

  lastSignature = signature();
  var existing = getState()[navKey];
  if (existing && existing.version === 2 && typeof existing.index === 'number') {
    currentIndex = Math.max(0, existing.index);
  } else {
    currentIndex = 0;
    writeState(lastSignature, currentIndex, true);
  }
  routeStates[currentIndex] = lastSignature;

  /* Batch the expensive control scan. The previous observer rescanned every
     button synchronously for every class/style/hidden mutation across the full
     document. A single tap can trigger many such mutations on mobile. */
  var pendingControlRoots = [];
  var hideControlsQueued = false;
  function scheduleHideRedundantControls(root) {
    if (root) {
      if (root.nodeType === 3) root = root.parentElement;
      if (root && root.closest) {
        var interactive = root.closest(controlSelector);
        if (interactive) root = interactive;
      }
      if (!root || root === doc.body || root === doc.documentElement) return;
      if (root.matches && root.matches(controlSelector) ||
          root.querySelector && root.querySelector(controlSelector)) {
        pendingControlRoots.push(root);
      } else {
        return;
      }
    } else {
      pendingControlRoots.push(doc);
    }
    if (hideControlsQueued) return;
    hideControlsQueued = true;
    var run = function () {
      hideControlsQueued = false;
      var roots = pendingControlRoots.splice(0);
      /* Skip nested roots when an ancestor is already queued. */
      roots.forEach(function (root, index) {
        if (roots.some(function (other, otherIndex) {
          return otherIndex !== index && other !== doc && other.contains && other.contains(root);
        })) return;
        hideRedundantControls(root);
      });
    };
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(run);
    } else {
      window.setTimeout(run, 32);
    }
  }

  var observer = new MutationObserver(function (records) {
    scheduleScan();
    records.forEach(function (record) {
      if (record.type === 'childList') {
        if (record.target && record.target.closest && record.target.closest(controlSelector)) {
          scheduleHideRedundantControls(record.target);
        }
        Array.prototype.forEach.call(record.addedNodes || [], scheduleHideRedundantControls);
      } else if (record.type === 'characterData') {
        scheduleHideRedundantControls(record.target);
      } else if (record.type === 'attributes') {
        scheduleHideRedundantControls(record.target);
      }
    });
  });
  if (doc.body) observer.observe(doc.body, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['title','aria-label']
  });
  hideRedundantControls();
  host.addEventListener('popstate', onHostPopState);
  /* Screen changes are often class-only updates, which MutationObserver does
     not watch here. Record the route after user taps without intercepting them. */
  doc.addEventListener('click', scheduleScan, true);
  window.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !event.defaultPrevented && currentIndex > 0) {
      try { host.history.back(); } catch (_) { goBackInApp('dashboard|dashboardMain'); }
    }
  }, true);

  console.info('HEWAD COIN unified Android/browser Back navigation initialized.');
})();
