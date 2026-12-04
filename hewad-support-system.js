/* HEWAD COIN — Premium Support System
 * Uses existing Supabase authentication, support tables, admin permission checks and AI Edge Function.
 * No mock records; no service-role key is used in the browser.
 */
(function () {
  'use strict';
  var db = (typeof hwcSupabase !== 'undefined' && hwcSupabase) || window.hwcSupabase;
  var page = document.getElementById('supportPage');
  if (!db || !page) return;

  var currentTicket = null;
  var currentAiConversation = null;
  var userChannel = null;
  var adminChannel = null;
  var settingsCache = null;
  var ticketsCache = [];
  var messagesCache = [];
  var adminMessages = [];
  var busy = false;
  var MAX_IMAGE = 5 * 1024 * 1024;
  var IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  var BUCKET = 'support-attachments';

  function uid() {
    var u = (typeof hwcCurrentUser !== 'undefined' && hwcCurrentUser) || window.hwcCurrentUser;
    return u && u.id ? u.id : null;
  }
  function email() {
    var u = (typeof hwcCurrentUser !== 'undefined' && hwcCurrentUser) || window.hwcCurrentUser;
    return u && u.email ? u.email : '';
  }
  function notice(message) {
    if (typeof window.showNotice === 'function') window.showNotice(message);
    else window.alert(message);
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);
    });
  }
  function fmtDate(value) {
    if (!value) return '';
    var d = new Date(value);
    return isNaN(d.getTime()) ? '' : d.toLocaleString();
  }
  function userName() {
    var el = document.getElementById('memberName');
    return el ? el.textContent.trim() : (email() || 'Member');
  }
  function isAdmin() { return window.HEWAD_USER_ROLE === 'admin'; }
  async function hasSupportPermission() {
    if (!isAdmin()) return false;
    var p = await db.rpc('admin_mgmt_has_permission', {p_permission:'user_management'});
    return !p.error && p.data === true;
  }
  function ensureStyles() {
    if (document.getElementById('hwc-support-css')) return;
    var s = document.createElement('style');
    s.id = 'hwc-support-css';
    s.textContent = [
      ':is(#supportPage,#hwcSupportAdminView){padding-bottom:24px}:is(#supportPage,#hwcSupportAdminView) .hsc-wrap{max-width:980px;margin:0 auto;color:#f7f2e6}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0 18px}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-kicker{color:#d7ad50;font-size:11px;letter-spacing:2px;font-weight:800}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-title{font-size:22px;margin:5px 0;color:#f6d77f}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-muted{color:#aaa;font-size:13px;line-height:1.5}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-card{display:flex;align-items:center;gap:14px;text-align:left;padding:18px;border:1px solid #4a3a1d;border-radius:17px;background:linear-gradient(145deg,#1b1914,#0c0e13);color:#fff;min-height:94px;box-shadow:0 10px 26px #0005;cursor:pointer}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-card:active{transform:scale(.99)}:is(#supportPage,#hwcSupportAdminView) .hsc-icon{width:48px;height:48px;display:grid;place-items:center;border-radius:15px;background:linear-gradient(145deg,#f6d77e,#987020);color:#17130a;font-size:23px;flex:none;box-shadow:inset 0 1px 1px #fff8,0 5px 12px #0008}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-card strong{display:block;color:#f6d77e;font-size:14px}:is(#supportPage,#hwcSupportAdminView) .hsc-card small{display:block;color:#aaa;font-size:11px;margin-top:5px;line-height:1.4}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-panel{border:1px solid #4b3b20;border-radius:17px;background:linear-gradient(145deg,#151617,#090b10);padding:15px;margin:12px 0}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-btn{border:1px solid #b78c34;border-radius:10px;background:linear-gradient(135deg,#f5d47b,#c09332);color:#191307;font-weight:800;padding:10px 14px;cursor:pointer}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-btn.secondary{background:#18191c;color:#f2d17b;border-color:#55431f}:is(#supportPage,#hwcSupportAdminView) .hsc-btn.danger{background:#311a19;color:#ffaaaa;border-color:#6c3030}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-row{display:flex;align-items:center;gap:9px;flex-wrap:wrap}:is(#supportPage,#hwcSupportAdminView) .hsc-row.between{justify-content:space-between}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-input,:is(#supportPage,#hwcSupportAdminView) .hsc-select,:is(#supportPage,#hwcSupportAdminView) .hsc-textarea{width:100%;background:#080a0e;color:#fff;border:1px solid #48423a;border-radius:10px;padding:11px;font:inherit;outline:none}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-input:focus,:is(#supportPage,#hwcSupportAdminView) .hsc-select:focus,:is(#supportPage,#hwcSupportAdminView) .hsc-textarea:focus{border-color:#d5ad52}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-textarea{min-height:88px;resize:vertical}:is(#supportPage,#hwcSupportAdminView) .hsc-label{display:block;color:#d6c59b;font-size:12px;margin:10px 0 6px}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-list{display:grid;gap:9px;margin-top:12px}:is(#supportPage,#hwcSupportAdminView) .hsc-list-item{border:1px solid #37332b;background:#101216;border-radius:12px;padding:12px;color:#eee;text-align:left;cursor:pointer;width:100%}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-pill{font-size:10px;padding:4px 8px;border-radius:20px;background:#302817;color:#f6d77e;text-transform:uppercase;font-weight:800}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-chat{height:min(58vh,560px);min-height:280px;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:12px;background:#080a0d;border:1px solid #332b1c;border-radius:14px}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-bubble{max-width:88%;padding:10px 12px;border-radius:14px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px;line-height:1.5}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-bubble.member{align-self:flex-end;background:#4a3816;border:1px solid #8b6828;color:#fff0c3;border-bottom-right-radius:4px}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-bubble.admin,:is(#supportPage,#hwcSupportAdminView) .hsc-bubble.assistant{align-self:flex-start;background:#1a1d22;border:1px solid #383c42;color:#eee;border-bottom-left-radius:4px}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-time{display:block;color:#aaa;font-size:10px;margin-top:5px}:is(#supportPage,#hwcSupportAdminView) .hsc-compose{display:grid;grid-template-columns:1fr auto;gap:8px;margin-top:10px}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-attach{display:inline-flex;align-items:center;gap:6px;color:#f2d17b;font-size:12px;cursor:pointer;margin:9px 0}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-empty{text-align:center;padding:26px 12px;color:#aaa;border:1px dashed #55431f;border-radius:13px}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-image{display:block;max-width:min(240px,100%);max-height:200px;border-radius:10px;margin-top:8px;border:1px solid #6d5528}',
      ':is(#supportPage,#hwcSupportAdminView) .hsc-status{font-size:10px;color:#d7b95f;margin-left:5px}',
      '#hwcSupportAdminView{padding:12px 0}#hwcSupportAdminView .hsc-wrap{max-width:100%}',
      '@media(max-width:560px){:is(#supportPage,#hwcSupportAdminView) .hsc-grid{grid-template-columns:1fr!important}:is(#supportPage,#hwcSupportAdminView) .hsc-card{min-height:78px;padding:14px}:is(#supportPage,#hwcSupportAdminView) .hsc-chat{height:55vh;min-height:260px}:is(#supportPage,#hwcSupportAdminView) .hsc-bubble{max-width:94%}}'
    ].join('');
    document.head.appendChild(s);
  }
  function render(content) {
    ensureStyles();
    page.innerHTML = '<div class="hsc-wrap">' + content + '</div>';
    page.scrollTop = 0;
  }
  function header(title, subtitle, back) {
    return '<div class="hsc-head"><div><div class="hsc-kicker">HEWAD COIN • PREMIUM SUPPORT</div><h2 class="hsc-title">' + esc(title) + '</h2><div class="hsc-muted">' + esc(subtitle || '') + '</div></div>' +
      (back ? '<button class="hsc-btn secondary" data-hsc-back="' + esc(back) + '">‹ Back</button>' : '') + '</div>';
  }
  function card(icon, title, subtitle, action) {
    return '<button class="hsc-card" type="button" data-hsc-action="' + action + '"><span class="hsc-icon">' + icon + '</span><span><strong>' + title + '</strong><small>' + subtitle + '</small></span></button>';
  }
  function renderHome() {
    currentTicket = null;
    currentAiConversation = null;
    render(header('SUPPORT CENTER', 'Choose one of the four official HEWAD COIN support channels.') +
      '<div class="hsc-grid">' +
      card('✈','TELEGRAM SUPPORT','Open the administrator-configured Telegram contact.','telegram') +
      card('✉','EMAIL SUPPORT','Send a request to the official support email.','email') +
      card('✦','AI SUPPORT','Ask the HEWAD COIN AI assistant.','ai') +
      card('◉','WEBSITE SUPPORT','Chat with the human support team and view your history.','website') +
      '</div>');
  }
  async function getSettings(force) {
    if (settingsCache && !force) return settingsCache;
    var q = await db.from('support_settings').select('support_email,telegram_contact_type,telegram_contact_value').eq('id', true).maybeSingle();
    if (q.error) throw q.error;
    settingsCache = q.data || {};
    return settingsCache;
  }
  async function openTelegram() {
    var popup = window.open('about:blank', '_blank');
    try {
      var s = await getSettings(true);
      var value = String(s.telegram_contact_value || '').trim();
      if (!value) { if (popup) popup.close(); notice('Telegram Support has not been configured by the administrator yet.'); return; }
      var url;
      if (s.telegram_contact_type === 'username') {
        var username = value.replace(/^@/, '');
        if (!/^[A-Za-z0-9_]{5,32}$/.test(username)) { if (popup) popup.close(); notice('The configured Telegram username is invalid.'); return; }
        url = 'https://t.me/' + encodeURIComponent(username);
      } else if (s.telegram_contact_type === 'phone') {
        var phone = value.replace(/[^\d+]/g, '');
        if (!/^\+[1-9]\d{7,14}$/.test(phone)) { notice('The configured Telegram mobile number is invalid.'); return; }
        url = 'https://t.me/' + encodeURIComponent(phone);
      } else { if (popup) popup.close(); notice('Telegram Support has not been configured by the administrator yet.'); return; }
      if (popup) popup.location.href = url; else window.location.href = url;
    } catch (e) { if (popup) popup.close(); notice('Could not load Telegram Support settings. Please try again.'); }
  }
  async function openEmail() {
    try {
      var s = await getSettings(true);
      var address = String(s.support_email || '').trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) { notice('The official support email has not been configured yet.'); return; }
      window.location.href = 'mailto:' + encodeURIComponent(address) + '?subject=' + encodeURIComponent('HEWAD COIN Support Request');
    } catch (e) { notice('Could not load the official support email. Please try again.'); }
  }
  function renderAi() {
    currentAiConversation = null;
    render(header('AI SUPPORT', 'AI answers are guidance only. Account balances and transactions are never guessed.', 'home') +
      '<div class="hsc-row between"><strong>AI CHAT HISTORY</strong><button class="hsc-btn" data-hsc-ai-new>＋ New Conversation</button></div>' +
      '<div id="hscAiHistory" class="hsc-list"><div class="hsc-empty">Loading your saved conversations…</div></div>' +
      '<div id="hscAiChat" class="hsc-panel" hidden></div><div class="hsc-row" style="margin-top:12px"><button class="hsc-btn secondary" data-hsc-action="website">Contact Human Support</button></div>');
    loadAiHistory();
  }
  async function loadAiHistory() {
    var host = document.getElementById('hscAiHistory');
    if (!host) return;
    var q = await db.from('ai_support_conversations').select('id,title,created_at,updated_at').eq('user_id', uid()).order('updated_at', {ascending:false}).limit(1000);
    if (q.error) { host.innerHTML = '<div class="hsc-empty">Could not load AI history: ' + esc(q.error.message) + '</div>'; return; }
    if (!q.data || !q.data.length) { host.innerHTML = '<div class="hsc-empty">No AI conversations yet. Start a new conversation to get help.</div>'; return; }
    host.innerHTML = q.data.map(function (c) {
      return '<button class="hsc-list-item" type="button" data-hsc-ai-open="' + esc(c.id) + '"><div class="hsc-row between"><strong>' + esc(c.title || 'New conversation') + '</strong><span class="hsc-pill">AI</span></div><small class="hsc-muted">' + esc(fmtDate(c.updated_at)) + '</small></button>';
    }).join('');
  }
  async function openAiConversation(id) {
    currentAiConversation = id;
    var q = await db.from('ai_support_messages').select('id,role,content,created_at').eq('conversation_id', id).eq('user_id', uid()).order('created_at', {ascending:true});
    if (q.error) { notice('Could not load AI conversation.'); return; }
    var host = document.getElementById('hscAiChat');
    if (!host) return;
    host.hidden = false;
    host.innerHTML = '<div class="hsc-row between"><strong>Conversation</strong><button class="hsc-btn danger" data-hsc-ai-delete="' + esc(id) + '">Delete</button></div>' +
      '<div class="hsc-chat" id="hscAiMessages">' + (q.data.length ? q.data.map(function (m) {
        return '<div class="hsc-bubble ' + (m.role === 'assistant' ? 'assistant' : 'member') + '">' + esc(m.content) + '<span class="hsc-time">' + esc(fmtDate(m.created_at)) + '</span></div>';
      }).join('') : '<div class="hsc-empty">Ask your first question below.</div>') + '</div>' +
      '<form class="hsc-compose" id="hscAiForm"><textarea class="hsc-textarea" id="hscAiInput" maxlength="4000" required placeholder="Ask about HEWAD COIN…"></textarea><button class="hsc-btn" type="submit">Send</button></form>' +
      '<div class="hsc-muted">For account-specific details, check your signed-in dashboard or contact human support.</div>';
    var log = document.getElementById('hscAiMessages'); if (log) log.scrollTop = log.scrollHeight;
  }
  async function newAiConversation() {
    var q = await db.from('ai_support_conversations').insert({user_id:uid(),title:'New conversation'}).select('id').single();
    if (q.error) { notice('Could not start a new AI conversation: ' + q.error.message); return; }
    await loadAiHistory();
    await openAiConversation(q.data.id);
  }
  async function sendAiMessage(form) {
    if (busy) return;
    var input = document.getElementById('hscAiInput');
    var message = input ? input.value.trim() : '';
    if (!message || !currentAiConversation) return;
    busy = true;
    var button = form.querySelector('button[type=submit]'); if (button) button.disabled = true;
    var log = document.getElementById('hscAiMessages');
    if (log) log.insertAdjacentHTML('beforeend', '<div class="hsc-bubble member">' + esc(message) + '<span class="hsc-time">Sending…</span></div><div class="hsc-bubble assistant">Thinking…</div>');
    if (input) input.value = '';
    try {
      var result = await db.functions.invoke('hewad-ai-web', {body:{message:message,conversation_id:currentAiConversation}});
      if (result.error) throw result.error;
      if (result.data && result.data.error) throw new Error(result.data.error);
      await openAiConversation(currentAiConversation);
      await loadAiHistory();
    } catch (e) { notice('AI Support could not reply: ' + (e.message || 'Please try again.')); await openAiConversation(currentAiConversation); }
    finally { busy = false; if (button) button.disabled = false; }
  }
  async function deleteAiConversation(id) {
    if (!window.confirm('Delete this AI conversation and its messages?')) return;
    var q = await db.from('ai_support_conversations').delete().eq('id', id).eq('user_id', uid());
    if (q.error) { notice('Could not delete this AI conversation.'); return; }
    currentAiConversation = null;
    var host = document.getElementById('hscAiChat'); if (host) host.hidden = true;
    await loadAiHistory();
    notice('AI conversation deleted.');
  }

  function renderWebsite() {
    currentTicket = null;
    render(header('WEBSITE SUPPORT', 'Your private conversations with the HEWAD COIN human support team.', 'home') +
      '<div class="hsc-row between"><strong>YOUR SUPPORT HISTORY</strong><button class="hsc-btn" data-hsc-ticket-new>＋ New Request</button></div>' +
      '<div id="hscTicketHistory" class="hsc-list"><div class="hsc-empty">Loading your support history…</div></div>' +
      '<div id="hscTicketChat" class="hsc-panel" hidden></div>');
    loadTicketHistory();
    subscribeUserRealtime();
  }
  async function loadTicketHistory() {
    var host = document.getElementById('hscTicketHistory');
    if (!host) return;
    var q = await db.from('support_tickets').select('id,subject,status,created_at,updated_at').eq('user_id', uid()).order('updated_at', {ascending:false}).limit(100);
    if (q.error) { host.innerHTML = '<div class="hsc-empty">Could not load support history: ' + esc(q.error.message) + '</div>'; return; }
    ticketsCache = q.data || [];
    if (!ticketsCache.length) { host.innerHTML = '<div class="hsc-empty">No Website Support conversations yet. Start a request and our team will reply here.</div>'; return; }
    host.innerHTML = ticketsCache.map(function (t) {
      return '<button class="hsc-list-item" type="button" data-hsc-ticket-open="' + esc(t.id) + '"><div class="hsc-row between"><strong>' + esc(t.subject || 'Support request') + '</strong><span class="hsc-pill">' + esc(statusLabel(t.status)) + '</span></div><small class="hsc-muted">' + esc(fmtDate(t.updated_at)) + '</small></button>';
    }).join('');
  }
  function statusLabel(s) {
    return ({open:'NEW',in_progress:'READ',resolved:'REPLIED',closed:'CLOSED'})[s] || String(s || 'NEW').toUpperCase();
  }
  async function signedImage(path) {
    if (!path) return '';
    var q = await db.storage.from(BUCKET).createSignedUrl(path, 300);
    return q.error ? '' : q.data.signedUrl;
  }
  async function renderTicketMessages(ticketId, hostId, adminMode) {
    var q = await db.from('support_messages').select('id,ticket_id,sender_id,sender_role,message,created_at,read_at,attachment_path,attachment_mime_type,attachment_name').eq('ticket_id', ticketId).is('deleted_at', null).order('created_at', {ascending:true});
    if (q.error) throw q.error;
    messagesCache = q.data || [];
    var html = '';
    for (var i=0;i<messagesCache.length;i++) {
      var m = messagesCache[i];
      var role = m.sender_role === 'admin' ? 'admin' : 'member';
      var path = m.attachment_path ? await signedImage(m.attachment_path) : '';
      html += '<div class="hsc-bubble ' + (role === 'admin' ? 'admin' : 'member') + '">' + esc(m.message || '') +
        (path ? '<img class="hsc-image" src="' + esc(path) + '" alt="Support image attachment">' : '') +
        '<span class="hsc-time">' + esc(fmtDate(m.created_at)) + (m.read_at ? (adminMode ? (role === 'member' ? ' • Read by support' : ' • Seen by user') : (role === 'member' ? ' • Read by support' : ' • Read')) : '') + '</span>' +
        (adminMode ? '<div class="hsc-row"><button class="hsc-btn secondary" data-hsc-copy-message="' + esc(m.id) + '">Copy</button><button class="hsc-btn danger" data-hsc-delete-message="' + esc(m.id) + '">Delete</button></div>' : '') +
        '</div>';
    }
    var host = document.getElementById(hostId);
    if (host) { host.innerHTML = html || '<div class="hsc-empty">No messages yet.</div>'; host.scrollTop = host.scrollHeight; }
    return messagesCache;
  }
  async function openTicket(id) {
    currentTicket = id;
    var t = ticketsCache.find(function (x) { return x.id === id; });
    var host = document.getElementById('hscTicketChat');
    if (!host) return;
    host.hidden = false;
    host.innerHTML = '<div class="hsc-row between"><strong>' + esc(t ? t.subject : 'Support conversation') + '</strong><span class="hsc-pill">' + esc(statusLabel(t && t.status)) + '</span></div><div class="hsc-chat" id="hscTicketMessages"><div class="hsc-empty">Loading messages…</div></div>' +
      '<form id="hscTicketForm"><label class="hsc-label" for="hscTicketInput">Message</label><textarea class="hsc-textarea" id="hscTicketInput" maxlength="5000" placeholder="Write your message…"></textarea>' +
      '<label class="hsc-attach">＋ Attach image <input id="hscTicketImage" type="file" accept="image/jpeg,image/png,image/webp" hidden></label><div class="hsc-row"><span class="hsc-muted" id="hscFileName">No image selected</span><button class="hsc-btn" type="submit">Send Message</button></div></form>';
    await renderTicketMessages(id, 'hscTicketMessages', false);
    var unreadAdmin = messagesCache.filter(function(m){return m.sender_role==='admin'&&!m.read_at;}).map(function(m){return m.id;});
    if (unreadAdmin.length) {
      await db.from('support_messages').update({read_at:new Date().toISOString()}).in('id',unreadAdmin);
      await renderTicketMessages(id, 'hscTicketMessages', false);
    }
  }
  function createTicket() {
    var host = document.getElementById('hscTicketChat');
    if (!host) return;
    host.hidden = false;
    host.innerHTML = '<div class="hsc-row between"><strong>New Support Request</strong><span class="hsc-pill">HUMAN SUPPORT</span></div>' +
      '<form id="hscNewTicketForm"><label class="hsc-label" for="hscNewTicketSubject">Subject</label><input class="hsc-input" id="hscNewTicketSubject" maxlength="120" required placeholder="Briefly describe your issue">' +
      '<label class="hsc-label" for="hscNewTicketMessage">First Message</label><textarea class="hsc-textarea" id="hscNewTicketMessage" maxlength="5000" required placeholder="Explain how our support team can help…"></textarea>' +
      '<div class="hsc-row"><button class="hsc-btn" type="submit">Create Conversation</button><button class="hsc-btn secondary" type="button" data-hsc-ticket-cancel>Cancel</button></div></form>';
  }
  async function submitNewTicket(form) {
    var subject = (document.getElementById('hscNewTicketSubject') || {}).value || '';
    var first = (document.getElementById('hscNewTicketMessage') || {}).value || '';
    subject = subject.trim().slice(0,120);
    first = first.trim().slice(0,5000);
    if (!subject || !first) { notice('Enter a subject and your first message.'); return; }
    var button = form.querySelector('button[type=submit]');
    if (button) button.disabled = true;
    try {
      var q = await db.from('support_tickets').insert({user_id:uid(),subject:subject,message:first,status:'open',category:'General',user_email:email()}).select('id').single();
      if (q.error) throw q.error;
      var m = await db.from('support_messages').insert({ticket_id:q.data.id,sender_id:uid(),sender_role:'member',message:first});
      if (m.error) throw m.error;
      currentTicket = q.data.id;
      await loadTicketHistory();
      await openTicket(q.data.id);
      notice('Your support request was sent.');
    } catch (e) { notice('Could not create support request: ' + (e.message || 'Please try again.')); }
    finally { if (button) button.disabled = false; }
  }
  async function uploadSupportImage(file, ticketId) {
    if (!file) return null;
    if (!IMAGE_TYPES.includes(file.type)) throw new Error('Only JPG, PNG, and WEBP images are allowed. Video and other files are not accepted.');
    if (file.size <= 0 || file.size > MAX_IMAGE) throw new Error('Image must be 5 MB or smaller.');
    var ext = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp';
    var form = new FormData();
    form.append('ticket_id', ticketId);
    form.append('file', file, file.name);
    var q = await db.functions.invoke('hewad-support-upload', {body:form});
    if (q.error) throw q.error;
    if (q.data && q.data.error) throw new Error(q.data.error);
    return {path:q.data.path,mime:q.data.mime_type,name:q.data.name,size:q.data.size};
  }
  async function sendTicketMessage(form) {
    if (busy || !currentTicket) return;
    var textBox = document.getElementById('hscTicketInput');
    var fileBox = document.getElementById('hscTicketImage');
    var message = textBox ? textBox.value.trim() : '';
    var file = fileBox && fileBox.files ? fileBox.files[0] : null;
    if (!message && !file) { notice('Write a message or attach an image.'); return; }
    busy = true;
    var button = form.querySelector('button[type=submit]'); if (button) button.disabled = true;
    try {
      var attachment = await uploadSupportImage(file, currentTicket);
      var row = {ticket_id:currentTicket,sender_id:uid(),sender_role:'member',message:message || 'Image attachment'};
      if (attachment) Object.assign(row,{attachment_path:attachment.path,attachment_mime_type:attachment.mime,attachment_name:attachment.name,attachment_size_bytes:attachment.size});
      var q = await db.from('support_messages').insert(row);
      if (q.error) throw q.error;
      if (textBox) textBox.value = '';
      if (fileBox) fileBox.value = '';
      var name = document.getElementById('hscFileName'); if (name) name.textContent = 'No image selected';
      await renderTicketMessages(currentTicket,'hscTicketMessages',false);
      await loadTicketHistory();
    } catch (e) { notice('Message could not be sent: ' + (e.message || 'Please try again.')); }
    finally { busy = false; if (button) button.disabled = false; }
  }
  function subscribeUserRealtime() {
    if (userChannel) db.removeChannel(userChannel);
    userChannel = db.channel('hsc-user-' + uid())
      .on('postgres_changes',{event:'*',schema:'public',table:'support_messages'},function(payload){
        var row = payload.new || payload.old;
        if (currentTicket && row && row.ticket_id === currentTicket) renderTicketMessages(currentTicket,'hscTicketMessages',false).catch(function(){});
        loadTicketHistory();
      })
      .on('postgres_changes',{event:'*',schema:'public',table:'support_tickets',filter:'user_id=eq.'+uid()},function(){loadTicketHistory();})
      .subscribe();
  }

  async function installAdminEntry() {
    if (!(await hasSupportPermission())) return;
    var menu = document.querySelector('#adminHome .admin-menu');
    if (menu && !document.getElementById('hwcAdminSupportEntry')) {
      var b = document.createElement('button');
      b.id = 'hwcAdminSupportEntry';
      b.type = 'button';
      b.className = 'admin-menu-card';
      b.innerHTML = '<span class="admin-menu-icon">◉</span><span class="admin-menu-copy"><strong>Support</strong><small>Website Support and Telegram Support Settings</small></span><span class="admin-chevron">›</span>';
      b.addEventListener('click',openAdminSupport);
      menu.appendChild(b);
    }
  }
  function adminShell() {
    var panel = document.getElementById('adminPanel');
    if (!panel) return null;
    var view = document.getElementById('hwcSupportAdminView');
    if (!view) {
      view = document.createElement('section');
      view.id = 'hwcSupportAdminView';
      view.className = 'admin-view';
      view.hidden = true;
      view.innerHTML = '<div class="hsc-wrap"></div>';
      panel.appendChild(view);
    }
    return view;
  }
  async function openAdminSupport() {
    if (!(await hasSupportPermission())) { notice('The Support Management permission is required.'); return; }
    var view = adminShell();
    if (!view) return;
    document.querySelectorAll('#adminPanel .admin-view').forEach(function (el) { el.hidden = true; });
    view.hidden = false;
    view.querySelector('.hsc-wrap').innerHTML = header('SUPPORT MANAGEMENT','Manage Website Support conversations and Telegram contact settings.') +
      '<div class="hsc-grid">' +
      '<button class="hsc-card" type="button" data-hsc-admin-action="website"><span class="hsc-icon">◉</span><span><strong>WEBSITE SUPPORT</strong><small>Open conversations, replies, attachments and history</small></span></button>' +
      '<button class="hsc-card" type="button" data-hsc-admin-action="telegram"><span class="hsc-icon">✈</span><span><strong>TELEGRAM SUPPORT</strong><small>Configure the official Telegram username or mobile number</small></span></button>' +
      '</div><button class="hsc-btn secondary" data-hsc-admin-home>‹ Control Panel</button>';
    if (adminChannel) db.removeChannel(adminChannel);
  }
  async function adminWebsiteSupport() {
    var view = adminShell();
    view.querySelector('.hsc-wrap').innerHTML = header('WEBSITE SUPPORT','Manage incoming user conversations, replies, images and support email settings.') + '<button class="hsc-btn secondary" data-hsc-admin-back>‹ Support Management</button>' +
      '<div class="hsc-panel"><label class="hsc-label" for="hscAdminSearch">Search by user name, email or account ID</label><input class="hsc-input" id="hscAdminSearch" placeholder="Search conversations…"><div class="hsc-row"><label class="hsc-label" for="hscAdminStatus">Status</label><select class="hsc-select" id="hscAdminStatus" style="max-width:190px"><option value="">All statuses</option><option value="open">NEW</option><option value="in_progress">READ</option><option value="resolved">REPLIED</option><option value="closed">CLOSED</option></select></div></div>' +
      '<div class="hsc-panel"><label class="hsc-label" for="hscSupportEmail">Official Support Email</label><div class="hsc-row"><input class="hsc-input" id="hscSupportEmail" type="email" placeholder="Official support email"><button class="hsc-btn" data-hsc-save-email>Save Email</button></div></div>' +
      '<div class="hsc-grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.4fr)"><div id="hscAdminTickets" class="hsc-list"><div class="hsc-empty">Loading conversations…</div></div><div id="hscAdminConversation" class="hsc-panel"><div class="hsc-empty">Select a conversation to read and reply.</div></div></div>';
    var s = await getSettings(true).catch(function(){return {};});
    var input = document.getElementById('hscSupportEmail'); if (input) input.value = s.support_email || '';
    await loadAdminTickets();
    subscribeAdminRealtime();
  }
  async function loadAdminTickets() {
    var host = document.getElementById('hscAdminTickets');
    if (!host) return;
    var q = await db.from('support_tickets').select('id,user_id,user_email,subject,message,status,created_at,updated_at').order('updated_at',{ascending:false}).limit(1000);
    if (q.error) { host.innerHTML = '<div class="hsc-empty">Could not load conversations: ' + esc(q.error.message) + '</div>'; return; }
    var rows = q.data || [];
    var ids = Array.from(new Set(rows.map(function(x){return x.user_id;})));
    var names = {};
    if (ids.length) {
      var p = await db.from('profiles').select('id,first_name,last_name,email').in('id',ids);
      if (!p.error) (p.data || []).forEach(function(x){names[x.id]=[x.first_name,x.last_name].filter(Boolean).join(' ') || x.email || '';});
    }
    var unreadByTicket = {};
    var unreadQuery = await db.from('support_messages').select('ticket_id').eq('sender_role','member').is('read_at',null).is('deleted_at',null);
    if (!unreadQuery.error) (unreadQuery.data || []).forEach(function(m){unreadByTicket[m.ticket_id]=(unreadByTicket[m.ticket_id]||0)+1;});
    var search = (document.getElementById('hscAdminSearch') || {}).value || '';
    var status = (document.getElementById('hscAdminStatus') || {}).value || '';
    search = search.trim().toLowerCase();
    rows = rows.filter(function(t){
      if (status && t.status !== status) return false;
      var hay = [names[t.user_id],t.user_email,t.user_id,t.subject].join(' ').toLowerCase();
      return !search || hay.indexOf(search) >= 0;
    });
    ticketsCache = rows;
    host.innerHTML = rows.length ? rows.map(function(t){
      var label = statusLabel(t.status);
      var unread = unreadByTicket[t.id] || 0;
      return '<button class="hsc-list-item" type="button" data-hsc-admin-ticket="' + esc(t.id) + '"><div class="hsc-row between"><strong>' + esc(names[t.user_id] || 'Member') + '</strong><span class="hsc-pill">' + esc(label) + (unread ? ' • ' + unread + ' unread' : '') + '</span></div><small class="hsc-muted">' + esc(t.user_email || 'No email') + '<br>Account: ' + esc(t.user_id) + '<br>' + esc(fmtDate(t.created_at)) + '</small><div class="hsc-muted">' + esc(t.subject || 'Support request') + '</div></button>';
    }).join('') : '<div class="hsc-empty">No conversations match this search.</div>';
  }
  async function openAdminTicket(id, skipAutoRead) {
    currentTicket = id;
    var t = ticketsCache.find(function(x){return x.id===id;});
    var host = document.getElementById('hscAdminConversation');
    if (!host || !t) return;
    host.innerHTML = '<div class="hsc-row between"><strong>' + esc(t.subject || 'Support conversation') + '</strong><span class="hsc-pill">' + esc(statusLabel(t.status)) + '</span></div><div class="hsc-muted">' + esc(t.user_email || '') + '<br>Account ID: ' + esc(t.user_id) + '</div><div class="hsc-chat" id="hscAdminMessages"><div class="hsc-empty">Loading messages…</div></div>' +
      '<form id="hscAdminReplyForm"><label class="hsc-label" for="hscAdminReply">Reply to user</label><textarea class="hsc-textarea" id="hscAdminReply" maxlength="5000" placeholder="Write your reply…"></textarea><label class="hsc-attach">＋ Attach image <input id="hscAdminImage" type="file" accept="image/jpeg,image/png,image/webp" hidden></label><div class="hsc-row"><span class="hsc-muted" id="hscAdminFileName">No image selected</span><button class="hsc-btn" type="submit">Send Reply</button></div></form>' +
      '<div class="hsc-row"><button class="hsc-btn secondary" data-hsc-admin-status="in_progress">Mark Read</button><button class="hsc-btn secondary" data-hsc-admin-status="closed">Close</button><button class="hsc-btn secondary" data-hsc-admin-status="open">Reopen</button><button class="hsc-btn secondary" data-hsc-copy-all>Copy History</button><button class="hsc-btn danger" data-hsc-delete-ticket="' + esc(id) + '">Delete Conversation</button></div>';
    await renderTicketMessages(id,'hscAdminMessages',true);
    var unreadIds = messagesCache.filter(function(m){return m.sender_role==='member'&&!m.read_at;}).map(function(m){return m.id;});
    if (unreadIds.length) {
      var mark = await db.from('support_messages').update({read_at:new Date().toISOString()}).in('id',unreadIds);
      if (mark.error) console.warn('Support read receipt could not be updated:',mark.error.message);
    }
    if (!skipAutoRead && t.status === 'open') {
      var statusUpdate = await db.from('support_tickets').update({status:'in_progress',updated_at:new Date().toISOString()}).eq('id',id);
      if (statusUpdate.error) console.warn('Support status could not be marked as read:',statusUpdate.error.message);
      await loadAdminTickets();
    }
  }
  async function sendAdminReply(form) {
    if (busy || !currentTicket) return;
    var textBox = document.getElementById('hscAdminReply');
    var fileBox = document.getElementById('hscAdminImage');
    var message = textBox ? textBox.value.trim() : '';
    var file = fileBox && fileBox.files ? fileBox.files[0] : null;
    if (!message && !file) { notice('Write a reply or attach an image.'); return; }
    busy = true;
    var button = form.querySelector('button[type=submit]'); if (button) button.disabled = true;
    try {
      var attachment = await uploadSupportImage(file,currentTicket);
      var row = {ticket_id:currentTicket,sender_id:uid(),sender_role:'admin',message:message || 'Image attachment'};
      if (attachment) Object.assign(row,{attachment_path:attachment.path,attachment_mime_type:attachment.mime,attachment_name:attachment.name,attachment_size_bytes:attachment.size});
      var q = await db.from('support_messages').insert(row);
      if (q.error) throw q.error;
      await db.from('support_tickets').update({status:'resolved',admin_reply:message || 'Image attachment',replied_by:uid(),replied_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',currentTicket);
      if (textBox) textBox.value = ''; if (fileBox) fileBox.value = '';
      await renderTicketMessages(currentTicket,'hscAdminMessages',true);
      await loadAdminTickets();
      notice('Reply sent to the user.');
    } catch(e) { notice('Reply could not be sent: ' + (e.message || 'Please try again.')); }
    finally { busy = false; if (button) button.disabled = false; }
  }
  async function setTicketStatus(status) {
    if (!currentTicket) return;
    var q = await db.from('support_tickets').update({status:status,updated_at:new Date().toISOString()}).eq('id',currentTicket);
    if (q.error) { notice('Could not update conversation status.'); return; }
    await loadAdminTickets();
    await openAdminTicket(currentTicket, true);
  }
  async function deleteAdminMessage(id) {
    var m = messagesCache.find(function(x){return x.id===id;});
    if (!m || !window.confirm('Delete this message?')) return;
    if (m.attachment_path) {
      var rm = await db.storage.from(BUCKET).remove([m.attachment_path]);
      if (rm.error) { notice('Attachment could not be deleted; message was not removed.'); return; }
    }
    var q = await db.from('support_messages').delete().eq('id',id);
    if (q.error) { notice('Message could not be deleted.'); return; }
    await renderTicketMessages(currentTicket,'hscAdminMessages',true);
  }
  async function deleteAdminTicket(id) {
    if (!window.confirm('Permanently delete this conversation and its attachments?')) return;
    var q = await db.from('support_messages').select('attachment_path').eq('ticket_id',id);
    if (q.error) { notice('Could not prepare conversation deletion.'); return; }
    var paths = (q.data || []).map(function(x){return x.attachment_path;}).filter(Boolean);
    if (paths.length) {
      var rm = await db.storage.from(BUCKET).remove(paths);
      if (rm.error) { notice('Attachments could not be deleted; conversation was not removed.'); return; }
    }
    var d = await db.from('support_tickets').delete().eq('id',id);
    if (d.error) { notice('Conversation could not be deleted.'); return; }
    currentTicket = null;
    var host = document.getElementById('hscAdminConversation');
    if (host) host.innerHTML = '<div class="hsc-empty">Conversation deleted.</div>';
    await loadAdminTickets();
  }
  async function copyAllMessages() {
    var text = messagesCache.map(function(m){return (m.sender_role==='admin'?'ADMIN':'USER')+' ['+fmtDate(m.created_at)+']\\n'+m.message+(m.attachment_name?'\\n[Image: '+m.attachment_name+']':'');}).join('\\n\\n');
    try { await navigator.clipboard.writeText(text); notice('Conversation history copied.'); }
    catch(e) { notice('Copy is unavailable in this browser.'); }
  }
  async function saveSupportEmail() {
    var input = document.getElementById('hscSupportEmail');
    var value = input ? input.value.trim() : '';
    if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(value)) { notice('Enter a valid support email address.'); return; }
    var q = await db.from('support_settings').upsert({id:true,support_email:value,updated_by:uid(),updated_at:new Date().toISOString()},{onConflict:'id'});
    if (q.error) { notice('Support email could not be saved: ' + q.error.message); return; }
    settingsCache = null;
    notice('Official support email updated.');
  }
  async function adminTelegramSettings() {
    var view = adminShell();
    var s = await getSettings(true).catch(function(){return {};});
    view.querySelector('.hsc-wrap').innerHTML = header('TELEGRAM SUPPORT SETTINGS','Configure only the official Telegram username or mobile number.') +
      '<div class="hsc-panel"><label class="hsc-label">Choose Contact Type</label><div class="hsc-row"><label><input type="radio" name="hscTelegramType" value="username" ' + (s.telegram_contact_type==='username'?'checked':'') + '> Telegram Username</label><label><input type="radio" name="hscTelegramType" value="phone" ' + (s.telegram_contact_type==='phone'?'checked':'') + '> Telegram Mobile Number</label></div>' +
      '<label class="hsc-label" for="hscTelegramValue" id="hscTelegramLabel">Contact Information</label><input class="hsc-input" id="hscTelegramValue" value="' + esc(s.telegram_contact_value || '') + '" placeholder="@username or +countrycode"><p class="hsc-muted">Username example: @hewadcoin. Mobile numbers must include the international country code.</p>' +
      '<div class="hsc-row"><button class="hsc-btn" data-hsc-save-telegram>Save Settings</button><button class="hsc-btn secondary" data-hsc-admin-back>‹ Back to Support Management</button></div></div>';
  }
  async function saveTelegram() {
    var selected = document.querySelector('input[name="hscTelegramType"]:checked');
    var type = selected ? selected.value : '';
    var input = document.getElementById('hscTelegramValue');
    var value = input ? input.value.trim() : '';
    if (type === 'username') {
      value = value.replace(/^@/,'');
      if (!/^[A-Za-z0-9_]{5,32}$/.test(value)) { notice('Enter a valid Telegram username (5–32 letters, numbers or underscores).'); return; }
    } else if (type === 'phone') {
      value = value.replace(/[\\s()-]/g,'');
      if (!/^\\+[1-9]\\d{7,14}$/.test(value)) { notice('Enter a valid international mobile number, such as +937XXXXXXXX.'); return; }
    } else { notice('Choose a Telegram contact type.'); return; }
    var q = await db.from('support_settings').upsert({id:true,telegram_contact_type:type,telegram_contact_value:value,updated_by:uid(),updated_at:new Date().toISOString()},{onConflict:'id'});
    if (q.error) { notice('Telegram settings could not be saved: ' + q.error.message); return; }
    settingsCache = null;
    notice('Telegram Support settings saved. The user dashboard now uses the latest contact.');
  }
  function subscribeAdminRealtime() {
    if (adminChannel) db.removeChannel(adminChannel);
    adminChannel = db.channel('hsc-admin-support')
      .on('postgres_changes',{event:'*',schema:'public',table:'support_tickets'},function(){loadAdminTickets();})
      .on('postgres_changes',{event:'*',schema:'public',table:'support_messages'},function(payload){
        var row = payload.new || payload.old;
        if (currentTicket && row && row.ticket_id === currentTicket) renderTicketMessages(currentTicket,'hscAdminMessages',true).catch(function(){});
        loadAdminTickets();
      }).subscribe();
  }
  function bindEvents() {
    page.addEventListener('click',function(e){
      var t = e.target.closest('[data-hsc-action]');
      if (t) {
        var action = t.dataset.hscAction;
        if (action==='telegram') openTelegram();
        else if (action==='email') openEmail();
        else if (action==='ai') renderAi();
        else if (action==='website') renderWebsite();
        return;
      }
      if (e.target.closest('[data-hsc-back="home"]')) { renderHome(); return; }
      if (e.target.closest('[data-hsc-ai-new]')) { newAiConversation(); return; }
      t = e.target.closest('[data-hsc-ai-open]');
      if (t) { openAiConversation(t.dataset.hscAiOpen); return; }
      t = e.target.closest('[data-hsc-ai-delete]');
      if (t) { deleteAiConversation(t.dataset.hscAiDelete); return; }
      if (e.target.closest('[data-hsc-ticket-new]')) { createTicket(); return; }
      if (e.target.closest('[data-hsc-ticket-cancel]')) { var c=document.getElementById('hscTicketChat'); if(c)c.hidden=true; return; }
      t = e.target.closest('[data-hsc-ticket-open]');
      if (t) { openTicket(t.dataset.hscTicketOpen); return; }
    });
    page.addEventListener('submit',function(e){
      if (e.target.id==='hscAiForm') { e.preventDefault(); sendAiMessage(e.target); }
      if (e.target.id==='hscNewTicketForm') { e.preventDefault(); submitNewTicket(e.target); }
      if (e.target.id==='hscTicketForm') { e.preventDefault(); sendTicketMessage(e.target); }
    });
    page.addEventListener('change',function(e){
      if (e.target.id==='hscTicketImage') {
        var file = e.target.files && e.target.files[0];
        if (file && !IMAGE_TYPES.includes(file.type)) { e.target.value=''; notice('Only JPG, PNG and WEBP images are allowed. Video uploads are blocked.'); return; }
        if (file && file.size>MAX_IMAGE) { e.target.value=''; notice('Image must be 5 MB or smaller.'); return; }
        var name = document.getElementById('hscFileName'); if (name) name.textContent = file ? file.name : 'No image selected';
      }
    });
  }
  function bindAdminEvents() {
    document.addEventListener('click',function(e){
      var t = e.target.closest('[data-hsc-admin-action]');
      if (t) {
        if (t.dataset.hscAdminAction==='website') adminWebsiteSupport();
        else if (t.dataset.hscAdminAction==='telegram') adminTelegramSettings();
        return;
      }
      if (e.target.closest('[data-hsc-admin-home]')) {
        if (adminChannel) { db.removeChannel(adminChannel); adminChannel=null; }
        var homeView=adminShell(); homeView.hidden=true;
        document.querySelectorAll('#adminPanel .admin-view').forEach(function(el){el.hidden=el.id!=='adminHome';});
        return;
      }
      if (e.target.closest('[data-hsc-admin-back]')) {
        if (adminChannel) { db.removeChannel(adminChannel); adminChannel=null; }
        if (e.target.closest('#hwcSupportAdminView')) openAdminSupport();
        else {
          var view=adminShell(); view.hidden=true;
          document.querySelectorAll('#adminPanel .admin-view').forEach(function(el){el.hidden=el.id!=='adminHome';});
        }
        return;
      }
      t = e.target.closest('[data-hsc-admin-ticket]');
      if (t) { openAdminTicket(t.dataset.hscAdminTicket); return; }
      t = e.target.closest('[data-hsc-admin-status]');
      if (t) { setTicketStatus(t.dataset.hscAdminStatus); return; }
      t = e.target.closest('[data-hsc-delete-message]');
      if (t) { deleteAdminMessage(t.dataset.hscDeleteMessage); return; }
      t = e.target.closest('[data-hsc-delete-ticket]');
      if (t) { deleteAdminTicket(t.dataset.hscDeleteTicket); return; }
      t = e.target.closest('[data-hsc-copy-message]');
      if (t) {
        var m = messagesCache.find(function(x){return x.id===t.dataset.hscCopyMessage;});
        if (m) navigator.clipboard.writeText(m.message).then(function(){notice('Message copied.');}).catch(function(){notice('Copy is unavailable.');});
        return;
      }
      if (e.target.closest('[data-hsc-copy-all]')) { copyAllMessages(); return; }
      if (e.target.closest('[data-hsc-save-email]')) { saveSupportEmail(); return; }
      if (e.target.closest('[data-hsc-save-telegram]')) { saveTelegram(); return; }
    },true);
    document.addEventListener('input',function(e){if(e.target.id==='hscAdminSearch')loadAdminTickets();});
    document.addEventListener('change',function(e){if(e.target.id==='hscAdminStatus')loadAdminTickets();if(e.target.name==='hscTelegramType'){var label=document.getElementById('hscTelegramLabel');if(label)label.textContent=e.target.value==='phone'?'Mobile Number with Country Code':'Telegram Username';}});
    document.addEventListener('submit',function(e){if(e.target.id==='hscAdminReplyForm'){e.preventDefault();sendAdminReply(e.target);}});
    document.addEventListener('change',function(e){
      if(e.target.id==='hscAdminImage'){
        var file=e.target.files&&e.target.files[0];
        if(file&&!IMAGE_TYPES.includes(file.type)){e.target.value='';notice('Only JPG, PNG and WEBP images are allowed.');return;}
        if(file&&file.size>MAX_IMAGE){e.target.value='';notice('Image must be 5 MB or smaller.');return;}
        var name=document.getElementById('hscAdminFileName');if(name)name.textContent=file?file.name:'No image selected';
      }
    });
  }

  bindEvents();
  bindAdminEvents();
  document.querySelector('[data-tab="support"]')?.addEventListener('click',function(){setTimeout(renderHome,0);});
  document.querySelectorAll('[data-tab]').forEach(function(button){
    button.addEventListener('click',function(){
      if (button.dataset.tab !== 'support' && userChannel) { db.removeChannel(userChannel); userChannel=null; }
      if (button.dataset.tab !== 'control' && adminChannel) { db.removeChannel(adminChannel); adminChannel=null; }
    });
  });
  db.auth.onAuthStateChange(function(event){
    if (event === 'SIGNED_OUT') {
      if (userChannel) db.removeChannel(userChannel);
      if (adminChannel) db.removeChannel(adminChannel);
      userChannel=null; adminChannel=null; currentTicket=null; currentAiConversation=null; settingsCache=null;
    }
  });
  window.addEventListener('hewad-admin-authorized',function(){setTimeout(installAdminEntry,0);});
  var adminNav=document.querySelector('[data-tab="control"]');
  if(adminNav)adminNav.addEventListener('click',function(){setTimeout(installAdminEntry,0);});
  if (isAdmin()) installAdminEntry();
  renderHome();
  console.info('HEWAD COIN Premium Support System initialized.');
})();