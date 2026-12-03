/* HEWAD COIN — Owner-only Bot Management Hub.
   Control/AI bots use separate one-minute 10-digit codes and owner approval.
   Employee Bot remains public and outside this admin system. */
(function(){
 'use strict';
 var db=window.hwcSupabase||(typeof hwcSupabase!=='undefined'?hwcSupabase:null);
 var ownerId='2d92f1b7-5134-4026-837f-fb3056923a04',ownerEmail='hewadcoin@gmail.com';
 var rootId='hwcAdminBotManagement',isOwner=false,observer=null;
 var bots={
  control:{name:'HEWAD COIN Control Bot',username:'@Hewadcoincontrolbot',url:'https://t.me/Hewadcoincontrolbot',key:'control',desc:'Private admin connection and platform alerts'},
  ai:{name:'HEWAD COIN AI Bot',username:'@HewadcoinAlbot',url:'https://t.me/HewadcoinAlbot',key:'ai',desc:'Private AI reports and approved non-financial admin actions'},
  employee:{name:'HEWAD COIN Employee Bot',username:'@HewadCoin_bot',url:'https://t.me/HewadCoin_bot',desc:'Public member bot; every user can link their own account'}
 };
 var permissions=[
  ['dashboard','Dashboard'],['all_users','All Users'],['user_management','User Management'],
  ['deposit_management','Deposit Reports'],['withdraw_management','Withdrawal Reports'],
  ['staking_management','Staking Reports'],['mining_management','Mining Reports'],
  ['gift_management','Gift Reports'],['referral_management','Referral Reports'],
  ['kyc_management','KYC Management'],['transaction_history','Transaction History'],
  ['admin_list','Admin List'],['settings','Settings']
 ];
 function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
 function say(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);}
 function root(){var el=document.getElementById(rootId);if(!el){el=document.createElement('section');el.id=rootId;el.className='admin-view';var p=document.getElementById('adminPanel');if(p)p.appendChild(el);}return el;}
 function getUser(){if(!db||!db.auth)return Promise.reject(new Error('Authentication unavailable'));return db.auth.getUser().then(function(r){if(r.error)throw r.error;return r.data&&r.data.user;});}
 function verifyOwner(){return getUser().then(function(u){isOwner=!!u&&u.id===ownerId&&String(u.email||'').toLowerCase()===ownerEmail;return isOwner;});}
 function ensureEntry(){
  if(!isOwner)return;
  var home=document.getElementById('adminHome'),grid=home&&home.querySelector('.hwc-admin-grid');
  if(!grid||document.getElementById('hwcAdminBotManagementEntry'))return;
  var b=document.createElement('button');b.type='button';b.id='hwcAdminBotManagementEntry';b.className='hwc-admin-option';b.setAttribute('data-hmbot','home');
  b.innerHTML='<span class="ico">🤖</span><span><strong>Bot Management</strong><small>Control Bot · AI Bot · Admin connections</small></span><span class="arrow">›</span>';grid.appendChild(b);
 }
 function addStyles(){
  if(document.getElementById('hwc-bot-management-style'))return;
  var s=document.createElement('style');s.id='hwc-bot-management-style';s.textContent=
   '#'+rootId+'{color:var(--text,#fff);padding:12px;max-width:100%;}#'+rootId+' .hb-top{display:flex;align-items:center;gap:10px;margin-bottom:14px}#'+rootId+' .hb-back,#'+rootId+' .hb-btn{border:1px solid #9a762b;background:#17140d;color:#f5d77d;border-radius:10px;padding:10px 13px;font-weight:700;cursor:pointer}#'+rootId+' .hb-hero{padding:16px;border:1px solid #8c6c2d;border-radius:16px;background:linear-gradient(135deg,#17140d,#0b0b0c);margin-bottom:12px}#'+rootId+' .hb-kicker{color:#e8bf53;font-size:11px;letter-spacing:1.4px}#'+rootId+' h2{font-size:20px;margin:6px 0}#'+rootId+' .hb-muted{color:#aaa;font-size:13px;line-height:1.55}#'+rootId+' .hb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:9px;margin:12px 0}#'+rootId+' .hb-option,#'+rootId+' .hb-card{background:#111214;border:1px solid #333;border-radius:13px;padding:13px;color:inherit;min-width:0}#'+rootId+' .hb-option{text-align:left;cursor:pointer}#'+rootId+' .hb-option strong{display:block;color:#f1d17a;margin:5px 0}#'+rootId+' .hb-card{margin:10px 0}#'+rootId+' .hb-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}#'+rootId+' .hb-field{width:100%;max-width:460px;padding:11px;border-radius:9px;border:1px solid #555;background:#090a0c;color:#fff;margin:6px 0}#'+rootId+' .hb-select{padding:10px;border-radius:9px;border:1px solid #555;background:#090a0c;color:#fff;margin:6px 0}#'+rootId+' .hb-tag{display:inline-block;border:1px solid #66552b;border-radius:20px;padding:4px 8px;color:#f1d17a;font-size:11px}#'+rootId+' .hb-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}#'+rootId+' .hb-btn.danger{border-color:#814747;color:#ffaaaa}#'+rootId+' .hb-perms{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:7px;margin:10px 0}#'+rootId+' .hb-perms label{font-size:12px;color:#ddd}#'+rootId+' .hb-result{padding:10px;border-radius:9px;background:#0a1710;border:1px solid #285c3d;color:#b7efc7;overflow-wrap:anywhere}#'+rootId+' a{color:#f0cf73}';
  document.head.appendChild(s);
 }
 function hideOther(){['adminHome','adminUsers','adminKyc','adminKycList','adminNotifications','hwcAdminRates','hwcAdminRequests','hwcAdminBalance','hwcAdminGift','hwcAdminManagement'].forEach(function(id){var e=document.getElementById(id);if(e){e.hidden=true;e.style.display='none';}});}
 function showHome(){
  addStyles();hideOther();var h=root();
  h.innerHTML='<div class="hb-top"><button class="hb-back" data-hmbot="exit">‹ Control Center</button></div>'+
   '<div class="hb-hero"><div class="hb-kicker">HEWAD COIN · SECURE BOT CONTROL</div><h2>BOT MANAGEMENT</h2><div class="hb-muted">Only the verified Super Admin can generate codes, approve requests, change bot permissions, or revoke bot access. Each private bot has a separate code and connection list.</div></div>'+
   '<div class="hb-grid">'+
   '<button class="hb-option" data-hmbot="control"><strong>🤖 Bot Control</strong><span class="hb-muted">Bot status and connection lists</span></button>'+
   '<button class="hb-option" data-hmbot="generate"><strong>🔐 Generate Bot Code</strong><span class="hb-muted">One-time 10-digit code · 60 seconds</span></button>'+
   '<button class="hb-option" data-hmbot="requests"><strong>📨 Request Bot</strong><span class="hb-muted">View pending connection requests</span></button>'+
   '<button class="hb-option" data-hmbot="approve"><strong>✅ Approve Bot</strong><span class="hb-muted">Approve or reject and assign access</span></button>'+
   '<button class="hb-option" data-hmbot="delete"><strong>🗑 Delete Admin</strong><span class="hb-muted">Revoke bot access only</span></button></div>'+
   '<div class="hb-card"><b>Bot separation</b><p class="hb-muted">Control Bot and AI Bot are private and require owner approval. Employee Bot is public: every member can link their own website account. Employee Bot is not part of this admin code system.</p></div>';
  h.hidden=false;h.style.display='block';
 }
 function shell(title,desc){var h=root();hideOther();h.innerHTML='<div class="hb-top"><button class="hb-back" data-hmbot="home">‹ Bot Management</button></div><div class="hb-hero"><div class="hb-kicker">HEWAD COIN · OWNER CONTROL</div><h2>'+esc(title)+'</h2><div class="hb-muted">'+esc(desc)+'</div></div><div id="hbContent"></div>';h.hidden=false;h.style.display='block';return h.querySelector('#hbContent');}
 function botSelect(){return '<label class="hb-muted" for="hbBotKey">Select private bot</label><br><select id="hbBotKey" class="hb-select"><option value="ai">HEWAD COIN AI Bot</option><option value="control">HEWAD COIN Control Bot</option></select>';}
 function callRpc(name,args){return db.rpc(name,args).then(function(r){if(r.error)throw r.error;return r.data;});}
 function botControl(){
  var c=shell('BOT CONTROL','Manage only the two private administrative bots. Employee Bot remains public and independent.');
  c.innerHTML=Object.keys(bots).map(function(k){var b=bots[k],priv=k!=='employee';return '<div class="hb-card"><div class="hb-row"><b>'+esc(b.name)+'</b><span class="hb-tag">'+(priv?'PRIVATE · OWNER APPROVAL':'PUBLIC · ALL MEMBERS')+'</span></div><p class="hb-muted">'+esc(b.desc)+'</p><a href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">Open '+esc(b.username)+' ↗</a>'+(priv?'<div class="hb-actions"><button class="hb-btn" data-hmbot="connections" data-bot="'+k+'">View Connections</button></div>':'')+'</div>';}).join('');
 }
 function generate(){
  var c=shell('GENERATE BOT CODE','Only the Super Admin can create a code. It is one-time, bot-specific, and expires after 60 seconds.');
  c.innerHTML=botSelect()+'<div><label class="hb-muted" for="hbSearch">Target user email</label><br><input id="hbSearch" class="hb-field" type="email" placeholder="user@example.com" autocomplete="off"></div><div class="hb-actions"><button class="hb-btn" data-hmbot="search-user">Find User</button></div><div id="hbUserResult"></div><div id="hbCodeResult"></div>';
 }
 function searchUser(){
  var email=document.getElementById('hbSearch').value.trim();if(!email){say('Enter the user's email.');return;}
  var out=document.getElementById('hbUserResult');out.textContent='Searching…';
  callRpc('admin_mgmt_search_users',{p_search_type:'email',p_search_value:email}).then(function(rows){
   rows=Array.isArray(rows)?rows:[];
   if(!rows.length){out.innerHTML='<p class="hb-muted">No matching website account found.</p>';return;}
   out.innerHTML=rows.map(function(u){return '<div class="hb-card"><b>'+esc([u.first_name,u.last_name].filter(Boolean).join(' ')||'HEWAD member')+'</b><p class="hb-muted">'+esc(u.email)+' · '+esc(u.account_status)+'</p><button class="hb-btn" data-hmbot="make-code" data-user="'+esc(u.user_id)+'">Generate 10-digit code</button></div>';}).join('');
  }).catch(function(e){out.textContent=e.message||'User search failed.';});
 }
 function makeCode(button){
  var user=button.getAttribute('data-user'),bot=document.getElementById('hbBotKey').value;
  button.disabled=true;button.textContent='Generating…';
  callRpc('hewad_bot_generate_code',{p_user_id:user,p_bot_key:bot}).then(function(r){
   var row=Array.isArray(r)?r[0]:r;if(!row||!row.access_code)throw new Error('No code returned.');
   var out=document.getElementById('hbCodeResult');out.innerHTML='<div class="hb-card"><div class="hb-tag">ONE-TIME CODE · EXPIRES IN 60 SECONDS</div><div class="hb-result" style="font-size:25px;letter-spacing:4px;text-align:center;margin:10px 0">'+esc(row.access_code)+'</div><div class="hb-muted">Send this code only to the intended administrator. Bot: '+esc(bot==='ai'?bots.ai.username:bots.control.username)+'</div><div class="hb-actions"><button class="hb-btn" data-hmbot="copy-code" data-code="'+esc(row.access_code)+'">Copy Code</button></div></div>';
  }).catch(function(e){say(e.message||'Could not generate code.');}).finally(function(){button.disabled=false;button.textContent='Generate 10-digit code';});
 }
 function loadRequests(targetId,bot,approveMode){
  var out=document.getElementById(targetId);out.textContent='Loading…';
  callRpc('hewad_bot_list_requests',{p_bot_key:bot}).then(function(rows){
   rows=Array.isArray(rows)?rows:[];
   if(!rows.length){out.innerHTML='<p class="hb-muted">No pending requests for this bot.</p>';return;}
   out.innerHTML=rows.map(function(r){
    var perms=permissions.map(function(p){return '<label><input type="checkbox" data-permission="'+p[0]+'" data-request="'+esc(r.request_id)+'" '+(p[0]==='dashboard'?'checked':'')+'> '+esc(p[1])+'</label>';}).join('');
    return '<div class="hb-card"><div class="hb-row"><b>'+esc(r.full_name||'Admin applicant')+'</b><span class="hb-tag">'+esc(bot==='ai'?'AI BOT':'CONTROL BOT')+'</span></div><p class="hb-muted">'+esc(r.email)+'<br>Telegram: '+esc(r.telegram_username?'@'+r.telegram_username:'No username')+' · ID '+esc(r.telegram_user_id)+'<br>Requested: '+esc(new Date(r.created_at).toLocaleString())+'</p>'+(approveMode?'<b>Grant permissions</b><div class="hb-perms">'+perms+'</div><div class="hb-actions"><button class="hb-btn" data-hmbot="approve-request" data-request="'+esc(r.request_id)+'" data-bot="'+bot+'">Approve</button><button class="hb-btn danger" data-hmbot="reject-request" data-request="'+esc(r.request_id)+'" data-bot="'+bot+'">Reject</button></div>':'<span class="hb-muted">Awaiting owner decision</span>')+'</div>';
   }).join('');
  }).catch(function(e){out.textContent=e.message||'Could not load requests.';});
 }
 function requests(){var c=shell('REQUEST BOT','Pending requests submitted using the one-time code. Requests are separated by bot.');c.innerHTML=botSelect()+'<div id="hbRequestList"></div>';loadRequests('hbRequestList','ai',false);document.getElementById('hbBotKey').addEventListener('change',function(){loadRequests('hbRequestList',this.value,false);});}
 function approve(){var c=shell('APPROVE BOT','Review each request and assign only the permissions needed. Financial write permissions are not available to bots.');c.innerHTML=botSelect()+'<div id="hbApproveList"></div>';loadRequests('hbApproveList','ai',true);document.getElementById('hbBotKey').addEventListener('change',function(){loadRequests('hbApproveList',this.value,true);});}
 function connections(bot,targetId){
  var out=document.getElementById(targetId);if(!out)return;out.textContent='Loading connections…';
  callRpc('hewad_bot_list_connections',{p_bot_key:bot}).then(function(rows){
   rows=Array.isArray(rows)?rows:[];
   if(!rows.length){out.innerHTML='<p class="hb-muted">No connections yet.</p>';return;}
   out.innerHTML=rows.map(function(r){return '<div class="hb-card"><div class="hb-row"><b>'+esc(r.full_name||'Admin')+'</b><span class="hb-tag">'+esc(r.status)+'</span></div><p class="hb-muted">'+esc(r.email)+'<br>Telegram: '+esc(r.telegram_username?'@'+r.telegram_username:'—')+' · '+esc(r.telegram_user_id)+'<br>Permissions: '+esc((r.permissions||[]).join(', ')||'None')+'</p>'+(r.status==='active'?'<button class="hb-btn danger" data-hmbot="revoke" data-user="'+esc(r.user_id)+'" data-bot="'+bot+'">Revoke Bot Access</button>':'')+'</div>';}).join('');
  }).catch(function(e){out.textContent=e.message||'Could not load connections.';});
 }
 function deleteAdmin(){var c=shell('DELETE ADMIN','This action revokes only the selected bot connection and its bot permissions. The website admin account and website permissions remain unchanged.');c.innerHTML=botSelect()+'<div id="hbConnectionList"></div>';loadConnections();document.getElementById('hbBotKey').addEventListener('change',loadConnections);function loadConnections(){connections(document.getElementById('hbBotKey').value,'hbConnectionList');}}
 function showConnections(bot){var c=shell('BOT CONNECTIONS','Approved administrators connected to this private bot.');c.innerHTML='<div id="hbConnectionList"></div>';connections(bot,'hbConnectionList');}
 document.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-hmbot]');if(!b)return;ev.preventDefault();
  var action=b.getAttribute('data-hmbot');
  verifyOwner().then(function(ok){if(!ok){say('Only the verified Super Admin can manage private bots.');return;}
   if(action==='home')showHome();
   else if(action==='exit'){var h=root();h.hidden=true;h.style.display='none';var home=document.getElementById('adminHome');if(home){home.hidden=false;home.style.display='block';}}
   else if(action==='control')botControl();
   else if(action==='generate')generate();
   else if(action==='requests')requests();
   else if(action==='approve')approve();
   else if(action==='delete')deleteAdmin();
   else if(action==='connections')showConnections(b.getAttribute('data-bot'));
   else if(action==='search-user')searchUser();
   else if(action==='make-code')makeCode(b);
   else if(action==='copy-code'){if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(b.getAttribute('data-code')).then(function(){say('Code copied.');}).catch(function(){say('Copy failed.');});}
   else if(action==='approve-request'||action==='reject-request'){
    var id=b.getAttribute('data-request'),bot=b.getAttribute('data-bot'),selected=[];
    if(action==='approve-request'){document.querySelectorAll('[data-request="'+id+'"][data-permission]:checked').forEach(function(x){selected.push(x.getAttribute('data-permission'));});if(!selected.length){say('Select at least one permission.');return;}}
    b.disabled=true;
    callRpc('hewad_bot_review_request',{p_request_id:id,p_decision:action==='approve-request'?'approved':'rejected',p_permissions:selected,p_bot_key:bot}).then(function(){say(action==='approve-request'?'Bot connection approved.':'Bot request rejected.');loadRequests('hbApproveList',document.getElementById('hbBotKey').value,true);}).catch(function(e){say(e.message||'Review failed.');}).finally(function(){b.disabled=false;});
   } else if(action==='revoke'){
    if(!confirm('Revoke this administrator’s access to this bot only? Website admin access will remain unchanged.'))return;
    b.disabled=true;callRpc('hewad_bot_revoke_connection',{p_user_id:b.getAttribute('data-user'),p_bot_key:b.getAttribute('data-bot')}).then(function(){say('Bot access revoked.');connections(b.getAttribute('data-bot'),'hbConnectionList');}).catch(function(e){say(e.message||'Could not revoke access.');}).finally(function(){b.disabled=false;});
   }
  }).catch(function(e){console.error(e);say('Could not verify the Super Admin.');});
 },true);
 function start(){if(!db||!db.auth)return;verifyOwner().then(function(){ensureEntry();if(!observer){observer=new MutationObserver(ensureEntry);observer.observe(document.getElementById('adminHome')||document.body,{childList:true,subtree:true});}}).catch(function(e){console.warn('Bot Management owner check failed',e);});}
 if(db&&db.auth&&db.auth.onAuthStateChange)db.auth.onAuthStateChange(function(_event,session){var u=session&&session.user;isOwner=!!u&&u.id===ownerId&&String(u.email||'').toLowerCase()===ownerEmail;ensureEntry();});
 start();
 console.info('HEWAD COIN Bot Management Hub initialized.');
})();