/* HEWAD COIN — Private Telegram Admin Bot Access UI.
   Adds Bot Management inside the existing Admin Management workspace only. */
(function () {
  'use strict';
  var db = window.hwcSupabase || (typeof hwcSupabase !== 'undefined' ? hwcSupabase : null);
  var ownerId = '2d92f1b7-5134-4026-837f-fb3056923a04';
  var ownerEmail = 'hewadcoin@gmail.com';
  var rootId = 'hwcAdminManagement';
  var isOwner = false;
  var observer = null;
  var codeTimer = null;
  var permissions = [
    ['dashboard','Dashboard'],['all_users','All Users'],['user_management','User Management'],
    ['balance_management','Balance Management'],['deposit_management','Deposit Management'],
    ['withdraw_management','Withdraw Management'],['send_hdc','Send HDC'],
    ['staking_management','Staking Management'],['position_management','Position Management'],
    ['mining_management','Mining Management'],['gift_management','Gift Management'],
    ['referral_management','Referral Management'],['kyc_management','KYC Management'],
    ['transaction_history','Transaction History'],['admin_list','Admin List'],['settings','Settings']
  ];
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }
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
  function rpc(name, args) {
    return db.rpc(name, args || {}).then(function (r) {
      if (r.error) throw r.error;
      return r.data;
    });
  }
  function getAuthenticatedUser() {
    if (!db || !db.auth) return Promise.reject(new Error('Authentication client unavailable.'));
    var auth = db.auth;
    if (typeof auth.getUser === 'function') {
      return Promise.resolve(auth.getUser()).then(function (r) {
        if (r && r.error) throw r.error;
        return r && r.data ? r.data.user : null;
      });
    }
    if (typeof auth.getSession === 'function') {
      return Promise.resolve(auth.getSession()).then(function (r) {
        if (r && r.error) throw r.error;
        return r && r.data && r.data.session ? r.data.session.user : null;
      });
    }
    if (typeof auth.user === 'function') return Promise.resolve(auth.user());
    if (auth.currentUser) return Promise.resolve(auth.currentUser);
    return Promise.reject(new Error('No supported authenticated-user method is available.'));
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
    b.innerHTML = '<span class="ico">🤖</span><span><strong>Bot Management</strong><small>Generate bot codes, manage connected accounts and assign Bot permissions</small></span><span class="arrow">›</span>';
    grid.appendChild(b);
  }
  function page(title, subtitle, body) {
    var host = root();
    if (!host) return;
    ['adminHome','adminUsers','adminKyc','adminKycList','adminNotifications','hwcAdminRates','hwcAdminRequests','hwcAdminBalance','hwcAdminGift'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) { el.hidden = true; el.style.display = 'none'; }
    });
    host.innerHTML = '<button class="hm-back" type="button" data-hmbot="exit">‹ Control Panel</button>' +
      '<div class="hm-hero"><div class="hm-kicker">HEWAD COIN · PRIVATE BOT ACCESS</div><h2>' +
      esc(title) + '</h2><div class="hm-muted">' + esc(subtitle || '') + '</div></div>' + body;
    host.hidden = false;
    host.style.display = 'block';
  }
  function home() {
    if (codeTimer) { clearInterval(codeTimer); codeTimer = null; }
    page('BOT MANAGEMENT',
      'Manage private Telegram Bot access separately from website Admin Management.',
      '<div class="hm-grid">' +
        '<button class="hm-option" data-hmbot="generate"><span class="hm-ico">⌁</span><span><b>1 · Bot Code Generation</b><small>Find a registered HEWAD COIN account and generate a one-minute private code</small></span></button>' +
        '<button class="hm-option" data-hmbot="connected"><span class="hm-ico">♙</span><span><b>2 · Connected Bot Admins</b><small>Review connection requests, view linked accounts, approve or revoke Bot access</small></span></button>' +
        '<button class="hm-option" data-hmbot="permissions"><span class="hm-ico">🔐</span><span><b>3 · Bot Permissions</b><small>Choose each connected person and save the Bot permissions they may use</small></span></button>' +
      '</div><div class="hm-card"><b>SECURITY</b><p class="hm-muted">Codes expire after 1 minute and can be used once. A code alone does not grant access. The Super Admin approves the connection. Bot permissions are managed separately and never add the person to Website Admin Management. Sensitive actions—including balance changes, withdrawal/deposit approvals, account status changes, staking distributions, gift administration, admin access and security settings—must be completed in the website Admin Panel. The Telegram Bot is read-only for these operations. It sends permission-based alerts for withdrawal and deposit requests and status changes, KYC updates, wallet transactions, staking distributions, account-status changes and Bot security changes.</p></div>');
  }
  function generatePage() {
    page('GENERATE ACCESS CODE', 'First find the existing HEWAD COIN account that will receive administrator access.',
      '<div class="hm-card"><label>Search type</label><select id="hmbSearchType"><option value="name">Full Name</option><option value="email">Email Address</option><option value="referral">Referral Code</option><option value="card">Card Number</option></select><label>Search value</label><input id="hmbSearchValue" placeholder="Enter name, email, referral code or card number"><button class="hm-btn" id="hmbSearch">Search User</button></div><div class="hm-card" id="hmbSearchResults"><div class="hm-empty">Search for an existing website account.</div></div>');
    document.getElementById('hmbSearch').onclick = searchUser;
    document.getElementById('hmbSearchValue').addEventListener('keydown', function (e) { if (e.key === 'Enter') searchUser(); });
  }
  function searchUser() {
    var type = document.getElementById('hmbSearchType').value;
    var value = document.getElementById('hmbSearchValue').value.trim();
    var box = document.getElementById('hmbSearchResults');
    if (!value) { box.innerHTML = '<div class="hm-empty">Enter a search value.</div>'; return; }
    box.textContent = 'Searching…';
    rpc('admin_mgmt_search_users', {p_search_type:type,p_search_value:value}).then(function (rows) {
      box.innerHTML = rows && rows.length ? rows.map(function (u) {
        return '<div class="hm-record"><div class="hm-row"><strong>' + esc([u.first_name,u.last_name].filter(Boolean).join(' ') || 'Member') +
          '</strong><span class="hm-tag">' + esc(u.account_status || 'unknown') + '</span></div><div class="hm-muted">' + esc(u.email) +
          '<br>Referral: ' + esc(u.referral_code || '—') + ' · Card: ' + esc(u.card_number || '—') +
          '<br>Existing admin: ' + (u.is_already_admin ? 'Yes' : 'No') + '</div><button class="hm-btn" data-hmbot-user="' +
          esc(u.user_id) + '">Generate 10-Digit Code</button></div>';
      }).join('') : '<div class="hm-empty">No matching website user found.</div>';
      box.querySelectorAll('[data-hmbot-user]').forEach(function (button) {
        button.onclick = function () {
          var user = rows.find(function (x) { return x.user_id === button.getAttribute('data-hmbot-user'); });
          createCode(user, button);
        };
      });
    }).catch(function (e) {
      box.innerHTML = '<div class="hm-empty">' + esc(e.message || 'Search failed') + '</div>';
    });
  }
  function createCode(user, triggerButton) {
    if (!user) return;
    if (codeTimer) { clearInterval(codeTimer); codeTimer = null; }
    if (triggerButton) { triggerButton.disabled = true; triggerButton.textContent = 'Generating secure code…'; }
    rpc('admin_bot_generate_code', {p_user_id:user.user_id}).then(function (rows) {
      var result = Array.isArray(rows) ? rows[0] : rows;
      if (!result || !result.access_code) throw new Error('The server did not return an access code.');
      var box = document.getElementById('hmbSearchResults');
      var previous = document.getElementById('hmbIssuedCodeCard');
      if (previous) previous.remove();
      box.insertAdjacentHTML('afterbegin',
        '<div class="hm-card" id="hmbIssuedCodeCard" style="border:2px solid #b58a2d;background:rgba(181,138,45,.10)">' +
        '<span class="hm-tag">NEW ONE-TIME ACCESS CODE</span>' +
        '<div class="hm-muted" style="margin:10px 0 6px">Send this code privately to ' + esc(user.email) + '. They must send <b>/connect CODE</b> to @Hewadcoincontrolbot before it expires.</div>' +
        '<label for="hmbNewCode">10-Digit Security Code</label>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
        '<input id="hmbNewCode" type="text" readonly inputmode="numeric" autocomplete="off" value="' + esc(result.access_code) + '" ' +
        'style="flex:1;min-width:180px;text-align:center;font-size:25px;font-weight:900;letter-spacing:5px;color:#f0d07a;background:#111827;border:1px solid #b58a2d;border-radius:10px;padding:13px 8px">' +
        '<button class="hm-btn" id="hmbCopyCode" type="button">Copy Code</button></div>' +
        '<div class="hm-muted" style="margin-top:10px">Expires: ' + esc(new Date(result.expires_at).toLocaleString()) +
        '<br>Time remaining: <strong id="hmbCodeCountdown" style="color:#f0d07a">01:00</strong>' +
        '<br>One use only. The code is shown once and is not stored in readable form.</div></div>');
      var expiresAt = new Date(result.expires_at).getTime();
      function updateCodeCountdown() {
        var remaining = Math.max(0, expiresAt - Date.now());
        var countdown = document.getElementById('hmbCodeCountdown');
        var codeInput = document.getElementById('hmbNewCode');
        var copyButton = document.getElementById('hmbCopyCode');
        if (!countdown || !codeInput || !copyButton) { if (codeTimer) clearInterval(codeTimer); codeTimer = null; return; }
        var seconds = Math.ceil(remaining / 1000);
        countdown.textContent = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
        if (remaining <= 0) {
          clearInterval(codeTimer); codeTimer = null;
          codeInput.value = '';
          copyButton.disabled = true;
          copyButton.textContent = 'Code Expired';
          countdown.textContent = 'EXPIRED';
        }
      }
      updateCodeCountdown();
      codeTimer = setInterval(updateCodeCountdown, 250);
      document.getElementById('hmbCopyCode').onclick = function () {
        var codeInput = document.getElementById('hmbNewCode');
        if (!codeInput || !codeInput.value || Date.now() >= expiresAt) return say('This access code has expired. Generate a new code.');
        var code = codeInput.value;
        function fallbackCopy() {
          codeInput.focus(); codeInput.select(); codeInput.setSelectionRange(0, codeInput.value.length);
          var copied = false;
          try { copied = document.execCommand('copy') === true; } catch (_e) { copied = false; }
          say(copied ? 'Access code copied.' : 'Code selected. Use Copy from your phone menu to copy it.');
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function () { say('Access code copied.'); }).catch(fallbackCopy);
        } else fallbackCopy();
      };
      if (triggerButton) { triggerButton.disabled = false; triggerButton.textContent = 'Generate 10-Digit Code'; }
      say('10-digit access code generated. It expires in 1 minute.');
    }).catch(function (e) {
      if (triggerButton) { triggerButton.disabled = false; triggerButton.textContent = 'Generate 10-Digit Code'; }
      var box = document.getElementById('hmbSearchResults');
      if (box) {
        var err = document.createElement('div'); err.className = 'hm-empty';
        err.style.color = '#dc6b6b'; err.textContent = e.message || 'Could not generate the code.';
        box.prepend(err);
      }
      say(e.message || 'Could not generate the code.');
    });
  }
  function connectedPage() {
    page('CONNECTED BOT ADMINS', 'Review pending link requests and manage all accounts linked to the Telegram Bot.',
      '<div class="hm-card"><h3>Pending connection requests</h3><div id="hmbPendingRows"><div class="hm-empty">Loading requests…</div></div></div>' +
      '<div class="hm-card"><h3>Connected Bot accounts</h3><div id="hmbConnectedRows"><div class="hm-empty">Loading accounts…</div></div></div>');
    Promise.all([rpc('admin_bot_list_requests', {}), rpc('admin_bot_list_connections', {})]).then(function (result) {
      var requests = result[0] || [], rows = result[1] || [];
      var pendingBox = document.getElementById('hmbPendingRows');
      var connectedBox = document.getElementById('hmbConnectedRows');
      pendingBox.innerHTML = requests.length ? requests.map(function (r) {
        return '<div class="hm-record"><div class="hm-row"><strong>' + esc(r.full_name || 'Website User') +
          '</strong><span class="hm-tag">Pending</span></div><div class="hm-muted">Website account: ' + esc(r.email) +
          '<br>Telegram: ' + esc(r.telegram_username ? '@' + r.telegram_username : 'No username') +
          '<br>Telegram ID: ' + esc(r.telegram_user_id) +
          '<br>Requested: ' + esc(new Date(r.created_at).toLocaleString()) + '</div><div class="hm-row">' +
          '<button class="hm-btn" data-hmbot-approve="' + esc(r.request_id) + '">Approve Connection</button>' +
          '<button class="hm-btn danger" data-hmbot-reject="' + esc(r.request_id) + '">Reject</button></div></div>';
      }).join('') : '<div class="hm-empty">No pending connection requests.</div>';
      connectedBox.innerHTML = rows.length ? rows.map(function (r) {
        return '<div class="hm-record"><div class="hm-row"><strong>' + esc(r.full_name || 'Website User') +
          '</strong><span class="hm-tag">' + esc(r.status) + '</span></div><div class="hm-muted">' + esc(r.email) +
          '<br>Telegram: ' + esc(r.telegram_username ? '@' + r.telegram_username : 'No username') +
          '<br>Telegram ID: ' + esc(r.telegram_user_id) +
          '<br>Bot permissions: ' + esc((r.permissions || []).join(', ') || 'Not assigned') +
          '<br>Linked: ' + esc(new Date(r.linked_at).toLocaleString()) + '</div>' +
          (r.status === 'active' ? '<button class="hm-btn danger" data-hmbot-revoke="' + esc(r.user_id) + '">Remove Bot Access</button>' :
          '<button class="hm-btn alt" data-hmbot-newcode="' + esc(r.user_id) + '">Generate New Code</button>') +
          '</div>';
      }).join('') : '<div class="hm-empty">No Bot accounts have been linked yet.</div>';

      pendingBox.querySelectorAll('[data-hmbot-approve]').forEach(function (button) {
        button.onclick = function () {
          if (!confirm('Approve this Telegram connection? Bot permissions will be assigned separately.')) return;
          button.disabled = true;
          rpc('admin_bot_review_request', {p_request_id:button.getAttribute('data-hmbot-approve'),p_decision:'approved',p_permissions:[]})
            .then(function () { say('Bot connection approved. Assign its permissions in Bot Permissions.'); connectedPage(); })
            .catch(function (e) { say(e.message || 'Could not approve connection.'); button.disabled = false; });
        };
      });
      pendingBox.querySelectorAll('[data-hmbot-reject]').forEach(function (button) {
        button.onclick = function () {
          if (!confirm('Reject this Telegram connection request?')) return;
          rpc('admin_bot_review_request', {p_request_id:button.getAttribute('data-hmbot-reject'),p_decision:'rejected',p_permissions:[]})
            .then(function () { say('Connection request rejected.'); connectedPage(); })
            .catch(function (e) { say(e.message || 'Could not reject request.'); });
        };
      });
      connectedBox.querySelectorAll('[data-hmbot-revoke]').forEach(function (button) {
        button.onclick = function () {
          if (!confirm('Remove Bot access for this account? Website account and Website Admin permissions will not be changed.')) return;
          rpc('admin_bot_revoke_connection', {p_user_id:button.getAttribute('data-hmbot-revoke')})
            .then(function () { say('Bot access removed. Website access is unchanged.'); connectedPage(); })
            .catch(function (e) { say(e.message || 'Could not revoke Bot access.'); });
        };
      });
      connectedBox.querySelectorAll('[data-hmbot-newcode]').forEach(function (button) {
        button.onclick = generatePage;
      });
    }).catch(function (e) {
      var pendingBox = document.getElementById('hmbPendingRows');
      if (pendingBox) pendingBox.innerHTML = '<div class="hm-empty">' + esc(e.message || 'Could not load Bot connections') + '</div>';
    });
  }

  function permissionsPage() {
    page('BOT PERMISSIONS', 'Select an active connected Bot account to view or change its Bot-only permissions.',
      '<div class="hm-card" id="hmbPermissionUsers"><div class="hm-empty">Loading connected accounts…</div></div>');
    rpc('admin_bot_list_connections', {}).then(function (rows) {
      var active = (rows || []).filter(function (r) { return r.status === 'active'; });
      var box = document.getElementById('hmbPermissionUsers');
      box.innerHTML = active.length ? active.map(function (r) {
        return '<button type="button" class="hm-option" style="margin:5px 0" data-hmbot-permission-user="' + esc(r.user_id) + '">' +
          '<span class="hm-ico">♙</span><span><b>' + esc(r.full_name || 'Website User') + '</b><small>' + esc(r.email) +
          ' · ' + esc((r.permissions || []).length) + ' Bot permissions assigned</small></span></button>';
      }).join('') : '<div class="hm-empty">No active Bot connections. Approve a connection first.</div>';
      box.querySelectorAll('[data-hmbot-permission-user]').forEach(function (button) {
        button.onclick = function () {
          var row = active.find(function (r) { return r.user_id === button.getAttribute('data-hmbot-permission-user'); });
          editBotPermissions(row);
        };
      });
    }).catch(function (e) {
      var box = document.getElementById('hmbPermissionUsers');
      if (box) box.innerHTML = '<div class="hm-empty">' + esc(e.message || 'Could not load connected accounts') + '</div>';
    });
  }

  function editBotPermissions(user) {
    if (!user) return;
    var selected = user.permissions || [];
    var checks = permissions.map(function (p) {
      return '<label class="hm-perm"><input type="checkbox" value="' + p[0] + '" ' +
        (selected.indexOf(p[0]) >= 0 ? 'checked' : '') + '> ' + esc(p[1]) + '</label>';
    }).join('');
    page('BOT PERMISSIONS', 'Account: ' + (user.email || user.full_name || 'Connected user') +
      '. These permissions apply to the Telegram Bot only and do not grant Website Admin access.',
      '<div class="hm-card"><div class="hm-perms">' + checks + '</div>' +
      '<p class="hm-muted">The Super Admin keeps full authority. This account receives only the Bot permissions selected below.</p>' +
      '<button class="hm-btn" id="hmbSaveBotPermissions" type="button">Save Bot Permissions</button></div>');
    document.getElementById('hmbSaveBotPermissions').onclick = function () {
      var selectedNow = Array.from(root().querySelectorAll('.hm-perms input:checked')).map(function (x) { return x.value; });
      if (!confirm('Save ' + selectedNow.length + ' Bot permission(s) for ' + user.email + '?')) return;
      var button = this; button.disabled = true; button.textContent = 'Saving…';
      rpc('admin_bot_update_permissions', {p_user_id:user.user_id,p_permissions:selectedNow})
        .then(function () { say('Bot permissions saved.'); permissionsPage(); })
        .catch(function (e) { say(e.message || 'Could not save Bot permissions.'); button.disabled = false; button.textContent = 'Save Bot Permissions'; });
    };
  }

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-hmbot]');
    if (!button) return;
    event.preventDefault();
    var action = button.getAttribute('data-hmbot');
    /* Refresh the authenticated identity on every entry click. The Admin Management
       page can render its owner-only card before this isolated module's initial
       getUser() promise has completed; never let that timing hide the Bot UI. */
    getAuthenticatedUser().then(function (user) {
      isOwner = !!user && user.id === ownerId &&
        String(user.email || '').toLowerCase() === ownerEmail;
      if (!isOwner) {
        say('Only the verified Super Admin can manage private Bot access.');
        return;
      }
      if (action === 'home') home();
      else if (action === 'exit') {
        var botRoot = root(); if (botRoot) { botRoot.style.display = 'none'; botRoot.hidden = true; }
        var controlHome = document.getElementById('adminHome');
        if (controlHome) { controlHome.hidden = false; controlHome.style.display = 'block'; }
      }
      else if (action === 'generate') generatePage();
      else if (action === 'connected') connectedPage();
      else if (action === 'permissions') permissionsPage();
    }).catch(function (error) {
      console.warn('Bot Management identity refresh failed:', error);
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
    }).catch(function (e) { console.warn('Bot Management owner check failed:', e); });
  }
  if (db && db.auth && db.auth.onAuthStateChange) {
    db.auth.onAuthStateChange(function (_event, session) {
      var user = session && session.user;
      isOwner = !!user && user.id === ownerId && String(user.email || '').toLowerCase() === ownerEmail;
      ensureEntry();
    });
  }
  start();
  console.info('HEWAD private Telegram Bot Management module initialized.');
})();