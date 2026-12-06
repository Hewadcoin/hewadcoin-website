(function(){
var db=window.hwcSupabase||(typeof hwcSupabase!=='undefined'?hwcSupabase:null),$=function(id){return document.getElementById(id);};
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var fmt=function(v,d){return Number(v||0).toLocaleString(undefined,{maximumFractionDigits:d==null?8:d});};
var money=function(v){return fmt(v,8)+' HDC';};
var dt=function(v){return v?new Date(v).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}):'—';};
var say=function(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);};
var admin=function(){return window.HEWAD_USER_ROLE==='admin'||window.HEWAD_IS_SUPER_ADMIN===true;};
var panel=$('adminPanel'),root=null,page='home',bucket='requests',filter={type:'all',value:''},selectedId=null,detailData=null,busy=false,detailReturn={type:'bucket'},memberSearchResults=[],memberSearchType='card',memberSearchValue='',selectedMemberIndex=-1;
if(!db||!panel){
 if(!window.__hwcPmInitWait){
  window.__hwcPmInitWait=true;
  var pmAttempts=0,pmTimer=setInterval(function(){
   var readyDb=window.hwcSupabase||(typeof hwcSupabase!=='undefined'?hwcSupabase:null),readyPanel=$('adminPanel');
   if(readyDb&&readyPanel){
    clearInterval(pmTimer);window.__hwcPmInitWait=false;
    var retry=document.createElement('script');
    retry.src='hewad-position-management.js?v=20261206-position-management-retry-3';
    retry.onload=function(){console.info('Position Management initialized after database and Admin Control became available.');};
    retry.onerror=function(){console.error('Position Management failed to initialize after dependencies became available.');};
    (document.body||document.documentElement).appendChild(retry);
   }else if(++pmAttempts>=240){
    clearInterval(pmTimer);window.__hwcPmInitWait=false;
    console.error('Position Management initialization timed out waiting for database and Admin Control.');
   }
  },250);
 }
 console.info('Position Management waiting for database and Admin Control.');
 return;
}
if(window.__HWC_POSITION_MANAGEMENT_INITIALIZED){console.info('Position Management module already initialized.');return;}
window.__HWC_POSITION_MANAGEMENT_INITIALIZED=true;
var css=document.createElement('style');css.id='hwc-position-management-style';
css.textContent=[
'#adminHome .hwc-pm-menu{border-color:#80612a;background:radial-gradient(circle at 100% 0%,#d9b55f22,transparent 42%),linear-gradient(135deg,#242118,#111319)}',
'.hwc-pm-page{max-width:1120px;margin:0 auto;padding:4px 0 28px;color:#f5f2e8}.hwc-pm-page *{box-sizing:border-box}',
'.hwc-pm-back{border:0;background:transparent;color:#f1e6ca;padding:10px 0;font-size:14px;font-weight:700;cursor:pointer}',
'.hwc-pm-hero{padding:19px;border:1px solid #85652e;border-radius:18px;background:radial-gradient(circle at 95% 0%,#e7be5d22,transparent 42%),linear-gradient(135deg,#252219,#11151c)}',
'.hwc-pm-kicker{font-size:9px;letter-spacing:2px;font-weight:900;color:#d9b55f}.hwc-pm-hero h2{margin:7px 0;color:#ffe9ad;font-size:22px}.hwc-pm-hero p{margin:0;color:#b9b3a2;font-size:12px;line-height:1.6}',
'.hwc-pm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;margin:15px 0}',
'.hwc-pm-stat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:15px 0}.hwc-pm-stat-card{min-width:0;padding:14px;border:1px solid #806b3c;border-radius:15px;background:linear-gradient(145deg,#29271f,#171b22);box-shadow:0 5px 16px #0004}.hwc-pm-stat-card strong{display:block;color:#f5d98b;font-size:24px;font-weight:900}.hwc-pm-stat-card span{display:block;margin-top:5px;color:#f7f1df;font-size:11px;font-weight:800}.hwc-pm-stat-card small{display:block;margin-top:4px;color:#bfc3cc;font-size:9px;line-height:1.4}.hwc-pm-option-all{grid-column:1/-1}.hwc-pm-option-all .hwc-pm-tile{width:100%;min-height:70px;border-color:#b18a3c;background:linear-gradient(135deg,#30291a,#171b22)}.hwc-pm-search-results{display:grid;gap:10px}.hwc-pm-search-result{padding:14px;border:1px solid #414653;border-radius:14px;background:linear-gradient(145deg,#1e242d,#131820)}.hwc-pm-search-result h3{margin:0;color:#f5dfa2;font-size:14px}.hwc-pm-search-result p{margin:5px 0 0;color:#c0c5cf;font-size:10px;line-height:1.5;overflow-wrap:anywhere}.hwc-pm-profile-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.hwc-pm-member-search{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr) auto;gap:9px;align-items:end}.hwc-pm-option-icon{display:inline-flex;width:34px;height:34px;align-items:center;justify-content:center;border:1px solid #5c5139;border-radius:10px;background:#11161e;font-size:17px;flex:0 0 auto}',
'.hwc-pm-tile{display:flex;align-items:center;gap:11px;min-height:84px;padding:14px;border:1px solid #51452d;border-radius:15px;background:linear-gradient(145deg,#24231f,#12161d);color:#f7f1df;text-align:left;cursor:pointer}.hwc-pm-count{display:inline-flex;align-items:center;justify-content:center;min-width:30px;height:30px;padding:0 7px;border:1px solid #80612a;border-radius:9px;background:#0e1218;color:#f5dfa2;font-size:12px;font-weight:900}',
'.hwc-pm-tile b{display:block;font-size:13px;color:#f5dfa2}.hwc-pm-tile small{display:block;margin-top:5px;color:#aeb1ba;font-size:10px;line-height:1.4}',
'.hwc-pm-card{margin:12px 0;padding:15px;border:1px solid #3e3a30;border-radius:15px;background:linear-gradient(145deg,#1c1f25,#11141a)}.hwc-pm-card h3{margin:0 0 12px;color:#f0d58e;font-size:14px}.hwc-pm-muted{color:#aeb2bc;font-size:11px;line-height:1.55}',
'.hwc-pm-search{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr) auto;gap:9px;align-items:end}.hwc-pm-field label{display:block;margin:0 0 6px;color:#c9c4b5;font-size:10px;font-weight:800}',
'.hwc-pm-page input,.hwc-pm-page select,.hwc-pm-page textarea{width:100%;min-width:0;padding:11px;border:1px solid #554a34;border-radius:10px;background:#0b0e13;color:#f8f5ec;font:inherit;font-size:12px}',
'.hwc-pm-btn{display:inline-flex;align-items:center;justify-content:center;min-height:36px;padding:9px 13px;border:1px solid #cba44e;border-radius:10px;background:linear-gradient(110deg,#9d7128,#e0bd61);color:#1b160b;font-size:11px;font-weight:900;cursor:pointer}.hwc-pm-btn.secondary{border-color:#51545d;background:#292d35;color:#f3eee1}.hwc-pm-btn.danger{border-color:#91464d;background:linear-gradient(110deg,#682d35,#a94d55);color:#fff0f0}.hwc-pm-btn.success{border-color:#357b58;background:linear-gradient(110deg,#174b34,#2a8052);color:#edfff3}.hwc-pm-btn:disabled{opacity:.5;cursor:wait}',
'.hwc-pm-list{display:grid;gap:9px}.hwc-pm-record{padding:13px;border:1px solid #3c414a;border-radius:13px;background:#151a22}.hwc-pm-record-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}.hwc-pm-record b{color:#f5dfa2;font-size:12px}.hwc-pm-record small{display:block;margin-top:4px;color:#aeb3bd;font-size:10px;overflow-wrap:anywhere}.hwc-pm-meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}.hwc-pm-meta div,.hwc-pm-info{padding:9px;border:1px solid #303641;border-radius:9px;background:#0e1218;min-width:0}.hwc-pm-meta small,.hwc-pm-info small{display:block;color:#9fa6b2;font-size:9px}.hwc-pm-meta strong,.hwc-pm-info b{display:block;margin-top:4px;color:#e8e8e8;font-size:10px;overflow-wrap:anywhere}',
'.hwc-pm-pill{display:inline-flex;padding:5px 8px;border-radius:20px;background:#29313a;color:#d7dce5;font-size:9px;font-weight:900;white-space:nowrap}.hwc-pm-pill.active{background:#173c2a;color:#8fe1ad}.hwc-pm-pill.blocked{background:#49242a;color:#ff9da5}.hwc-pm-pill.pending{background:#44351c;color:#f2d080}.hwc-pm-pill.deleted{background:#33343a;color:#c2c5cc}.hwc-pm-actions{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}',
'.hwc-pm-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px}.hwc-pm-detail-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.hwc-pm-section-title{margin:18px 0 9px;color:#f0d58e;font-size:13px}.hwc-pm-table-wrap{overflow:auto;border:1px solid #353943;border-radius:11px}.hwc-pm-table{width:100%;min-width:520px;border-collapse:collapse;font-size:10px}.hwc-pm-table th{padding:10px;background:#20232a;color:#e6c777;text-align:left}.hwc-pm-table td{padding:9px;border-top:1px solid #30343d;color:#e1e2e5;vertical-align:top}',
'.hwc-pm-empty,.hwc-pm-loading,.hwc-pm-error{padding:22px 14px;border:1px dashed #4b4d53;border-radius:13px;text-align:center;color:#aeb2bc;font-size:11px;line-height:1.6}.hwc-pm-error{border-color:#8c434a;color:#ffb0b4}.hwc-pm-confirm{border:1px solid #8d713b;background:#211e17}.hwc-pm-confirm h3{color:#f2d28b}.hwc-pm-amount{font-size:22px!important;color:#8fe1ad!important}',
'@media(min-width:700px){.hwc-pm-grid,.hwc-pm-stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hwc-pm-meta,.hwc-pm-detail-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}',
'@media(max-width:560px){.hwc-pm-search,.hwc-pm-member-search{grid-template-columns:1fr}.hwc-pm-search .hwc-pm-btn,.hwc-pm-member-search .hwc-pm-btn{width:100%}.hwc-pm-hero{padding:16px}.hwc-pm-hero h2{font-size:19px}.hwc-pm-meta,.hwc-pm-detail-grid{grid-template-columns:1fr 1fr}.hwc-pm-stat-card{padding:12px}.hwc-pm-stat-card strong{font-size:22px}}'
].join('\n');document.head.appendChild(css);
function rootView(){if(!root){root=$('hwcPositionManagementView');if(!root){root=document.createElement('section');root.id='hwcPositionManagementView';root.className='admin-view hwc-pm-page';panel.appendChild(root);}}return root;}
function hideViews(){panel.querySelectorAll('.admin-view').forEach(function(x){x.hidden=true;x.style.display='none';});['adminHome','adminUsers','adminKyc','adminKycList','adminNotifications','hwcAdminRates','hwcAdminRequests','hwcAdminBalance','hwcAdminGift'].forEach(function(id){var x=$(id);if(x){x.hidden=true;x.style.display='none';}});}
function show(html){if(!admin()){say('Administrator access required.');return;}var r=rootView();hideViews();r.hidden=false;r.style.display='block';r.innerHTML=html;window.scrollTo(0,0);}
function backControl(label){return '<button class="hwc-pm-back" type="button" data-hwc-pm-back>'+(label||'← Back')+'</button>';}
var sections=[
 {id:'requests',name:'Request Position',desc:'Matured member positions awaiting administrator approval.'},
 {id:'blocked',name:'Block Position',desc:'Positions blocked by an administrator or awaiting unblock review.'},
 {id:'deleted',name:'Deleted Position',desc:'Archived positions with principal and history preserved.'},
 {id:'approved',name:'Approved Position',desc:'Positions approved and principal returned to member wallets.'}
];
async function home(){
 if(!admin()){
  try{
   var access=await Promise.race([
    db.rpc('admin_mgmt_my_permissions'),
    new Promise(function(_,reject){setTimeout(function(){reject(new Error('Administrator permission check timed out.'));},10000);})
   ]);
   if(access.error)throw access.error;
   if(Array.isArray(access.data)&&access.data.length){window.HEWAD_USER_ROLE='admin';}
  }catch(err){console.warn('Position Management authorization check failed:',err);}
 }
 if(!admin()){say('Administrator access required. Your admin permission could not be confirmed.');return;}
 page='home';
 show(backControl('← Control')+'<header class="hwc-pm-hero"><span class="hwc-pm-kicker">HEWAD COIN · ADMIN CONTROL</span><h2>Position Management</h2><p>Clear, secure administration of member staking positions, unlock requests and financial records.</p></header><div class="hwc-pm-section-title">POSITION STATISTICS</div><div class="hwc-pm-stat-grid">'+sections.map(function(s){return '<article class="hwc-pm-stat-card"><strong data-hwc-pm-count="'+s.id+'">—</strong><span>'+s.name+'</span><small>'+s.desc+'</small></article>';}).join('')+'</div><div class="hwc-pm-section-title">POSITION OPTIONS</div><div class="hwc-pm-grid">'+sections.map(function(s){var icon=s.id==='requests'?'📨':s.id==='blocked'?'🔒':s.id==='deleted'?'🗑️':'✅';return '<button type="button" class="hwc-pm-tile" data-hwc-pm-section="'+s.id+'"><span class="hwc-pm-option-icon">'+icon+'</span><span><b>'+s.name+'</b><small>'+s.desc+'</small></span><span class="admin-chevron">›</span></button>';}).join('')+'<div class="hwc-pm-option-all"><button type="button" class="hwc-pm-tile" data-hwc-pm-all><span class="hwc-pm-option-icon">🔎</span><span><b>All Position Management</b><small>Search members, view profiles and manage every member position.</small></span><span class="admin-chevron">›</span></button></div></div>');
 loadSummary();
}
window.openHwcPositionManagement=home;
window.addEventListener('hewad-admin-authorized',addMenu);
window.addEventListener('hewad-admin-state-changed',addMenu);
async function loadSummary(){var counts=await Promise.all(sections.map(async function(s){try{var q=await db.rpc('hwc_admin_position_management_list',{p_bucket:s.id,p_search_type:'all',p_search_value:null});if(q.error)throw q.error;return {id:s.id,count:Array.isArray(q.data)?q.data.length:0};}catch(e){console.warn('Position Management count unavailable for '+s.id,e);return {id:s.id,count:'—'};}}));counts.forEach(function(x){var node=document.querySelector('[data-hwc-pm-count="'+x.id+'"]');if(node)node.textContent=String(x.count);});}
async function loadMinSetting(){var host=$('hwcPmMinSetting');if(!host)return;try{var q=await db.from('staking_plans').select('id,name,min_amount,max_amount').eq('active',true).eq('asset','HDC').eq('duration_days',360).order('created_at',{ascending:false}).limit(1).maybeSingle();if(q.error)throw q.error;if(!q.data){host.textContent='No active 360-day HDC plan.';return;}host.innerHTML='<form id="hwcPmMinForm"><label>Minimum stake (HDC)<input name="min_amount" type="number" min="0.00000001" max="'+esc(q.data.max_amount)+'" step="0.00000001" value="'+esc(q.data.min_amount)+'" required></label><p class="hwc-pm-muted">The 360-day lock duration remains unchanged. The maximum is limited by each member’s available HDC balance.</p><button class="hwc-pm-btn" type="submit">Save Minimum Stake</button></form>';var form=$('hwcPmMinForm');form.onsubmit=async function(e){e.preventDefault();var btn=form.querySelector('button[type="submit"]');btn.disabled=true;try{var result=await db.rpc('hwc_admin_set_minimum_stake',{p_plan_id:q.data.id,p_min_amount:Number(new FormData(form).get('min_amount'))});if(result.error)throw result.error;say('Minimum stake updated.');await loadMinSetting();}catch(err){say(err.message||'Could not update minimum stake.');}finally{btn.disabled=false;}};}catch(e){host.innerHTML='<span class="hwc-pm-error">'+esc(e.message||'Could not load staking settings.')+'</span>';}}
function statusClass(s){if(s==='blocked'||s==='unblock_pending')return 'blocked';if(s==='unlock_pending')return 'pending';if(s==='deleted')return 'deleted';if(s==='active')return 'active';return '';}
function statusLabel(s){var m={active:'ACTIVE',unlock_pending:'UNLOCK REQUESTED',blocked:'BLOCKED',unblock_pending:'MEMBER UNBLOCK REQUEST',held:'ON HOLD',reset:'APPROVED / RETURNED',deleted:'DELETED',completed:'COMPLETED'};return m[s]||String(s||'UNKNOWN').toUpperCase();}
function recordList(rows){if(!rows||!rows.length)return '<div class="hwc-pm-empty">No positions found in this section.</div>';return '<div class="hwc-pm-list">'+rows.map(function(p){return '<article class="hwc-pm-record"><div class="hwc-pm-record-head"><div><b>'+esc(p.full_name||'Member')+'</b><small>'+esc(p.email||'—')+' · User ID: '+esc(p.user_id)+'</small><small>Position ID: '+esc(p.position_id)+'</small></div><span class="hwc-pm-pill '+statusClass(p.status)+'">'+statusLabel(p.status)+'</span></div><div class="hwc-pm-meta"><div><small>Original staked amount</small><strong>'+money(p.original_principal)+'</strong></div><div><small>Position start</small><strong>'+dt(p.started_at)+'</strong></div><div><small>Maturity / expiry</small><strong>'+dt(p.matures_at)+'</strong></div><div><small>Unlock request</small><strong>'+dt(p.unlock_requested_at)+'</strong></div><div><small>Total profit</small><strong style="color:#8fe1ad">+'+money(p.total_profit)+'</strong></div><div><small>Total loss</small><strong style="color:#ff929a">−'+money(p.total_loss)+'</strong></div>'+(p.returned_amount!=null?'<div><small>HDC returned</small><strong style="color:#8fe1ad">'+money(p.returned_amount)+'</strong></div><div><small>Returned at</small><strong>'+dt(p.returned_at)+'</strong></div>':'')+'</div><div class="hwc-pm-actions"><button type="button" class="hwc-pm-btn secondary" data-hwc-pm-open-details="'+esc(p.position_id)+'">View Position Details</button></div></article>';}).join('')+'</div>';}
async function loadBucket(){var host=$('hwcPmBucketRows');if(!host)return;host.innerHTML='<div class="hwc-pm-loading">Loading secure position records…</div>';try{var q=await db.rpc('hwc_admin_position_management_list',{p_bucket:bucket,p_search_type:filter.type,p_search_value:filter.value||null});if(q.error)throw q.error;var rows=Array.isArray(q.data)?q.data:[];var totals=rows.reduce(function(a,p){a.principal+=Number(p.original_principal||0);a.profit+=Number(p.total_profit||0);a.loss+=Number(p.total_loss||0);return a;},{principal:0,profit:0,loss:0});host.innerHTML='<div class="hwc-pm-stats"><div class="hwc-pm-info"><small>POSITIONS</small><b>'+rows.length+'</b></div><div class="hwc-pm-info"><small>ORIGINAL PRINCIPAL</small><b>'+money(totals.principal)+'</b></div><div class="hwc-pm-info"><small>TOTAL PROFIT</small><b style="color:#8fe1ad">+'+money(totals.profit)+'</b></div><div class="hwc-pm-info"><small>TOTAL LOSS</small><b style="color:#ff929a">−'+money(totals.loss)+'</b></div></div>'+recordList(rows);}catch(e){host.innerHTML='<div class="hwc-pm-error">'+esc(e.message||'Could not load positions.')+'</div>';}}
function bucketPage(b,t,v){bucket=b;page='bucket';filter={type:t||'all',value:v||''};var s=sections.find(function(x){return x.id===b;});show(backControl()+'<header class="hwc-pm-hero"><span class="hwc-pm-kicker">POSITION WORKFLOW</span><h2>'+s.name+'</h2><p>'+s.desc+'</p></header><div class="hwc-pm-card"><div class="hwc-pm-search"><div class="hwc-pm-field"><label>SEARCH FIELD</label><select id="hwcPmFilterType"><option value="all">All fields</option><option value="name">Name</option><option value="tazkira">Tazkira Number</option><option value="email">Email</option><option value="referral">Referral Code</option><option value="card">Card Number</option></select></div><div class="hwc-pm-field"><label>SEARCH</label><input id="hwcPmFilterValue" type="search" placeholder="Search positions or member accounts"></div><button type="button" class="hwc-pm-btn" id="hwcPmFilterButton">Search</button></div></div><div class="hwc-pm-card"><div id="hwcPmBucketRows" class="hwc-pm-loading">Loading…</div></div>');$('hwcPmFilterType').value=filter.type;$('hwcPmFilterValue').value=filter.value;$('hwcPmFilterButton').onclick=function(){bucketPage(bucket,$('hwcPmFilterType').value,$('hwcPmFilterValue').value.trim());};$('hwcPmFilterValue').onkeydown=function(e){if(e.key==='Enter')bucketPage(bucket,$('hwcPmFilterType').value,$('hwcPmFilterValue').value.trim());};loadBucket();}

