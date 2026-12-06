/* HEWAD COIN mobile navigation and separated staking views.
   UI routing only: existing financial modules and Supabase operations remain the source of truth. */
(function(){
'use strict';
var nav=document.querySelector('.dash-bottom-nav');
var dash=document.getElementById('dashboard');
if(!nav||!dash||nav.dataset.hwcRedesigned==='1')return;
var original={};
Array.prototype.forEach.call(nav.querySelectorAll('[data-tab]'),function(btn){original[btn.dataset.tab]=btn;});
var convertTile=dash.querySelector('[data-action="Convert"]');
if(convertTile)convertTile.hidden=true;
var heading=dash.querySelector('#dashboardMain .dash-section-title');
if(heading)heading.textContent='HOME MENU';
var actions=[
 {key:'home',label:'Home',icon:'▦',tab:'dashboard'},
 {key:'wallet',label:'Wallet',icon:'▣',tab:'wallet'},
 {key:'swap',label:'Swap',icon:'⇄'},
 {key:'support',label:'Support',icon:'♧',tab:'support'},
 {key:'profile',label:'Profile',icon:'♙',tab:'profile'}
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
var homeControl=dash.querySelector('#hwcHomeAdminControl');
function isAdmin(){return window.HEWAD_USER_ROLE==='admin'||window.HEWAD_IS_SUPER_ADMIN===true;}
function syncAdminNavigation(){
 var allowed=isAdmin();
 if(homeControl)homeControl.hidden=!allowed;
 if(original.control)original.control.hidden=!allowed;
 nav.classList.remove('hwc-bottom-nav-admin');
}
window.addEventListener('hewad-admin-state-changed',syncAdminNavigation);
window.addEventListener('hewad-admin-authorized',syncAdminNavigation);
syncAdminNavigation();
function setActive(key){Object.keys(buttons).forEach(function(k){buttons[k].classList.toggle('active',k===key);});}
function closeModule(){
 /* Dismiss standalone full-screen modules before routing to another main item. */
 if(typeof window.closeHwcConvertPage==='function')window.closeHwcConvertPage();
 if(typeof window.closeHwcAfnWalletPage==='function')window.closeHwcAfnWalletPage();
 var activeModule=document.getElementById('modulePage');
 if(activeModule&&activeModule.getAttribute('data-hwc-active-module')==='mining'&&typeof window.closeHwcMiningPage==='function'){window.closeHwcMiningPage();return;}
 var page=document.getElementById('modulePage');
 if(page&&page.classList.contains('active')){
  var back=document.getElementById('hwcStakeBack');
  if(back){back.click();return;}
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
 var allowed=isAdmin();
 if(original.control)original.control.hidden=!allowed;
 if(homeControl)homeControl.hidden=!allowed;
}
window.addEventListener('hewad-admin-state-changed',syncOriginalAdminNavigation);
syncOriginalAdminNavigation();
function route(key){
 if(key==='control'&&!isAdmin()){if(homeControl)homeControl.hidden=true;return;}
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
if(homeControl)homeControl.addEventListener('click',function(){route('control');});
document.addEventListener('click',function(e){
 var back=e.target&&e.target.closest?e.target.closest('#hwcStakeBack'):null;
 if(back)setActive('home');
},true);
var style=document.createElement('style');
style.id='hwc-mobile-navigation-style';
style.textContent=`
.dash-bottom-nav{direction:ltr!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;position:fixed!important;left:50%!important;right:auto!important;bottom:0!important;transform:translateX(-50%)!important;width:min(100%,560px)!important;z-index:2147483000!important;height:72px!important;padding:5px 6px calc(5px + env(safe-area-inset-bottom))!important;gap:1px!important}
.dash-bottom-nav.hwc-bottom-nav-admin{grid-template-columns:repeat(6,minmax(0,1fr))!important}
.dash-bottom-nav .hwc-mobile-nav-btn{position:relative;min-width:0;gap:2px;padding:1px 0;color:#a5a7ad;overflow:visible}
.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-icon{width:26px;height:24px;display:grid;place-items:center;border-radius:9px;color:#aeb1b8;font-size:21px;line-height:1;text-shadow:0 2px 3px #000}
.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-label{font-size:9px;font-weight:800;line-height:1.1;white-space:nowrap}
.dash-bottom-nav .hwc-mobile-nav-btn.active:not([data-hwc-nav-action="swap"]){color:#f2c75a}
.dash-bottom-nav .hwc-mobile-nav-btn.active:not([data-hwc-nav-action="swap"]) .hwc-nav-icon{color:#f5d477;text-shadow:0 0 12px #e8b83b66}
.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"]{transform:none!important;color:#f6d36d}
.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"] .hwc-nav-icon{width:36px;height:36px;border:1px solid #fff0ad;border-radius:50%;background:radial-gradient(circle at 32% 25%,#fff3ae 0%,#f7d76b 24%,#e3ad35 57%,#9b6716 100%);color:#241704;font-size:20px;font-weight:900;box-shadow:inset 0 1px 3px #fff8c8,inset 0 -3px 5px #80520c,0 2px 7px #0008;text-shadow:0 1px 0 #fff5c9}
.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"].active .hwc-nav-icon{box-shadow:inset 0 1px 3px #fff8c8,inset 0 -3px 5px #80520c,0 2px 8px #e9bb4c66}
@media(max-width:360px){.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-label{font-size:9px}.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"] .hwc-nav-icon{width:43px;height:43px}}
`;
document.head.appendChild(style);
})();