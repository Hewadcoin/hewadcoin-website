/* HEWAD COIN mobile navigation and separated staking views.
   UI routing only: existing financial modules and Supabase operations remain the source of truth. */
(function(){
'use strict';
var nav=document.querySelector('.dash-bottom-nav');
var dash=document.getElementById('dashboard');
if(!nav||!dash||nav.dataset.hwcRedesigned==='1')return;
/* Mount the bar at the document root so scrolling/transforming dashboard containers cannot move or clip it. */
document.body.appendChild(nav);
nav.style.setProperty('position','fixed','important');
nav.style.setProperty('left','0','important');
nav.style.setProperty('right','0','important');
nav.style.setProperty('bottom','0','important');
nav.style.setProperty('top','auto','important');
nav.style.setProperty('transform','none','important');
nav.style.setProperty('width','100%','important');
nav.style.setProperty('max-width','560px','important');
nav.style.setProperty('margin-inline','auto','important');
nav.style.setProperty('z-index','2147482000','important');
/* Keep the persistent menu inside the actually visible mobile viewport.
   Android browser controls can resize/offset the visual viewport while scrolling. */
(function(){
 var vv=window.visualViewport;
 function pinToVisibleViewport(){
  var visible=vv?vv.height:window.innerHeight;
  var offset=vv?vv.offsetTop:0;
  var gap=Math.max(0,window.innerHeight-(visible+offset));
  nav.style.setProperty('bottom',gap+'px','important');
 }
 pinToVisibleViewport();
 window.addEventListener('resize',pinToVisibleViewport,{passive:true});
 window.addEventListener('orientationchange',pinToVisibleViewport,{passive:true});
 if(vv){
  vv.addEventListener('resize',pinToVisibleViewport,{passive:true});
  vv.addEventListener('scroll',pinToVisibleViewport,{passive:true});
 }
})();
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
.dash-bottom-nav{direction:ltr!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;height:82px!important;padding:7px 7px calc(7px + env(safe-area-inset-bottom))!important;gap:2px!important}
.dash-bottom-nav.hwc-bottom-nav-admin{grid-template-columns:repeat(6,minmax(0,1fr))!important}
.dash-bottom-nav .hwc-mobile-nav-btn{position:relative;min-width:0;gap:3px;padding:2px 0;color:#a5a7ad;overflow:visible}
.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-icon{width:29px;height:27px;display:grid;place-items:center;border-radius:10px;color:#aeb1b8;font-size:24px;line-height:1;text-shadow:0 2px 3px #000}
.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-label{font-size:10px;font-weight:800;line-height:1.1;white-space:nowrap}
.dash-bottom-nav .hwc-mobile-nav-btn.active:not([data-hwc-nav-action="swap"]){color:#f2c75a}
.dash-bottom-nav .hwc-mobile-nav-btn.active:not([data-hwc-nav-action="swap"]) .hwc-nav-icon{color:#f5d477;text-shadow:0 0 12px #e8b83b66}
.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"]{transform:translateY(-12px);color:#f6d36d}
.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"] .hwc-nav-icon{width:55px;height:55px;border:1px solid #fff0ad;border-radius:50%;background:radial-gradient(circle at 32% 25%,#fff3ae 0%,#f7d76b 24%,#e3ad35 57%,#9b6716 100%);color:#241704;font-size:29px;font-weight:900;box-shadow:inset 0 2px 5px #fff8c8, inset 0 -5px 8px #80520c,0 0 0 4px #d6a43b20,0 0 22px #e9b73e88,0 7px 15px #000b;text-shadow:0 1px 0 #fff5c9}
.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"].active .hwc-nav-icon{box-shadow:inset 0 2px 5px #fff8c8,inset 0 -5px 8px #80520c,0 0 0 5px #e9bb4c35,0 0 28px #f0c14fbd,0 7px 15px #000b}
@media(max-width:360px){.dash-bottom-nav .hwc-mobile-nav-btn .hwc-nav-label{font-size:9px}.dash-bottom-nav .hwc-mobile-nav-btn[data-hwc-nav-action="swap"] .hwc-nav-icon{width:49px;height:49px}}
`;
document.head.appendChild(style);
})();