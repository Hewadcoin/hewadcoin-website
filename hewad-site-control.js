/* HEWAD COIN — Site Control Center. Persistent owner-only controls and non-destructive availability gates. */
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

/* Member-facing availability gates. These only hide/disable existing controls;
   they never remove DOM nodes, alter records, or touch balances. */
var featureAliases={
 convert:['dashboard.convert'],ambassador:['dashboard.ambassador'],leaderboard:['dashboard.leaderboard'],'home page':['site.home'],homepage:['site.home'],'usdt balance':['site.wallet.usdt_balance'],'hdc balance':['site.wallet.hdc_balance'],'afn balance':['site.wallet.afn_balance'],'deposit history':['site.wallet.deposit.history'],'deposit approval':['site.wallet.deposit.approval'],'withdrawal requests':['site.wallet.withdraw.requests'],'profit distribution':['site.staking.profit'],'loss distribution':['site.staking.loss'],'maturity / unlock':['site.staking.unlock'],'level 1 rewards':['site.referral.level1'],'level 2 rewards':['site.referral.level2'],'level 3 rewards':['site.referral.level3'],'afn wallet':['dashboard.afn_wallet','site.wallet.afn_balance'],'withdrawal stats':['dashboard.withdrawal_stats','site.wallet.withdraw'],'transactions':['dashboard.transactions','site.wallet.history'],'social media':['dashboard.social_media'],wallet:['dashboard.wallet','site.wallet'],support:['dashboard.support','site.support'],profile:['dashboard.profile','site.profile'],
 deposit:['dashboard.deposit','site.wallet.deposit'], 'usdt deposit':['dashboard.deposit','site.wallet.deposit','site.wallet.deposit.usdt'],
 'afn deposit':['dashboard.deposit','site.wallet.deposit','site.wallet.deposit.afn'],
 withdraw:['dashboard.withdraw','site.wallet.withdraw'], 'usdt withdraw':['dashboard.withdraw','site.wallet.withdraw','site.wallet.withdraw.usdt'],
 'afn withdraw':['dashboard.withdraw','site.wallet.withdraw','site.wallet.withdraw.afn'],
 'hdc withdraw':['dashboard.withdraw','site.wallet.withdraw','site.wallet.withdraw.hdc'],
 'send hewad':['dashboard.send_hdc','site.wallet.send_hdc'],'send hdc':['dashboard.send_hdc','site.wallet.send_hdc'],
 staking:['dashboard.staking','site.staking'], 'create position':['site.staking.create'],'my positions':['site.staking.positions'],
 mining:['dashboard.mining','site.mining'], 'start mining':['site.mining.start'],'mining rewards':['site.mining.rewards'],
 referral:['dashboard.referral','site.referral'],'referral link':['site.referral.link'],
 gift:['dashboard.gift','site.gift'],'daily gift':['dashboard.gift','site.gift','site.gift.daily'],
 'gift code':['dashboard.gift','site.gift','site.gift.code'],
 'kyc verification':['site.profile.kyc'],'telegram bot':['site.profile.telegram'],
 'support tickets':['site.support.tickets'],'transaction history':['site.wallet.history'],register:['site.registration'],'sign up':['site.registration'],'create account':['site.registration'],login:['site.login'],'sign in':['site.login'],notifications:['site.notifications'],settings:['site.settings']
};
var configCache=Object.create(null),gateBusy=Object.create(null),configBatchQueue=Object.create(null),configBatchScheduled=false,configGeneration=0,registrationPending=Object.create(null),registeredFeatures=Object.create(null),ownerCheckPromise=null,ownerCheckedId=null,scanQueued=false;
function autoDashboardKey(value){
 var slug=String(value||'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'.').replace(/^\.+|\.+$/g,'').slice(0,70).replace(/\.+$/g,'');
 return slug?'dashboard.auto.'+slug:null;
}
function registerDashboardFeature(key,label){
 if(!key||!window.__HWC_SITE_CONTROL_OWNER__||registrationPending[key]||registeredFeatures[key])return;
 configCache[key]=configCache[key]||{status:'on'};
 registrationPending[key]=true;
 db.rpc('hwc_site_control_register_dashboard_feature',{p_feature_key:key,p_label:String(label||'New Dashboard Option').slice(0,80),p_description:'Automatically registered dashboard option'}).then(function(r){
  if(r.error)throw r.error;
  var data=r.data||{};
  registeredFeatures[key]=true;
  configCache[key]={status:data.status||'on',label:data.label||label};
  if(data.created&&section==='dashboard'){
   fetchRows().then(function(){if(section==='dashboard')listPage('dashboard');}).catch(function(err){console.warn('New dashboard option registered; list refresh deferred:',err);});
  }
 }).catch(function(err){
  console.warn('Automatic dashboard option registration failed:',key,err);
  delete configCache[key];
 }).finally(function(){delete registrationPending[key];});
}
function featureKeys(el){
 var labelNode=el.querySelector&&el.querySelector('.dash-tile-name');
 var rawLabel=String(labelNode?labelNode.textContent:(el.innerText||el.textContent||'')).replace(/\s+/g,' ').trim();
 var saved=el.getAttribute('data-hwc-sc-keys');
 if(saved){
  var savedKeys=saved.split(',').filter(Boolean);
  savedKeys.forEach(function(key){if(key.indexOf('dashboard.auto.')===0)registerDashboardFeature(key,rawLabel);});
  return savedKeys;
 }
 var actionRaw=String(el.getAttribute('data-action')||el.getAttribute('data-nav')||'').trim();
 var action=actionRaw.toLowerCase(),label=rawLabel.toLowerCase();
 var keys=featureAliases[action]||featureAliases[label]||null;
 if(keys){el.setAttribute('data-hwc-sc-keys',keys.join(','));return keys;}
 var dashboardTile=el.matches&&el.matches('.dash-grid .dash-tile')&&el.closest('#dashboard');
 if(dashboardTile&&window.__HWC_SITE_CONTROL_OWNER__){
  var key=autoDashboardKey(actionRaw||rawLabel);
  if(key){el.setAttribute('data-hwc-sc-keys',key);registerDashboardFeature(key,rawLabel||actionRaw);return [key];}
 }
 return null;
}
function flushFeatureConfigBatch(){
 configBatchScheduled=false;
 var keys=Object.keys(configBatchQueue);
 if(!keys.length)return;
 var waiting=configBatchQueue;
 configBatchQueue=Object.create(null);
 var generation=configGeneration;
 db.rpc('hwc_site_feature_configs',{p_feature_keys:keys}).then(function(r){
  if(r.error)throw r.error;
  var data=r.data||{};
  keys.forEach(function(key){
   var value=data[key]||{status:'off'};
   if(generation===configGeneration)configCache[key]=value;
   waiting[key](value);
  });
 }).catch(function(err){
  console.warn('Site Control batch state unavailable',err);
  keys.forEach(function(key){waiting[key]({status:'on'});});
 }).finally(function(){
  keys.forEach(function(key){delete gateBusy[key];});
  if(generation!==configGeneration)scheduleMemberScan();
 });
}
function getFeatureConfig(key){
 if(configCache[key])return Promise.resolve(configCache[key]);
 if(gateBusy[key])return gateBusy[key];
 var resolveGate;
 gateBusy[key]=new Promise(function(resolve){resolveGate=resolve;});
 configBatchQueue[key]=resolveGate;
 if(!configBatchScheduled){
  configBatchScheduled=true;
  Promise.resolve().then(flushFeatureConfigBatch);
 }
 return gateBusy[key];
}
function applyTile(el,status,config){
 if(!el||!el.isConnected)return;
 config=config||{};
 var nameNode=el.querySelector&&el.querySelector('.dash-tile-name');
 var iconNode=el.querySelector&&el.querySelector('.dash-tile-icon');
 var isAfnWallet=featureKeys(el).indexOf('dashboard.afn_wallet')!==-1 || String(nameNode&&nameNode.textContent||'').trim().toLowerCase()==='afn wallet';
 if(nameNode&&config.label&&nameNode.textContent!==String(config.label)){if(!nameNode.hasAttribute('data-hwc-sc-original-label'))nameNode.setAttribute('data-hwc-sc-original-label',nameNode.textContent||'');nameNode.textContent=config.label;}
 if(iconNode){
  if(isAfnWallet){
   /* AFN Wallet has a fixed SVG emblem. Do not apply a saved emoji first: doing so
      would replace the SVG on every observer scan and create an endless mutation loop. */
   var afnEmblem='<svg viewBox="0 0 64 64" width="34" height="34" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Afghanistan wallet emblem"><path d="M32 3 56 12v18c0 15-10 26-24 32C18 56 8 45 8 30V12z" fill="#17202b" stroke="#f2cf70" stroke-width="3"/><path d="M11 15h42v9H11z" fill="#17202b"/><path d="M10 24h44v10H10z" fill="#b8323c"/><path d="M10 34h44v10H10z" fill="#237a50"/><path d="M32 17v5m-9 10h18m-15 0v8m12-8v8m-19 2h26m-21 0v5m16-5v5" fill="none" stroke="#fff7df" stroke-width="2.2" stroke-linecap="round"/><path d="M25 32q7-12 14 0" fill="none" stroke="#fff7df" stroke-width="2.2"/><circle cx="32" cy="31" r="2" fill="#fff7df"/></svg>';
   if(iconNode.innerHTML!==afnEmblem)iconNode.innerHTML=afnEmblem;
   if(iconNode.hasAttribute('data-hwc-sc-original-icon'))iconNode.removeAttribute('data-hwc-sc-original-icon');
   if(iconNode.getAttribute('aria-label')!=='Afghanistan wallet emblem')iconNode.setAttribute('aria-label','Afghanistan wallet emblem');
  }else{
   if(config.icon&&iconNode.textContent!==String(config.icon)){if(!iconNode.hasAttribute('data-hwc-sc-original-icon'))iconNode.setAttribute('data-hwc-sc-original-icon',iconNode.textContent||'');iconNode.textContent=config.icon;}
   else if(iconNode.hasAttribute('data-hwc-sc-original-icon')){var originalIcon=iconNode.getAttribute('data-hwc-sc-original-icon')||'';if(iconNode.textContent!==originalIcon)iconNode.textContent=originalIcon;iconNode.removeAttribute('data-hwc-sc-original-icon');}
  }
 }
 if(config.coming_soon_message)el.setAttribute('data-hwc-sc-message',config.coming_soon_message);else el.removeAttribute('data-hwc-sc-message');
 if(status==='off'){
  if(!el.hasAttribute('data-hwc-sc-original-display')){
   el.setAttribute('data-hwc-sc-original-display',el.style.getPropertyValue('display'));
   el.setAttribute('data-hwc-sc-original-priority',el.style.getPropertyPriority('display'));
  }
  el.setAttribute('data-hwc-sc-hidden','1');el.style.setProperty('display','none','important');
  el.removeAttribute('data-hwc-sc-coming');
 }else{
  if(el.getAttribute('data-hwc-sc-hidden')==='1'){
   var original=el.getAttribute('data-hwc-sc-original-display')||'';
   var priority=el.getAttribute('data-hwc-sc-original-priority')||'';
   if(original)el.style.setProperty('display',original,priority);else el.style.removeProperty('display');
   el.removeAttribute('data-hwc-sc-hidden');el.removeAttribute('data-hwc-sc-original-display');el.removeAttribute('data-hwc-sc-original-priority');
  }
  if(status==='coming_soon')el.setAttribute('data-hwc-sc-coming','1');else el.removeAttribute('data-hwc-sc-coming');
 }
}
function scanMemberControls(){
 var nodes=document.querySelectorAll('button,a,[role="button"],.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card');
 nodes.forEach(function(el){
  if(el.closest('#adminPanel,#hwcAdminGift,#hwcSiteControl'))return;
  var keys=featureKeys(el);if(!keys)return;
  Promise.all(keys.map(getFeatureConfig)).then(function(configs){
   var states=configs.map(function(c){return c.status||'off';});
   var effective=states.indexOf('off')>=0?'off':states.indexOf('coming_soon')>=0?'coming_soon':'on';
   applyTile(el,effective,keys[0]&&keys[0].indexOf('dashboard.')===0?configs[0]:configs[configs.length-1]);
  });
 });
}
function installMemberGates(){
 var style=document.createElement('style');style.id='hwc-site-control-member-style';
 style.textContent='[data-hwc-sc-coming="1"]{position:relative!important;opacity:.78!important;cursor:not-allowed!important}[data-hwc-sc-coming="1"]:after{content:"COMING SOON";display:inline-block;margin-inline-start:8px;padding:3px 7px;border-radius:20px;background:#49391b;color:#f2d27d;font-size:9px;font-weight:900;letter-spacing:.5px;vertical-align:middle}[data-hwc-sc-coming="1"]{pointer-events:auto!important}';
 document.head.appendChild(style);
 scanMemberControls();
 /* Only dashboard DOM changes can introduce dynamic feature tiles. Avoid
    rescanning the entire document for unrelated modal, wallet, or language updates. */
 var gateRoot=document.getElementById('dashboard')||document.body;
 var observer=new MutationObserver(function(records){
  var relevant=false;
  for(var i=0;i<records.length&&!relevant;i++){
   var record=records[i],target=record.target;
   if(record.type==='attributes'){
    relevant=record.attributeName==='data-action'&&target&&target.nodeType===1;
    continue;
   }
   if(record.type!=='childList')continue;
   if(target&&target.nodeType===1&&target.closest&&target.closest('button,a,[role="button"],.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card')){
    relevant=true;continue;
   }
   for(var n=0;n<record.addedNodes.length;n++){
    var node=record.addedNodes[n];
    if(node.nodeType!==1)continue;
    if((node.matches&&node.matches('button,a,[role="button"],.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card'))||
       (node.querySelector&&node.querySelector('button,a,[role="button"],.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card'))){
     relevant=true;break;
    }
   }
  }
  if(relevant)scheduleMemberScan();
 });
 observer.observe(gateRoot,{childList:true,subtree:true,attributes:true,attributeFilter:['data-action']});
 window.addEventListener('hewad-site-control-updated',function(){configGeneration++;configCache=Object.create(null);scheduleMemberScan();});
 window.addEventListener('click',function(e){
  var node=e.target&&(e.target.nodeType===1?e.target:e.target.parentElement);
  var el=node&&node.closest?node.closest('button,a,[role="button"],.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card'):null;
  if(!el||el.closest('#adminPanel,#hwcAdminGift,#hwcSiteControl'))return;
  var keys=featureKeys(el);if(!keys)return;
  /* Never hold up a member click while a network request is pending.
     The background scanner preloads settings; until then, let the app work normally. */
  var configs=keys.map(function(key){return configCache[key];});
  if(configs.some(function(config){return !config;}))return;
  var states=configs.map(function(config){return config.status||'off';});
  var effective=states.indexOf('off')>=0?'off':states.indexOf('coming_soon')>=0?'coming_soon':'on';
  var config=(keys[0]&&keys[0].indexOf('dashboard.')===0?configs[0]:configs[configs.length-1])||{};
  if(effective==='on')return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  applyTile(el,effective,config);
  if(effective==='coming_soon')say('COMING SOON — '+(config.coming_soon_message||'This feature is coming soon.'));
 },true);
}
function home(){
 var h=host();section='home';h.innerHTML='<button class="sc-back" data-sc="exit">‹ Control Panel</button><div class="sc-hero"><div class="sc-tag">HEWAD COIN · ADMIN AUTHORITY</div><h2>SITE CONTROL</h2><div class="sc-muted">Control dashboard modules, website systems and individual features. Changes are saved with an administrator audit record.</div></div><div class="sc-grid"><button class="sc-card" data-sc="dashboard"><b>▦ Dashboard Control</b><small>Manage dashboard menu and dashboard features</small></button><button class="sc-card" data-sc="site"><b>⚙ Site Control</b><small>Manage website systems and their internal features</small></button><button class="sc-card" data-sc="future_open"><b>◷ Future Open Options</b><small>All features currently marked Coming Soon</small></button><button class="sc-card" data-sc="future_closed"><b>▣ Future Closed Options</b><small>All features currently switched OFF</small></button><button class="sc-card" data-sc-history="1"><b>◷ Change History</b><small>Review saved changes and restore previous settings</small></button></div>';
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
 var children=rows.filter(function(x){return x.parent_key===key;}).sort(function(a,b){return a.sort_order-b.sort_order||a.label.localeCompare(b.label);});
 var h=host();h.innerHTML='<button class="sc-back" data-sc="'+esc(item.scope)+'">‹ Back</button><div class="sc-hero"><div class="sc-tag">'+esc(item.scope.toUpperCase())+' CONTROL</div><h2>'+esc(item.label)+'</h2><div class="sc-muted">'+esc(item.description)+'</div></div><div class="sc-panel"><label>Feature Name</label><input id="scLabel" maxlength="80" value="'+esc(item.label)+'"><label>Description</label><input id="scDescription" maxlength="240" value="'+esc(item.description)+'"><label>Icon (emoji or short text)</label><input id="scIcon" maxlength="12" value="'+esc(item.settings&&item.settings.icon||'')+'"><label>Master / Feature Status</label><select id="scStatus"><option value="on" '+(item.status==='on'?'selected':'')+'>ON — Enabled</option><option value="off" '+(item.status==='off'?'selected':'')+'>OFF — Hidden / Disabled</option><option value="coming_soon" '+(item.status==='coming_soon'?'selected':'')+'>COMING SOON — Visible but unavailable</option></select><label>Coming Soon message</label><input id="scMessage" maxlength="240" value="'+esc(item.settings&&item.settings.coming_soon_message||'This feature is coming soon.')+'"><p class="sc-muted">OFF hides the feature from members. COMING SOON keeps it visible and shows the configured message. A master OFF/COMING SOON state overrides its children without erasing their saved settings.</p><button type="button" class="sc-save" data-sc-save="'+esc(key)+'">Save Changes</button></div>'+(children.length?'<div class="sc-panel"><h2>Internal Options</h2>'+children.map(function(c){return '<div class="sc-row"><b>'+esc(c.label)+'</b> <span class="sc-tag">'+statusText(c.status)+'</span><p class="sc-muted">'+esc(c.description)+'</p><button class="sc-save" data-sc-feature="'+esc(c.feature_key)+'">Manage Option</button></div>';}).join('')+'</div>':'');
 show('hwcSiteControl');
}
function futurePage(kind){
 section=kind;var h=host();var target=kind==='future_open'?'coming_soon':'off';var list=rows.filter(function(x){return x.status===target;});
 h.innerHTML='<button class="sc-back" data-sc="home">‹ Site Control</button><div class="sc-hero"><h2>'+(kind==='future_open'?'FUTURE OPEN OPTIONS':'FUTURE CLOSED OPTIONS')+'</h2><div class="sc-muted">Automatically collected from Dashboard Control and Site Control.</div></div><div class="sc-panel">'+(list.length?list.map(function(x){return '<div class="sc-row"><b>'+esc(x.label)+'</b> <span class="sc-tag">'+statusText(x.status)+'</span><p class="sc-muted">'+esc(x.feature_key)+' · '+esc(x.scope.toUpperCase())+'</p><button class="sc-save" data-sc-feature="'+esc(x.feature_key)+'">Manage / Change</button></div>';}).join(''):'<p class="sc-muted">No options in this list.</p>')+'</div>';
 show('hwcSiteControl');
}
function historyPage(){section='history';var h=host();h.innerHTML='<button class="sc-back" data-sc="home">‹ Site Control</button><div class="sc-hero"><h2>CHANGE HISTORY</h2><div class="sc-muted">Every administrator change is recorded. Restore returns the feature to the state saved immediately before that change.</div></div><div class="sc-panel" id="scHistoryList"><p class="sc-muted">Loading history…</p></div>';show('hwcSiteControl');db.rpc('hwc_site_control_history',{p_feature_key:null}).then(function(r){if(r.error)throw r.error;var items=Array.isArray(r.data)?r.data:[];var box=$('scHistoryList');if(!box)return;box.innerHTML=items.length?items.map(function(a){var stamp=a.changed_at?new Date(a.changed_at).toLocaleString():'—';return '<div class="sc-row"><b>'+esc(a.feature_key)+'</b><p class="sc-muted">'+esc(statusText(a.old_status||'on'))+' → '+esc(statusText(a.new_status))+' · '+esc(stamp)+'</p><button class="sc-save" data-sc-restore="'+Number(a.id)+'">Restore Previous State</button></div>';}).join(''):'<p class="sc-muted">No changes have been recorded yet.</p>';}).catch(function(e){var box=$('scHistoryList');if(box)box.innerHTML='<p class="sc-muted">'+esc(e.message||'Could not load history.')+'</p>';});}
function refresh(){return fetchRows().then(function(){if(section==='dashboard'||section==='site')listPage(section);else if(section==='future_open'||section==='future_closed')futurePage(section);else if(section==='history')historyPage();else if(section==='detail'&&selected)detail(selected);else home();});}
var saving=false;
function save(key,button){
 if(saving)return Promise.resolve();
 var item=rows.find(function(x){return x.feature_key===key;});if(!item)return Promise.resolve();
 var status=$('scStatus');if(!status){say('Could not read the selected feature status.');return Promise.resolve();}
 saving=true;
 if(button){button.disabled=true;button.textContent='Saving…';}
 var settings=Object.assign({},item.settings||{},{label:($('scLabel')&&$('scLabel').value.trim())||item.label,description:($('scDescription')&&$('scDescription').value.trim())||item.description,icon:$('scIcon')?$('scIcon').value.trim():'',coming_soon_message:($('scMessage')&&$('scMessage').value.trim())||'This feature is coming soon.'});
 return db.rpc('hwc_site_control_set',{p_feature_key:key,p_status:status.value,p_settings:settings}).then(function(r){
  if(r.error)throw r.error;
  configCache=Object.create(null);
  window.dispatchEvent(new Event('hewad-site-control-updated'));
  say('Saved successfully.');
  return refresh().catch(function(refreshError){
   console.warn('Site Control saved, but screen refresh failed:',refreshError);
   say('Saved successfully. Reopen Site Control to refresh the displayed settings.');
  });
 }).catch(function(e){
  console.error('Site Control save failed:',e);
  say('Save failed: '+(e.message||'Please try again.'));
 }).finally(function(){
  saving=false;
  if(button&&button.isConnected){button.disabled=false;button.textContent='Save Changes';}
 });
}
document.addEventListener('click',function(e){
 var b=e.target.closest('[data-sc],[data-sc-feature],[data-sc-save],[data-sc-history],[data-sc-restore]');if(!b)return;
 var action=b.getAttribute('data-sc');
 if(action==='exit'){e.preventDefault();var h=host();h.hidden=true;h.style.display='none';var homeEl=$('adminHome');if(homeEl){homeEl.hidden=false;homeEl.style.display='block';}return;}
 if(action){e.preventDefault();if(action==='home')home();else if(action==='dashboard'||action==='site')listPage(action);else if(action==='future_open'||action==='future_closed')futurePage(action);return;}
 if(b.hasAttribute('data-sc-history')){e.preventDefault();historyPage();return;}
 var restoreId=b.getAttribute('data-sc-restore');if(restoreId){e.preventDefault();db.rpc('hwc_site_control_restore',{p_audit_id:Number(restoreId)}).then(function(r){if(r.error)throw r.error;say('Previous settings restored.');configCache=Object.create(null);window.dispatchEvent(new Event('hewad-site-control-updated'));return refresh();}).catch(function(err){console.error('Site Control restore failed:',err);say(err.message||'Could not restore settings.');});return;}
 var feature=b.getAttribute('data-sc-feature');if(feature){e.preventDefault();detail(feature);return;}
 var key=b.getAttribute('data-sc-save');if(key){e.preventDefault();save(key,b);}
},true);
function addEntry(){
 if(window.__HWC_SITE_CONTROL_OWNER__!==true)return;
 var homeNode=$('adminHome');var grid=homeNode&&(homeNode.querySelector('.hwc-admin-grid')||homeNode.querySelector('.admin-menu'));if(!grid||$('hwcSiteControlEntry'))return;
 var b=document.createElement('button');b.type='button';b.id='hwcSiteControlEntry';b.className='admin-menu-card';b.innerHTML='<span class="admin-menu-icon">⚙</span><span class="admin-menu-copy"><strong>Site Control</strong><small>Dashboard, website modules and feature availability</small></span><span class="admin-chevron">›</span>';
 b.addEventListener('click',function(){fetchRows().then(home).catch(function(err){console.error(err);say(err.message||'Site Control access denied.');});});grid.appendChild(b);
}
function scheduleMemberScan(){if(scanQueued)return;scanQueued=true;(window.requestAnimationFrame||function(fn){return window.setTimeout(fn,16);})(function(){scanQueued=false;scanMemberControls();});}
function verifyOwnerAndAddEntry(){
 if(!db||!db.auth||!db.auth.getUser)return Promise.resolve();
 if(ownerCheckPromise)return ownerCheckPromise;
 ownerCheckPromise=db.auth.getUser().then(function(r){
  var user=r&&r.data&&r.data.user,uid=user&&user.id,email=user&&user.email;
  var isOwner=String(email||'').toLowerCase()==='hewadcoin@gmail.com'&&uid==='2d92f1b7-5134-4026-837f-fb3056923a04';
  window.__HWC_SITE_CONTROL_OWNER__=isOwner;ownerCheckedId=uid||null;
  if(isOwner){addEntry();scheduleMemberScan();}
 }).catch(function(e){console.warn('Site Control owner check failed:',e);}).finally(function(){ownerCheckPromise=null;});
 return ownerCheckPromise;
}
function start(){
 if(!db||!db.rpc||!db.auth||!db.auth.getUser)return;
 installMemberGates();verifyOwnerAndAddEntry();
 window.addEventListener('hewad-admin-authorized',verifyOwnerAndAddEntry);
 if(db.auth.onAuthStateChange)db.auth.onAuthStateChange(function(_event,session){
  var uid=session&&session.user&&session.user.id;
  if(uid&&uid===ownerCheckedId){if(window.__HWC_SITE_CONTROL_OWNER__)addEntry();return;}
  ownerCheckedId=null;if(uid)verifyOwnerAndAddEntry();else window.__HWC_SITE_CONTROL_OWNER__=false;
 });
 var adminHome=$('adminHome');
 var obs=new MutationObserver(function(){
  if(!window.__HWC_SITE_CONTROL_OWNER__)return;
  addEntry();
 });
 if(adminHome)obs.observe(adminHome,{childList:true,subtree:true});
 else obs.observe(document.body,{childList:true,subtree:true});
 window.addEventListener('focus',function(){if(window.__HWC_SITE_CONTROL_OWNER__)addEntry();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
console.info('HEWAD Site Control UI initialized.');
})();