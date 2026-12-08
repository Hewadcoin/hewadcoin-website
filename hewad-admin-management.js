/* HEWAD COIN — Owner-controlled Admin Management UI. Isolated module; existing business modules are untouched. */
(function(){
'use strict';
var db=window.hwcSupabase || (typeof hwcSupabase !== 'undefined' ? hwcSupabase : null), doc=document, ownerId='2d92f1b7-5134-4026-837f-fb3056923a04';
if(!db){console.error('Admin Management: Supabase client unavailable.');return;}
/* Keep every existing permission key intact. Grouping is presentation-only. */
var perms=[
 ['dashboard','Dashboard','General','Access the admin dashboard and overview.'],
 ['all_users','All Users','Users','Search and view the member directory.'],
 ['user_management','User Management','Users','View member profiles and manage permitted account controls.'],
 ['kyc_management','KYC Management','Users','Review identity-verification submissions and status.'],
 ['balance_management','Balance Management','Finance','View and manage member balances through approved controls.'],
 ['deposit_management','Deposit Management','Finance','Review and manage deposit requests and reports.'],
 ['withdraw_management','Withdraw Management','Finance','Review and manage withdrawal requests and reports.'],
 ['send_hdc','Send HDC','Finance','Access authorized HDC transfer operations.'],
 ['transaction_history','Transaction History','Finance','View permitted transaction and financial history.'],
 ['staking_management','Staking Management','Platform','Access staking administration and reports.'],
 ['position_management','Position Management','Platform','Manage staking positions using existing position controls.'],
 ['mining_management','Mining Management','Platform','Access mining administration and reports.'],
 ['gift_management','Gift Management','Platform','Manage gift codes and reward settings.'],
 ['referral_management','Referral Management','Platform','Access referral members, levels and commission reports.'],
 ['admin_list','Admin List','Administration','View the administrator directory.'],
 ['settings','Settings','Administration','Access currently delegated administrative settings.']
];
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var note=function(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);};
var owner=false,canList=false,ready=false,currentRows=[],myPermissions=[],homeObserver=null;
var css=doc.createElement('style');css.id='hwc-admin-management-style';
css.textContent=`
#hwcAdminManagement{padding:4px 0 22px;color:#f5f2e8;font-family:inherit}
#hwcAdminManagement .hm-hero{padding:17px;border:1px solid #665126;border-radius:16px;background:radial-gradient(circle at 90% 0%,#55421d 0,transparent 48%),linear-gradient(135deg,#20232a,#111319);margin:10px 0}
#hwcAdminManagement .hm-kicker{font-size:9px;letter-spacing:2px;color:#e8c66e;font-weight:800}
#hwcAdminManagement h2{color:#f0cf78;font-size:19px;margin:8px 0 13px}
#hwcAdminManagement h3{color:#f0cf78;font-size:14px;margin:4px 0 10px}
#hwcAdminManagement .hm-muted{color:#aeb0b8;font-size:11px;line-height:1.5}
#hwcAdminManagement .hm-card{padding:13px;margin:10px 0;border:1px solid #3b3932;border-radius:14px;background:#15171c}
#hwcAdminManagement input,#hwcAdminManagement select{box-sizing:border-box;width:100%;padding:11px;border:1px solid #484b53;border-radius:9px;background:#0c0e12;color:#fff;margin:5px 0 10px}
#hwcAdminManagement button{cursor:pointer}
#hwcAdminManagement .hm-btn{border:0;border-radius:9px;padding:10px 13px;background:#d8ad3e;color:#241900;font-weight:800}
#hwcAdminManagement .hm-btn.alt{background:#343840;color:#fff}
#hwcAdminManagement .hm-btn.danger{background:#702d2d;color:#fff}
#hwcAdminManagement .hm-back{border:0;background:transparent;color:#edc75d;padding:8px 0;font-weight:800}
#hwcAdminManagement .hm-grid{display:grid;grid-template-columns:1fr;gap:9px}
#hwcAdminManagement .hm-option{display:flex;align-items:center;gap:12px;width:100%;padding:14px;border:1px solid #51452d;border-radius:13px;background:linear-gradient(135deg,#1b1d23,#121419);color:#f7f3e8;text-align:left}
#hwcAdminManagement .hm-option .hm-ico{width:40px;height:40px;flex:0 0 40px;display:grid;place-items:center;border-radius:11px;background:#352a18;color:#f1ce70;font-size:19px}
#hwcAdminManagement .hm-option b{display:block;font-size:13px}
#hwcAdminManagement .hm-option small{display:block;color:#aeb0b8;font-size:10px;margin-top:4px}
#hwcAdminManagement .hm-record{padding:12px 0;border-bottom:1px solid #303239}
#hwcAdminManagement .hm-record:last-child{border-bottom:0}
#hwcAdminManagement .hm-row{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
#hwcAdminManagement .hm-row strong{font-size:12px;overflow-wrap:anywhere}
#hwcAdminManagement .hm-tag{font-size:9px;padding:4px 8px;border-radius:20px;background:#39301d;color:#f0d07a}
#hwcAdminManagement .hm-fields{display:grid;grid-template-columns:1fr;gap:6px;margin:10px 0}
#hwcAdminManagement .hm-field{display:flex;justify-content:space-between;gap:10px;padding:8px;background:#101217;border:1px solid #2b2e35;border-radius:8px;font-size:10px}
#hwcAdminManagement .hm-field span{color:#aeb0b8}
#hwcAdminManagement .hm-field b{text-align:right;overflow-wrap:anywhere}
#hwcAdminManagement .hm-perms{display:grid;grid-template-columns:1fr;gap:11px;margin:12px 0}
#hwcAdminManagement .hm-perm-group{padding:10px;border:1px solid #3d3b34;border-radius:11px;background:#111319}
#hwcAdminManagement .hm-perm-group h4{margin:0 0 8px;color:#e8c66e;font-size:11px;letter-spacing:.5px}
#hwcAdminManagement .hm-perm-group-grid{display:grid;grid-template-columns:1fr;gap:7px}
#hwcAdminManagement .hm-perm{display:flex;align-items:flex-start;gap:8px;padding:9px;border:1px solid #383a40;border-radius:8px;background:#17191f;font-size:10px;line-height:1.35}
#hwcAdminManagement .hm-perm input{width:auto;margin:2px 0 0;accent-color:#d8ad3e;flex:0 0 auto}
#hwcAdminManagement .hm-perm-copy{display:block;min-width:0}
#hwcAdminManagement .hm-perm-copy b{display:block;color:#f3f0e8;font-size:10px}
#hwcAdminManagement .hm-perm-copy small{display:block;color:#aeb0b8;font-size:9px;line-height:1.4;margin-top:3px}
#hwcAdminManagement .hm-empty{padding:18px;text-align:center;color:#aaa;font-size:11px}
#hwcAdminManagement .hm-activity-card{padding:13px;margin:10px 0;border:1px solid #51452d;border-radius:13px;background:linear-gradient(145deg,#1b1d23,#111319)}
#hwcAdminManagement .hm-activity-meta{display:flex;flex-direction:column;gap:2px;margin:8px 0 3px;font-size:11px}
#hwcAdminManagement .hm-activity-meta span,#hwcAdminManagement .hm-activity-target{color:#aeb0b8;font-size:10px;overflow-wrap:anywhere}
#hwcAdminManagement .hm-activity-target{margin:7px 0}
#hwcAdminManagement .hm-activity-route{padding:8px;background:#101217;border-radius:8px;color:#d8bd79;font-size:10px;line-height:1.6;overflow-wrap:anywhere}
#hwcAdminManagement .hm-activity-card-amount{font-size:17px;font-weight:900;color:#62d69a;margin:9px 0}
#hwcAdminManagement .hm-activity-status{font-size:9px;padding:4px 8px;border-radius:20px;background:#1d4733;color:#83e5b2}
#hwcAdminManagement .hm-activity-status.pending{background:#55431e;color:#f1d17b}
#hwcAdminManagement .hm-activity-status.danger{background:#512626;color:#ff9a9a}
#hwcAdminManagement .hm-activity-actions{margin-top:10px}
#hwcAdminManagement .hm-activity-select{display:inline-flex;align-items:center;gap:6px;color:#e8c66e;font-size:10px}
#hwcAdminManagement .hm-activity-select input{width:auto;margin:0;accent-color:#d8ad3e}
#hwcAdminManagement .hm-activity-owner-tools .hm-row+.hm-row{margin-top:10px}
#hwcAdminManagement .hm-activity-details{margin-top:12px;padding-top:12px;border-top:1px solid #51452d}
#hwcAdminManagement .hm-activity-detail-section{margin:10px 0}
#hwcAdminManagement .hm-activity-detail-section h4{margin:0 0 8px;color:#e8c66e;font-size:10px;letter-spacing:.7px}
#hwcAdminManagement .hm-activity-path{padding:10px;border:1px solid #383a40;border-radius:9px;background:#101217;text-align:center}
#hwcAdminManagement .hm-activity-path-item{font-size:11px;font-weight:800;color:#f4e7bd}
#hwcAdminManagement .hm-activity-path-arrow{font-size:11px;color:#d8ad3e;padding:3px}
#hwcAdminManagement .hm-activity-amount{font-size:19px;font-weight:900;color:#62d69a;margin:8px 0}
#hwcAdminManagement .hm-activity-result{padding:11px;border:1px solid #2b6848;border-radius:9px;background:#10271c;color:#83e5b2;font-size:11px;margin:12px 0}
#hwcAdminManagement .hm-activity-close{width:100%;margin-top:6px}
#hwcAdminManagement button:disabled{opacity:.45;cursor:not-allowed}

@media(min-width:620px){#hwcAdminManagement .hm-grid{grid-template-columns:1fr 1fr}#hwcAdminManagement .hm-fields{grid-template-columns:1fr 1fr}#hwcAdminManagement .hm-perms{grid-template-columns:repeat(3,1fr)}}
`;
doc.head.appendChild(css);
function show(id){['adminHome','adminUsers','adminKyc','adminKycList','adminNotifications','hwcAdminRates','hwcAdminRequests','hwcAdminBalance','hwcAdminGift','hwcAdminManagement'].forEach(function(k){var e=doc.getElementById(k);if(e){e.hidden=k!==id;e.style.display=k===id?'block':'none';}});}
function host(){var h=doc.getElementById('hwcAdminManagement');if(!h){h=doc.createElement('section');h.id='hwcAdminManagement';h.className='admin-view';var p=doc.getElementById('adminPanel');if(p)p.appendChild(h);}return h;}
function back(){return '<button class="hm-back" data-hm="home">‹ Control Panel</button>';}
function shell(title,sub,body){var h=host();h.innerHTML=back()+'<div class="hm-hero"><div class="hm-kicker">HEWAD COIN · ADMIN MANAGEMENT</div><h2>'+esc(title)+'</h2><div class="hm-muted">'+esc(sub||'')+'</div></div>'+body;show('hwcAdminManagement');return h;}
function profile(u){var items=[['First Name',u.first_name],['Last Name',u.last_name],['Email',u.email],['Referral Code',u.referral_code],['Card Number',u.card_number],['Identity Verification',u.identity_verification],['Account Verification',u.account_verification?'Verified':'Not verified'],['KYC Status',u.kyc_status],['Active Positions',u.active_positions],['Total Staked HDC',Number(u.total_staked_hdc||0).toLocaleString()+' HDC'],['Referral Earnings',Number(u.referral_earnings||0).toLocaleString()+' HDC'],['Account Status',u.account_status]];
return '<div class="hm-fields">'+items.map(function(x){return '<div class="hm-field"><span>'+esc(x[0])+'</span><b>'+esc(x[1]==null||x[1]===''?'—':x[1])+'</b></div>';}).join('')+'</div>';}
function permissionChecks(selected){
 selected=selected||[];
 var groups=['General','Users','Finance','Platform','Administration'];
 var html=groups.map(function(group){
  var entries=perms.filter(function(p){return p[2]===group;});
  if(!entries.length)return '';
  return '<section class="hm-perm-group"><h4>'+esc(group)+'</h4><div class="hm-perm-group-grid">'+entries.map(function(p){
   return '<label class="hm-perm"><input type="checkbox" value="'+p[0]+'" '+(selected.indexOf(p[0])>=0?'checked':'')+'><span class="hm-perm-copy"><b>'+esc(p[1])+'</b><small>'+esc(p[3])+'</small></span></label>';
  }).join('')+'</div></section>';
 }).join('');
 return '<div class="hm-perms">'+html+'</div><p class="hm-muted">All 16 existing permission keys are preserved. This grouped layout does not remove or silently grant any permission. Admin Control, administrator creation and deletion remain reserved for the Super Admin.</p>';
}
function selectedPermissions(root){return Array.from(root.querySelectorAll('.hm-perms input:checked')).map(function(x){return x.value;});}
async function rpc(name,args){var r=await db.rpc(name,args||{});if(r.error)throw r.error;return r.data;}
async function init(userOverride){
 try{
  var user;
  if(arguments.length){user=userOverride||null;}
  else{var u=await db.auth.getUser();user=u.data&&u.data.user||null;}
  if(!user){owner=false;canList=false;ready=false;myPermissions=[];window.HEWAD_USER_ROLE='member';window.HEWAD_IS_SUPER_ADMIN=false;doc.querySelectorAll('.admin-nav-btn').forEach(function(b){b.hidden=true;});window.dispatchEvent(new CustomEvent('hewad-admin-state-changed'));var old=doc.getElementById('hwcAdminManagementEntry');if(old)old.remove();return;}
  owner=user.id===ownerId && String(user.email||'').toLowerCase()==='hewadcoin@gmail.com';
  window.HEWAD_IS_SUPER_ADMIN=owner;
  myPermissions=owner?perms.map(function(p){return p[0];}):(await rpc('admin_mgmt_my_permissions'))||[];
  var isActiveAdmin=owner||!!(await rpc('admin_activity_is_admin'));
  canList=isActiveAdmin;
  ready=true;
  window.HEWAD_USER_ROLE=isActiveAdmin?'admin':'member';
  doc.querySelectorAll('.admin-nav-btn').forEach(function(b){b.hidden=window.HEWAD_USER_ROLE!=='admin';});
  if(window.HEWAD_USER_ROLE==='admin')window.dispatchEvent(new CustomEvent('hewad-admin-authorized'));
  window.dispatchEvent(new CustomEvent('hewad-admin-state-changed'));
  installHomeButton();
 }catch(e){ready=false;window.HEWAD_IS_SUPER_ADMIN=false;window.dispatchEvent(new CustomEvent('hewad-admin-state-changed'));console.warn('Admin Management access check:',e.message||e);}
}
function installHomeButton(){
 var home=doc.getElementById('adminHome');if(!home)return;
 function inject(){
  if(!ready)return;
  /* The production Control Panel renders .hwc-admin-grid (not the preview-only .admin-menu). Support both layouts so the entry is actually visible on the live site. */
  var grid=home.querySelector('.hwc-admin-grid')||home.querySelector('.admin-menu');if(!grid)return;
  var cards=grid.querySelectorAll('[data-admin-open]');
  cards.forEach(function(item){
   var key=item.getAttribute('data-admin-open');
   var needed=key==='users'?['all_users','user_management']:key==='kyc'?['kyc_management']:key==='referral'?['referral_management']:['dashboard'];
   item.style.display=(owner||needed.some(function(p){return myPermissions.indexOf(p)>=0;}))?'':'none';
  });
  var existing=doc.getElementById('hwcAdminManagementEntry');
  if(!canList){if(existing)existing.remove();return;}
  if(existing)return;
  var b=doc.createElement('button');b.id='hwcAdminManagementEntry';b.type='button';b.className='admin-menu-card';
  b.className=grid.classList.contains('hwc-admin-grid')?'hwc-admin-option':'admin-menu-card';
  b.innerHTML=grid.classList.contains('hwc-admin-grid')?'<span class="ico">♛</span><span><strong>Admin Management</strong><small>Administrator accounts, permissions and audit history</small></span><span class="arrow">›</span>':'<span class="admin-menu-icon">♛</span><span class="admin-menu-copy"><strong>Admin Management</strong><small>Administrator accounts, permissions and audit history</small></span><span class="admin-chevron">›</span>';
  b.addEventListener('click',openHome);grid.appendChild(b);
 }
 inject();if(!homeObserver){homeObserver=new MutationObserver(inject);homeObserver.observe(home,{childList:true,subtree:true});}
}
function openList(){listPage(false);}
function activityOption(){return '<button class="hm-option" data-hm="activity"><span class="hm-ico">♧</span><span><b>ADMIN CONTROL NOTIFICATIONS</b><small>View the recorded activities of all administrators</small></span></button>';}
function openHome(){
 if(!owner){
  var memberOptions=(myPermissions.indexOf('admin_list')>=0?'<button class="hm-option" data-hm="list"><span class="hm-ico">♙</span><span><b>Admin List</b><small>All active and suspended administrators</small></span></button>':'')+activityOption();
  shell('ADMIN MANAGEMENT','Administrator activity monitoring.', '<div class="hm-grid">'+memberOptions+'</div>');
  return;
 }
 shell('ADMIN MANAGEMENT','Only the verified Super Admin can create, delete or control staff administrators.','<div class="hm-grid"><button class="hm-option" data-hm="active"><span class="hm-ico">＋</span><span><b>Active Admin</b><small>Search users, review full profile and add administrators</small></span></button><button class="hm-option" data-hm="deleted"><span class="hm-ico">▣</span><span><b>Delete Admin</b><small>Deleted administrator history and Restore</small></span></button><button class="hm-option" data-hm="list"><span class="hm-ico">♙</span><span><b>Admin List</b><small>All active and suspended administrators</small></span></button><button class="hm-option" data-hm="control"><span class="hm-ico">⚙</span><span><b>Admin Control</b><small>Permissions, suspend and activate</small></span></button>'+activityOption()+'</div>');
}
async function activePage(){
 shell('Active Admin','Find a registered user using one of four search methods.','<div class="hm-card"><label>Search User</label><select id="hmSearchType"><option value="name">Full Name</option><option value="email">Email Address</option><option value="referral">Referral Code</option><option value="card">Card Number</option></select><input id="hmSearchValue" placeholder="Search Here..."><button class="hm-btn" id="hmSearchBtn">Search User</button></div><div id="hmSearchResults" class="hm-card"><div class="hm-empty">Enter a search value to find a user.</div></div>');
 doc.getElementById('hmSearchBtn').onclick=searchUsers;doc.getElementById('hmSearchValue').addEventListener('keydown',function(e){if(e.key==='Enter')searchUsers();});
}
async function searchUsers(){
 var box=doc.getElementById('hmSearchResults'),term=doc.getElementById('hmSearchValue').value.trim(),type=doc.getElementById('hmSearchType').value;
 if(!term){box.innerHTML='<div class="hm-empty">Enter a search value.</div>';return;}
 box.textContent='Searching securely…';
 try{var rows=await rpc('admin_mgmt_search_users',{p_search_type:type,p_search_value:term});box.innerHTML=rows.length?rows.map(function(u){return '<div class="hm-record"><div class="hm-row"><strong>'+esc((u.first_name||'')+' '+(u.last_name||''))+'</strong><span class="hm-tag">'+esc(u.account_status)+'</span></div><div class="hm-muted">'+esc(u.email)+'</div>'+profile(u)+(u.is_already_admin?'<p class="hm-muted">This account is already enrolled as an administrator.</p>':'<button class="hm-btn" data-hm-add="'+esc(u.user_id)+'">Add Admin</button>')+'</div>';}).join(''):'<div class="hm-empty">No matching user found.</div>';
 box.querySelectorAll('[data-hm-add]').forEach(function(b){b.onclick=function(){var u=rows.find(function(x){return x.user_id===b.getAttribute('data-hm-add');});confirmAdd(u);};});
 }catch(e){box.innerHTML='<div class="hm-empty">Search failed: '+esc(e.message)+'</div>';}
}
function confirmAdd(u){
 if(!u)return;
 if(!confirm('Are you sure you want to appoint '+u.email+' as a HEWAD COIN administrator?'))return;
 shell('Assign Permissions','Select only the permissions this administrator needs. Owner-only powers are never assignable.','<div class="hm-card"><b>'+esc((u.first_name||'')+' '+(u.last_name||''))+'</b><div class="hm-muted">'+esc(u.email)+'</div>'+permissionChecks([])+'<button class="hm-btn" id="hmSavePerms">Save Permissions & Add Admin</button> <button class="hm-btn alt" data-hm="active">Cancel</button></div>');
 doc.getElementById('hmSavePerms').onclick=async function(){var p=selectedPermissions(host());if(!confirm('Confirm adding this user with '+p.length+' selected permission(s)?'))return;try{await rpc('admin_mgmt_add_admin',{p_user_id:u.user_id,p_permissions:p});note('Administrator added and permissions saved.');openHome();}catch(e){note(e.message||'Could not add administrator.');}};
}
async function listPage(deleted,control){
 var rows;try{rows=await rpc('admin_mgmt_list_admins',{p_include_deleted:!!deleted});}catch(e){shell(deleted?'Delete Admin':'Admin List','', '<div class="hm-card hm-empty">'+esc(e.message)+'</div>');return;}
 currentRows=rows||[];
 shell(deleted?'Delete Admin — History':(control?'Admin Control':'Admin List'),(control?'Manage permissions, account status and administrator access. ':'')+'Total '+currentRows.length+' administrator(s). Search by name or email.','<div class="hm-card"><input id="hmFilter" placeholder="Search name or email"><div id="hmAdminRows"></div></div>');
 renderRows(currentRows,deleted,control);doc.getElementById('hmFilter').addEventListener('input',function(){var q=this.value.toLowerCase();renderRows(currentRows.filter(function(x){return (x.full_name+' '+x.email).toLowerCase().includes(q);}),deleted,control);});
}
function renderRows(rows,deleted,control){
 var el=doc.getElementById('hmAdminRows');if(!el)return;
 el.innerHTML=rows.length?rows.map(function(a){return '<div class="hm-record"><div class="hm-row"><strong>'+esc(a.full_name||'Admin')+'</strong><span class="hm-tag">'+esc(a.status)+'</span></div><div class="hm-muted">'+esc(a.email)+'<br>Admin ID: '+esc(a.user_id)+'<br>Created: '+new Date(a.created_at).toLocaleString()+(a.deleted_at?'<br>Deleted: '+new Date(a.deleted_at).toLocaleString()+'<br>Deleted by: '+esc(a.deleted_by_email||'—'):'')+'</div><div class="hm-muted">Permissions: '+esc((a.permissions||[]).join(', ')||'None')+'</div>'+(deleted?'<button class="hm-btn" data-hm-restore="'+esc(a.user_id)+'">Restore Admin</button>' :(!owner||!control?'':'<button class="hm-btn alt" data-hm-edit="'+esc(a.user_id)+'">Manage</button>'))+'</div>';}).join(''):'<div class="hm-empty">No administrators found.</div>';
 el.querySelectorAll('[data-hm-restore]').forEach(function(b){b.onclick=async function(){if(!confirm('Restore this administrator? Permissions will be empty and must be assigned again.'))return;try{await rpc('admin_mgmt_restore_admin',{p_user_id:b.dataset.hmRestore});note('Administrator restored. Reassign permissions from Admin Control.');listPage(true);}catch(e){note(e.message);}};});
 el.querySelectorAll('[data-hm-edit]').forEach(function(b){b.onclick=function(){manageAdmin(rows.find(function(x){return x.user_id===b.dataset.hmEdit;}));};});
}
function manageAdmin(a){
 if(!a||!owner)return;
 shell('Admin Control','Update permissions or suspend/activate this administrator.','<div class="hm-card"><b>'+esc(a.full_name||'Admin')+'</b><div class="hm-muted">'+esc(a.email)+' · '+esc(a.status)+'</div>'+permissionChecks(a.permissions||[])+'<button class="hm-btn" id="hmUpdatePermissions">Save Permissions</button> <button class="hm-btn alt" id="hmToggleStatus">'+(a.status==='suspended'?'Activate Admin':'Suspend Admin')+'</button> <button class="hm-btn danger" id="hmDeleteAdmin">Delete Admin</button></div>');
 doc.getElementById('hmUpdatePermissions').onclick=async function(){var p=selectedPermissions(host());if(!confirm('Save the selected permissions for this administrator?'))return;try{await rpc('admin_mgmt_update_permissions',{p_user_id:a.user_id,p_permissions:p});note('Permissions updated and audited.');listPage(false);}catch(e){note(e.message);}};
 doc.getElementById('hmToggleStatus').onclick=async function(){var status=a.status==='suspended'?'active':'suspended';if(!confirm('Confirm '+status+' this administrator?'))return;try{await rpc('admin_mgmt_set_status',{p_user_id:a.user_id,p_status:status});note('Administrator status updated.');listPage(false);}catch(e){note(e.message);}};
 doc.getElementById('hmDeleteAdmin').onclick=async function(){if(!confirm('Delete this administrator? Their audit history will be retained.'))return;try{await rpc('admin_mgmt_delete_admin',{p_user_id:a.user_id});note('Administrator deleted.');listPage(false);}catch(e){note(e.message);}};
}

var activityRows=[],activitySelected={};
function activityMoney(amount,asset){
 if(amount===null||amount===undefined||amount==='')return '—';
 var n=Number(amount),sign=n>0?'+':n<0?'−':'';
 return sign+Math.abs(n).toLocaleString(undefined,{maximumFractionDigits:8})+' '+(asset||'');
}
function activityTargetLabel(row){return row.target_name||(row.section==='Staking Management'&&row.subsection==='Profit & Loss Management'?'All Members':'—');}
function activityValuePairs(value){
 if(!value||typeof value!=='object'||!Object.keys(value).length)return '<div class="hm-muted">No additional values recorded.</div>';
 return '<div class="hm-fields">'+Object.keys(value).map(function(k){
  var v=value[k];if(v===null||v===undefined||v==='')return '';
  return '<div class="hm-field"><span>'+esc(k.replace(/_/g,' '))+'</span><b>'+esc(typeof v==='object'?JSON.stringify(v):v)+'</b></div>';
 }).join('')+'</div>';
}
function activityDetails(row){
 var path=[row.section,row.subsection,row.operation].filter(Boolean).map(function(x){return '<div class="hm-activity-path-item">'+esc(x)+'</div>';}).join('<div class="hm-activity-path-arrow">↓</div>');
 var amount=row.amount===null||row.amount===undefined?'':'<div class="hm-activity-amount">'+esc(activityMoney(row.amount,row.asset))+'</div>';
 return '<div class="hm-activity-details" id="hmActivityDetails-'+esc(row.id)+'" hidden>'+
  '<section class="hm-activity-detail-section"><h4>ADMIN INFORMATION</h4><div class="hm-fields">'+
  [['Admin Name',row.actor_name],['Admin Email',row.actor_email],['Admin Role',row.actor_role],['Admin Country',row.actor_country]].map(function(x){return '<div class="hm-field"><span>'+esc(x[0])+'</span><b>'+esc(x[1]||'—')+'</b></div>';}).join('')+
  '</div></section>'+
  '<section class="hm-activity-detail-section"><h4>TARGET USER</h4><div class="hm-fields">'+
  [['User Name',activityTargetLabel(row)],['User Email',row.target_email]].map(function(x){return '<div class="hm-field"><span>'+esc(x[0])+'</span><b>'+esc(x[1]||'—')+'</b></div>';}).join('')+
  '</div></section>'+
  '<section class="hm-activity-detail-section"><h4>OPERATION PROCESS</h4><div class="hm-activity-path">'+(path||'<div class="hm-muted">Operation path unavailable.</div>')+'</div></section>'+
  '<section class="hm-activity-detail-section"><h4>TRANSACTION DETAILS</h4>'+amount+
  '<div class="hm-muted">Previous values</div>'+activityValuePairs(row.before_value)+
  '<div class="hm-muted">Updated values</div>'+activityValuePairs(row.after_value)+
  (row.details&&Object.keys(row.details).length?'<div class="hm-muted">Additional information</div>'+activityValuePairs(row.details):'')+
  '</section>'+
  '<section class="hm-activity-result"><b>'+esc(row.result||row.status||'Recorded')+'</b></section>'+
  '<button type="button" class="hm-btn alt hm-activity-close" data-hm-activity-close="'+esc(row.id)+'">CLOSE DETAILS</button>'+
 '</div>';
}
function renderActivityRows(){
 var box=doc.getElementById('hmActivityRows');if(!box)return;
 if(!activityRows.length){box.innerHTML='<div class="hm-empty">No administrator activities found.</div>';return;}
 box.innerHTML=activityRows.map(function(r){
  var status=String(r.status||'completed').toLowerCase(),tag=['completed','approved','active','restored','success'].indexOf(status)>=0?'success':(['pending','processing','in_progress'].indexOf(status)>=0?'pending':'danger');
  var when=r.created_at?new Date(r.created_at).toLocaleString():'—';
  var select=owner?'<label class="hm-activity-select"><input type="checkbox" data-hm-activity-select="'+esc(r.id)+'" '+(activitySelected[r.id]?'checked':'')+'><span>Select</span></label>':'';
  var amount=r.amount===null||r.amount===undefined?'':'<div class="hm-activity-card-amount">'+esc(activityMoney(r.amount,r.asset))+'</div>';
  return '<article class="hm-activity-card">'+
   '<div class="hm-row"><strong>'+esc(r.operation||'Administrative Activity')+'</strong><span class="hm-activity-status '+tag+'">'+esc(status.toUpperCase())+'</span></div>'+
   '<div class="hm-activity-meta"><b>'+esc(r.actor_name||'Administrator')+'</b><span>'+esc(r.actor_email||'')+'</span></div>'+
   '<div class="hm-muted">'+esc(when)+'</div>'+
   '<div class="hm-activity-target">Target User: <b>'+esc(r.target_name||r.target_email||activityTargetLabel(r))+'</b></div>'+
   '<div class="hm-activity-route">'+esc([r.section,r.subsection,r.operation].filter(Boolean).join('  →  '))+'</div>'+
   amount+
   '<div class="hm-row hm-activity-actions">'+select+'<button type="button" class="hm-btn alt" data-hm-activity-view="'+esc(r.id)+'">VIEW DETAILS</button></div>'+
   activityDetails(r)+
  '</article>';
 }).join('');
 box.querySelectorAll('[data-hm-activity-select]').forEach(function(c){c.addEventListener('change',function(){activitySelected[c.getAttribute('data-hm-activity-select')]=c.checked;updateActivitySelection();});});
 updateActivitySelection();
}
function updateActivitySelection(){
 var all=doc.getElementById('hmActivitySelectAll'),count=Object.keys(activitySelected).filter(function(k){return activitySelected[k];}).length;
 if(all){var visible=activityRows.map(function(r){return String(r.id);});all.checked=visible.length>0&&visible.every(function(id){return !!activitySelected[id];});all.indeterminate=count>0&&!all.checked;}
 var countEl=doc.getElementById('hmActivitySelectedCount');if(countEl)countEl.textContent=count+' selected';
 var del=doc.getElementById('hmActivityDeleteSelected');if(del)del.disabled=count===0;
}
async function loadActivityRows(){
 var search=doc.getElementById('hmActivitySearch'),op=doc.getElementById('hmActivityOperation'),status=doc.getElementById('hmActivityStatus');
 var box=doc.getElementById('hmActivityRows');if(box)box.innerHTML='<div class="hm-empty">Loading administrator activities…</div>';
 try{
  var rows=await rpc('admin_activity_list',{
   p_search:search&&search.value.trim()?search.value.trim():null,
   p_admin_user_id:null,
   p_operation:op&&op.value?op.value:null,
   p_status:status&&status.value?status.value:null,
   p_limit:200,p_offset:0
  });
  activityRows=rows||[];activitySelected={};renderActivityRows();
 }catch(e){if(box)box.innerHTML='<div class="hm-empty">Could not load activities: '+esc(e.message||e)+'</div>';}
}
async function archiveSelectedActivities(all){
 if(!owner)return;
 var ids=Object.keys(activitySelected).filter(function(k){return activitySelected[k];}).map(Number);
 if(!all&&!ids.length){note('Select at least one activity first.');return;}
 var message=all?'Archive all activity notifications? The original audit records and financial transactions will remain protected.':'Archive the selected activity notifications? Original audit records will remain protected.';
 if(!confirm(message))return;
 try{
  var count=await rpc('admin_activity_archive',{p_ids:all?null:ids,p_all:!!all});
  note(String(count||0)+' activity notification(s) removed from the visible list. Original audit records were retained.');
  await loadActivityRows();
 }catch(e){note(e.message||'Could not archive activity notifications.');}
}
function activityPage(){
 var ownerControls=owner?'<div class="hm-card hm-activity-owner-tools"><div class="hm-row"><label class="hm-activity-select"><input type="checkbox" id="hmActivitySelectAll"><span>Select All</span></label><span id="hmActivitySelectedCount" class="hm-muted">0 selected</span></div><div class="hm-row"><button type="button" class="hm-btn danger" id="hmActivityDeleteSelected" disabled>DELETE SELECTED</button><button type="button" class="hm-btn danger" id="hmActivityDeleteAll">DELETE ALL NOTIFICATIONS</button></div></div>':'';
 shell('ADMIN CONTROL NOTIFICATIONS','All administrator actions are recorded here automatically. Every active admin can view the activity history.',ownerControls+
  '<div class="hm-card hm-activity-filters"><label>Search administrator, user or operation</label><input id="hmActivitySearch" placeholder="Search name, email or activity...">'+
  '<div class="hm-fields"><div><label>Operation</label><select id="hmActivityOperation"><option value="">All Operations</option><option value="Balance">Balance</option><option value="Profit">Profit</option><option value="Loss">Loss</option><option value="Deposit">Deposit</option><option value="Withdrawal">Withdrawal</option><option value="KYC">KYC</option><option value="Support">Support</option><option value="Rate">Rate Control</option><option value="Admin">Admin Management</option></select></div>'+
  '<div><label>Status</label><select id="hmActivityStatus"><option value="">All Statuses</option><option value="completed">Completed</option><option value="pending">Pending</option><option value="rejected">Rejected</option><option value="failed">Failed</option></select></div></div>'+
  '<button type="button" class="hm-btn" id="hmActivityApply">APPLY FILTERS</button> <button type="button" class="hm-btn alt" id="hmActivityRefresh">REFRESH</button></div>'+
  '<div class="hm-card"><div class="hm-row"><b>ALL ADMIN ACTIVITIES</b><span class="hm-tag" id="hmActivityCount">Latest 200</span></div><div id="hmActivityRows"><div class="hm-empty">Loading…</div></div></div>');
 var apply=doc.getElementById('hmActivityApply'),refresh=doc.getElementById('hmActivityRefresh');
 apply.onclick=loadActivityRows;refresh.onclick=loadActivityRows;
 doc.getElementById('hmActivitySearch').addEventListener('keydown',function(e){if(e.key==='Enter')loadActivityRows();});
 if(owner){
  doc.getElementById('hmActivitySelectAll').addEventListener('change',function(){var checked=this.checked;activityRows.forEach(function(r){activitySelected[String(r.id)]=checked;});renderActivityRows();});
  doc.getElementById('hmActivityDeleteSelected').onclick=function(){archiveSelectedActivities(false);};
  doc.getElementById('hmActivityDeleteAll').onclick=function(){archiveSelectedActivities(true);};
 }
 loadActivityRows();
}

async function auditPage(){
 try{var rows=await rpc('admin_mgmt_get_audit',{p_user_id:null});shell('Admin Audit Log','Recent administrator changes are retained, including deletion history.','<div class="hm-card">'+(rows.length?rows.map(function(x){return '<div class="hm-record"><b>'+esc(x.action)+'</b><div class="hm-muted">Actor: '+esc(x.actor_email)+' · Target: '+esc(x.target_email||'—')+'<br>'+new Date(x.created_at).toLocaleString()+'<br>'+esc(JSON.stringify(x.details))+'</div></div>';}).join(''):'<div class="hm-empty">No audit events yet.</div>')+'</div>');}catch(e){shell('Admin Audit Log','', '<div class="hm-card hm-empty">'+esc(e.message)+'</div>');}
}
doc.addEventListener('click',function(e){
 var view=e.target.closest('[data-hm-activity-view]');
 if(view){var id=view.getAttribute('data-hm-activity-view'),panel=doc.getElementById('hmActivityDetails-'+id);if(panel){panel.hidden=!panel.hidden;view.textContent=panel.hidden?'VIEW DETAILS':'HIDE DETAILS';}return;}
 var close=e.target.closest('[data-hm-activity-close]');
 if(close){var panelToClose=doc.getElementById('hmActivityDetails-'+close.getAttribute('data-hm-activity-close'));if(panelToClose){panelToClose.hidden=true;var viewBtn=doc.querySelector('[data-hm-activity-view="'+close.getAttribute('data-hm-activity-close')+'"]');if(viewBtn)viewBtn.textContent='VIEW DETAILS';}return;}
 var b=e.target.closest('[data-hm]');if(!b)return;var a=b.getAttribute('data-hm');
 if(a==='home')openHome();else if(a==='active')activePage();else if(a==='deleted')listPage(true);else if(a==='list')listPage(false);else if(a==='control')listPage(false,true);else if(a==='audit')auditPage();else if(a==='activity')activityPage();
});
if(db.auth&&db.auth.onAuthStateChange)db.auth.onAuthStateChange(function(_event,session){setTimeout(function(){init(session&&session.user||null);},0);});
init();
})();