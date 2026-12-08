/* HEWAD COIN — User Management final four-section workflow.
   Reuses the existing admin view and Supabase RPCs; no parallel user system. */
(function(){
'use strict';
var db=(typeof hwcSupabase!=='undefined'&&hwcSupabase)||window.hwcSupabase;
var hostId='adminUsers',tab='home',page=0,searchType='name',searchTerm='',selectedUser=null,statsData=null,statsPeriod='daily';
var $=function(id){return document.getElementById(id);};
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var fmt=function(v,d){return Number(v||0).toLocaleString(undefined,{minimumFractionDigits:d||0,maximumFractionDigits:d==null?4:d});};
var date=function(v){return v?new Date(v).toLocaleString():'—';};
var notice=function(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);};
var allowed=function(){var user=(typeof hwcCurrentUser!=='undefined'&&hwcCurrentUser)||window.__HWC_USER||window.hwcCurrentUser;return !!db&&!!user&&window.HEWAD_USER_ROLE==='admin';};
var root=function(){return $(hostId);};
function show(){['adminHome','adminUsers','adminKyc','adminKycList','adminNotifications','adminSupportHome','adminWebsiteSupport','adminSupportEmail','adminTelegramSupport','hwcAdminRates','hwcAdminRequests','hwcAdminBalance','hwcAdminGift'].forEach(function(id){var n=$(id);if(n){n.hidden=id!==hostId;n.style.display=id===hostId?'block':'none';}});}
function goHome(){var r=root();if(r){r.hidden=true;r.style.display='none';}var h=$('adminHome');if(h){h.hidden=false;h.style.display='block';}}
function styles(){
 if($('hwcum-style'))return;
 var s=document.createElement('style');s.id='hwcum-style';
 s.textContent='.hwcum-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;padding:10px 0 14px}.hwcum-tabs button{width:100%;min-height:76px;white-space:normal;line-height:1.3;font-weight:800;text-align:left;padding:14px;border-radius:13px;background:linear-gradient(145deg,#242832,#15171d);border:1px solid #65512b;box-shadow:0 5px 14px rgba(0,0,0,.22)}.hwcum-tabs button:after{content:'›';float:right;color:#e8c875;font-size:20px}.hwcum-tabs button.active{background:linear-gradient(145deg,#d8ad3e,#9b7028);color:#241900}.hwcum-detail-head{display:flex;align-items:center;gap:10px;margin:8px 0 12px}.hwcum-detail-head button{border:1px solid #514b3d;background:#202229;color:#eee;border-radius:9px;padding:9px 12px}.hwcum-table-wrap{display:block;width:100%;max-width:100%;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch}.hwcum-table{min-width:1040px}.hwcum-tabs button,.hwcum-filter button{border:1px solid #514b3d;background:#202229;color:#eee;border-radius:10px;padding:9px 12px}.hwcum-tabs button.active,.hwcum-filter button.active{background:#d8ad3e;color:#241900;border-color:#d8ad3e}.hwcum-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}.hwcum-user-stats{display:grid;grid-template-columns:1fr;gap:0}.hwcum-user-stat{display:flex;justify-content:space-between;align-items:center;padding:10px 2px;border-bottom:1px solid #34363d;color:#d7d9df;font-size:12px}.hwcum-user-stat:last-child{border-bottom:0}.hwcum-user-stat b{font-size:17px}.hwcum-stat{background:linear-gradient(145deg,#20232b,#121419);border:1px solid #51432a;border-radius:13px;padding:14px;min-width:0}.hwcum-stat small{display:block;color:#b6b7be;font-size:10px}.hwcum-stat b{display:block;color:#f4d27c;font-size:22px;margin-top:6px;overflow-wrap:anywhere}.hwcum-card{background:#15171c;border:1px solid #39332a;border-radius:13px;padding:13px;margin:10px 0}.hwcum-card label{display:block;font-size:11px;color:#c7c8ce;margin:7px 0 3px}.hwcum-card input,.hwcum-card select,.hwcum-card textarea{box-sizing:border-box;width:100%;padding:10px;border-radius:9px;border:1px solid #494b51;background:#0c0e12;color:#fff;margin:4px 0 9px}.hwcum-btn{border:0;border-radius:9px;padding:9px 12px;background:#d8ad3e;color:#241900;font-weight:800;margin:3px;cursor:pointer}.hwcum-btn.secondary{background:#353840;color:#fff}.hwcum-btn.danger{background:#8e302c;color:#fff}.hwcum-btn.good{background:#1d7048;color:#fff}.hwcum-btn:disabled{opacity:.45;cursor:wait}.hwcum-row{padding:11px 0;border-bottom:1px solid #34363d}.hwcum-row:last-child{border:0}.hwcum-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.hwcum-field{background:#101217;border:1px solid #2b2e35;border-radius:8px;padding:8px;min-width:0}.hwcum-field small{display:block;color:#9da0a9;font-size:9px}.hwcum-field b{display:block;color:#eee;font-size:11px;overflow-wrap:anywhere;margin-top:3px}.hwcum-pill{display:inline-block;border-radius:20px;padding:4px 8px;font-size:10px;background:#3a321e;color:#f2d27d}.hwcum-pill.good{background:#173426;color:#91e0ad}.hwcum-pill.bad{background:#482222;color:#ffaaa5}.hwcum-table{width:100%;border-collapse:collapse;font-size:11px}.hwcum-table th,.hwcum-table td{padding:9px 7px;text-align:left;border-bottom:1px solid #34363d;vertical-align:top}.hwcum-table th{color:#e8c875}.hwcum-table-wrap{overflow:auto}.hwcum-empty{padding:18px;text-align:center;color:#aeb0b8;background:#14161b;border:1px dashed #41434a;border-radius:12px}.hwcum-actions{display:flex;flex-wrap:wrap;gap:5px;margin-top:9px}.hwcum-section-title{color:#f2d58c;font-size:13px;margin:12px 0 7px}.hwcum-user-card{background:#15171c;border:1px solid #39332a;border-radius:13px;padding:13px;margin:10px 0}.hwcum-user-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.hwcum-user-head b{color:#f5dfa2;font-size:13px}.hwcum-muted{color:#aeb0b8;font-size:10px;line-height:1.55;overflow-wrap:anywhere}.hwcum-chart{display:grid;grid-template-columns:repeat(auto-fit,minmax(13px,1fr));gap:4px;align-items:end;min-height:155px;padding:12px 5px 4px;border-bottom:1px solid #494b51}.hwcum-bar-col{height:130px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;min-width:0}.hwcum-bar{width:100%;max-width:24px;min-height:2px;border-radius:4px 4px 0 0;background:linear-gradient(180deg,#f3d37d,#9b7028)}.hwcum-bar-label{font-size:8px;color:#aeb0b8;white-space:nowrap;transform:rotate(-45deg);transform-origin:top center;margin-top:6px}.hwcum-chart-count{font-size:8px;color:#e7d49d;min-height:10px}.hwcum-periods{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.hwcum-periods button{padding:8px 3px;border:1px solid #514b3d;border-radius:8px;background:#202229;color:#eee;font-size:10px}.hwcum-periods button.active{background:#d8ad3e;color:#241900}.hwcum-stat-table{width:100%;border-collapse:collapse;font-size:11px}.hwcum-stat-table td{padding:9px 5px;border-bottom:1px solid #34363d}.hwcum-stat-table td:last-child{text-align:right;color:#f4d27c;font-weight:800}@media(max-width:420px){.hwcum-stats{gap:7px}.hwcum-stat{padding:10px}.hwcum-stat b{font-size:18px}.hwcum-grid{grid-template-columns:1fr 1fr}}';
 document.head.appendChild(s);
}
function shell(body){
 var r=root();if(!r)return;show();
 var names=[['all','All Users','View, search and open user accounts'],['blocked','Blocked Users','Review and unblock blocked accounts'],['control','User Control','Manage individual account access'],['stats','All Statistics','View platform user statistics'],['request_delete','Request Delete','Review account deletion requests'],['delete_account','Delete Account','View completed account deletions']];
 var home='<button type="button" class="hwc-admin-back" data-hwc-page="home">‹ Control Panel</button><h2>User Management</h2><div class="hwcum-tabs">'+names.map(function(x){return '<button type="button" data-um-tab="'+x[0]+'"><span style="display:block;font-size:14px">'+x[1]+'</span><small style="display:block;margin-top:7px;font-size:10px;opacity:.8;font-weight:500">'+x[2]+'</small></button>';}).join('')+'</div>';
 var detail='<div class="hwcum-detail-head"><button type="button" data-um-home>‹ User Management</button><h2 style="margin:0"> '+(names.find(function(x){return x[0]===tab})||['','User Management'])[1]+'</h2></div>';
 r.innerHTML=tab==='home'?home:detail+body;
}
async function rpc(name,args){var q=await db.rpc(name,args);if(q.error)throw q.error;return q.data;}
function load(){
 styles();
 if(!allowed()){shell('<div class="hwcum-empty">Administrator access required.</div>');return;}
 if(tab==='home'){shell('');return;}
 if(tab==='all')return loadAllUsers();
 if(tab==='blocked')return loadBlocked();
 if(tab==='control')return loadControl();
 if(tab==='request_delete')return loadDeletionList('requested');
 if(tab==='delete_account')return loadDeletionList('deleted');
 return loadStats();
}
function searchPanel(mode){
 var opts='';
 if(mode==='all')opts=[['name','Name'],['card','Card Number'],['tazkira','Tazkira Number'],['email','Email Address'],['fullname','Full Name'],['admin','Admin']];
 if(mode==='control')opts=[['user_id','User ID'],['email','Email Address'],['card','Card Number'],['tazkira','Tazkira Number'],['fullname','Full Name']];
 if(mode==='blocked')opts=[['blocked','All Blocked Accounts']];
 var placeholder=mode==='all'?'Enter the selected user information':mode==='control'?'Enter User ID, email or selected information':'Search blocked users by name, email, card or User ID';
 return '<div class="hwcum-card"><label>Select Search Type</label><select id="hwcum-type">'+opts.map(function(o){return '<option value="'+o[0]+'">'+o[1]+'</option>';}).join('')+'</select><label>Enter Search Information</label><input id="hwcum-term" type="search" value="'+esc(searchTerm)+'" placeholder="'+placeholder+'"><button class="hwcum-btn" data-um-search>⌕ Search</button></div><div id="hwcum-results" class="hwcum-card"><div class="hwcum-empty">'+(mode==='blocked'?'Loading blocked accounts…':'Search for a user to display matching account information. No user list is loaded automatically.')+'</div></div>';
}
async function loadAllUsers(){shell('<div class="hwcum-card"><div class="hwcum-section-title">📊 د کاروونکو عمومي شمېرې</div><div id="hwcum-user-stats" class="hwcum-user-stats"><div class="hwcum-empty">Loading user totals…</div></div></div>'+searchPanel('all'));$('hwcum-type').value=searchType;try{var x=await rpc('hwc_um_stats',{});var total=Number(x.all_users||0),verified=Number(x.kyc_verified||0);$('hwcum-user-stats').innerHTML=[['جوړ شوي اکونټونه',total,'#38bdf8'],['فعال اکونټونه',Number(x.active_users||0),'#22c55e'],['تایید شوي اکونټونه',verified,'#60a5fa'],['نا تایید شوي اکونټونه',Math.max(0,total-verified),'#f59e0b']].map(function(v){return '<div class="hwcum-user-stat"><span>'+v[0]+'</span><b style="color:'+v[2]+'">'+fmt(v[1])+'</b></div>';}).join('');}catch(e){$('hwcum-user-stats').innerHTML='<div class="hwcum-empty">Could not load user totals: '+esc(e.message)+'</div>';}}
function loadControl(){shell(searchPanel('control'));$('hwcum-type').value=searchType;}
async function loadBlocked(){shell(searchPanel('blocked'));$('hwcum-type').value='blocked';await runSearch(true);}
function mask(v){v=String(v||'');return v.length>4?'••••'+v.slice(-4):(v||'—');}
function userTable(rows){return '<div class="hwcum-table-wrap" role="region" aria-label="Users table" tabindex="0"><table class="hwcum-table"><thead><tr><th>First Name</th><th>Last Name</th><th>Country</th><th>Email</th><th>Mobile Number</th><th>KYC</th><th>Account Status</th><th>Account Created Date</th><th>Action</th></tr></thead><tbody>'+rows.map(function(u){return '<tr><td>'+esc(u.first_name||'—')+'</td><td>'+esc(u.last_name||'—')+'</td><td>'+esc(u.country||'—')+'</td><td>'+esc(u.email||'—')+'</td><td>'+esc(u.mobile_number||'—')+'</td><td>'+esc(u.kyc_status||'—')+'</td><td>'+esc(u.account_status||'—')+'</td><td>'+esc(date(u.created_at))+'</td><td><button type="button" class="hwcum-btn secondary" data-um-profile="'+esc(u.user_id)+'">Open</button></td></tr>';}).join('')+'</tbody></table></div>';}
function userCard(u,mode){
 var blocked=u.account_status==='suspended'||(u.banned_until&&new Date(u.banned_until)>new Date());
 var state=blocked?'Blocked':(u.account_status||'Unknown');
 var statusClass=blocked?'bad':(u.account_status==='active'?'good':'');
 return '<article class="hwcum-user-card"><div class="hwcum-user-head"><div><b>User Information</b><div style="margin-top:7px;font-weight:800;color:#fff">'+esc(u.full_name||'Member')+'</div><div class="hwcum-muted">'+esc(u.email||'—')+'</div><div class="hwcum-muted">User ID: '+esc(u.user_id)+'</div></div><span class="hwcum-pill '+statusClass+'">'+esc(state)+'</span></div><div class="hwcum-grid" style="margin-top:11px"><div class="hwcum-field"><small>Full Name</small><b>'+esc(u.full_name||'—')+'</b></div><div class="hwcum-field"><small>Card Number</small><b>'+esc(mask(u.card_number))+'</b></div><div class="hwcum-field"><small>Tazkira Number</small><b>'+esc(mask(u.national_id_number))+'</b></div><div class="hwcum-field"><small>Country</small><b>'+esc(u.country||'—')+'</b></div><div class="hwcum-field"><small>KYC Status</small><b>'+esc(u.kyc_status||'—')+'</b></div><div class="hwcum-field"><small>Account Status</small><b>'+esc(state)+'</b></div></div>'+(mode==='blocked'?'<div class="hwcum-muted" style="margin-top:8px">Blocked: '+esc(date(u.block_date))+' · Reason: '+esc(u.block_reason||'Not recorded')+'</div>':'')+'<div class="hwcum-actions"><button class="hwcum-btn secondary" data-um-profile="'+esc(u.user_id)+'">View Details</button>'+(mode==='blocked'?'<button class="hwcum-btn good" data-um-unblock="'+esc(u.user_id)+'">Unblock User</button>':'')+'</div></article>';
}
async function runSearch(blocked){
 var box=$('hwcum-results');if(!box)return;
 searchTerm=$('hwcum-term').value.trim();searchType=blocked?'blocked':$('hwcum-type').value;
 if(!blocked&&!searchTerm&&searchType!=='admin'){box.innerHTML='<div class="hwcum-empty">Enter search information first. No user list will be displayed without a search.</div>';return;}
 box.innerHTML='<div class="hwcum-empty">Searching secure user records…</div>';
 try{
  var rows=await rpc('hwc_um_search_users',{p_search_type:searchType,p_search_value:searchTerm,p_limit:25,p_offset:page*25});
  var list=Array.isArray(rows)?rows:[];
  box.innerHTML=list.length?(tab==='all'?userTable(list):list.map(function(u){return userCard(u,blocked?'blocked':'control');}).join(''))+'<div class="hwcum-actions"><button class="hwcum-btn secondary" data-um-page="-1" '+(page===0?'disabled':'')+'>Previous</button><span class="hwcum-pill">Page '+(page+1)+'</span><button class="hwcum-btn secondary" data-um-page="1" '+(list.length<25?'disabled':'')+'>Next</button></div>':'<div class="hwcum-empty">No matching users found.</div>';
 }catch(e){box.innerHTML='<div class="hwcum-empty">Search failed: '+esc(e.message)+'</div>';}
}
function field(label,value){return '<div class="hwcum-field"><small>'+esc(label)+'</small><b>'+esc(value==null||value===''?'—':value)+'</b></div>';}
function records(rows,key){
 rows=rows||[];
 return rows.length?rows.slice(0,20).map(function(x){return '<div class="hwcum-row"><b>'+esc(x[key]||x.description||x.transaction_type||'Record')+' · '+fmt(x.amount,4)+' '+esc(x.asset||'')+'</b><div class="hwcum-muted">'+esc(x.status||'')+' · '+esc(date(x.created_at))+'</div></div>';}).join(''):'<p class="hwcum-muted">No records available.</p>';
}
async function profile(id){
 selectedUser=id;var box=$('hwcum-results');if(!box)return;
 box.innerHTML='<div class="hwcum-empty">Loading user profile and financial history…</div>';
 try{
  var d=await rpc('hwc_um_user_profile',{p_user_id:id}),p=d.profile||{},w=d.wallet||{},s=d.staking||{};
  var isBlocked=p.account_status==='suspended',isRestricted=p.account_status==='restricted';
  box.innerHTML='<div class="hwcum-card"><div class="hwcum-section-title">USER INFORMATION</div><div class="hwcum-grid">'+
   field('First Name',p.first_name)+field('Last Name',p.last_name)+field('Full Name',p.full_name)+field('Email Address',p.email)+field('User ID',p.id)+field('Country',p.country)+field('Province',p.province)+field('Mobile Number',p.mobile_number)+field('Card Number',p.card_number)+field('Tazkira Number',p.national_id_number)+field('Registration Date',date(p.registration_date))+field('KYC Status',p.kyc_status)+field('Account Status',p.account_status)+field('Email Verified',p.email_verified?'Yes':'No')+
   '</div><div class="hwcum-section-title">WALLET AND FINANCIAL INFORMATION</div><div class="hwcum-grid">'+
   field('USD Balance',fmt(w.usd,2)+' USD')+field('AFN Balance',fmt(w.afn,2)+' AFN')+field('HDC Balance',fmt(w.hdc,4)+' HDC')+
   field('Total Deposits HDC',fmt(w.total_deposited_hdc,4)+' HDC')+field('Total Deposits USD',fmt(w.total_deposited_usd,2)+' USD')+field('Total Deposits AFN',fmt(w.total_deposited_afn,2)+' AFN')+
   field('Total Withdrawals HDC',fmt(w.withdrawn_hdc,4)+' HDC')+field('Total Withdrawals USD',fmt(w.withdrawn_usd,2)+' USD')+field('Total Withdrawals AFN',fmt(w.withdrawn_afn,2)+' AFN')+
   '</div><div class="hwcum-section-title">STAKING SUMMARY</div><div class="hwcum-grid">'+
   field('Total Staked',fmt(s.total_staked,4)+' HDC')+field('Total Positions',fmt(s.total_positions))+field('Active Positions',fmt(s.active_positions))+field('Matured Positions',fmt(s.matured_positions))+field('Locked Positions',fmt(s.locked_positions))+field('Unlocked Positions',fmt(s.unlocked_positions))+field('Total Profit',fmt(s.total_profit,4)+' HDC')+field('Total Loss',fmt(s.total_loss,4)+' HDC')+
   '</div><div class="hwcum-section-title">RECENT DEPOSITS</div>'+records(d.deposits,'asset')+
   '<div class="hwcum-section-title">RECENT WITHDRAWALS</div>'+records(d.withdrawals,'asset')+
   '<div class="hwcum-section-title">TRANSACTION HISTORY</div>'+records(d.transactions,'type')+
   '<div class="hwcum-section-title">ADMINISTRATIVE ACTION HISTORY</div>'+records(d.admin_actions,'action')+
   '<div class="hwcum-section-title">ACCOUNT CONTROL</div>'+(isBlocked?'<button class="hwcum-btn good" data-um-unblock="'+esc(id)+'">Unblock Account</button>':(isRestricted?'<button class="hwcum-btn good" data-um-unrestrict="'+esc(id)+'">Remove Restriction</button><button class="hwcum-btn danger" data-um-block="'+esc(id)+'">Block Account</button>':'<button class="hwcum-btn danger" data-um-block="'+esc(id)+'">Block Account</button><button class="hwcum-btn secondary" data-um-restrict="'+esc(id)+'">Restrict Account</button>'))+
   '<button type="button" class="hwcum-user-card" style="width:100%;text-align:left;color:#fff;cursor:pointer" data-um-user-positions="'+esc(id)+'"><div class="hwcum-section-title">🔐 STAKING POSITION CONTROL</div><div class="hwcum-muted">Click to view all staking positions belonging to this user. Each position has its own separate controls.</div><div class="hwcum-actions"><span class="hwcum-btn secondary">View All Positions ›</span></div></button>'+
   '<div class="hwcum-actions"><button class="hwcum-btn secondary" data-um-back>Back to search results</button></div></div>';
 }catch(e){box.innerHTML='<div class="hwcum-empty">Could not load profile: '+esc(e.message)+'</div><button class="hwcum-btn secondary" data-um-back>Back</button>';}
}
async function statusAction(id,action){
 var reason='';
 if(action==='block'||action==='restrict'){
  reason=prompt(action==='block'?'Enter the reason for blocking this account:':'Enter the reason for restricting this account:');
  if(!reason||!reason.trim())return notice('A reason is required.');
 }
 var labels={block:'Block this user account?',unblock:'Unblock this user account?',restrict:'Restrict this account? The user can still sign in, but active-account features will be unavailable.',unrestrict:'Remove the restriction and restore the previous account status?'};
 if(!confirm(labels[action]||'Confirm account action?'))return;
 try{
  var result=await rpc('hwc_um_set_user_status',{p_user_id:id,p_action:action,p_reason:reason?reason.trim():null});
  notice(action==='block'?'User account blocked.':action==='unblock'?'User account unblocked.':action==='restrict'?'User account restricted.':'Account restriction removed.');
  if(action==='block'){tab='blocked';page=0;searchTerm='';load();}
  else if(action==='unblock'&&tab==='blocked'){loadBlocked();}
  else if(selectedUser===id){profile(id);}
  else{runSearch(tab==='blocked');}
 }catch(e){notice(e.message||'Account action failed.');}
}
async function loadUserPositions(id){
 selectedUser=id;var box=$('hwcum-results');if(!box)return;
 box.innerHTML='<div class="hwcum-empty">Loading this user’s complete position history…</div>';
 try{
  var rows=await rpc('hwc_um_list_user_positions',{p_user_id:id});rows=Array.isArray(rows)?rows:[];
  box.innerHTML='<div class="hwcum-card"><div class="hwcum-section-title">VIEW POSITION MANAGEMENT</div><div class="hwcum-muted">All staking positions belonging to this user, newest first. Block and Unblock apply to one position only; other positions remain unchanged.</div>'+
   (rows.length?rows.map(function(p){
    var canBlock=['active','unlock_pending','held'].indexOf(p.status)>=0;
    var canUnblock=['blocked','unblock_pending'].indexOf(p.status)>=0;
    return '<div class="hwcum-user-card"><div class="hwcum-user-head"><b>'+esc(p.plan_name||'Staking Position')+'</b><span class="hwcum-pill '+(p.status==='blocked'?'bad':(p.status==='active'?'good':''))+'">'+esc(p.status||'—')+'</span></div><div class="hwcum-muted">Position ID: '+esc(p.id)+'</div><div class="hwcum-grid" style="margin-top:9px">'+
     field('Staked Amount',fmt(p.original_principal||p.principal,4)+' '+(p.asset||'HDC'))+
     field('Current Principal',fmt(p.principal,4)+' '+(p.asset||'HDC'))+
     field('Stake Date',date(p.started_at))+field('Expiry Date',date(p.matures_at))+
     field('Duration',fmt(p.duration_days)+' days')+field('Remaining Days',fmt(p.remaining_days))+
     field('Profit',fmt(p.total_profit,4)+' HDC')+field('Loss',fmt(p.total_loss,4)+' HDC')+
     field('Unlock Request',date(p.unlock_requested_at))+field('Previous Status',p.blocked_from_status||'—')+
     '</div><div class="hwcum-actions"><button class="hwcum-btn secondary" data-um-position-view="'+esc(p.id)+'">View Position</button><button class="hwcum-btn secondary" data-um-position-details="'+esc(p.id)+'">View Position Details</button><button class="hwcum-btn secondary" data-um-position-history="'+esc(p.id)+'">Profit / Loss History</button>'+(canBlock?'<button class="hwcum-btn danger" data-um-user-position-action="block|'+esc(p.id)+'">Block Position</button>':'')+(canUnblock?'<button class="hwcum-btn good" data-um-user-position-action="unblock|'+esc(p.id)+'">Unblock Position</button>':'')+'</div></div>';
   }).join(''):'<div class="hwcum-empty">This user has no staking positions.</div>')+
   '<button class="hwcum-btn secondary" data-um-return-profile="'+esc(id)+'">Back to User Information</button></div>';
 }catch(e){box.innerHTML='<div class="hwcum-empty">Could not load positions: '+esc(e.message)+'</div><button class="hwcum-btn secondary" data-um-return-profile="'+esc(id)+'">Back</button>';}
}
async function loadPositionPanel(id,mode){var box=$('hwcum-results');if(!box)return;box.innerHTML='<div class="hwcum-empty">Loading selected position…</div>';try{var d=await rpc('hwc_um_position_detail',{p_position_id:id}),p=d.position||{},history=d.profit_loss_history||[],audit=d.admin_history||d.history||[];var title=mode==='history'?'PROFIT / LOSS HISTORY':mode==='details'?'POSITION DETAILS':'VIEW POSITION';if(mode==='history'){box.innerHTML='<div class="hwcum-card"><div class="hwcum-section-title">'+title+'</div><div class="hwcum-muted">Position ID: '+esc(id)+'</div>'+(history.length?'<div class="hwcum-table-wrap"><table class="hwcum-table"><thead><tr><th>Date</th><th>Result</th><th>Percent</th><th>Amount</th><th>Balance Deducted</th><th>Principal Deducted</th><th>Principal After</th></tr></thead><tbody>'+history.map(function(x){return '<tr><td>'+esc(date(x.created_at))+'</td><td>'+esc(x.result_type)+'</td><td>'+esc(fmt(x.percent,4))+'%</td><td>'+esc(fmt(x.amount,4))+' HDC</td><td>'+esc(fmt(x.balance_deducted,4))+'</td><td>'+esc(fmt(x.principal_deducted,4))+'</td><td>'+esc(fmt(x.principal_after,4))+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="hwcum-empty">No profit/loss records for this position.</div>')+'<button class="hwcum-btn secondary" data-um-return-positions="'+esc(selectedUser)+'">Back to Positions</button></div>';return;}box.innerHTML='<div class="hwcum-card"><div class="hwcum-section-title">'+title+'</div><div class="hwcum-grid">'+field('Position ID',p.id)+field('User',p.user_name)+field('Email',p.email)+field('Plan',p.plan_name)+field('Asset',p.asset)+field('Staked Amount',fmt(p.original_principal||p.principal,4)+' '+(p.asset||'HDC'))+field('Current Principal',fmt(p.principal,4)+' '+(p.asset||'HDC'))+field('Duration',fmt(p.duration_days)+' days')+field('Status',p.status)+field('Stake Date',date(p.started_at))+field('Expiry Date',date(p.matures_at))+field('Profit',fmt(p.total_profit,4)+' HDC')+field('Loss',fmt(p.total_loss,4)+' HDC')+field('Admin Blocked',p.admin_blocked?'Yes':'No')+field('Admin Restricted',p.admin_restricted?'Yes':'No')+field('Admin Action Date',date(p.admin_action_at))+'</div>'+(mode==='details'?'<div class="hwcum-section-title">POSITION ADMIN HISTORY</div>'+records(audit,'action'):'')+'<button class="hwcum-btn secondary" data-um-return-positions="'+esc(selectedUser)+'">Back to Positions</button></div>';}catch(e){box.innerHTML='<div class="hwcum-empty">Could not load position details: '+esc(e.message)+'</div><button class="hwcum-btn secondary" data-um-return-positions="'+esc(selectedUser)+'">Back</button>';}}
async function userPositionAction(id,action){
 var noteValue='';
 if(action==='block'){noteValue=prompt('Enter the reason for blocking this position:')||'';if(!noteValue.trim())return notice('A reason is required.');}
 if(!confirm(action==='block'?'Block only this staking position? The original principal and existing profit/loss records will remain recorded.':'Unblock only this staking position and restore its previous status?'))return;
 try{await rpc('hwc_um_user_position_action',{p_position_id:id,p_action:action,p_note:noteValue||null});notice('Position '+(action==='block'?'blocked':'unblocked')+' successfully.');await loadUserPositions(selectedUser);}
 catch(e){notice(e.message||'Position action failed.');}
}
async function loadDeletionList(status){
 if(status==='requested'){
  shell('<div class="hwcum-card"><div class="hwcum-section-title">REQUEST DELETE</div><div class="hwcum-muted">Accounts with a verified permanent-deletion request. The 24-hour waiting period is shown for each request.</div><label>Search Type</label><select id="hwcum-deletion-type"><option value="name">Name</option><option value="email">Email Address</option><option value="referral">Referral Code</option><option value="card">Card Number</option></select><label>Search Information</label><input id="hwcum-deletion-term" type="search" placeholder="Search name, email, referral code or card number"><button class="hwcum-btn" data-um-deletion-search>Search</button><div id="hwcum-deletion-results"><div class="hwcum-empty">Loading deletion requests…</div></div></div>');
 }else{
  shell('<div class="hwcum-card"><div class="hwcum-section-title">DELETE ACCOUNT</div><div class="hwcum-muted">Permanent deletion receipts. Only the deletion reference ID and deletion date are retained.</div><div id="hwcum-deletion-results"><div class="hwcum-empty">Loading completed deletions…</div></div></div>');
 }
 await runDeletionSearch();
}
async function runDeletionSearch(){
 var box=$('hwcum-deletion-results');if(!box)return;
 var status=tab==='request_delete'?'requested':'deleted';
 var type=$('hwcum-deletion-type')?$('hwcum-deletion-type').value:'name';
 var term=$('hwcum-deletion-term')?$('hwcum-deletion-term').value.trim():'';
 box.innerHTML='<div class="hwcum-empty">Loading secure deletion records…</div>';
 try{
  var data=await rpc('hwc_admin_account_deletion_list',{p_status:status,p_search_type:type,p_search_value:term});
  var rows=data&&Array.isArray(data.records)?data.records:[];
  if(status==='requested'){
   box.innerHTML=rows.length?rows.map(function(x){
    var remaining=Math.max(0,new Date(x.execute_after).getTime()-Date.now());
    var hours=Math.floor(remaining/3600000),minutes=Math.floor((remaining%3600000)/60000);
    return '<article class="hwcum-user-card"><div class="hwcum-user-head"><div><b>'+esc(x.full_name||'Member')+'</b><div class="hwcum-muted">'+esc(x.email||'—')+'</div></div><span class="hwcum-pill">'+esc(x.status||'requested')+'</span></div><div class="hwcum-grid" style="margin-top:10px"><div class="hwcum-field"><small>Request Reference</small><b>'+esc(x.request_reference)+'</b></div><div class="hwcum-field"><small>Card Number</small><b>'+esc(x.card_number||'—')+'</b></div><div class="hwcum-field"><small>Referral Code</small><b>'+esc(x.referral_code||'—')+'</b></div><div class="hwcum-field"><small>Requested At</small><b>'+esc(date(x.requested_at))+'</b></div><div class="hwcum-field"><small>Scheduled Deletion</small><b>'+esc(date(x.execute_after))+'</b></div><div class="hwcum-field"><small>Time Until Due</small><b>'+esc(remaining?'About '+hours+'h '+minutes+'m':'Ready for processing')+'</b></div></div><div class="hwcum-muted" style="margin-top:8px">The account is not deleted before the full 24-hour waiting period. No recovery action is available.</div>'+(x.last_error?'<div class="hwcum-muted" style="margin-top:8px;color:#ffb3a9">Processing note: '+esc(x.last_error)+'</div>':'')+'</article>';
   }).join(''):'<div class="hwcum-empty">No deletion requests found.</div>';
  }else{
   box.innerHTML=rows.length?'<div class="hwcum-table-wrap"><table class="hwcum-table"><thead><tr><th>Deletion Reference ID</th><th>Deletion Date</th></tr></thead><tbody>'+rows.map(function(x){return '<tr><td>'+esc(x.request_reference)+'</td><td>'+esc(date(x.deleted_at))+'</td></tr>';}).join('')+'</tbody></table></div>':'<div class="hwcum-empty">No completed deletions yet.</div>';
  }
 }catch(e){box.innerHTML='<div class="hwcum-empty">Could not load deletion records: '+esc(e.message||e)+'</div>';}
}
function statCard(label,value,icon){return '<div class="hwcum-stat"><small>'+icon+' '+label+'</small><b>'+fmt(value)+'</b></div>';}
function chartRows(rows){
 rows=rows||[];if(!rows.length)return '<div class="hwcum-empty">No registration data is available.</div>';
 var max=Math.max.apply(null,rows.map(function(x){return Number(x.count||0);}).concat([1]));
 return '<div class="hwcum-chart">'+rows.map(function(x){var n=Number(x.count||0),h=Math.max(2,Math.round(n/max*100));return '<div class="hwcum-bar-col" title="'+esc(x.period)+': '+fmt(n)+'"><span class="hwcum-chart-count">'+(n?fmt(n):'')+'</span><div class="hwcum-bar" style="height:'+h+'%"></div><span class="hwcum-bar-label">'+esc(x.period)+'</span></div>';}).join('')+'</div>';
}
function renderStats(){
 var s=statsData||{},tot=s.period_totals||{},series=(s.registrations||{})[statsPeriod]||[];
 var periodNames={daily:'Daily · Last 30 Days',weekly:'Weekly · Last 12 Weeks',monthly:'Monthly · Last 12 Months',yearly:'Yearly · Last 5 Years'};
 var box=$('hwcum-stats-content');if(!box)return;
 box.innerHTML='<div class="hwcum-stats">'+statCard('Total Users',s.all_users,'👥')+statCard('Active Users',s.active_users,'✓')+statCard('Blocked Users',s.blocked_users,'⊘')+statCard('Inactive Users',s.inactive_users,'◷')+'</div>'+
  '<div class="hwcum-card"><div class="hwcum-section-title">KYC STATISTICS</div><div class="hwcum-stats">'+statCard('KYC Verified',s.kyc_verified,'✓')+statCard('KYC Pending',s.kyc_pending,'◷')+statCard('KYC Rejected',s.kyc_rejected,'×')+statCard('Not Verified',s.kyc_not_verified,'—')+'</div></div>'+
  '<div class="hwcum-card"><div class="hwcum-section-title">USER REGISTRATION STATISTICS</div><div class="hwcum-periods">'+[['daily','Daily'],['weekly','Weekly'],['monthly','Monthly'],['yearly','Yearly']].map(function(x){return '<button type="button" data-um-period="'+x[0]+'" class="'+(statsPeriod===x[0]?'active':'')+'">'+x[1]+'</button>';}).join('')+'</div><p class="hwcum-muted">'+periodNames[statsPeriod]+'</p>'+chartRows(series)+'</div>'+
  '<div class="hwcum-card"><div class="hwcum-section-title">NEW ACCOUNT REGISTRATION SUMMARY</div><table class="hwcum-stat-table"><tr><td>Today</td><td>'+fmt(tot.today)+'</td></tr><tr><td>This Week</td><td>'+fmt(tot.week)+'</td></tr><tr><td>This Month</td><td>'+fmt(tot.month)+'</td></tr><tr><td>This Year</td><td>'+fmt(tot.year)+'</td></tr><tr><td>All Accounts</td><td>'+fmt(s.all_users)+'</td></tr></table><button class="hwcum-btn secondary" data-um-refresh>↻ Refresh Statistics</button></div>';
}
async function loadStats(){
 shell('<div id="hwcum-stats-content"><div class="hwcum-empty">Loading live statistics from the database…</div></div>');
 try{statsData=await rpc('hwc_um_stats',{});renderStats();}
 catch(e){$('hwcum-stats-content').innerHTML='<div class="hwcum-empty">Could not load statistics: '+esc(e.message)+'</div><button class="hwcum-btn" data-um-refresh>Retry</button>';}
}
document.addEventListener('click',function(e){
 var b=e.target.closest('[data-admin-open="users"]');if(b){window.openHwcUserManagementUpgrade();return;}
 b=e.target.closest('[data-hwc-page="home"]');if(b){goHome();return;}
 b=e.target.closest('[data-um-home]');if(b){tab='home';page=0;searchTerm='';load();return;}
 b=e.target.closest('[data-um-tab]');if(b){tab=b.dataset.umTab;page=0;searchTerm='';searchType=tab==='control'?'user_id':'name';if(tab==='blocked')searchType='blocked';statsData=null;load();return;}
 b=e.target.closest('[data-um-search]');if(b){page=0;runSearch(tab==='blocked');return;}
 b=e.target.closest('[data-um-deletion-search]');if(b){runDeletionSearch();return;}
 b=e.target.closest('[data-um-page]');if(b){page=Math.max(0,page+Number(b.dataset.umPage));runSearch(tab==='blocked');return;}
 b=e.target.closest('[data-um-profile]');if(b){profile(b.dataset.umProfile);return;}
 b=e.target.closest('[data-um-back]');if(b){runSearch(tab==='blocked');return;}
 b=e.target.closest('[data-um-block]');if(b){statusAction(b.dataset.umBlock,'block');return;}
 b=e.target.closest('[data-um-unblock]');if(b){statusAction(b.dataset.umUnblock,'unblock');return;}
 b=e.target.closest('[data-um-restrict]');if(b){statusAction(b.dataset.umRestrict,'restrict');return;}
 b=e.target.closest('[data-um-unrestrict]');if(b){statusAction(b.dataset.umUnrestrict,'unrestrict');return;}
 b=e.target.closest('[data-um-user-positions]');if(b){loadUserPositions(b.dataset.umUserPositions);return;}
 b=e.target.closest('[data-um-return-profile]');if(b){profile(b.dataset.umReturnProfile);return;}
 b=e.target.closest('[data-um-user-position-action]');if(b){var parts=b.dataset.umUserPositionAction.split('|');userPositionAction(parts[1],parts[0]);return;}
 b=e.target.closest('[data-um-position-view]');if(b){loadPositionPanel(b.dataset.umPositionView,'view');return;}
 b=e.target.closest('[data-um-position-details]');if(b){loadPositionPanel(b.dataset.umPositionDetails,'details');return;}
 b=e.target.closest('[data-um-position-history]');if(b){loadPositionPanel(b.dataset.umPositionHistory,'history');return;}
 b=e.target.closest('[data-um-return-positions]');if(b){loadUserPositions(b.dataset.umReturnPositions);return;}
 b=e.target.closest('[data-um-period]');if(b){statsPeriod=b.dataset.umPeriod;renderStats();return;}
 b=e.target.closest('[data-um-refresh]');if(b){loadStats();return;}
});
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target&&e.target.id==='hwcum-term'){var b=$('[data-um-search]');if(b)b.click();}if(e.key==='Enter'&&e.target&&e.target.id==='hwcum-deletion-term'){var b=$('[data-um-deletion-search]');if(b)b.click();}});
window.openHwcUserManagementUpgrade=function(){tab='home';page=0;searchTerm='';searchType='name';statsData=null;load();};
})();
