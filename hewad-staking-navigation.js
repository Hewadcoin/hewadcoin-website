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
function syncMainNavVisibility(){nav.hidden=!dash.classList.contains('active');}
syncMainNavVisibility();
if(window.MutationObserver){new MutationObserver(syncMainNavVisibility).observe(dash,{attributes:true,attributeFilter:['class']});}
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
body>.dash-bottom-nav[hidden]{display:none!important}
body>.dash-bottom-nav{
 position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;
 transform:none!important;width:100%!important;max-width:none!important;min-width:0!important;
 z-index:2147483000!important;direction:ltr!important;display:grid!important;
 grid-template-columns:repeat(5,minmax(0,1fr))!important;
 height:calc(68px + env(safe-area-inset-bottom))!important;
 min-height:68px!important;box-sizing:border-box!important;
 padding:5px 5px calc(5px + env(safe-area-inset-bottom))!important;
 gap:1px!important;overflow:visible!important;
}
.dash-bottom-nav.hwc-bottom-nav-admin{grid-template-columns:repeat(6,minmax(0,1fr))!important}
.dash-bottom-nav .hwc-mobile-nav-btn:not([hidden]){
 display:flex!important;visibility:visible!important;opacity:1!important;
 position:relative!important;transform:none!important;min-width:0!important;min-height:0!important;
 width:100%!important;height:100%!important;margin:0!important;padding:2px 0!important;
 flex-direction:column!important;align-items:center!important;justify-content:center!important;
 gap:3px!important;overflow:visible!important;color:#c4c6cc!important;
}
.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-icon{
 width:26px!important;height:25px!important;display:grid!important;place-items:center!important;
 border:0!important;border-radius:8px!important;background:transparent!important;
 color:inherit!important;font-size:22px!important;line-height:1!important;box-shadow:none!important;
}
.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-label{
 display:block!important;visibility:visible!important;opacity:1!important;
 max-width:100%!important;font-size:clamp(8px,2.3vw,10px)!important;
 font-weight:800!important;line-height:1.1!important;white-space:nowrap!important;
 overflow:hidden!important;text-overflow:clip!important;
}
.dash-bottom-nav .hwc-mobile-nav-btn.active{color:#f5cd62!important}
.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"] .hwc-nav-icon{
 width:29px!important;height:27px!important;border:0!important;border-radius:8px!important;
 background:transparent!important;color:#f5cd62!important;font-size:24px!important;
 box-shadow:none!important;
}
@media(min-width:700px){
 .dash-bottom-nav{left:50%!important;right:auto!important;transform:translateX(-50%)!important;
  width:min(100%,760px)!important;border:1px solid #38332a!important;border-bottom:0!important;
  border-radius:16px 16px 0 0!important}
}
@media(max-width:360px){
 .dash-bottom-nav{height:64px!important;min-height:64px!important;padding-left:2px!important;padding-right:2px!important}
 .dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-label{font-size:8px!important}
 .dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-icon{font-size:20px!important}
}
`;
document.head.appendChild(style);
})();