function memberSearchPage(keepResults){
 page='memberSearch';
 if(!keepResults){memberSearchResults=[];memberSearchType='card';memberSearchValue='';}
 show(backControl()+'<header class="hwc-pm-hero"><span class="hwc-pm-kicker">GLOBAL MEMBER LOOKUP</span><h2>All Position Management</h2><p>Search by card number, member ID, Tazkira, country, email or name. Open the member profile or all staking positions.</p></header><div class="hwc-pm-card"><form id="hwcPmMemberSearchForm"><div class="hwc-pm-member-search"><div class="hwc-pm-field"><label>SEARCH BY</label><select id="hwcPmMemberSearchType"><option value="card">Card Number</option><option value="id">ID Number</option><option value="tazkira">Tazkira Number</option><option value="country">Country</option><option value="email">Email Address</option><option value="name">Name</option></select></div><div class="hwc-pm-field"><label>SEARCH VALUE</label><input id="hwcPmMemberSearchValue" type="search" placeholder="Enter search value" autocomplete="off"></div><button type="submit" class="hwc-pm-btn">Search Member</button></div></form></div><div class="hwc-pm-card"><h3>SEARCH RESULTS</h3><div id="hwcPmMemberSearchRows" class="hwc-pm-search-results">'+(memberSearchResults.length?memberSearchResultMarkup():'<div class="hwc-pm-empty">Choose a search field and enter a value to find a member.</div>')+'</div></div>');
 $('hwcPmMemberSearchType').value=memberSearchType;
 $('hwcPmMemberSearchValue').value=memberSearchValue;
 $('hwcPmMemberSearchForm').onsubmit=function(e){e.preventDefault();searchMembers();};
}
function memberSearchResultMarkup(){
 if(!memberSearchResults.length)return '<div class="hwc-pm-empty">No matching members were found.</div>';
 return memberSearchResults.map(function(m,i){
  return '<article class="hwc-pm-search-result"><h3>'+esc(m.full_name||'Member')+'</h3><p>'+esc(m.email||'—')+' · '+esc(m.country||'Country not provided')+' · '+esc(m.mobile_number||'Mobile not provided')+'</p><div class="hwc-pm-meta">'+info('Card number',m.card_number)+info('Tazkira number',m.national_id_number)+info('Member ID',m.user_id)+info('Available HDC',money(m.balance_hwc))+info('Staked HDC',money(m.staked_hwc))+info('Total positions',m.total_positions)+info('Total profit',money(m.total_profit))+info('Total loss',money(m.total_loss))+'</div><div class="hwc-pm-profile-actions"><button type="button" class="hwc-pm-btn secondary" data-hwc-pm-view-profile="'+i+'">View Profile</button><button type="button" class="hwc-pm-btn success" data-hwc-pm-view-positions="'+i+'">View Positions</button></div></article>';
 }).join('');
}
async function searchMembers(){
 memberSearchType=$('hwcPmMemberSearchType').value;
 memberSearchValue=$('hwcPmMemberSearchValue').value.trim();
 var host=$('hwcPmMemberSearchRows');
 if(!memberSearchValue){host.innerHTML='<div class="hwc-pm-error">Enter a search value first.</div>';return;}
 host.innerHTML='<div class="hwc-pm-loading">Searching secure member records…</div>';
 try{
  var q=await db.rpc('hwc_admin_position_management_search',{p_search_type:memberSearchType,p_search_value:memberSearchValue});
  if(q.error)throw q.error;
  memberSearchResults=Array.isArray(q.data)?q.data:[];
  host.innerHTML=memberSearchResultMarkup();
 }catch(e){host.innerHTML='<div class="hwc-pm-error">'+esc(e.message||'Member search failed.')+'</div>';}
}
function memberProfilePage(index){
 var m=memberSearchResults[index];if(!m)return;
 selectedMemberIndex=index;page='memberProfile';
 show(backControl()+'<header class="hwc-pm-hero"><span class="hwc-pm-kicker">MEMBER ACCOUNT</span><h2>Member Profile</h2><p>Verified profile, identity, account and wallet information.</p></header><div class="hwc-pm-card"><h3>Personal Information</h3><div class="hwc-pm-detail-grid">'+info('Full name',m.full_name)+info('First name',m.first_name)+info('Last name',m.last_name)+info('Username',m.username)+info('Email address',m.email)+info('Email verified',m.email_verified?'Yes':'No')+info('Mobile number',m.mobile_number)+info('Country',m.country)+info('KYC country',m.kyc_country)+info('Province',m.province)+info('Tazkira number',m.national_id_number)+info('Card number',m.card_number)+info('Referral code',m.referral_code)+info('KYC status',m.kyc_status)+info('Account status',m.account_status)+info('Member since',dt(m.created_at))+'</div></div><div class="hwc-pm-card"><h3>Wallet Summary</h3><div class="hwc-pm-detail-grid">'+info('Available HDC',money(m.balance_hwc))+info('Staked HDC',money(m.staked_hwc))+info('Total profit',money(m.total_profit))+info('Total loss',money(m.total_loss))+'</div><div class="hwc-pm-actions"><button type="button" class="hwc-pm-btn success" data-hwc-pm-view-positions="'+index+'">View All Positions</button></div></div>');
}
function memberPositionsPage(index){
 var m=memberSearchResults[index];if(!m)return;
 selectedMemberIndex=index;page='memberPositions';
 var rows=Array.isArray(m.positions)?m.positions:[];
 var total=rows.reduce(function(a,p){a.principal+=Number(p.original_principal||0);a.profit+=Number(p.total_profit||0);a.loss+=Number(p.total_loss||0);return a;},{principal:0,profit:0,loss:0});
 var cards=rows.length?'<div class="hwc-pm-list">'+rows.map(function(p){
  return '<article class="hwc-pm-record"><div class="hwc-pm-record-head"><div><b>'+esc(p.plan_name||'HDC Staking Position')+'</b><small>Position ID: '+esc(p.position_id)+'</small></div><span class="hwc-pm-pill '+statusClass(p.status)+'">'+statusLabel(p.status)+'</span></div><div class="hwc-pm-meta">'+info('Original staked HDC',money(p.original_principal))+info('Current principal',money(p.principal))+info('Duration',String(p.duration_days||'—')+' days')+info('Start date',dt(p.started_at))+info('Expiry date',dt(p.matures_at))+info('Remaining days',p.remaining_days)+info('Total profit',money(p.total_profit))+info('Total loss',money(p.total_loss))+info('Unlock request',dt(p.unlock_requested_at))+info('Deleted date',dt(p.deleted_at))+'</div><div class="hwc-pm-actions"><button type="button" class="hwc-pm-btn secondary" data-hwc-pm-member-position="'+esc(p.position_id)+'">View Position Details & Manage</button></div></article>';
 }).join('')+'</div>':'<div class="hwc-pm-empty">This member has no staking positions.</div>';
 show(backControl()+'<header class="hwc-pm-hero"><span class="hwc-pm-kicker">MEMBER STAKING RECORDS</span><h2>All Member Positions</h2><p>'+esc(m.full_name||'Member')+' · '+esc(m.email||'')+'</p></header><div class="hwc-pm-stats"><div class="hwc-pm-info"><small>TOTAL POSITIONS</small><b>'+rows.length+'</b></div><div class="hwc-pm-info"><small>ORIGINAL PRINCIPAL</small><b>'+money(total.principal)+'</b></div><div class="hwc-pm-info"><small>TOTAL PROFIT</small><b style="color:#8fe1ad">+'+money(total.profit)+'</b></div><div class="hwc-pm-info"><small>TOTAL LOSS</small><b style="color:#ff929a">−'+money(total.loss)+'</b></div></div><div class="hwc-pm-card"><h3>All Positions · Active, Blocked, Approved and Deleted</h3>'+cards+'</div>');
}
async function refreshMemberSearch(){
 var q=await db.rpc('hwc_admin_position_management_search',{p_search_type:memberSearchType,p_search_value:memberSearchValue});
 if(q.error)throw q.error;
 memberSearchResults=Array.isArray(q.data)?q.data:[];
}

