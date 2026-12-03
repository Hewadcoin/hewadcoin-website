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
   '<div class="hb-hero"><div class="hb-kicker">HEWAD COIN · BOT MANAGEMENT</div><h2>BOT MANAGEMENT</h2><div class="hb-muted">درې جلا برخې؛ د هر بوت معلومات، احصایې او د لاسرسي مدیریت په خپل مستقل ځای کې.</div></div>'+
   '<div class="hb-grid">'+
   '<button class="hb-option" data-hmbot="public"><strong>🌐 HEWAD COIN Users Bot</strong><span class="hb-muted">عام کاروونکي · د کارونې احصایې</span></button>'+
   '<button class="hb-option" data-hmbot="control"><strong>🛡️ HEWAD COIN Control Bot</strong><span class="hb-muted">د اډمینانو اتصال، کوډونه او صلاحیتونه</span></button>'+
   '<button class="hb-option" data-hmbot="ai"><strong>🧠 HEWAD COIN AI Bot</strong><span class="hb-muted">د AI اډمینانو جلا اتصال او کنټرول</span></button></div>';
  h.hidden=false;h.style.display='block';
 }
 function shell(title,desc){var h=root();hideOther();h.innerHTML='<div class="hb-top"><button class="hb-back" data-hmbot="home">‹ Bot Management</button></div><div class="hb-hero"><div class="hb-kicker">HEWAD COIN · OWNER CONTROL</div><h2>'+esc(title)+'</h2><div class="hb-muted">'+esc(desc)+'</div></div><div id="hbContent"></div>';h.hidden=false;h.style.display='block';return h.querySelector('#hbContent');}

 function botSelect(selected){return '<label class="hb-muted" for="hbBotKey">Select private bot</label><br><select id="hbBotKey" class="hb-select"><option value="control" '+(selected==='control'?'selected':'')+'>HEWAD COIN Control Bot</option><option value="ai" '+(selected==='ai'?'selected':'')+'>HEWAD COIN AI Bot</option></select>';}
 function callRpc(name,args){return db.rpc(name,args).then(function(r){if(r.error)throw r.error;return r.data;});}

 function publicBot(){
  var c=shell('PUBLIC USERS BOT','د عامو کاروونکو Telegram بوت؛ د هر کاروونکي حساب له وېب‌سایټ سره تړل کېږي.');
  c.innerHTML='<div class="hb-card"><div class="hb-row"><b>'+esc(bots.employee.name)+'</b><span class="hb-tag">PUBLIC · ALL MEMBERS</span></div><p class="hb-muted">'+esc(bots.employee.desc)+'</p><a href="'+esc(bots.employee.url)+'" target="_blank" rel="noopener noreferrer">Open '+esc(bots.employee.username)+' ↗</a></div><div class="hb-actions"><button class="hb-btn" data-hmbot="refresh-public">Refresh statistics</button></div><div id="hbPublicStats" class="hb-grid"></div>';
  loadPublicStats();
 }
 function loadPublicStats(){
  var out=document.getElementById('hbPublicStats');if(!out)return;out.innerHTML='<div class="hb-card">Loading live statistics…</div>';
  callRpc('hewad_public_bot_admin_stats',{}).then(function(r){
   var d=r&&r.data?r.data:r||{};
   var cards=[['Total website users',d.total_users],['Telegram-linked users',d.linked_users],['Not linked yet',d.unlinked_users],['Active in 7 days',d.active_7d],['Active in 30 days',d.active_30d],['Messages in 30 days',d.messages_30d],['Today interactions',d.messages_today]];
   out.innerHTML=cards.map(function(x){return '<div class="hb-card"><div class="hb-muted">'+esc(x[0])+'</div><div style="font-size:25px;font-weight:800;color:#f1d17a;margin-top:7px">'+esc(Number(x[1]||0).toLocaleString())+'</div></div>';}).join('');
  }).catch(function(e){out.innerHTML='<div class="hb-card hb-muted">Statistics could not load: '+esc(e.message||'Unknown error')+'</div>';});
 }
 function botControl(bot){
  bot=bot==='ai'?'ai':'control';var b=bots[bot];
  var c=shell(bot==='ai'?'AI BOT CONTROL':'CONTROL BOT MANAGEMENT',b.desc+' · یوازې Super Admin کولی شي لاسرسی ورکړي یا لغوه کړي.');
  c.innerHTML='<div class="hb-card"><div class="hb-row"><b>'+esc(b.name)+'</b><span class="hb-tag">PRIVATE · OWNER APPROVAL</span></div><p class="hb-muted">بوت: '+esc(b.username)+'</p><a href="'+esc(b.url)+'" target="_blank" rel="noopener noreferrer">Open Telegram Bot ↗</a></div>'+
   '<div class="hb-grid">'+
   '<button class="hb-option" data-hmbot="generate" data-bot="'+bot+'"><strong>🔐 Add Admin / Generate Code</strong><span class="hb-muted">یو ځل کارېدونکی ۱۰ رقمي کوډ</span></button>'+
   '<button class="hb-option" data-hmbot="requests" data-bot="'+bot+'"><strong>📨 Connection Requests</strong><span class="hb-muted">د نوي اډمین غوښتنې</span></button>'+
   '<button class="hb-option" data-hmbot="approve" data-bot="'+bot+'"><strong>✅ Admin Control</strong><span class="hb-muted">د اډمینانو تایید او صلاحیتونه</span></button>'+
   '<button class="hb-option" data-hmbot="admin-list" data-bot="'+bot+'"><strong>👥 Admin List</strong><span class="hb-muted">وصل شوي او لغوه شوي اډمینان</span></button>'+
   '<button class="hb-option" data-hmbot="delete" data-bot="'+bot+'"><strong>🗑 Delete Admin</strong><span class="hb-muted">له دې بوت څخه د اډمین اتصال لغوه کول</span></button></div>';
 }

 function generate(bot){
  var c=shell('GENERATE BOT CODE','د ټاکل شوي بوت لپاره یو ځل کارېدونکی ۱۰ رقمي کوډ؛ کوډ په ۶۰ ثانیو کې ختمېږي.');
  c.innerHTML=botSelect(bot)+'<div><label class="hb-muted" for="hbSearch">Target admin email</label><br><input id="hbSearch" class="hb-field" type="email" placeholder="admin@example.com" autocomplete="off"></div><div class="hb-actions"><button class="hb-btn" data-hmbot="search-user">Find Admin</button></div><div id="hbUserResult"></div><div id="hbCodeResult"></div>';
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

 function requests(bot){var c=shell('CONNECTION REQUESTS','د دې بوت لپاره ټولې پاتې غوښتنې.');c.innerHTML=botSelect(bot)+'<div id="hbRequestList"></div>';loadRequests('hbRequestList',bot||'control',false);document.getElementById('hbBotKey').addEventListener('change',function(){loadRequests('hbRequestList',this.value,false);});}

 function approve(bot){var c=shell('ADMIN CONTROL','د غوښتنې ارزونه او د هر اډمین لپاره جلا صلاحیتونه وټاکئ.');c.innerHTML=botSelect(bot)+'<div id="hbApproveList"></div>';loadRequests('hbApproveList',bot||'control',true);document.getElementById('hbBotKey').addEventListener('change',function(){loadRequests('hbApproveList',this.value,true);});}
 function connections(bot,targetId){
  var out=document.getElementById(targetId);if(!out)return;out.textContent='Loading connections…';
  callRpc('hewad_bot_list_connections',{p_bot_key:bot}).then(function(rows){
   rows=Array.isArray(rows)?rows:[];
   if(!rows.length){out.innerHTML='<p class="hb-muted">No connections yet.</p>';return;}
   out.innerHTML=rows.map(function(r){return '<div class="hb-card"><div class="hb-row"><b>'+esc(r.full_name||'Admin')+'</b><span class="hb-tag">'+esc(r.status)+'</span></div><p class="hb-muted">'+esc(r.email)+'<br>Telegram: '+esc(r.telegram_username?'@'+r.telegram_username:'—')+' · '+esc(r.telegram_user_id)+'<br>Permissions: '+esc((r.permissions||[]).join(', ')||'None')+'</p>'+(r.status==='active'?'<button class="hb-btn danger" data-hmbot="revoke" data-user="'+esc(r.user_id)+'" data-bot="'+bot+'">Revoke Bot Access</button>':'')+'</div>';}).join('');
  }).catch(function(e){out.textContent=e.message||'Could not load connections.';});
 }

 function deleteAdmin(bot){var c=shell('DELETE ADMIN','د اډمین اتصال یوازې له ټاکل شوي بوت څخه لغوه کېږي؛ د وېب‌سایټ اډمین حساب او صلاحیتونه نه بدلېږي.');c.innerHTML=botSelect(bot)+'<div id="hbConnectionList"></div>';loadConnections();document.getElementById('hbBotKey').addEventListener('change',loadConnections);function loadConnections(){connections(document.getElementById('hbBotKey').value,'hbConnectionList');}}

 function showConnections(bot){var c=shell('ADMIN LIST','د ټاکل شوي بوت ټول وصل شوي او لغوه شوي اډمینان او صلاحیتونه.');c.innerHTML='<div id="hbConnectionList"></div>';connections(bot,'hbConnectionList');}
 document.addEventListener('click',function(ev){
  var b=ev.target.closest('[data-hmbot]');if(!b)return;ev.preventDefault();
  var action=b.getAttribute('data-hmbot');
  verifyOwner().then(function(ok){if(!ok){say('Only the verified Super Admin can manage private bots.');return;}
   if(action==='home')showHome();
   else if(action==='exit'){var h=root();h.hidden=true;h.style.display='none';var home=document.getElementById('adminHome');if(home){home.hidden=false;home.style.display='block';}}
   else if(action==='public')publicBot();
   else if(action==='refresh-public')loadPublicStats();
   else if(action==='control')botControl('control');
   else if(action==='ai')botControl('ai');
   else if(action==='generate')generate(b.getAttribute('data-bot'));
   else if(action==='requests')requests(b.getAttribute('data-bot'));
   else if(action==='approve')approve(b.getAttribute('data-bot'));
   else if(action==='delete')deleteAdmin(b.getAttribute('data-bot'));
   else if(action==='admin-list')showConnections(b.getAttribute('data-bot'));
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