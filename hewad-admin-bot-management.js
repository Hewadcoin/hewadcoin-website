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
  function root() { return document.getElementById(rootId); }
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
    var host = root();
    if (!host) return;
    var grid = host.querySelector('.hm-grid');
    if (!grid || document.getElementById('hwcAdminBotManagementEntry')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'hwcAdminBotManagementEntry';
    b.className = 'hm-option';
    b.setAttribute('data-hmbot', 'home');
    b.innerHTML = '<span class="hm-ico">🤖</span><span><b>Bot Management</b><small>Generate private access codes, approve Telegram admins and manage connections</small></span>';
    grid.appendChild(b);
  }
  function page(title, subtitle, body) {
    var host = root();
    if (!host) return;
    host.innerHTML = '<button class="hm-back" type="button" data-hm="home">‹ Admin Management</button>' +
      '<div class="hm-hero"><div class="hm-kicker">HEWAD COIN · PRIVATE BOT ACCESS</div><h2>' +
      esc(title) + '</h2><div class="hm-muted">' + esc(subtitle || '') + '</div></div>' + body;
    host.style.display = 'block';
  }
  function home() {
    page('BOT MANAGEMENT',
      'Generate a private one-time code for an existing HEWAD COIN account. Only the Super Admin can issue and approve access.',
      '<div class="hm-card"><b>GENERATE PRIVATE ACCESS CODE</b>' +
        '<label for="hmbSearchType">Search type</label><select id="hmbSearchType"><option value="name">Full Name</option><option value="email">Email Address</option><option value="referral">Referral Code</option><option value="card">Card Number</option></select>' +
        '<label for="hmbSearchValue">Search value</label><input id="hmbSearchValue" placeholder="Enter name, email, referral code or card number">' +
        '<button class="hm-btn" id="hmbSearch" type="button">Search User</button></div>' +
        '<div class="hm-card" id="hmbSearchResults"><div class="hm-empty">Search for the existing account that should receive the code.</div></div>' +
        '<div class="hm-grid">' +
        '<button class="hm-option" data-hmbot="pending"><span class="hm-ico">◷</span><span><b>Pending Requests</b><small>Review Telegram connection requests and assign permissions</small></span></button>' +
        '<button class="hm-option" data-hmbot="connected"><span class="hm-ico">♙</span><span><b>Connected Admins</b><small>View linked Telegram accounts and revoke bot access</small></span></button>' +
      '</div><div class="hm-card"><b>SECURITY</b><p class="hm-muted">Codes are valid for 1 minute, can be used once, and are stored only as secure hashes. A code alone never grants access. The Super Admin must approve the request and assign permissions.</p></div>');
    document.getElementById('hmbSearch').onclick = searchUser;
    document.getElementById('hmbSearchValue').addEventListener('keydown', function (e) { if (e.key === 'Enter') searchUser(); });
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
          createCode(user);
        };
      });
    }).catch(function (e) {
      box.innerHTML = '<div class="hm-empty">' + esc(e.message || 'Search failed') + '</div>';
    });
  }
  function createCode(user) {
    if (!user) return;
    if (codeTimer) { clearInterval(codeTimer); codeTimer = null; }
    if (!confirm('Generate a one-time Telegram Admin Code for ' + user.email + '?')) return;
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
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function () { say('Access code copied.'); }).catch(function () { codeInput.focus(); codeInput.select(); say('Select and copy the code manually.'); });
        } else {
          codeInput.focus(); codeInput.select();
          try { document.execCommand('copy'); say('Access code copied.'); }
          catch (_e) { say('Select and copy the code manually.'); }
        }
      };
      say('10-digit access code generated. It expires in 1 minute.');
    }).catch(function (e) { say(e.message || 'Could not generate the code.'); });
  }
  function pendingPage() {
    page('PENDING CONNECTION REQUESTS', 'Approve or reject each Telegram connection. Permissions are assigned only after approval.',
      '<div class="hm-card" id="hmbPendingRows"><div class="hm-empty">Loading requests…</div></div>');
    rpc('admin_bot_list_requests', {}).then(function (rows) {
      var box = document.getElementById('hmbPendingRows');
      box.innerHTML = rows && rows.length ? rows.map(function (r) {
        return '<div class="hm-record"><div class="hm-row"><strong>' + esc(r.full_name || 'Website User') +
          '</strong><span class="hm-tag">Pending</span></div><div class="hm-muted">Website account: ' + esc(r.email) +
          '<br>Telegram: ' + esc(r.telegram_username ? '@' + r.telegram_username : 'No username') +
          '<br>Telegram ID: ' + esc(r.telegram_user_id) +
          '<br>Requested: ' + esc(new Date(r.created_at).toLocaleString()) + '</div><div class="hm-row">' +
          '<button class="hm-btn" data-hmbot-approve="' + esc(r.request_id) + '">Approve & Assign Permissions</button>' +
          '<button class="hm-btn danger" data-hmbot-reject="' + esc(r.request_id) + '">Reject</button></div></div>';
      }).join('') : '<div class="hm-empty">No pending connection requests.</div>';
      box.querySelectorAll('[data-hmbot-approve]').forEach(function (b) {
        b.onclick = function () { permissionPage(b.getAttribute('data-hmbot-approve')); };
      });
      box.querySelectorAll('[data-hmbot-reject]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Reject this Telegram connection request?')) return;
          rpc('admin_bot_review_request', {p_request_id:b.getAttribute('data-hmbot-reject'),p_decision:'rejected',p_permissions:[]})
            .then(function () { say('Connection request rejected.'); pendingPage(); })
            .catch(function (e) { say(e.message || 'Could not reject request.'); });
        };
      });
    }).catch(function (e) {
      var box = document.getElementById('hmbPendingRows');
      if (box) box.innerHTML = '<div class="hm-empty">' + esc(e.message || 'Could not load requests') + '</div>';
    });
  }
  function permissionPage(requestId) {
    var checks = permissions.map(function (p) {
      return '<label class="hm-perm"><input type="checkbox" value="' + p[0] + '"> ' + esc(p[1]) + '</label>';
    }).join('');
    page('ASSIGN ADMIN PERMISSIONS', 'This is the same permission set used by the existing Admin Management system. Select only the permissions this admin needs.',
      '<div class="hm-card"><div class="hm-perms">' + checks + '</div><p class="hm-muted">Super Admin-only operations are never delegated. An administrator receives only the permissions selected here.</p><button class="hm-btn" id="hmbApproveSave">Approve Connection & Save Permissions</button></div>');
    document.getElementById('hmbApproveSave').onclick = function () {
      var selected = Array.from(root().querySelectorAll('.hm-perms input:checked')).map(function (x) { return x.value; });
      if (!selected.length) return say('Select at least one permission.');
      if (!confirm('Approve this Telegram connection with ' + selected.length + ' permission(s)?')) return;
      this.disabled = true; this.textContent = 'Approving…';
      rpc('admin_bot_review_request', {p_request_id:requestId,p_decision:'approved',p_permissions:selected})
        .then(function () { say('Telegram connection approved. Permissions assigned successfully.'); connectedPage(); })
        .catch(function (e) { say(e.message || 'Approval failed.'); var b = document.getElementById('hmbApproveSave'); if (b) { b.disabled = false; b.textContent = 'Approve Connection & Save Permissions'; } });
    };
  }
  function connectedPage() {
    page('CONNECTED ADMINISTRATORS', 'Manage approved Telegram bot connections. Website Admin Control remains the source of permission settings.',
      '<div class="hm-card" id="hmbConnectedRows"><div class="hm-empty">Loading connections…</div></div>');
    rpc('admin_bot_list_connections', {}).then(function (rows) {
      var box = document.getElementById('hmbConnectedRows');
      box.innerHTML = rows && rows.length ? rows.map(function (r) {
        return '<div class="hm-record"><div class="hm-row"><strong>' + esc(r.full_name || 'Admin') +
          '</strong><span class="hm-tag">' + esc(r.status) + '</span></div><div class="hm-muted">' + esc(r.email) +
          '<br>Telegram: ' + esc(r.telegram_username ? '@' + r.telegram_username : 'No username') +
          '<br>Telegram ID: ' + esc(r.telegram_user_id) +
          '<br>Permissions: ' + esc((r.permissions || []).join(', ') || 'None') +
          '<br>Connected: ' + esc(new Date(r.linked_at).toLocaleString()) + '</div>' +
          (r.status === 'active' ? '<button class="hm-btn danger" data-hmbot-revoke="' + esc(r.user_id) + '">Revoke Bot Access</button>' : '') +
          '</div>';
      }).join('') : '<div class="hm-empty">No Telegram administrators connected yet.</div>';
      box.querySelectorAll('[data-hmbot-revoke]').forEach(function (b) {
        b.onclick = function () {
          if (!confirm('Revoke Telegram admin access for this account? Website permissions will remain unchanged.')) return;
          rpc('admin_bot_revoke_connection', {p_user_id:b.getAttribute('data-hmbot-revoke')})
            .then(function () { say('Telegram bot access revoked.'); connectedPage(); })
            .catch(function (e) { say(e.message || 'Could not revoke access.'); });
        };
      });
    }).catch(function (e) {
      var box = document.getElementById('hmbConnectedRows');
      if (box) box.innerHTML = '<div class="hm-empty">' + esc(e.message || 'Could not load connections') + '</div>';
    });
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
      else if (action === 'generate') generatePage();
      else if (action === 'pending') pendingPage();
      else if (action === 'connected') connectedPage();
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
        observer.observe(document.body, {childList:true,subtree:true});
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