function info(label,value,extra){return '<div class="hwc-pm-info"><small>'+label+'</small><b '+(extra||'')+'>'+(value==null||value===''?'—':esc(value))+'</b></div>';}
function historyTable(rows,kind){if(!rows||!rows.length)return '<div class="hwc-pm-empty">No '+kind+' records found.</div>';var adminRows=kind==='administrative action';return '<div class="hwc-pm-table-wrap"><table class="hwc-pm-table"><thead><tr>'+(adminRows?'<th>Action</th><th>Administrator</th><th>Note / Details</th><th>Date</th>':'<th>Type</th><th>Amount</th><th>Rate</th><th>Principal deducted</th><th>Date</th>')+'</tr></thead><tbody>'+rows.map(function(r){return adminRows?'<tr><td>'+esc(r.action)+'</td><td>'+esc(r.actor_name||r.actor_id||'—')+'</td><td>'+esc(r.note||JSON.stringify(r.details||{}))+'</td><td>'+dt(r.created_at)+'</td></tr>':'<tr><td>'+esc(r.result_type)+'</td><td>'+money(r.amount)+'</td><td>'+fmt(r.percent,4)+'%</td><td>'+money(r.principal_deducted)+'</td><td>'+dt(r.created_at)+'</td></tr>';}).join('')+'</tbody></table></div>';}
function detailActions(p){var out='';if(p.status==='deleted')out+='<button type="button" class="hwc-pm-btn success" data-hwc-pm-action="undelete">Undelete</button>';if(['reset','completed','cancelled'].indexOf(p.status)<0)out+='<button type="button" class="hwc-pm-btn secondary" data-hwc-pm-edit>Edit</button>';if(p.status==='unlock_pending')out+='<button type="button" class="hwc-pm-btn success" data-hwc-pm-action="approve">Unblock & Return HDC</button><button type="button" class="hwc-pm-btn danger" data-hwc-pm-action="block">Block</button><button type="button" class="hwc-pm-btn danger" data-hwc-pm-action="delete">Delete</button>';else if(p.status==='active'||p.status==='held')out+='<button type="button" class="hwc-pm-btn danger" data-hwc-pm-action="block">Block</button><button type="button" class="hwc-pm-btn danger" data-hwc-pm-action="delete">Delete</button>';else if(p.status==='blocked'||p.status==='unblock_pending')out+='<button type="button" class="hwc-pm-btn success" data-hwc-pm-action="'+(p.blocked_from_status==='unlock_pending'?'approve':'unblock')+'">Unblock</button><button type="button" class="hwc-pm-btn danger" data-hwc-pm-action="delete">Delete</button>';return out;}
async function detailsPage(id,returnTo){selectedId=id;if(returnTo)detailReturn=returnTo;else if(page!=='edit')detailReturn={type:'bucket'};page='details';show(backControl()+'<div class="hwc-pm-loading">Loading position details…</div>');try{var q=await db.rpc('hwc_admin_position_management_details',{p_position_id:id});if(q.error)throw q.error;detailData=q.data;if(!detailData||!detailData.position)throw new Error('Position details were not returned.');renderDetails();}catch(e){root.innerHTML=backControl()+'<div class="hwc-pm-error">'+esc(e.message||'Could not load position details.')+'</div>';}}
function renderDetails(){var d=detailData,p=d.position,m=d.member,tx=d.wallet_transaction;var html=backControl()+'<header class="hwc-pm-hero"><span class="hwc-pm-kicker">INDIVIDUAL POSITION RECORD</span><h2>Position Details</h2><p>Complete user, position, financial and administrative history from the existing database.</p></header><div class="hwc-pm-card"><h3>Member Information</h3><div class="hwc-pm-detail-grid">'+info('Full name',m.full_name)+info('Email',m.email)+info('User ID',m.id)+info('Username',m.username)+info('Mobile',m.mobile_number)+info('Country / Province',[m.country,m.province].filter(Boolean).join(' / '))+info('Account status',m.account_status)+info('KYC status',m.kyc_status)+info('National ID',m.national_id_number)+info('Referral code',m.referral_code)+info('Card number',m.card_number)+info('Member since',dt(m.created_at))+info('Available HDC',money(m.balance_hwc))+info('Staked HDC',money(m.staked_hwc))+'</div></div><div class="hwc-pm-card"><h3>Position Information</h3><div class="hwc-pm-detail-grid">'+info('Position ID',p.id)+info('Plan',p.plan_name)+info('Asset',p.asset)+info('Original staked HDC',money(p.original_principal)) +info('Current principal',money(p.principal))+info('Duration',p.duration_days+' days')+info('Start date',dt(p.started_at))+info('Expiry / maturity',dt(p.matures_at))+info('Unlock request date',dt(p.unlock_requested_at))+info('Current status',statusLabel(p.status))+info('Total profit',money((d.profit_loss_history||[]).filter(function(x){return x.result_type==='profit';}).reduce(function(a,x){return a+Number(x.amount||0);},0)))+info('Total loss',money((d.profit_loss_history||[]).filter(function(x){return x.result_type==='loss';}).reduce(function(a,x){return a+Number(x.amount||0);},0)))+info('Blocked date',dt(p.blocked_at))+info('Deleted date',dt(p.deleted_at))+info('Last reviewed',dt(p.reviewed_at))+info('Last review action',p.review_action)+info('Review note',p.review_note)+'</div></div><div class="hwc-pm-card"><h3>Administrative Actions</h3><div class="hwc-pm-actions">'+detailActions(p)+'</div></div><h3 class="hwc-pm-section-title">Complete Profit / Loss History</h3>'+historyTable(d.profit_loss_history,'profit/loss')+'<h3 class="hwc-pm-section-title">Position Activity & Administrative History</h3>'+historyTable(d.admin_history,'administrative action')+(tx?'<div class="hwc-pm-card"><h3>Returned Wallet Transaction</h3><div class="hwc-pm-detail-grid">'+info('Transaction ID',tx.id)+info('Asset',tx.asset)+info('Amount',money(tx.amount))+info('Type',tx.transaction_type)+info('Status',tx.status)+info('Reference',tx.reference)+info('Created at',dt(tx.created_at))+info('Description',tx.description)+'</div></div>':'');root.innerHTML=html;}

