/* HEWAD COIN — Site Control Center. Persisted admin controls; feature execution gates are rolled out separately. */
(function(){
'use strict';
if(window.__HWC_SITE_CONTROL__)return;window.__HWC_SITE_CONTROL__=true;
var db=(typeof hwcSupabase!=='undefined'?hwcSupabase:null)||window.hwcSupabase||window.supabase;
var $=function(id){return document.getElementById(id);};
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var say=function(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);};
var rows=[],root=null,section='home',selected=null;
var style=document.createElement('style');style.id='hwc-site-control-style';style.textContent=
'#hwcSiteControl{padding:4px 0 24px;color:#f5f2e8}#hwcSiteControl .sc-hero{padding:17px;border:1px solid #665126;border-radius:16px;background:radial-gradient(circle at 90% 0%,#55421d 0,transparent 48%),linear-gradient(135deg,#20232a,#111319);margin:10px 0}#hwcSiteControl h2{color:#f0cf78;font-size:19px;margin:8px 0 12px}#hwcSiteControl .sc-muted{color:#aeb0b8;font-size:11px;line-height:1.55}#hwcSiteControl .sc-grid{display:grid;grid-template-columns:1fr;gap:9px;margin:12px 0}#hwcSiteControl .sc-card{padding:13px;border:1px solid #51452d;border-radius:13px;background:linear-gradient(135deg,#1b1d23,#121419);color:#f7f3e8;text-align:left;width:100%}#hwcSiteControl .sc-card b{display:block;font-size:13px}#hwcSiteControl .sc-card small{display:block;color:#aeb0b8;font-size:10px;margin-top:5px}#hwcSiteControl .sc-back{border:0;background:transparent;color:#edc75d;padding:8px 0;font-weight:800}#hwcSiteControl .sc-row{padding:12px 0;border-bottom:1px solid #34363d}#hwcSiteControl .sc-row:last-child{border-bottom:0}#hwcSiteControl select,#hwcSiteControl input{box-sizing:border-box;width:100%;padding:10px;border-radius:9px;border:1px solid #494b51;background:#0c0e12;color:#fff;margin:6px 0 10px}#hwcSiteControl button.sc-save{border:0;border-radius:9px;padding:10px 13px;background:#d8ad3e;color:#241900;font-weight:850}#hwcSiteControl .sc-tag{display:inline-block;padding:4px 8px;border-radius:20px;background:#3a321e;color:#f2d27d;font-size:9px}#hwcSiteControl .sc-panel{padding:13px;margin:10px 0;border:1px solid #39332a;border-radius:13px;background:#15171c}@media(min-width:620px){#hwcSiteControl .sc-grid{grid-template-columns:1fr 1fr}}';
document.head.appendChild(style);
function host(){if(root)return root;root=$('hwcSiteControl');if(!root){root=document.createElement('section');root.id='hwcSiteControl';root.className='admin-view';root.hidden=true;root.style.display='none';var p=$('adminPanel');if(p)p.appendChild(root);}return root;}
function show(id){['adminHome','adminUsers','adminKyc','adminKycList','adminNotifications','hwcAdminRates','hwcAdminRequests','hwcAdminBalance','hwcAdminGift','hwcAdminManagement','hwcAdminDepositPage','hwcSiteControl'].forEach(function(k){var e=$(k);if(e){e.hidden=k!==id;e.style.display=k===id?'block':'none';}});}
function statusText(s){return s==='on'?'ON':s==='off'?'OFF':'COMING SOON';}
function fetchRows(){return db.rpc('hwc_site_control_list').then(function(r){if(r.error)throw r.error;rows=Array.isArray(r.data)?r.data:[];return rows;});}
function home(){
 var h=host();section='home';h.innerHTML='<button class="sc-back" data-sc="exit">‹ Control Panel</button><div class="sc-hero"><div class="sc-tag">HEWAD COIN · ADMIN AUTHORITY</div><h2>SITE CONTROL</h2><div class="sc-muted">Control dashboard modules, website systems and individual features. Changes are saved with an administrator audit record.</div></div><div class="sc-grid"><button class="sc-card" data-sc="dashboard"><b>▦ Dashboard Control</b><small>Manage dashboard menu and dashboard features</small></button><button class="sc-card" data-sc="site"><b>⚙ Site Control</b><small>Manage website systems and their internal features</small></button><button class="sc-card" data-sc="future_open"><b>◷ Future Open Options</b><small>All features currently marked Coming Soon</small></button><button class="sc-card" data-sc="future_closed"><b>▣ Future Closed Options</b><small>All features currently switched OFF</small></button></div>';
 show('hwcSiteControl');
}
function listPage(scope){
 section=scope;var h=host();var list=rows.filter(function(x){return x.scope===scope;});
 var roots=list.filter(function(x){return !x.parent_key;});
 h.innerHTML='<button class="sc-back" data-sc="home">‹ Site Control</button><div class="sc-hero"><h2>'+(scope==='dashboard'?'DASHBOARD CONTROL':'SITE CONTROL')+'</h2><div class="sc-muted">Select a main section to manage its master switch and individual internal options.</div></div><div class="sc-grid">'+roots.map(function(x){return '<button class="sc-card" data-sc-feature="'+esc(x.feature_key)+'"><b>'+esc(x.label)+'</b><small>'+esc(x.description)+' · '+statusText(x.status)+'</small></button>';}).join('')+'</div>';
 show('hwcSiteControl');
}
function detail(key){
 selected=key;section='detail';var item=rows.find(function(x){return x.feature_key===key;});if(!item)return;
 var children=rows.filter(function(x){return x.parent_key===key;});
 var h=host();h.innerHTML='<button class="sc-back" data-sc="'+esc(item.scope)+'">‹ Back</button><div class="sc-hero"><div class="sc-tag">'+esc(item.scope.toUpperCase())+' CONTROL</div><h2>'+esc(item.label)+'</h2><div class="sc-muted">'+esc(item.description)+'</div></div><div class="sc-panel"><label>Master / Feature Status</label><select id="scStatus"><option value="on" '+(item.status==='on'?'selected':'')+'>ON — Enabled</option><option value="off" '+(item.status==='off'?'selected':'')+'>OFF — Hidden / Disabled</option><option value="coming_soon" '+(item.status==='coming_soon'?'selected':'')+'>COMING SOON — Visible but unavailable</option></select><label>Coming Soon message</label><input id="scMessage" maxlength="240" value="'+esc(item.settings&&item.settings.coming_soon_message||'This feature is coming soon.')+'"><p class="sc-muted">OFF hides the feature from members. COMING SOON keeps it visible and shows the configured message. A master OFF/COMING SOON state overrides its children without erasing their saved settings.</p><button class="sc-save" data-sc-save="'+esc(key)+'">Save Changes</button></div>'+(children.length?'<div class="sc-panel"><h2>Internal Options</h2>'+children.map(function(c){return '<div class="sc-row"><b>'+esc(c.label)+'</b> <span class="sc-tag">'+statusText(c.status)+'</span><p class="sc-muted">'+esc(c.description)+'</p><button class="sc-save" data-sc-feature="'+esc(c.feature_key)+'">Manage Option</button></div>';}).join('')+'</div>':'');
 show('hwcSiteControl');
}
function futurePage(kind){
 section=kind;var h=host();var target=kind==='future_open'?'coming_soon':'off';var list=rows.filter(function(x){return x.status===target;});
 h.innerHTML='<button class="sc-back" data-sc="home">‹ Site Control</button><div class="sc-hero"><h2>'+(kind==='future_open'?'FUTURE OPEN OPTIONS':'FUTURE CLOSED OPTIONS')+'</h2><div class="sc-muted">Automatically collected from Dashboard Control and Site Control.</div></div><div class="sc-panel">'+(list.length?list.map(function(x){return '<div class="sc-row"><b>'+esc(x.label)+'</b> <span class="sc-tag">'+statusText(x.status)+'</span><p class="sc-muted">'+esc(x.feature_key)+' · '+esc(x.scope.toUpperCase())+'</p><button class="sc-save" data-sc-feature="'+esc(x.feature_key)+'">Manage / Change</button></div>';}).join(''):'<p class="sc-muted">No options in this list.</p>')+'</div>';
 show('hwcSiteControl');
}
function refresh(){return fetchRows().then(function(){if(section==='dashboard'||section==='site')listPage(section);else if(section==='future_open'||section==='future_closed')futurePage(section);else if(section==='detail'&&selected)detail(selected);else home();});}
function save(key){
 var item=rows.find(function(x){return x.feature_key===key;});if(!item)return;
 var settings=Object.assign({},item.settings||{},{coming_soon_message:($('scMessage')&&$('scMessage').value.trim())||'This feature is coming soon.'});
 return db.rpc('hwc_site_control_set',{p_feature_key:key,p_status:$('scStatus').value,p_settings:settings}).then(function(r){
  if(r.error)throw r.error;say('Site Control setting saved.');return refresh();
 }).catch(function(e){console.error('Site Control save failed:',e);say(e.message||'Could not save Site Control setting.');});
}
document.addEventListener('click',function(e){
 var b=e.target.closest('[data-sc],[data-sc-feature],[data-sc-save]');if(!b)return;
 var action=b.getAttribute('data-sc');
 if(action==='exit'){e.preventDefault();var h=host();h.hidden=true;h.style.display='none';var homeEl=$('adminHome');if(homeEl){homeEl.hidden=false;homeEl.style.display='block';}return;}
 if(action){e.preventDefault();if(action==='home')home();else if(action==='dashboard'||action==='site')listPage(action);else if(action==='future_open'||action==='future_closed')futurePage(action);return;}
 var feature=b.getAttribute('data-sc-feature');if(feature){e.preventDefault();detail(feature);return;}
 var key=b.getAttribute('data-sc-save');if(key){e.preventDefault();save(key);}
},true);
function addEntry(){
 if(window.__HWC_SITE_CONTROL_OWNER__!==true)return;
 var grid=$('adminHome')&&$('adminHome').querySelector('.hwc-admin-grid');if(!grid||$('hwcSiteControlEntry'))return;
 var b=document.createElement('button');b.type='button';b.id='hwcSiteControlEntry';b.className='hwc-admin-option';b.innerHTML='<span class="ico">⚙</span><span><strong>Site Control</strong><small>Dashboard, website modules and feature availability</small></span><span class="arrow">›</span>';
 b.addEventListener('click',function(){fetchRows().then(home).catch(function(err){console.error(err);say(err.message||'Site Control access denied.');});});grid.appendChild(b);
}
function start(){if(!db||!db.rpc||!db.auth||!db.auth.getUser)return;db.auth.getUser().then(function(r){var email=r&&r.data&&r.data.user&&r.data.user.email;var uid=r&&r.data&&r.data.user&&r.data.user.id;window.__HWC_SITE_CONTROL_OWNER__=String(email||'').toLowerCase()==='hewadcoin@gmail.com'&&uid==='2d92f1b7-5134-4026-837f-fb3056923a04';if(!window.__HWC_SITE_CONTROL_OWNER__)return;addEntry();var obs=new MutationObserver(addEntry);obs.observe(document.getElementById('adminHome')||document.body,{childList:true,subtree:true});window.addEventListener('hewad-admin-authorized',addEntry);}).catch(function(e){console.warn('Site Control owner check failed:',e);});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
console.info('HEWAD Site Control UI initialized.');
})();