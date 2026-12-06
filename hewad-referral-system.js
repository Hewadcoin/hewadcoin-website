/* HEWAD COIN — isolated multi-level Referral page and admin controls. */
(function(){
'use strict';
var db=hwcSupabase;
if(!db){console.error('Referral module: Supabase client unavailable.');return;}
var $=function(id){return document.getElementById(id);};
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var num=function(v,d){return Number(v||0).toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:d==null?2:d});};
var hdc=function(v){return num(v,8)+' HDC';};
var say=function(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);};
var rpc=async function(name,args){var r=await db.rpc(name,args||{});if(r.error)throw r.error;return r.data;};
var css=document.createElement('style');css.id='hwc-referral-system-style';
css.textContent=".hwc-ref-page{max-width:1000px;margin:0 auto;padding:8px 0 34px;color:#f6f3e9}\n.hwc-ref-page .ref-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 16px;padding:16px;border:1px solid #57482c;border-radius:18px;background:radial-gradient(circle at 90% 0%,rgba(211,170,70,.18),transparent 42%),linear-gradient(145deg,#20242d,#11151c)}\n.hwc-ref-page .ref-kicker{font-size:9px;letter-spacing:2px;color:#e7c36d;font-weight:900}\n.hwc-ref-page h2{color:#f4d17c;font-size:21px;margin:5px 0}\n.hwc-ref-page .ref-muted{color:#aeb8c6;font-size:11px;line-height:1.55}\n.hwc-ref-page .ref-back{border:1px solid #77602f;background:#171a20;color:#f3d27d;border-radius:11px;padding:10px 13px;font-weight:800;white-space:nowrap}\n.hwc-ref-page .ref-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:13px 0}\n.hwc-ref-page .ref-stat{position:relative;overflow:hidden;padding:15px;border:1px solid #3c414b;border-radius:15px;background:linear-gradient(145deg,#222832,#141820);min-width:0}\n.hwc-ref-page .ref-stat:after{content:\"\";position:absolute;width:66px;height:66px;border-radius:50%;right:-22px;top:-25px;background:rgba(226,188,95,.07)}\n.hwc-ref-page .ref-stat small{display:block;color:#aeb8c6;font-size:9px;letter-spacing:.8px;text-transform:uppercase}\n.hwc-ref-page .ref-stat b{display:block;color:#f2d17e;font-size:18px;margin-top:8px;overflow-wrap:anywhere}\n.hwc-ref-page .ref-card{padding:15px;margin:12px 0;border:1px solid #363d48;border-radius:17px;background:linear-gradient(145deg,#1b2029,#12161d);box-shadow:0 8px 22px rgba(0,0,0,.12)}\n.hwc-ref-page .ref-card h3{margin:0 0 12px;color:#f2d17e;font-size:14px}\n.hwc-ref-page .ref-link-row{display:flex;gap:8px;align-items:stretch}\n.hwc-ref-page .ref-link-row input,.hwc-ref-page input,.hwc-ref-page select,.hwc-ref-page textarea{box-sizing:border-box;min-width:0;width:100%;padding:12px;border:1px solid #414956;border-radius:10px;background:#0c1118;color:#fff;font-size:12px}\n.hwc-ref-page button.ref-btn{border:0;border-radius:10px;padding:11px 15px;background:linear-gradient(135deg,#f0d17e,#bd8c2c);color:#211a0b;font-weight:900;cursor:pointer;white-space:nowrap}\n.hwc-ref-page button.ref-btn.secondary{background:#303844;color:#f1e8d0;border:1px solid #4b5563}\n.hwc-ref-page button.ref-btn.danger{background:#7e3037;color:#fff}\n.hwc-ref-page .ref-table-wrap{overflow:auto;width:100%;border-radius:10px}\n.hwc-ref-page table{width:100%;border-collapse:collapse;min-width:560px;font-size:11px}\n.hwc-ref-page th,.hwc-ref-page td{padding:11px 10px;border-bottom:1px solid #303844;text-align:left;vertical-align:middle}\n.hwc-ref-page th{color:#e8c66e;font-size:10px;white-space:nowrap;background:#202630}\n.hwc-ref-page td{color:#e6e9ee}\n.hwc-ref-page .ref-pill{display:inline-block;padding:4px 8px;border-radius:20px;background:#26352c;color:#9fe0b0;font-size:9px}\n.hwc-ref-page .ref-pill.off{background:#44282b;color:#ffb4b4}\n.hwc-ref-page .ref-empty,.hwc-ref-page .ref-loading{padding:20px;text-align:center;border:1px dashed #454d59;border-radius:12px;color:#aeb8c6;font-size:11px}\n.hwc-ref-page .ref-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}\n.hwc-ref-page .ref-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}\n.hwc-ref-page .ref-menu-card{display:flex;align-items:center;gap:10px;padding:13px;border:1px solid #51452f;border-radius:13px;background:linear-gradient(145deg,#20232b,#13161c);color:#f6f3e9;text-align:left;min-height:65px}\n.hwc-ref-page .ref-menu-card strong{display:block;font-size:12px}\n.hwc-ref-page .ref-menu-card small{display:block;color:#aeb4c0;font-size:9px;margin-top:4px;line-height:1.4}\n.hwc-ref-page .ref-menu-icon{display:grid;place-items:center;width:34px;height:34px;flex:0 0 34px;border-radius:10px;background:#392f1d;color:#f2d17e;font-size:17px}\n.hwc-ref-page .ref-row{display:flex;gap:9px;align-items:center;flex-wrap:wrap}\n.hwc-ref-page .ref-row>*{flex:1;min-width:110px}\n.hwc-ref-page .ref-level-row{display:grid;grid-template-columns:1fr 100px 70px 90px;gap:8px;align-items:center;padding:10px 0;border-bottom:1px solid #30343c}\n.hwc-ref-page .ref-level-row:last-child{border-bottom:0}\n.hwc-ref-page .ref-switch{display:flex;align-items:center;gap:6px;font-size:10px;color:#cbd0d8}\n.hwc-ref-page .ref-switch input{width:auto;accent-color:#d8ad3e}\n.hwc-ref-page .ref-detail-top{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap}\n.hwc-ref-page .ref-message-form{display:grid;gap:8px}\n.hwc-ref-page .ref-alert{padding:10px;border-radius:10px;background:#2c271b;color:#e8d28e;font-size:10px;line-height:1.5;margin:10px 0}\n.hwc-ref-page .ref-section-label{display:flex;align-items:center;gap:8px;margin:19px 2px 9px;color:#e9cb80;font-size:11px;font-weight:900;letter-spacing:.8px;text-transform:uppercase}\n.hwc-ref-page .ref-section-label:after{content:\"\";height:1px;flex:1;background:#353b45}\n.hwc-ref-page .ref-level-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n.hwc-ref-page .ref-level-card{padding:12px;border:1px solid #44404a;border-radius:13px;background:linear-gradient(145deg,#28252a,#171a20)}\n.hwc-ref-page .ref-level-card small{display:block;color:#aeb8c6;font-size:9px;text-transform:uppercase;letter-spacing:.6px}\n.hwc-ref-page .ref-level-card b{display:block;color:#f2d17e;font-size:17px;margin-top:5px}\n.hwc-ref-page .ref-link-caption{margin:0 0 10px;color:#aeb8c6;font-size:10px}\n@media(min-width:650px){.hwc-ref-page .ref-stats{grid-template-columns:repeat(4,minmax(0,1fr))}.hwc-ref-page .ref-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hwc-ref-page .ref-level-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}\n@media(max-width:420px){.hwc-ref-page .ref-head{padding:13px}.hwc-ref-page h2{font-size:18px}.hwc-ref-page .ref-head .ref-muted{max-width:220px}.hwc-ref-page .ref-back{padding:9px 10px;font-size:10px}.hwc-ref-page .ref-level-row{grid-template-columns:1fr 75px 60px 76px;gap:5px}.hwc-ref-page .ref-level-row input{padding:8px}.hwc-ref-page .ref-menu-card{padding:10px}.hwc-ref-page .ref-link-row{flex-direction:column}.hwc-ref-page .ref-link-row button{width:100%}}"
document.head.appendChild(css);
try{var qp=new URLSearchParams(window.parent.location.search||window.location.search);var inviteCode=qp.get('ref')||qp.get('referral_code')||qp.get('referral');if(inviteCode&&$('referral'))$('referral').value=inviteCode.trim();}catch(_e){}
var memberRoot=null,adminRoot=null,currentLeader=null,referralSettingsCache=null;
function memberPage(){
 if(memberRoot)return memberRoot;
 memberRoot=document.createElement('section');memberRoot.id='hwcReferralMemberPage';memberRoot.className='dash-subpage hwc-ref-page';
 var dash=$('dashboard'),main=$('dashboardMain');
 if(main&&main.parentNode)main.parentNode.insertBefore(memberRoot,main.nextSibling);else if(dash)dash.appendChild(memberRoot);
 return memberRoot;
}
function showMemberPage(){
 var root=memberPage(),dash=$('dashboard');
 if(dash)dash.querySelectorAll('.dash-subpage').forEach(function(x){x.classList.remove('active');});
 root.classList.add('active');
 var card=$('memberCard');if(card)card.hidden=true;
 dash&&dash.querySelectorAll('.dash-nav-btn').forEach(function(b){b.classList.toggle('active',b.dataset.tab==='dashboard');});
 loadMemberDashboard();
}
function backMember(){
 var root=memberPage();root.classList.remove('active');
 var main=$('dashboardMain');if(main)main.classList.add('active');
 var card=$('memberCard');if(card)card.hidden=false;
}
async function loadMemberDashboard(){
 var root=memberPage();
 root.innerHTML='<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · MEMBER PROGRAM</div><h2>REFERRAL CENTER</h2><p class="ref-muted">Invite friends and track your referral network.</p></div><button class="ref-back" type="button" data-ref-member-back>← Home</button></div><div class="ref-loading">Loading your referral information…</div>';
 try{
  var d=await rpc('hwc_referral_member_dashboard',{});
  var code=d.referral_code||'';
  var link=window.parent.location.origin+window.parent.location.pathname+'?ref='+encodeURIComponent(code);
  var members=d.members||[],levels=d.levels||[],history=d.history||[];
  root.innerHTML=
   '<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · MEMBER PROGRAM</div><h2>REFERRAL CENTER</h2><p class="ref-muted">Invite friends, grow your network and follow your HDC rewards.</p></div><button class="ref-back" type="button" data-ref-member-back>← Home</button></div>'+
   '<div class="ref-stats">'+
    '<div class="ref-stat"><small>👥 Total Referrals</small><b>'+num(d.total_referrals,0)+'</b></div>'+
    '<div class="ref-stat"><small>🟢 Active Referrals</small><b>'+num(d.active_referrals,0)+'</b></div>'+
    '<div class="ref-stat"><small>💰 Commission Paid</small><b>'+hdc(d.commission_paid)+'</b></div>'+
    '<div class="ref-stat"><small>⌛ Pending Commission</small><b>'+hdc(d.commission_pending)+'</b></div>'+
   '</div>'+
   '<div class="ref-section-label">YOUR INVITATION LINK</div>'+
   '<div class="ref-card"><h3>🔗 Share your personal link</h3><p class="ref-link-caption">Invite new members using your unique referral link.</p><p class="ref-muted">Your Referral Code: <strong style="color:#f2d17e">'+esc(code||'—')+'</strong></p><div class="ref-link-row"><input id="hwcMemberReferralLink" readonly value="'+esc(link)+'" aria-label="Your referral link"><button class="ref-btn" type="button" data-ref-copy>Copy Link</button></div></div>'+
   '<div class="ref-section-label">COMMISSION LEVELS</div>'+
   '<div class="ref-level-grid">'+
    (levels.map(function(x){return '<div class="ref-level-card"><small>Level '+num(x.level,0)+'</small><b>'+num(x.percent,2)+'%</b><div class="ref-muted">Paid: '+hdc(x.paid)+'</div><div class="ref-muted">Pending: '+hdc(x.pending)+'</div></div>';}).join('')||'<div class="ref-empty">No commission levels configured.</div>')+
   '</div>'+
   '<div class="ref-section-label">YOUR INVITED MEMBERS</div>'+
   '<div class="ref-card"><h3>👥 Referral Network</h3><div class="ref-table-wrap"><table><thead><tr><th>Member</th><th>Level</th><th>Active Positions</th><th>Staked HDC</th></tr></thead><tbody>'+
    (members.map(function(x){return '<tr><td>'+esc((x.first_name||'')+' '+(x.last_name||''))+'<div class="ref-muted">'+esc(x.referral_code||'')+'</div></td><td><span class="ref-pill">Level '+num(x.level,0)+'</span></td><td>'+num(x.active_positions,0)+'</td><td>'+hdc(x.stake_total)+'</td></tr>';}).join('')||'<tr><td colspan="4" class="ref-empty">No invited members yet.</td></tr>')+
   '</tbody></table></div></div>'+
   '<div class="ref-section-label">REWARD ACTIVITY</div>'+
   '<div class="ref-card"><h3>📊 Commission History</h3><div class="ref-table-wrap"><table><thead><tr><th>Date</th><th>Member</th><th>Level</th><th>Reward</th></tr></thead><tbody>'+
    (history.map(function(x){return '<tr><td>'+esc(x.payment_date||'—')+'</td><td>'+esc(x.staker_name||'Member')+'</td><td>Level '+num(x.level,0)+'</td><td><strong style="color:#9fe0b0">'+hdc(x.amount)+'</strong></td></tr>';}).join('')||'<tr><td colspan="4" class="ref-empty">No commission payments yet.</td></tr>')+
   '</tbody></table></div></div>';
 }catch(e){
  root.innerHTML='<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN</div><h2>REFERRAL CENTER</h2><p class="ref-muted">Your personal invitation dashboard.</p></div><button class="ref-back" type="button" data-ref-member-back>← Home</button></div><div class="ref-empty">Unable to load referral information: '+esc(e.message||e)+'</div>';
 }
}
function adminPage(){
 if(adminRoot)return adminRoot;
 adminRoot=document.createElement('section');adminRoot.id='hwcReferralAdminView';adminRoot.className='admin-view hwc-ref-page';adminRoot.hidden=true;
 var panel=$('adminPanel');if(panel)panel.appendChild(adminRoot);
 return adminRoot;
}
function adminHeader(title,sub){
 return '<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · CONTROL CENTER</div><h2>REFERRAL MANAGEMENT</h2><p class="ref-muted">'+esc(sub||'Manage the multi-level referral program.')+'</p></div><button class="ref-back" type="button" data-ref-admin-home>‹ Control Panel</button></div><div class="ref-card"><div class="ref-detail-top"><h3>'+esc(title)+'</h3><button class="ref-btn secondary" type="button" data-ref-admin-menu>All Referral Tools</button></div>';
}
function adminMenuHtml(){
 var items=[['leaders','♙','Referral Leaders','Detailed ranking by invited members, HDC earned and referral levels'],['blocked','⊘','Blocked Leaders','Review blocked leaders and their commission history'],['commission','⇧','Commission Settings','Manage unlimited commission levels, percentages and ON/OFF switches'],['stats','▥','All Statistics','Daily, weekly, monthly, yearly and total results'],['history','↻','Commission History','Review every HDC commission payment'],['members','♧','Referral Members','Search members and inspect their referral level'],['settings','⚙','Referral Settings','Enable or pause the referral program']];
 return '<div class="ref-grid">'+items.map(function(x){return '<button class="ref-menu-card" type="button" data-ref-admin-page="'+x[0]+'"><span class="ref-menu-icon">'+x[1]+'</span><span><strong>'+x[2]+'</strong><small>'+x[3]+'</small></span></button>';}).join('')+'</div>';
}
function showAdminHome(){
 var root=adminPage(),home=$('adminHome');
 if(home){home.hidden=true;home.style.display='none';}
 document.querySelectorAll('#adminPanel .admin-view').forEach(function(v){if(v!==root){v.hidden=true;v.style.display='none';}});
 root.hidden=false;root.style.display='block';
 root.innerHTML=adminHeader('Referral Management','All referral controls in one secure admin area.')+adminMenuHtml()+'</div>';
}
async function showAdminSection(page){
 var root=adminPage();
 if(page==='menu'){showAdminHome();return;}
 root.hidden=false;root.style.display='block';
 document.querySelectorAll('#adminPanel .admin-view').forEach(function(v){if(v!==root){v.hidden=true;v.style.display='none';}});
 var names={leaders:'Referral Leaders',blocked:'Blocked Leaders',commission:'Commission Settings',stats:'All Statistics',history:'Commission History',members:'Referral Members',settings:'Referral Settings'};
 root.innerHTML=adminHeader(names[page]||'Referral Management','Admin-only referral controls and reports.')+'<div class="ref-loading">Loading…</div></div>';
 try{
  if(page==='leaders')await renderLeaders(root);
  else if(page==='blocked')await renderBlocked(root);
  else if(page==='commission'||page==='settings')await renderCommissionSettings(root,page);
  else if(page==='stats')await renderStats(root);
  else if(page==='history')await renderHistory(root);
  else if(page==='members')await renderMembers(root);
 }catch(e){root.innerHTML=adminHeader(names[page]||'Referral Management')+'<div class="ref-empty">Unable to load this section: '+esc(e.message||e)+'</div></div>';}
}
async function renderLeaders(root,searchType,search){
 var config=await rpc('hwc_admin_referral_get_settings',{});
 window.hwcReferralAdminLevels=(config.levels||[]).map(function(x){return Number(x.level);}).sort(function(a,b){return a-b;});
 var data=await rpc('hwc_admin_referral_leaders',{p_search_type:searchType||'email',p_search:search||null});
 root.innerHTML=adminHeader('Referral Leaders','Top leaders ranked by invited members and HDC commission earned.')+
 '<div class="ref-row"><select id="hwcRefLeaderSearchType"><option value="email">Email Address</option><option value="name">Full Name</option><option value="referral">Referral Code</option></select><input id="hwcRefLeaderSearch" placeholder="Search name, email or referral code" value="'+esc(search||'')+'"><button class="ref-btn" type="button" data-ref-search-leaders>Search</button></div>'+
 '<div class="ref-table-wrap"><table><thead><tr><th>Leader</th><th>Total Invited</th><th>Active Invited</th>'+window.hwcReferralAdminLevels.map(function(n){return '<th>Level '+n+'</th>';}).join('')+'<th>Total HDC Earned</th><th>Paid</th><th>Pending</th><th>Joined</th><th>Status</th><th>Details</th></tr></thead><tbody>'+
 ((data||[]).map(function(x){var earned=Number(x.total_commission||0)+Number(x.pending_commission||0);return '<tr><td><strong>'+esc(x.full_name||'Leader')+'</strong><div class="ref-muted">'+esc(x.email||'')+'<br>'+esc(x.referral_code||'')+'</div></td><td>'+num(x.total_referrals,0)+'</td><td>'+num(x.active_referrals,0)+'</td>'+window.hwcReferralAdminLevels.map(function(n){return '<td>'+num((x.level_counts||{})[String(n)]||0,0)+'</td>';}).join('')+'<td>'+hdc(earned)+'</td><td>'+hdc(x.total_commission)+'</td><td>'+hdc(x.pending_commission)+'</td><td>'+esc(x.created_at?new Date(x.created_at).toLocaleDateString():'—')+'</td><td><span class="ref-pill '+(x.earnings_blocked?'off':'')+'">'+(x.earnings_blocked?'Blocked':'Active')+'</span></td><td><button class="ref-btn secondary" type="button" data-ref-leader="'+esc(x.user_id)+'">View</button><button class="ref-btn secondary" type="button" data-ref-leader-history="'+esc(x.user_id)+'">History</button></td></tr>';}).join('')||'<tr><td colspan="'+(9+window.hwcReferralAdminLevels.length)+'" class="ref-empty">No referral leaders found.</td></tr>')+
 '</tbody></table></div></div>';
 if($('hwcRefLeaderSearchType'))$('hwcRefLeaderSearchType').value=searchType||'email';
}
async function renderBlocked(root){
 var data=await rpc('hwc_admin_referral_blocked_leaders',{});
 root.innerHTML=adminHeader('Blocked Leaders','Blocked referral leaders, their invite totals, unpaid commission and full payment history.')+
 '<div class="ref-table-wrap"><table><thead><tr><th>Leader</th><th>Email</th><th>Referral Code</th><th>Total Invited</th><th>Paid HDC</th><th>Pending HDC</th><th>Commission History</th><th>Action</th></tr></thead><tbody>'+
 ((data||[]).filter(function(x){return x.earnings_blocked;}).map(function(x){return '<tr><td>'+esc(x.full_name||'Leader')+'</td><td>'+esc(x.email||'')+'</td><td>'+esc(x.referral_code||'')+'</td><td>'+num(x.total_referrals,0)+'</td><td>'+hdc(x.total_commission)+'</td><td>'+hdc(x.pending_commission)+'</td><td><button class="ref-btn secondary" type="button" data-ref-leader-history="'+esc(x.user_id)+'">View History</button></td><td><button class="ref-btn" type="button" data-ref-unblock="'+esc(x.user_id)+'">Unblock</button></td></tr>';}).join('')||'<tr><td colspan="8" class="ref-empty">No blocked leaders.</td></tr>')+
 '</tbody></table></div></div>';
}
async function renderLeaderHistory(root,id){
 var data=await rpc('hwc_admin_referral_leader_history',{p_user_id:id,p_limit:500});
 root.innerHTML=adminHeader('Leader Commission History','Complete commission payment history for this referral leader.')+
 '<div class="ref-table-wrap"><table><thead><tr><th>Date</th><th>Invited Member</th><th>Level</th><th>Position ID</th><th>HDC Paid</th><th>Transaction ID</th></tr></thead><tbody>'+
 ((data||[]).map(function(x){return '<tr><td>'+esc(x.date||'')+'</td><td>'+esc(x.staker_name||x.staker_id)+'</td><td>'+num(x.level,0)+'</td><td>'+esc(String(x.position_id||'').slice(0,12))+'</td><td>'+hdc(x.amount)+'</td><td>'+esc(String(x.transaction_id||'').slice(0,12))+'</td></tr>';}).join('')||'<tr><td colspan="6" class="ref-empty">No commission payments recorded for this leader.</td></tr>')+
 '</tbody></table></div></div>';
}
async function renderLeaderDetail(root,id){
 currentLeader=id;
 var d=await rpc('hwc_admin_referral_leader_detail',{p_user_id:id});
 root.innerHTML=adminHeader('Leader Details','Manage this leader, send a message or block referral earnings.')+
 '<div class="ref-card"><div class="ref-detail-top"><div><h3>'+esc(d.full_name||'Leader')+'</h3><div class="ref-muted">'+esc(d.email||'')+' · '+esc(d.referral_code||'')+'</div></div><span class="ref-pill '+(d.earnings_blocked?'off':'')+'">'+(d.earnings_blocked?'Earnings Blocked':'Earnings Active')+'</span></div>'+
 '<div class="ref-stats"><div class="ref-stat"><small>Total Referral Network</small><b>'+num(d.total_referrals,0)+'</b></div><div class="ref-stat"><small>Active Positions</small><b>'+num(d.active_positions,0)+'</b></div><div class="ref-stat"><small>Paid Commission</small><b>'+hdc(d.total_commission)+'</b></div><div class="ref-stat"><small>Pending Commission</small><b>'+hdc(d.pending_commission)+'</b></div></div>'+
 '<div class="ref-actions"><button class="ref-btn '+(d.earnings_blocked?'':'danger')+'" type="button" data-ref-toggle-leader="'+esc(id)+'" data-blocked="'+(!d.earnings_blocked)+'">'+(d.earnings_blocked?'Unblock Referral Earnings':'Block Referral Earnings')+'</button></div></div>'+
 '<div class="ref-card"><h3>Send Message to Leader</h3><form class="ref-message-form" id="hwcRefLeaderMessage"><input id="hwcRefMessageTitle" required maxlength="120" placeholder="Message title"><textarea id="hwcRefMessageBody" required maxlength="3000" rows="4" placeholder="Write your message"></textarea><button class="ref-btn" type="submit">Send Message</button></form></div>'+
 '<div class="ref-card"><h3>Direct Referral Members</h3><div class="ref-table-wrap"><table><thead><tr><th>Member</th><th>Referral Code</th><th>Level</th><th>Status</th><th>Active Positions</th></tr></thead><tbody>'+
 ((d.members||[]).map(function(m){return '<tr><td>'+esc(m.name||'Member')+'</td><td>'+esc(m.referral_code||'')+'</td><td>'+num(m.level,0)+'</td><td>'+esc(m.account_status||'—')+'</td><td>'+num(m.active_positions,0)+'</td></tr>';}).join('')||'<tr><td colspan="5" class="ref-empty">No referral members.</td></tr>')+
 '</tbody></table></div></div></div>';
}
async function renderLevels(root){
 var d=await rpc('hwc_admin_referral_get_settings',{});
 root.innerHTML=adminHeader('Level Control','Edit each level percentage and switch it ON or OFF. Rate changes apply to new staking positions; existing positions keep their saved rate.')+
 '<div class="ref-alert">Default rates: Level 1 = 5%, Level 2 = 4%, Level 3 = 3%, Level 4 = 2%, Level 5 = 1%.</div>'+
 '<div class="ref-card"><div class="ref-level-row"><strong>Level</strong><strong>Percent</strong><strong>Status</strong><strong>Action</strong></div>'+
 (d.levels||[]).map(function(x){return '<div class="ref-level-row"><strong>Level '+num(x.level,0)+'</strong><input type="number" min="0" max="100" step="0.0001" id="hwcRefPct'+x.level+'" value="'+esc(x.percent)+'"><label class="ref-switch"><input type="checkbox" id="hwcRefOn'+x.level+'" '+(x.enabled?'checked':'')+'> ON</label><button class="ref-btn" type="button" data-ref-save-level="'+x.level+'">Save</button></div>';}).join('')+
 '<div class="ref-actions"><button class="ref-btn secondary" type="button" data-ref-add-level>＋ Add Level</button></div><div id="hwcRefAddLevel" hidden><div class="ref-row"><input id="hwcRefNewLevel" type="number" min="1" step="1" placeholder="Level number"><input id="hwcRefNewPct" type="number" min="0" max="100" step="0.0001" placeholder="Commission %"><button class="ref-btn" type="button" data-ref-create-level>Add Level</button></div></div></div></div>';
}
async function renderCommissionSettings(root,page){
 var d=await rpc('hwc_admin_referral_get_settings',{});
 referralSettingsCache=d;
 if(page==='settings'){
  root.innerHTML=adminHeader('Referral Settings','Global controls for the referral program. The system switch pauses new schedules and payouts without deleting member or payment history.')+
   '<div class="ref-card"><h3>Program Status</h3><label class="ref-switch"><input type="checkbox" id="hwcRefSystemEnabled" '+(d.system_enabled?'checked':'')+'> Referral System ON</label><p class="ref-muted">OFF: no new referral commission schedules are created and payouts pause. ON: eligible active schedules can continue. Existing records are preserved.</p></div>'+
   '<div class="ref-card"><h3>Current Configuration</h3><div class="ref-table-wrap"><table><tbody><tr><th>Configured Commission Levels</th><td>'+num((d.levels||[]).length,0)+'</td></tr><tr><th>Highest Level Number</th><td>'+num((d.levels||[]).reduce(function(m,x){return Math.max(m,Number(x.level)||0);},0),0)+'</td></tr><tr><th>Distribution Mode</th><td>'+(d.distribution_enabled?'Daily':'One-time')+'</td></tr><tr><th>Distribution Days</th><td>'+num(d.distribution_days,0)+'</td></tr><tr><th>Commission Asset</th><td>HDC</td></tr><tr><th>Commission Basis</th><td>Eligible referral member HDC staking principal</td></tr></tbody></table></div></div>'+
   '<div class="ref-alert">Each level has its own percentage and ON/OFF switch. New levels can be added at any higher level number. Turning a level OFF does not erase historical payments.</div><div class="ref-actions"><button class="ref-btn" type="button" data-ref-save-system>Save Program Status</button></div></div>';
  return;
 }
 var levels=(d.levels||[]).slice().sort(function(a,b){return Number(a.level)-Number(b.level);});
 var maxLevel=levels.reduce(function(m,x){return Math.max(m,Number(x.level)||0);},0);
 root.innerHTML=adminHeader('Commission Settings','Manage unlimited commission levels, individual percentages and ON/OFF switches, plus distribution settings.')+
  '<div class="ref-card"><h3>Commission Levels</h3><p class="ref-muted">Each level has its own percentage and switch. Percentage changes apply to new staking positions; existing schedules keep their saved rate.</p><div class="ref-level-row"><strong>Level</strong><strong>Percent</strong><strong>Status</strong><strong>Action</strong></div>'+
  (levels.map(function(x){return '<div class="ref-level-row"><strong>Level '+num(x.level,0)+'</strong><input type="number" min="0" max="100" step="0.0001" id="hwcRefPct'+x.level+'" value="'+esc(x.percent)+'"><label class="ref-switch"><input type="checkbox" id="hwcRefOn'+x.level+'" '+(x.enabled?'checked':'')+'>'+ (x.enabled?'ON':'OFF')+'</label><button class="ref-btn" type="button" data-ref-save-level="'+x.level+'">Save</button></div>';}).join('')||'<p class="ref-empty">No commission levels configured.</p>')+
  '<div class="ref-actions"><button class="ref-btn secondary" type="button" data-ref-add-level>＋ Add Commission Level</button></div><div id="hwcRefAddLevel" hidden><div class="ref-row"><label class="ref-muted">Level number<input id="hwcRefNewLevel" type="number" min="1" max="32767" step="1" value="'+(maxLevel+1)+'"></label><label class="ref-muted">Commission percentage<input id="hwcRefNewPct" type="number" min="0" max="100" step="0.0001" value="0"></label><button class="ref-btn" type="button" data-ref-create-level>Add Level</button></div><p class="ref-muted">Add Level 6, 7, 8, 9, 10 or any later level. Level numbers must be unique.</p></div></div>'+
  '<div class="ref-card"><h3>Commission Distribution</h3><label class="ref-switch"><input type="checkbox" id="hwcRefDistributionEnabled" '+(d.distribution_enabled?'checked':'')+'> Daily Distribution ON</label><p class="ref-muted">ON: commission is distributed over the selected days. OFF: eligible commission is paid in one payment. This setting does not change the existing 360-day staking rule.</p><label class="ref-muted" for="hwcRefDays">Distribution Days (1–360)</label><input id="hwcRefDays" type="number" min="1" max="360" step="1" value="'+num(d.distribution_days,0)+'"><div class="ref-alert">New settings apply to newly created referral commission schedules. Existing schedules retain their saved configuration.</div></div>'+
  '<div class="ref-actions"><button class="ref-btn" type="button" data-ref-save-settings>Save Commission Settings</button></div></div>';
}
async function renderStats(root){
 var d=await rpc('hwc_admin_referral_stats',{p_period:'all'});
 root.innerHTML=adminHeader('All Statistics','Referral activity and HDC commissions by selected period.')+
 '<div class="ref-row"><select id="hwcRefStatsPeriod"><option value="all">All Time</option><option value="day">Today</option><option value="week">Last 7 Days</option><option value="month">This Month</option><option value="year">This Year</option></select><button class="ref-btn" type="button" data-ref-refresh-stats>Refresh</button></div><div id="hwcRefStatsContent">'+statsHtml(d)+'</div></div>';
}
function statsHtml(d){
 return '<div class="ref-stats"><div class="ref-stat"><small>Total Leaders</small><b>'+num(d.total_leaders,0)+'</b></div><div class="ref-stat"><small>Referral Members</small><b>'+num(d.referral_members,0)+'</b></div><div class="ref-stat"><small>Active Referrals</small><b>'+num(d.active_referrals,0)+'</b></div><div class="ref-stat"><small>Paid Commission</small><b>'+hdc(d.paid_commission)+'</b></div></div><div class="ref-card"><h3>Commission Summary</h3><div class="ref-table-wrap"><table><tbody><tr><th>Scheduled Commission</th><td>'+hdc(d.scheduled_commission)+'</td></tr><tr><th>Pending Commission</th><td>'+hdc(d.pending_commission)+'</td></tr><tr><th>Commission Paid Today</th><td>'+hdc(d.daily_commission)+' · '+num(d.daily_payments,0)+' payments</td></tr><tr><th>Paid This Year</th><td>'+hdc(d.year_payments)+'</td></tr></tbody></table></div></div>';
}
async function renderHistory(root){
 var data=await rpc('hwc_admin_referral_history',{p_limit:200});
 root.innerHTML=adminHeader('Commission History','Every completed referral reward payment recorded in HDC.')+
 '<div class="ref-table-wrap"><table><thead><tr><th>Date</th><th>Leader</th><th>Member</th><th>Level</th><th>Position</th><th>Amount</th></tr></thead><tbody>'+
 ((data||[]).map(function(x){return '<tr><td>'+esc(x.date||'')+'</td><td>'+esc(x.leader_name||x.leader_id)+'</td><td>'+esc(x.staker_name||x.staker_id)+'</td><td>'+num(x.level,0)+'</td><td>'+esc(String(x.position_id||'').slice(0,8))+'</td><td>'+hdc(x.amount)+'</td></tr>';}).join('')||'<tr><td colspan="6" class="ref-empty">No commission payments recorded.</td></tr>')+
 '</tbody></table></div></div>';
}
async function renderMembers(root,search,level){
 var levelConfig=await rpc('hwc_admin_referral_get_settings',{});
 var levelOptions=(levelConfig.levels||[]).map(function(x){return Number(x.level);}).sort(function(a,b){return a-b;});
 var data=await rpc('hwc_admin_referral_all_members',{p_search:search||null,p_level:level!==''&&level!=null?Number(level):null});
 root.innerHTML=adminHeader('Referral Members','All accounts with a referral code are listed here, including users who have not invited anyone yet.')+
 '<div class="ref-row"><input id="hwcRefMemberSearch" placeholder="Search name, email or referral code" value="'+esc(search||'')+'"><select id="hwcRefMemberLevel"><option value="">All Network Levels</option><option value="0" '+(String(level)==='0'?'selected':'')+'>Root / No Inviter</option>'+levelOptions.map(function(n){return '<option value="'+n+'" '+(String(level||'')===String(n)?'selected':'')+'>Network Level '+n+'</option>';}).join('')+'</select><button class="ref-btn" type="button" data-ref-search-members>Search</button></div>'+
 '<div class="ref-table-wrap"><table><thead><tr><th>Member</th><th>Email</th><th>Referral Code</th><th>Invited By</th><th>Network Level</th><th>Direct Invites</th><th>Total Network</th><th>Account Status</th><th>Active Positions</th><th>Staked HDC</th><th>Paid Commission</th><th>Pending Commission</th><th>Joined</th></tr></thead><tbody>'+
 ((data||[]).map(function(x){return '<tr><td>'+esc((x.first_name||'')+' '+(x.last_name||''))+'</td><td>'+esc(x.email||'')+'</td><td>'+esc(x.referral_code||'—')+'</td><td>'+esc(x.leader_name||'No inviter')+'<div class="ref-muted">'+esc(x.leader_email||'')+'</div></td><td>'+num(x.level_no,0)+'</td><td>'+num(x.direct_referrals,0)+'</td><td>'+num(x.total_network_referrals,0)+'</td><td>'+esc(x.account_status||'—')+'</td><td>'+num(x.active_positions,0)+'</td><td>'+hdc(x.active_staked_hdc)+'</td><td>'+hdc(x.paid_commission)+'</td><td>'+hdc(x.pending_commission)+'</td><td>'+esc(x.created_at?new Date(x.created_at).toLocaleDateString():'—')+'</td></tr>';}).join('')||'<tr><td colspan="13" class="ref-empty">No referral-enabled accounts found.</td></tr>')+
 '</tbody></table></div></div>';
}
document.addEventListener('click',function(e){
 var t=e.target&&e.target.closest?e.target.closest('button'):null;if(!t)return;
 if(t.matches('[data-action="Referral"]')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();showMemberPage();return;}
 if(t.matches('.dash-nav-btn')&&memberRoot&&memberRoot.classList.contains('active'))backMember();
 if(t.matches('.admin-nav-btn')){if(adminRoot){adminRoot.hidden=true;adminRoot.style.display='none';}return;}
 if(t.matches('[data-admin-open="referral"]')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();showAdminHome();return;}
 if(t.hasAttribute('data-ref-copy')){var inp=$('hwcMemberReferralLink');if(inp){inp.select();if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(inp.value).then(function(){say('Referral link copied.');}).catch(function(){document.execCommand('copy');say('Referral link copied.');});else{document.execCommand('copy');say('Referral link copied.');}}return;}
 if(t.hasAttribute('data-ref-member-back')){backMember();return;}
 if(adminRoot&&adminRoot.contains(t)){
  if(t.hasAttribute('data-ref-admin-home')){adminRoot.hidden=true;adminRoot.style.display='none';var h=$('adminHome');if(h){h.hidden=false;h.style.display='block';}return;}
  if(t.hasAttribute('data-ref-admin-menu')){showAdminHome();return;}
  if(t.hasAttribute('data-ref-admin-page')){showAdminSection(t.getAttribute('data-ref-admin-page'));return;}
  if(t.hasAttribute('data-ref-search-leaders')){renderLeaders(adminRoot,$('hwcRefLeaderSearchType').value,$('hwcRefLeaderSearch').value.trim());return;}
  if(t.hasAttribute('data-ref-search-members')){renderMembers(adminRoot,$('hwcRefMemberSearch').value.trim(),$('hwcRefMemberLevel').value);return;}
  if(t.hasAttribute('data-ref-leader')){renderLeaderDetail(adminRoot,t.getAttribute('data-ref-leader'));return;}
   if(t.hasAttribute('data-ref-leader-history')){renderLeaderHistory(adminRoot,t.getAttribute('data-ref-leader-history'));return;}
  if(t.hasAttribute('data-ref-unblock')){rpc('hwc_admin_referral_set_leader_block',{p_user_id:t.getAttribute('data-ref-unblock'),p_blocked:false,p_reason:null}).then(function(){say('Leader unblocked.');renderBlocked(adminRoot);}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-toggle-leader')){rpc('hwc_admin_referral_set_leader_block',{p_user_id:t.getAttribute('data-ref-toggle-leader'),p_blocked:t.dataset.blocked==='true',p_reason:t.dataset.blocked==='true'?'Blocked by administrator':null}).then(function(){say('Leader referral earnings updated.');renderLeaderDetail(adminRoot,currentLeader);}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-save-level')){var n=t.getAttribute('data-ref-save-level');rpc('hwc_admin_referral_save_level',{p_level:Number(n),p_percent:Number($('hwcRefPct'+n).value),p_enabled:$('hwcRefOn'+n).checked}).then(function(){say('Commission Level '+n+' saved.');showAdminSection('commission');}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-add-level')){$('hwcRefAddLevel').hidden=false;var field=$('hwcRefNewLevel');if(field)field.focus();return;}
  if(t.hasAttribute('data-ref-create-level')){var newLevel=Number($('hwcRefNewLevel').value),newPct=Number($('hwcRefNewPct').value);if(!Number.isInteger(newLevel)||newLevel<1||newLevel>32767||!Number.isFinite(newPct)||newPct<0||newPct>100){say('Enter a unique level number from 1 to 32767 and a percentage from 0 to 100.');return;}if((referralSettingsCache.levels||[]).some(function(x){return Number(x.level)===newLevel;})){say('That commission level already exists.');return;}rpc('hwc_admin_referral_save_level',{p_level:newLevel,p_percent:newPct,p_enabled:true}).then(function(){say('Commission Level '+newLevel+' added.');showAdminSection('commission');}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-save-system')){rpc('hwc_admin_referral_save_settings',{p_system_enabled:$('hwcRefSystemEnabled').checked,p_distribution_enabled:referralSettingsCache.distribution_enabled,p_days:referralSettingsCache.distribution_days}).then(function(){say('Referral program status saved.');renderCommissionSettings(adminRoot,'settings');}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-save-settings')){var days=Number($('hwcRefDays').value);if(!Number.isInteger(days)||days<1||days>360){say('Enter a whole number from 1 to 360 days.');return;}rpc('hwc_admin_referral_save_settings',{p_system_enabled:referralSettingsCache?referralSettingsCache.system_enabled:true,p_distribution_enabled:$('hwcRefDistributionEnabled').checked,p_days:days}).then(function(){say('Commission settings saved.');renderCommissionSettings(adminRoot,'commission');}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-refresh-stats')){renderStats(adminRoot);return;}
 }
},true);
document.addEventListener('change',function(e){
 if(e.target&&e.target.id==='hwcRefStatsPeriod'){
  rpc('hwc_admin_referral_stats',{p_period:e.target.value}).then(function(d){var host=$('hwcRefStatsContent');if(host)host.innerHTML=statsHtml(d);}).catch(function(x){say(x.message||x);});
 }
},true);
document.addEventListener('submit',function(e){
 if(e.target&&e.target.id==='hwcRefLeaderMessage'){
  e.preventDefault();var title=$('hwcRefMessageTitle').value.trim(),message=$('hwcRefMessageBody').value.trim();
  rpc('hwc_admin_referral_send_message',{p_user_id:currentLeader,p_title:title,p_message:message}).then(function(){say('Message sent to leader.');e.target.reset();}).catch(function(x){say(x.message||x);});
 }
},true);
var adminEntryObserver=null;
function installAdminEntry(){
 var home=$('adminHome');
 if(!home)return;
 /* The live Control Panel replaces .admin-menu with .hwc-admin-grid after login.
    Support both layouts and re-inject after the panel rebuilds its cards. */
 var menu=home.querySelector('.hwc-admin-grid')||home.querySelector('.admin-menu');
 if(!menu)return;
 if(!menu.querySelector('[data-admin-open="referral"]')){
  var modern=menu.classList.contains('hwc-admin-grid');
  var b=document.createElement('button');b.type='button';
  b.className=modern?'hwc-admin-option':'admin-menu-card';
  b.setAttribute('data-admin-open','referral');
  b.innerHTML=modern
   ?'<span class="ico">🔗</span><span><strong>Referral Management</strong><small>Detailed leaders, all referral members, unlimited commission levels and reports</small></span><span class="arrow">›</span>'
   :'<span class="admin-menu-icon">🔗</span><span class="admin-menu-copy"><strong>Referral Management</strong><small>Leaders, levels, commissions and statistics</small></span><span class="admin-chevron">›</span>';
  menu.appendChild(b);
 }
 var future=home.querySelector('.admin-future-space');if(future)future.hidden=true;
 if(!adminEntryObserver){
  adminEntryObserver=new MutationObserver(function(){installAdminEntry();});
  adminEntryObserver.observe(home,{childList:true,subtree:true});
 }
}
installAdminEntry();
window.addEventListener('hewad-admin-authorized',installAdminEntry);
window.addEventListener('hewad-admin-state-changed',installAdminEntry);
var adminNav=document.querySelector('.admin-nav-btn');
if(adminNav)adminNav.addEventListener('click',installAdminEntry);
console.info('HEWAD multi-level Referral module initialized.');
})();