function editPrincipalPage(){
 if(!detailData||!detailData.position)return;
 var p=detailData.position,m=detailData.member;
 page='edit';
 show(backControl()+'<header class="hwc-pm-hero"><span class="hwc-pm-kicker">AUDITED FINANCIAL EDIT</span><h2>Edit Position</h2><p>Change the original staked principal. The matching wallet balance and staked total are adjusted in the same secure database transaction.</p></header><div class="hwc-pm-card"><h3>Member & Position</h3><div class="hwc-pm-detail-grid">'+info('Member',m.full_name)+info('Email',m.email)+info('Position ID',p.id)+info('Current original principal',money(p.original_principal))+info('Current principal',money(p.principal))+info('Available HDC',money(m.balance_hwc))+'</div></div><div class="hwc-pm-card"><form id="hwcPmEditForm"><div class="hwc-pm-field"><label>NEW ORIGINAL PRINCIPAL (HDC)</label><input name="new_principal" type="number" min="0.00000001" step="0.00000001" value="'+esc(p.original_principal)+'" required></div><div class="hwc-pm-field" style="margin-top:12px"><label>ADMINISTRATOR NOTE (REQUIRED)</label><textarea name="note" rows="3" maxlength="1000" required placeholder="Explain why this position amount is being changed"></textarea></div><p class="hwc-pm-muted">Increase: available HDC is deducted and added to staked HDC. Decrease: HDC is returned to available balance. Historical profit/loss records are preserved; future eligible profit uses the updated original principal. Settled positions cannot be edited.</p><div class="hwc-pm-actions"><button type="submit" class="hwc-pm-btn success">Save Position Changes</button></div></form></div>');
 $('hwcPmEditForm').onsubmit=async function(e){
  e.preventDefault();if(busy)return;
  var form=e.currentTarget,btn=form.querySelector('button[type="submit"]');
  var values=new FormData(form),newPrincipal=Number(values.get('new_principal')),note=String(values.get('note')||'').trim();
  if(!Number.isFinite(newPrincipal)||newPrincipal<=0||!note){say('Enter a valid principal and an administrator note.');return;}
  busy=true;btn.disabled=true;
  try{
   var q=await db.rpc('hwc_admin_position_management_edit_principal',{p_position_id:selectedId,p_new_principal:newPrincipal,p_note:note});
   if(q.error)throw q.error;
   say('Position updated. Wallet balance, staked balance and audit history were updated together.');
   await detailsPage(selectedId,detailReturn);
  }catch(err){say(err.message||'Position edit failed. No success was reported.');btn.disabled=false;}
  finally{busy=false;}
 };
}

