/* HEWAD COIN — Notification-only Admin Telegram Bot UI.
   The website remains the only place for all administrative and financial actions. */
(function () {
  'use strict';
  var db = window.hwcSupabase || (typeof hwcSupabase !== 'undefined' ? hwcSupabase : null);
  var ownerId = '2d92f1b7-5134-4026-837f-fb3056923a04';
  var ownerEmail = 'hewadcoin@gmail.com';
  var rootId = 'hwcAdminManagement';
  var isOwner = false;
  var observer = null;
  var botUrl = 'https://t.me/Hewadcoincontrolbot';

  function root() {
    var host = document.getElementById(rootId);
    if (!host) {
      host = document.createElement('section');
      host.id = rootId;
      host.className = 'admin-view';
      var panel = document.getElementById('adminPanel');
      if (panel) panel.appendChild(host);
    }
    return host;
  }
  function say(message) {
    if (typeof window.showNotice === 'function') window.showNotice(message);
    else alert(message);
  }
  function getAuthenticatedUser() {
    if (!db || !db.auth) return Promise.reject(new Error('Authentication client unavailable.'));
    if (typeof db.auth.getUser === 'function') {
      return Promise.resolve(db.auth.getUser()).then(function (r) {
        if (r && r.error) throw r.error;
        return r && r.data ? r.data.user : null;
      });
    }
    if (typeof db.auth.getSession === 'function') {
      return Promise.resolve(db.auth.getSession()).then(function (r) {
        if (r && r.error) throw r.error;
        return r && r.data && r.data.session ? r.data.session.user : null;
      });
    }
    return Promise.reject(new Error('Could not verify the signed-in account.'));
  }
  function ensureEntry() {
    if (!isOwner) return;
    var controlHome = document.getElementById('adminHome');
    var grid = controlHome && controlHome.querySelector('.hwc-admin-grid');
    if (!grid || document.getElementById('hwcAdminBotManagementEntry')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'hwcAdminBotManagementEntry';
    b.className = 'hwc-admin-option';
    b.setAttribute('data-hmbot', 'home');
    b.innerHTML = '<span class="ico">🤖</span><span><strong>Admin Bot Notifications</strong><small>Notification-only Telegram bot · Open bot</small></span><span class="arrow">›</span>';
    grid.appendChild(b);
  }
  function showHome() {
    var host = root();
    if (!host) return;
    ['adminHome','adminUsers','adminKyc','adminKycList','adminNotifications','hwcAdminRates','hwcAdminRequests','hwcAdminBalance','hwcAdminGift'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) { el.hidden = true; el.style.display = 'none'; }
    });
    host.innerHTML =
      '<button class="hm-back" type="button" data-hmbot="exit">‹ Control Panel</button>' +
      '<div class="hm-hero"><div class="hm-kicker">HEWAD COIN · ADMIN ALERTS</div>' +
      '<h2>ADMIN BOT NOTIFICATIONS</h2>' +
      '<div class="hm-muted">Private Telegram notifications for important HEWAD COIN account and platform events.</div></div>' +
      '<div class="hm-card"><b>NOTIFICATION-ONLY MODE</b>' +
      '<p class="hm-muted">This bot only sends notifications. It cannot approve or reject requests, transfer coins, change balances, manage accounts or permissions, or perform any financial or administrative operation. All actions must be completed securely in the website Admin Panel.</p>' +
      '<p class="hm-muted">Alerts cover new accounts, logins, deposits, withdrawal requests and status changes, HDC transfers, KYC applications and decisions, new and updated staking positions, position maturity, referral activity, and other configured important events. Sensitive identity numbers and KYC document links are not sent to Telegram.</p>' +
      '<p class="hm-muted">The notification connection and message format have been technically checked. Actual live-event delivery still requires end-to-end testing for each event type.</p>' +
      '<a class="hm-btn" href="' + botUrl + '" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;justify-content:center;text-decoration:none;margin-top:8px">Open Admin Bot ↗</a>' +
      '</div>';
    host.hidden = false;
    host.style.display = 'block';
  }
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-hmbot]');
    if (!button) return;
    event.preventDefault();
    var action = button.getAttribute('data-hmbot');
    getAuthenticatedUser().then(function (user) {
      isOwner = !!user && user.id === ownerId &&
        String(user.email || '').toLowerCase() === ownerEmail;
      if (!isOwner) {
        say('Only the verified Super Admin can view Admin Bot Notifications.');
        return;
      }
      if (action === 'home') showHome();
      else if (action === 'exit') {
        var host = root();
        if (host) { host.style.display = 'none'; host.hidden = true; }
        var controlHome = document.getElementById('adminHome');
        if (controlHome) { controlHome.hidden = false; controlHome.style.display = 'block'; }
      }
    }).catch(function (error) {
      console.warn('Admin Bot identity check failed:', error);
      say('Could not verify the Super Admin account. Please refresh and try again.');
    });
  }, true);
  function start() {
    if (!db || !db.auth) return;
    getAuthenticatedUser().then(function (user) {
      isOwner = !!user && user.id === ownerId && String(user.email || '').toLowerCase() === ownerEmail;
      ensureEntry();
      if (!observer) {
        observer = new MutationObserver(ensureEntry);
        observer.observe(document.getElementById('adminHome') || document.body, {childList:true,subtree:true});
      }
    }).catch(function (e) { console.warn('Admin Bot owner check failed:', e); });
  }
  if (db && db.auth && db.auth.onAuthStateChange) {
    db.auth.onAuthStateChange(function (_event, session) {
      var user = session && session.user;
      isOwner = !!user && user.id === ownerId && String(user.email || '').toLowerCase() === ownerEmail;
      ensureEntry();
    });
  }
  start();
  console.info('HEWAD notification-only Admin Bot UI initialized.');
})();