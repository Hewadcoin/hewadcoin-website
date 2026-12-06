/* HEWAD COIN mobile navigation and separated staking views.
   UI routing only: existing financial modules and Supabase operations remain the source of truth. */
(function(){
'use strict';
var nav=document.querySelector('.dash-bottom-nav');
var dash=document.getElementById('dashboard');
if(!nav||!dash||nav.dataset.hwcRedesigned==='1')return;
/* Keep the primary navigation outside the scrolling dashboard tree. This prevents
   transformed/scrolling dashboard containers from moving or clipping the fixed bar. */
document.body.appendChild(nav);
/* Once the authenticated dashboard has appeared, keep the primary bar mounted
   and visible. Internal page switches and any amount of content scrolling must
   never hide it or make its visibility depend on the dashboard's active class. */
var hasEnteredDashboard=false;
function dashboardIsVisible(){
 return dash.classList.contains('active');
}
function setImportant(el,name,value){
 if(el.style.getPropertyValue(name)!==value||el.style.getPropertyPriority(name)!=='important'){
  el.style.setProperty(name,value,'important');
 }
}
function syncMainNavVisibility(){
 if(dashboardIsVisible())hasEnteredDashboard=true;
 if(hasEnteredDashboard)pinMainNav();
 else nav.hidden=true;
}
function pinMainNav(){
 if(!hasEnteredDashboard)return;
 if(nav.hidden)nav.hidden=false;
 setImportant(nav,'display','grid');
 setImportant(nav,'visibility','visible');
 setImportant(nav,'opacity','1');
 setImportant(nav,'pointer-events','auto');
 setImportant(nav,'position','fixed');
 setImportant(nav,'left','0px');
 setImportant(nav,'right','0px');
 setImportant(nav,'top','auto');
 setImportant(nav,'bottom','0px');
 setImportant(nav,'transform','none');
 setImportant(nav,'width','100vw');
 setImportant(nav,'max-width','none');
 setImportant(nav,'z-index','2147483647');
}
syncMainNavVisibility();
/* Observe login state and any script that tries to hide/move the main navigation.
   After login the bar is permanently visible, regardless of scroll direction. */
if(window.MutationObserver){
 new MutationObserver(syncMainNavVisibility).observe(dash,{attributes:true,attributeFilter:['class','style','hidden']});
 new MutationObserver(function(){if(hasEnteredDashboard)pinMainNav();}).observe(nav,{attributes:true,attributeFilter:['class','style','hidden']});
 new MutationObserver(function(){if(hasEnteredDashboard){if(nav.parentNode!==document.body)document.body.appendChild(nav);pinMainNav();}}).observe(document.body,{childList:true});
}
window.addEventListener('scroll',function(){syncMainNavVisibility();pinMainNav();},true);
window.addEventListener('resize',pinMainNav,{passive:true});
window.addEventListener('pageshow',syncMainNavVisibility);
window.addEventListener('orientationchange',pinMainNav);
if(window.visualViewport){
 window.visualViewport.addEventListener('scroll',pinMainNav,{passive:true});
 window.visualViewport.addEventListener('resize',pinMainNav,{passive:true});
}
/* Defensive enforcement against legacy scroll handlers that toggle nav visibility. */
var navGuardTimer=window.setInterval(function(){
 if(dash.classList.contains('active'))hasEnteredDashboard=true;
 if(hasEnteredDashboard)pinMainNav();
},300);
pinMainNav();
var original={};
Array.prototype.forEach.call(nav.querySelectorAll('[data-tab]'),function(btn){original[btn.dataset.tab]=btn;});
var convertTile=dash.querySelector('[data-action="Convert"]');
if(convertTile)convertTile.hidden=true;
var heading=dash.querySelector('#dashboardMain .dash-section-title');
if(heading)heading.textContent='HOME MENU';
var actions=[
 {key:'home',label:'Dashboard',icon:'▦',tab:'dashboard'},
 {key:'wallet',label:'Wallet',icon:'▣',tab:'wallet'},
 {key:'swap',label:'Swap',icon:'⇄'},
 {key:'support',label:'Support',icon:'♧',tab:'support'},
 {key:'profile',label:'Profile',icon:'♙',tab:'profile'},
 {key:'control',label:'Control',icon:'⚙',tab:'control',adminOnly:true}
];
nav.innerHTML='';
nav.setAttribute('aria-label','Main navigation');
nav.dataset.hwcRedesigned='1';
function makeButton(item){
 var b=document.createElement('button');
 b.type='button';b.className='dash-nav-btn hwc-mobile-nav-btn'+(item.key==='home'?' active':'');
 if(item.adminOnly&&window.HEWAD_IS_SUPER_ADMIN!==true)b.hidden=true;
 b.dataset.hwcNavAction=item.key;
 b.setAttribute('aria-label',item.label);
 var icon=document.createElement('span');icon.className='dash-nav-icon hwc-nav-icon';icon.setAttribute('aria-hidden','true');icon.textContent=item.icon;
 var label=document.createElement('span');label.className='hwc-nav-label';label.textContent=item.label;
 b.appendChild(icon);b.appendChild(label);nav.appendChild(b);
 b.addEventListener('click',function(){route(item.key);});
 return b;
}
var buttons={};
actions.forEach(function(item){buttons[item.key]=makeButton(item);});
function syncAdminNavigation(){
 var allowed=window.HEWAD_IS_SUPER_ADMIN===true;
 if(buttons.control)buttons.control.hidden=!allowed;
 nav.classList.toggle('hwc-bottom-nav-admin',allowed);
}
window.addEventListener('hewad-admin-state-changed',syncAdminNavigation);
syncAdminNavigation();
function setActive(key){Object.keys(buttons).forEach(function(k){buttons[k].classList.toggle('active',k===key);});}
function closeModule(){
 /* Close full-screen feature overlays before switching the persistent main tabs. */
 var convertRoot=document.getElementById('hwcConvertLiveRoot');
 var convertBack=document.getElementById('cvBack');
 if(convertRoot&&convertRoot.classList.contains('open')&&convertBack)convertBack.click();
 var back=document.getElementById('hwcStakeBack');
 if(back){back.click();return;}
 var page=document.getElementById('modulePage');
 if(page&&page.classList.contains('active')){
  page.classList.remove('active');page.hidden=true;
  if(page.getAttribute('data-hwc-active-module'))page.removeAttribute('data-hwc-active-module');
  var home=document.getElementById('dashboardMain');if(home)home.classList.add('active');
 }
}
function kycAllowed(){
 if(window.HEWAD_USER_ROLE==='admin')return true;
 var status=String(window.HEWAD_KYC_STATUS||'not_verified').trim().toLowerCase().replace(/[ -]+/g,'_');
 var account=String(window.HEWAD_ACCOUNT_STATUS||'pending').trim().toLowerCase();
 if(!['approved','verified','active','kyc_verified','accepted','completed','complete'].includes(status)){
  try{sessionStorage.setItem('hwc_pending_kyc_action',JSON.stringify({action:'Staking',createdAt:Date.now()}));}catch(e){}
  if(typeof window.openHwcKyc==='function')Promise.resolve(window.openHwcKyc()).catch(function(e){console.error('KYC gate failed:',e);});
  else if(typeof window.showNotice==='function')window.showNotice('Please complete KYC verification to use Staking.');
  return false;
 }
 if(account!=='active'){
  if(typeof window.showNotice==='function')window.showNotice('Your KYC is approved, but your account is not active yet. Please contact support.');
  return false;
 }
 return true;
}
function runStakeOverview(){
 var open=window.openHwcStakingPage;
 if(typeof open==='function'){
  Promise.resolve().then(function(){return open('readonly');}).catch(function(e){console.error('Stake overview failed to open:',e);if(typeof window.showNotice==='function')window.showNotice('Stake could not open: '+(e&&e.message?e.message:'Please try again.'));});
  return;
 }
 var old=document.getElementById('hewad-staking-navigation-recovery');
 if(old&&old.parentNode)old.parentNode.removeChild(old);
 var script=document.createElement('script');
 script.id='hewad-staking-navigation-recovery';
 script.src='hewad-staking-production.js?navigation-recovery=20261204-syntax-fix-6';
 script.onload=function(){
  var retry=window.openHwcStakingPage;
  if(typeof retry==='function')Promise.resolve().then(function(){return retry('readonly');}).catch(function(e){console.error('Stake overview failed after reload:',e);if(typeof window.showNotice==='function')window.showNotice('Stake could not open: '+(e&&e.message?e.message:'Please try again.'));});
  else if(typeof window.showNotice==='function')window.showNotice('Staking module loaded but did not initialize. Please contact support.');
 };
 script.onerror=function(){if(typeof window.showNotice==='function')window.showNotice('Staking module could not download. Check your connection and try again.');};
 document.body.appendChild(script);
}
function runWalletHome(){
 var open=window.openHwcMainWallet;
 if(typeof open==='function'){open();return;}
 var old=document.getElementById('hewad-wallet-navigation-recovery');
 if(old&&old.parentNode)old.parentNode.removeChild(old);
 var script=document.createElement('script');
 script.id='hewad-wallet-navigation-recovery';
 script.src='hewad-main-wallet.js?navigation-recovery=20261204-wallet-syntax-fix-2';
 script.onload=function(){
  var retry=window.openHwcMainWallet;
  if(typeof retry==='function')retry();
  else if(typeof window.showNotice==='function')window.showNotice('Wallet module loaded but did not initialize. Please refresh and try again.');
 };
 script.onerror=function(){if(typeof window.showNotice==='function')window.showNotice('Wallet module could not download. Check your connection and try again.');};
 document.body.appendChild(script);
}
function syncOriginalAdminNavigation(){
 var allowed=window.HEWAD_IS_SUPER_ADMIN===true;
 if(original.control)original.control.hidden=!allowed;
}
window.addEventListener('hewad-admin-state-changed',syncOriginalAdminNavigation);
syncOriginalAdminNavigation();
function route(key){
 if(key==='control'&&window.HEWAD_IS_SUPER_ADMIN!==true){if(buttons.control)buttons.control.hidden=true;return;}
 if(key==='home'||key==='support'||key==='profile'||key==='control'){
  closeModule();
  var target=original[key==='home'?'dashboard':key];
  if(target)target.click();
  setActive(key);return;
 }
 if(key==='wallet'){
  closeModule();setActive('wallet');runWalletHome();return;
 }
 if(key==='swap'){
  closeModule();
  setActive('swap');
  if(typeof window.openHwcConvertPage==='function'){window.openHwcConvertPage();}
  else if(typeof window.showNotice==='function')window.showNotice('Convert is still loading. Please try again in a moment.');
  return;
 }
 if(key==='stake'){
  if(!kycAllowed())return;
  setActive('stake');runStakeOverview();
 }
}
document.addEventListener('click',function(e){
 var back=e.target&&e.target.closest?e.target.closest('#hwcStakeBack'):null;
 if(back)setActive('home');
},true);
var style=document.createElement('style');
style.id='hwc-mobile-navigation-style';
style.textContent=`
/* Viewport-anchored navigation: independent of page and inner-panel scrolling. */
body>.dash-bottom-nav[hidden]{display:none!important}
body>.dash-bottom-nav{
 position:fixed!important;inset-inline:0!important;left:0!important;right:0!important;
 top:auto!important;bottom:0!important;transform:none!important;
 width:100vw!important;max-width:none!important;min-width:0!important;
 z-index:2147483647!important;isolation:isolate!important;direction:ltr!important;
 display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;
 height:calc(clamp(70px,9svh,82px) + env(safe-area-inset-bottom))!important;
 min-height:70px!important;box-sizing:border-box!important;
 padding:6px 5px calc(6px + env(safe-area-inset-bottom))!important;
 gap:5px!important;overflow:visible!important;
 background:linear-gradient(180deg,#211a0c 0%,#0b0906 100%)!important;
 border-top:1px solid #9a762b!important;
 box-shadow:0 -5px 22px #000b!important;
}
body>.dash-bottom-nav.hwc-bottom-nav-admin{grid-template-columns:repeat(6,minmax(0,1fr))!important}
body>.dash-bottom-nav .hwc-mobile-nav-btn:not([hidden]){
 display:flex!important;visibility:visible!important;opacity:1!important;
 position:relative!important;transform:none!important;float:none!important;
 min-width:0!important;min-height:0!important;width:100%!important;height:100%!important;
 margin:0!important;padding:4px 1px!important;box-sizing:border-box!important;
 flex-direction:column!important;align-items:center!important;justify-content:center!important;
 gap:4px!important;overflow:hidden!important;
 border:1px solid #57451f!important;border-radius:10px!important;
 background:linear-gradient(180deg,#292111 0%,#151109 100%)!important;
 color:#d7d1c2!important;box-shadow:inset 0 1px 0 #ffffff12!important;
}
body>.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-icon{
 display:grid!important;visibility:visible!important;opacity:1!important;
 place-items:center!important;width:clamp(22px,6vw,28px)!important;
 height:clamp(22px,6vw,28px)!important;border:0!important;border-radius:6px!important;
 background:transparent!important;color:inherit!important;
 font-size:clamp(19px,5.5vw,24px)!important;line-height:1!important;box-shadow:none!important;
}
/* Restore the distinctive raised gold 3-D Swap control without changing its route. */
body>.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"] .hwc-nav-icon{
 width:clamp(34px,9vw,40px)!important;height:clamp(34px,9vw,40px)!important;
 border:1px solid #ffe27a!important;border-radius:50%!important;
 background:radial-gradient(circle at 32% 22%,#fff4b0 0%,#f8d24c 28%,#d99608 67%,#704400 100%)!important;
 color:#261700!important;font-size:25px!important;font-weight:900!important;
 text-shadow:0 1px 0 #fff5c7!important;
 box-shadow:inset 0 2px 3px #fff9b8,inset 0 -4px 6px #754500,0 4px 8px #000b,0 0 12px #f3bd3288!important;
}
body>.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"].active .hwc-nav-icon{
 filter:drop-shadow(0 0 5px #f5c84b)!important;
}
body>.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-label{
 display:block!important;visibility:visible!important;opacity:1!important;
 max-width:100%!important;font-size:clamp(8px,2.45vw,11px)!important;
 font-weight:800!important;line-height:1.1!important;white-space:nowrap!important;
 overflow:visible!important;text-overflow:clip!important;
}
body>.dash-bottom-nav .hwc-mobile-nav-btn.active{
 color:#ffdf82!important;border-color:#e2b94c!important;
 background:linear-gradient(180deg,#493715 0%,#241a0b 100%)!important;
 box-shadow:inset 0 0 0 1px #e2b94c44,0 0 10px #d99b1622!important;
}
@media(max-width:360px){
 body>.dash-bottom-nav{gap:3px!important;padding-left:3px!important;padding-right:3px!important}
 body>.dash-bottom-nav .hwc-mobile-nav-btn:not([hidden]){border-radius:8px!important;padding-inline:0!important}
 body>.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-label{font-size:8px!important}
}
`;
document.head.appendChild(style);
})();