function confirmationPage(action){var p=detailData.position,m=detailData.member;page='confirm';var amount=Number(p.original_principal||0);show(backControl()+'<header class="hwc-pm-hero"><span class="hwc-pm-kicker">FINAL ADMINISTRATOR REVIEW</span><h2>Confirm HDC Return</h2><p>Verify the member and original principal before approving this unlock request.</p></header><div class="hwc-pm-card hwc-pm-confirm"><h3>Member & Position</h3><div class="hwc-pm-detail-grid">'+info('Member',m.full_name)+info('User ID',m.id)+info('Email',m.email)+info('Position ID',p.id)+info('Start date',dt(p.started_at))+info('Expiry date',dt(p.matures_at))+info('Unlock request date',dt(p.unlock_requested_at))+info('Current status',statusLabel(p.status))+'</div><h3 class="hwc-pm-section-title">Exact principal to return</h3><b class="hwc-pm-amount">'+money(amount)+'</b><p class="hwc-pm-muted">This amount is read directly from the original position record. It cannot be edited. Profit and loss remain separate. The same position cannot be refunded twice.</p><div class="hwc-pm-actions"><button type="button" class="hwc-pm-btn success" data-hwc-pm-confirm-approve>Confirm Unblock & Return HDC</button></div></div>');}
async function runAction(action){if(busy)return;if(action==='approve'){confirmationPage(action);return;}if(action==='undelete'){if(!window.confirm('Restore this deleted position to its previous status? This action does not create a wallet credit.'))return;var restoreNote=window.prompt('Administrator note for restoring this position:','')||'';busy=true;try{var restored=await db.rpc('hwc_admin_position_management_restore',{p_position_id:selectedId,p_note:restoreNote||null});if(restored.error)throw restored.error;say('Position restored to its previous status. No HDC was credited.');detailData=null;if(detailReturn&&detailReturn.type==='memberPositions'){await refreshMemberSearch();memberPositionsPage(detailReturn.memberIndex);}else await bucketPage('deleted','all','');}catch(err){say(err.message||'Position restore failed.');}finally{busy=false;}return;}var words={block:'Block this position? Future profit accrual will stop. The original HDC remains locked.',unblock:'Unblock and restore the previous position status? This does not issue a wallet credit.',delete:'Archive this position? No HDC will be returned and no wallet credit will be created.'};if(!window.confirm(words[action]||'Confirm this action?'))return;var note=window.prompt('Optional administrator note:','')||'';await submitAction(action,note);}
async function submitAction(action,note){if(busy)return;busy=true;var buttons=root.querySelectorAll('button');buttons.forEach(function(b){b.disabled=true;});try{var q=await db.rpc('hwc_admin_position_management_action',{p_position_id:selectedId,p_action:action,p_note:note||null});if(q.error)throw q.error;var result=q.data||{};say(action==='approve'?'Original principal returned: '+money(result.returned_amount):'Position action completed successfully.');detailData=null;if(detailReturn&&detailReturn.type==='memberPositions'){await refreshMemberSearch();memberPositionsPage(detailReturn.memberIndex);}else{var nextBucket=action==='approve'?'approved':action==='block'?'blocked':action==='delete'?'deleted':null;if(nextBucket)await bucketPage(nextBucket,'all','');else home();}}catch(e){say(e.message||'Position action failed. No success was reported.');if(page==='details')renderDetails();else if(page==='confirm')confirmationPage('approve');}finally{busy=false;}}
function addMenu(){
 if(!admin())return;
 var h=$('adminHome');
 if(!h)return;
 /* The live Control Panel uses .admin-menu, not the obsolete .hwc-admin-grid. */
 var g=h.querySelector('.admin-menu')||h.querySelector('.hwc-admin-grid');
 if(!g)return;
 var existing=g.querySelector('[data-hwc-staking-admin="positions"]');
 if(!existing){
  existing=document.createElement('button');
  existing.type='button';
  existing.className='admin-menu-card hwc-pm-menu';
  existing.setAttribute('data-hwc-staking-admin','positions');
  existing.innerHTML='<span class="admin-menu-icon">⚙</span><span class="admin-menu-copy"><strong>Position Management</strong><small>Pending, blocked, unlocked and reset staking positions</small></span><span class="admin-chevron">›</span>';
  var future=h.querySelector('.admin-future-space');
  if(future&&future.parentNode===g.parentNode)g.parentNode.insertBefore(existing,future);
  else g.appendChild(existing);
 }else{
  existing.classList.add('hwc-pm-menu');
  var title=existing.querySelector('strong');
  var desc=existing.querySelector('small');
  if(title)title.textContent='Position Management';
  if(desc)desc.textContent='Requests, blocked, deleted, approved and all member positions';
 }
}
document.addEventListener('click',function(e){
 var b=e.target.closest('[data-hwc-pm-open]');if(b){e.preventDefault();e.stopImmediatePropagation();home();return;}
 b=e.target.closest('[data-hwc-pm-back]');if(b){e.preventDefault();e.stopImmediatePropagation();if(page==='details'){if(detailReturn&&detailReturn.type==='memberPositions')memberPositionsPage(detailReturn.memberIndex);else bucketPage(bucket,filter.type,filter.value);return;}if(page==='confirm'||page==='edit'){detailsPage(selectedId,detailReturn);return;}if(page==='bucket'||page==='memberSearch'){home();return;}if(page==='memberProfile'||page==='memberPositions'){memberSearchPage(true);return;}if(root){root.hidden=true;root.style.display='none';}var h=$('adminHome');if(h){h.hidden=false;h.style.display='block';}page='home';return;}
 b=e.target.closest('[data-hwc-pm-section]');if(b){e.preventDefault();e.stopImmediatePropagation();bucketPage(b.dataset.hwcPmSection,'all','');return;}
 b=e.target.closest('[data-hwc-pm-all]');if(b){e.preventDefault();e.stopImmediatePropagation();memberSearchPage(false);return;}
 b=e.target.closest('[data-hwc-pm-view-profile]');if(b){e.preventDefault();e.stopImmediatePropagation();memberProfilePage(Number(b.dataset.hwcPmViewProfile));return;}
 b=e.target.closest('[data-hwc-pm-view-positions]');if(b){e.preventDefault();e.stopImmediatePropagation();memberPositionsPage(Number(b.dataset.hwcPmViewPositions));return;}
 b=e.target.closest('[data-hwc-pm-member-position]');if(b){e.preventDefault();e.stopImmediatePropagation();detailsPage(b.dataset.hwcPmMemberPosition,{type:'memberPositions',memberIndex:selectedMemberIndex});return;}
 b=e.target.closest('[data-hwc-pm-edit]');if(b){e.preventDefault();e.stopImmediatePropagation();editPrincipalPage();return;}
 b=e.target.closest('[data-hwc-pm-open-details]');if(b){e.preventDefault();e.stopImmediatePropagation();detailsPage(b.dataset.hwcPmOpenDetails);return;}
 b=e.target.closest('[data-hwc-pm-action]');if(b){e.preventDefault();e.stopImmediatePropagation();runAction(b.dataset.hwcPmAction);return;}
 b=e.target.closest('[data-hwc-pm-confirm-approve]');if(b){e.preventDefault();e.stopImmediatePropagation();submitAction('approve','');return;}
},true);
/* Admin Control is rendered after login. Watch for its home panel even when this module
   loads before authentication, then keep the menu synchronized with later re-renders. */
var homeObserver=null,documentObserver=null;
function watchAdminHome(){
 var h=$('adminHome');
 if(h&&!homeObserver){
  homeObserver=new MutationObserver(addMenu);
  homeObserver.observe(h,{childList:true,subtree:true});
  if(documentObserver){documentObserver.disconnect();documentObserver=null;}
 }
 addMenu();
}
if(document.documentElement){
 documentObserver=new MutationObserver(watchAdminHome);
 documentObserver.observe(document.documentElement,{childList:true,subtree:true});
}
document.addEventListener('click',watchAdminHome,true);
window.addEventListener('focus',watchAdminHome);
window.addEventListener('pageshow',watchAdminHome);
/* Retry briefly while the Admin Control menu is being mounted. Do not
   keep a permanent timer running for ordinary member sessions. Once the menu
   container exists, the admin-authorized event adds the entry when appropriate. */
watchAdminHome();
var menuRetryAttempts=0;
var menuRetry=window.setInterval(function(){
 watchAdminHome();
 var h=$('adminHome'),g=h&&(h.querySelector('.admin-menu')||h.querySelector('.hwc-admin-grid'));
 if(g||++menuRetryAttempts>=20)window.clearInterval(menuRetry);
},750);
/* Member-side: patch only position cards that are newly rendered. This avoids
   rescanning every card for unrelated dashboard mutations (especially at login). */
function patchMemberCard(card){if(!card||!card.matches||!card.matches('.hwc-position-card'))return;var s=card.querySelector('.hwc-position-status');if(!s)return;var raw=s.textContent.trim().toLowerCase();if(raw.indexOf('deleted')>=0){card.remove();return;}if(raw==='held'||raw.indexOf('held')>=0){if(s.textContent!=='⏸️ ON HOLD')s.textContent='⏸️ ON HOLD';s.classList.add('held');if(!card.querySelector('.hwc-pm-member-note')){var n=document.createElement('span');n.className='hwc-pm-member-note';n.textContent='This position is on hold. Daily profit distribution is paused.';var f=card.querySelector('.hwc-position-footer');if(f)f.insertAdjacentElement('afterend',n);}return;}if(raw.indexOf('unblock_pending')>=0){if(s.textContent!=='UNBLOCK REQUEST PENDING')s.textContent='UNBLOCK REQUEST PENDING';s.classList.add('unblock-pending');if(!card.querySelector('.hwc-pm-member-note')){var n2=document.createElement('span');n2.className='hwc-pm-member-note';n2.textContent='Your request to reactivate this blocked position is waiting for administrator review.';var f2=card.querySelector('.hwc-position-footer');if(f2)f2.insertAdjacentElement('afterend',n2);}return;}if(raw.indexOf('blocked')>=0&&!card.querySelector('[data-hwc-pm-member-unblock]')){if(s.textContent!=='🔒 BLOCKED BY ADMIN')s.textContent='🔒 BLOCKED BY ADMIN';var id=card.querySelector('.hwc-position-id-row b'),code=id?(id.textContent||'').replace(/^HDC-/i,'').trim():'';if(code){var b=document.createElement('button');b.type='button';b.className='hwc-pm-member-request';b.dataset.hwcPmMemberUnblock=code;b.textContent='🔓 REQUEST UNBLOCK';var f3=card.querySelector('.hwc-position-footer');if(f3)f3.insertAdjacentElement('afterend',b);else card.appendChild(b);}}}
function patchMemberCards(scope){if(!scope)return;if(scope.nodeType===1)patchMemberCard(scope);if(scope.querySelectorAll)scope.querySelectorAll('.hwc-position-card').forEach(patchMemberCard);}
var positionRoot=document.getElementById('modulePage')||document.getElementById('dashboardMain')||document.body;
if(positionRoot){var positionObserver=new MutationObserver(function(records){records.forEach(function(record){record.addedNodes.forEach(function(node){if(node.nodeType===1)patchMemberCards(node);});});});positionObserver.observe(positionRoot,{childList:true,subtree:true});patchMemberCards(positionRoot);}
console.info('HEWAD Position Management module loaded.');
})();
