/* HEWAD COIN — Withdraw workflow and admin controls. */
(function(){
'use strict';
if(window.__HWC_WITHDRAW_MODULE__)return;window.__HWC_WITHDRAW_MODULE__=true;
var db=typeof hwcSupabase!=='undefined'?hwcSupabase:window.hwcSupabase,$=function(id){return document.getElementById(id);};
if(!db&&window.supabase&&typeof window.supabase.createClient==='function'){
 db=window.supabase.createClient('https://qjclffmzkqfgqbbawhaz.supabase.co','sb_publishable_Sx7vXgrUAvdlWbjfwY6FVQ_DPEfEuPS',{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
}
if(!db){console.error('HEWAD Withdraw: Supabase client unavailable.');return;}
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var fmt=function(v,d){return Number(v||0).toLocaleString(undefined,{maximumFractionDigits:d==null?4:d});};
var dt=function(v){return v?new Date(v).toLocaleString():'—';};
var say=function(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);};
var me=async function(){if(window.hwcCurrentUser&&window.hwcCurrentUser.id)return window.hwcCurrentUser;var a=await db.auth.getUser();if(a.error)throw a.error;if(!a.data||!a.data.user)throw new Error('Please sign in first.');return a.data.user;};
var css=document.createElement('style');css.id='hwc-withdraw-production-style';
css.textContent=' .hwc-withdraw-dashboard-tile{display:flex;align-items:center;gap:12px;min-height:72px;padding:14px;border:1px solid #7c622d;border-radius:15px;background:linear-gradient(145deg,#24221c,#11151c);color:#f5dfaa;font-weight:800;cursor:pointer}.hwc-withdraw{max-width:850px;margin:0 auto;color:#f5f3ea}.hwc-withdraw .wd-hero{padding:19px;border:1px solid #80642e;border-radius:20px;background:radial-gradient(circle at 90% 0%,#4b3a1d 0,transparent 48%),linear-gradient(140deg,#22232a,#101319);margin:10px 0 14px}.hwc-withdraw .wd-kicker{font-size:9px;letter-spacing:2px;color:#e5c16c;font-weight:900}.hwc-withdraw h3{margin:7px 0;color:#f6dfaa;font-size:19px}.hwc-withdraw .wd-muted{color:#aeb2bc;font-size:11px;line-height:1.55}.hwc-withdraw .wd-card{padding:14px;margin:10px 0;border:1px solid #454039;border-radius:15px;background:linear-gradient(145deg,#1b1d23,#111319)}.hwc-withdraw label{display:block;margin:12px 0 6px;color:#e6d9b8;font-size:12px;font-weight:800}.hwc-withdraw input,.hwc-withdraw select,.hwc-withdraw textarea{box-sizing:border-box;width:100%;padding:13px;border:1px solid #55472c;border-radius:11px;background:#0b0e13;color:#fff;font-size:14px;outline:none}.hwc-withdraw input:focus,.hwc-withdraw select:focus{border-color:#d9b451;box-shadow:0 0 0 2px #d9b45122}.hwc-withdraw .wd-balance{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px;border:1px solid #6b5428;border-radius:13px;background:#211e17}.hwc-withdraw .wd-balance span{color:#c6b88e;font-size:10px;font-weight:800}.hwc-withdraw .wd-balance b{color:#f4d78e;font-size:18px;overflow-wrap:anywhere}.hwc-withdraw .wd-summary{display:grid;gap:8px;margin:12px 0}.hwc-withdraw .wd-summary>div{display:flex;justify-content:space-between;gap:10px;padding:9px 10px;border-radius:9px;background:#101319;border:1px solid #30333a;font-size:12px}.hwc-withdraw .wd-summary span{color:#aeb2bc}.hwc-withdraw .wd-summary b{color:#f2dfb0;text-align:right;overflow-wrap:anywhere}.hwc-withdraw .wd-primary,.hwc-withdraw .wd-secondary,.hwc-withdraw .wd-danger{width:100%;border:0;border-radius:12px;padding:13px 15px;font-weight:900;cursor:pointer}.hwc-withdraw .wd-primary{background:linear-gradient(110deg,#e7c56e,#bd8d2e);color:#211909}.hwc-withdraw .wd-secondary{background:#30333b;color:#f4e8c8}.hwc-withdraw .wd-danger{background:#54282a;color:#ffd6d5}.hwc-withdraw button:disabled{opacity:.5;cursor:not-allowed}.hwc-withdraw .wd-actions{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:13px}.hwc-withdraw .wd-note{padding:10px;border-radius:10px;background:#282316;color:#e8cf8b;font-size:11px;line-height:1.55}.hwc-withdraw .wd-status{display:inline-block;padding:5px 9px;border-radius:20px;background:#332c1c;color:#f2d17a;font-size:10px;font-weight:900}.hwc-withdraw .wd-status.completed{background:#173626;color:#8ce0a8}.hwc-withdraw .wd-status.rejected{background:#482326;color:#ffaaaa}.hwc-withdraw .wd-history{padding:12px 0;border-bottom:1px solid #34363d}.hwc-withdraw .wd-history:last-child{border-bottom:0}.hwc-withdraw .wd-switch-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:7px;padding:10px;border:1px solid #37383c;border-radius:10px;background:#101217}.hwc-withdraw .wd-switch-row span{font-size:11px;color:#d4c8a6;font-weight:800}.hwc-withdraw .wd-switch{position:relative;width:48px;height:26px;flex:0 0 48px}.hwc-withdraw .wd-switch input{position:absolute;opacity:0;width:1px;height:1px}.hwc-withdraw .wd-switch i{display:block;width:48px;height:26px;border-radius:20px;background:#4a4d54;transition:.18s}.hwc-withdraw .wd-switch i:after{content:"";display:block;width:20px;height:20px;margin:3px;border-radius:50%;background:#f1eee5;transition:.18s}.hwc-withdraw .wd-switch input:checked+i{background:#b88c36}.hwc-withdraw .wd-switch input:checked+i:after{transform:translateX(22px);background:#fff3c7}.hwc-withdraw .wd-setting{padding:13px;margin:11px 0;border:1px solid #51462f;border-radius:14px;background:#17191f}.hwc-withdraw .wd-setting h4{margin:0 0 8px;color:#f2d58f}.hwc-withdraw .wd-setting .wd-field{margin:10px 0}.hwc-withdraw .wd-request-item{width:100%;display:block;text-align:left;padding:13px;margin:9px 0;border:1px solid #474039;border-radius:13px;background:#17191f;color:#eee}.hwc-withdraw .wd-request-item b{display:block;color:#f4d991;margin-bottom:5px}.hwc-withdraw .wd-request-item small{display:block;color:#aeb2bc;line-height:1.5}.hwc-withdraw .wd-detail-grid{display:grid;grid-template-columns:1fr;gap:6px;margin:10px 0}.hwc-withdraw .wd-detail-grid>div{display:flex;justify-content:space-between;gap:10px;padding:8px;border-radius:8px;background:#101217;border:1px solid #2d3038;font-size:11px}.hwc-withdraw .wd-detail-grid span{color:#aeb2bc}.hwc-withdraw .wd-detail-grid b{text-align:right;overflow-wrap:anywhere}@media(min-width:620px){.hwc-withdraw .wd-detail-grid{grid-template-columns:1fr 1fr}.hwc-withdraw .wd-card{padding:17px}}';

/* Confirmation and request details: yellow labels, green values. */
css.textContent += `
.hwc-withdraw .wd-review-details>div,.hwc-withdraw .wd-detail-grid>div{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:10px 11px;margin:5px 0;border:1px solid rgba(205,176,105,.17);border-radius:9px;background:linear-gradient(110deg,#171a1d,#111519)}
.hwc-withdraw .wd-review-details>div span,.hwc-withdraw .wd-detail-grid>div span{color:#e6c66f!important;font-weight:800;flex:0 0 40%;text-align:left}
.hwc-withdraw .wd-review-details>div b,.hwc-withdraw .wd-detail-grid>div b{color:#62dc91!important;font-weight:800;text-align:right;overflow-wrap:anywhere;min-width:0}
.hwc-withdraw .wd-review-details>div b .wd-status{color:#f2d17a!important}
.hwc-withdraw .wd-review-details>div:has(span:first-child){min-width:0}
@media(max-width:420px){.hwc-withdraw .wd-review-details>div,.hwc-withdraw .wd-detail-grid>div{gap:8px}.hwc-withdraw .wd-review-details>div span,.hwc-withdraw .wd-detail-grid>div span{flex-basis:38%}}
`;
/* Premium member Withdraw page skin only. Financial/admin behavior is intentionally untouched. */
css.textContent += `
.hwc-withdraw:has(#hwcWithdrawForm){max-width:760px;padding:4px 2px 22px;color:#f4f4ec;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-hero{position:relative;overflow:hidden;padding:23px 20px;border:1px solid rgba(224,184,83,.48);border-radius:23px;background:radial-gradient(ellipse at 92% 0%,rgba(218,174,70,.23),transparent 42%),radial-gradient(ellipse at 0% 100%,rgba(35,111,75,.18),transparent 48%),linear-gradient(145deg,#202b25 0%,#111a18 58%,#11151a 100%);box-shadow:0 14px 34px rgba(0,0,0,.22)}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-hero:before{content:"";position:absolute;right:-35px;top:-52px;width:150px;height:150px;border:1px solid rgba(231,194,103,.16);border-radius:50%;box-shadow:0 0 0 15px rgba(231,194,103,.035),0 0 0 32px rgba(231,194,103,.025);pointer-events:none}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-kicker{font-size:9px;letter-spacing:2.2px;color:#e8c66f}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-hero{padding:25px 22px 19px;background:radial-gradient(ellipse at 88% 0%,rgba(224,190,103,.25),transparent 42%),radial-gradient(ellipse at 8% 110%,rgba(51,151,93,.22),transparent 50%),linear-gradient(135deg,#193d2b 0%,#14251e 48%,#10191a 100%);border-color:rgba(218,184,101,.58);box-shadow:0 17px 38px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.06)}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-hero h3{font-size:25px;letter-spacing:-.7px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-hero-meta{display:flex;justify-content:space-between;align-items:center;margin-top:17px;padding-top:12px;border-top:1px solid rgba(221,195,129,.2);color:#d9c58f;font-size:9px;font-weight:900;letter-spacing:1.25px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-hero-meta span:first-child{display:flex;align-items:center;gap:7px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-hero-meta i{width:7px;height:7px;border-radius:50%;background:#61df9a;box-shadow:0 0 10px rgba(97,223,154,.75)}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-form-heading{display:flex;align-items:center;gap:12px;margin:0 0 9px;padding:0 0 14px;border-bottom:1px solid rgba(211,185,121,.16)}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-form-icon{display:grid;place-items:center;width:39px;height:39px;border:1px solid rgba(224,190,103,.35);border-radius:12px;background:linear-gradient(145deg,#3a3523,#1c2c22);color:#f0d17c;font-size:21px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-form-heading b{display:block;color:#f0d99f;font-size:14px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-form-heading small{display:block;margin-top:3px;color:#9fac9f;font-size:10px}
.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm button:disabled{filter:saturate(.35);opacity:.38;box-shadow:none;cursor:not-allowed}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-hero h3{position:relative;margin:9px 0 7px;color:#f5d98f;font-size:23px;font-weight:850;letter-spacing:-.45px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-muted{color:#aebbb2}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-balance{position:relative;display:block;margin:12px 0 17px;padding:18px 18px 16px;border:1px solid rgba(90,174,123,.42);border-radius:19px;background:linear-gradient(135deg,#172c22,#14231e 60%,#17201e);box-shadow:inset 0 1px 0 rgba(255,255,255,.035),0 10px 25px rgba(0,0,0,.16)}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-balance span{display:block;margin-bottom:8px;color:#b7c9bd;font-size:10px;letter-spacing:1.05px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-balance b{display:block;color:#55dc91;font-size:27px;line-height:1.2;font-weight:850;text-shadow:0 0 20px rgba(68,215,137,.13)}
.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm.wd-card{padding:19px;border:1px solid rgba(206,174,99,.24);border-radius:21px;background:linear-gradient(150deg,rgba(31,35,32,.98),rgba(17,21,24,.99));box-shadow:0 14px 34px rgba(0,0,0,.19)}
.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm label{display:flex;align-items:center;gap:8px;margin:17px 0 8px;color:#ead69e;font-size:12px;font-weight:800;letter-spacing:.15px}
.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm label:before{content:"";width:5px;height:5px;flex:0 0 5px;border-radius:50%;background:#dfb957;box-shadow:0 0 9px rgba(223,185,87,.5)}
.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm select,.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm input{min-height:48px;border:1px solid #4b5145;border-radius:13px;background:linear-gradient(180deg,#101713,#0d1211);color:#f5f5ef;box-shadow:inset 0 1px 2px rgba(0,0,0,.22);transition:border-color .18s,box-shadow .18s}
.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm select:focus,.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm input:focus{border-color:#d9b451;box-shadow:0 0 0 3px rgba(217,180,81,.13),0 0 18px rgba(217,180,81,.07)}
.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm input::placeholder{color:#77847b}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-summary{gap:9px;margin:18px 0 14px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-summary>div{align-items:center;min-height:43px;padding:10px 12px;border:1px solid #343e37;border-radius:12px;background:linear-gradient(110deg,#151c18,#111719);font-size:12px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-summary>div:first-child{border-color:rgba(225,91,99,.28);background:linear-gradient(105deg,rgba(105,35,40,.23),rgba(24,22,24,.92))}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-summary>div:first-child span,.hwc-withdraw:has(#hwcWithdrawForm) .wd-summary>div:first-child b{color:#ff7278}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-summary>div:last-child{border-color:rgba(65,197,126,.3);background:linear-gradient(105deg,rgba(27,91,57,.24),rgba(19,29,24,.94))}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-summary>div:last-child span,.hwc-withdraw:has(#hwcWithdrawForm) .wd-summary>div:last-child b{color:#54dc91}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-summary b{font-size:13px;font-weight:850}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-note{margin:14px 0;padding:13px 14px;border:1px solid rgba(219,182,91,.23);border-radius:13px;background:linear-gradient(110deg,rgba(109,83,31,.2),rgba(28,29,24,.82));color:#d6c99f;font-size:11px;line-height:1.65}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-primary{min-height:50px;margin-top:14px;border:1px solid rgba(255,226,151,.48);border-radius:14px;background:linear-gradient(110deg,#f0d17b 0%,#d9ad49 48%,#b9842e 100%);color:#1b2119;font-size:13px;font-weight:950;letter-spacing:.65px;box-shadow:0 8px 20px rgba(191,146,49,.2),inset 0 1px 0 rgba(255,255,255,.35);transition:transform .16s,filter .16s,box-shadow .16s}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-primary:not(:disabled):active{transform:translateY(1px);filter:brightness(.96);box-shadow:0 3px 10px rgba(191,146,49,.17)}
.hwc-withdraw:has(#hwcWithdrawForm) section.wd-card{padding:17px;border:1px solid rgba(205,174,99,.2);border-radius:19px;background:linear-gradient(145deg,#1c2420,#121719);box-shadow:0 10px 26px rgba(0,0,0,.15)}
.hwc-withdraw:has(#hwcWithdrawForm) section.wd-card h3{color:#f0d48d;font-size:16px}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-history{padding:13px 2px;border-bottom-color:#354139}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-history b{color:#e9d18e}
.hwc-withdraw:has(#hwcWithdrawForm) .wd-status{border:1px solid rgba(226,187,94,.22);background:#302b1d;color:#f0d27c}
@media(min-width:620px){.hwc-withdraw:has(#hwcWithdrawForm) #hwcWithdrawForm.wd-card{padding:23px}.hwc-withdraw:has(#hwcWithdrawForm) .wd-hero{padding:27px 24px}}
`;


css.textContent += `
.hwc-withdraw .wd-review-details{display:grid;grid-template-columns:1fr;gap:6px;margin:10px 0}
.hwc-withdraw .wd-review-details>div{display:flex;justify-content:space-between;align-items:center;gap:10px;min-width:0;padding:8px 10px;border:1px solid rgba(76,166,108,.27);border-radius:9px;background:linear-gradient(110deg,rgba(25,75,48,.2),rgba(16,25,21,.9));font-size:11px}
.hwc-withdraw .wd-review-details>div span{color:#69d995;font-weight:750;flex:0 0 auto}
.hwc-withdraw .wd-review-details>div b{color:#8ce6ac;text-align:right;overflow-wrap:anywhere;font-size:11px}
.hwc-withdraw .wd-review-actions{grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
.hwc-withdraw .wd-review-actions button{min-height:46px;padding:12px 14px;border-radius:11px;font-size:13px;font-weight:900}
.hwc-withdraw .wd-review-actions .wd-danger{background:linear-gradient(110deg,#e34c52,#b9232d);color:#fff;border:1px solid rgba(255,150,150,.32)}
.hwc-withdraw .wd-review-actions .wd-review-edit{background:linear-gradient(110deg,#238b4e,#146337);color:#fff;border:1px solid rgba(113,226,155,.28)}
.hwc-withdraw .wd-success-heading{text-align:center;padding:5px 0 12px}
.hwc-withdraw .wd-success-heading h3{color:#62df91;font-size:21px;margin:5px 0}
.hwc-withdraw .wd-success-heading>b{display:block;color:#e5f6e9;font-size:12px}
.hwc-withdraw .wd-success-emoji{font-size:24px;letter-spacing:2px}
.hwc-withdraw .wd-success-check{font-size:27px;margin-top:5px}
.hwc-withdraw .wd-review-done{min-height:47px;background:linear-gradient(110deg,#238b4e,#146337);color:#fff;border:1px solid rgba(113,226,155,.28)}
`;

css.textContent += `
.hwc-withdraw .wd-history-stats{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}
.hwc-withdraw .wd-stat-tile{display:flex;flex-direction:column;align-items:flex-start;gap:9px;min-height:94px;padding:14px;border:1px solid #51452f;border-radius:14px;background:linear-gradient(145deg,#20221f,#11161a);color:#f2dfb0;text-align:left;cursor:pointer}
.hwc-withdraw .wd-stat-tile small{font-size:10px;color:#c8bd9f;line-height:1.45}.hwc-withdraw .wd-stat-tile b{font-size:22px;color:#f3d98d}
.hwc-withdraw .wd-green{color:#55dc91!important}.hwc-withdraw .wd-red{color:#ff686f!important}
.hwc-withdraw .wd-compact-request{display:flex;align-items:center;justify-content:space-between;min-height:58px}
.hwc-withdraw .wd-compact-request span:first-child{display:flex;align-items:center;gap:12px}
.hwc-withdraw .wd-compact-request b{margin:0}.hwc-withdraw .wd-compact-request small{color:#b5b7bd;font-size:10px}
.hwc-withdraw .wd-compact-chevron{font-size:24px;color:#e2c16d}
.hwc-withdraw .wd-detail-top{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;margin:10px 0;border:1px solid #51452f;border-radius:13px;background:#17191f;color:#f1d88e}
.hwc-withdraw .wd-address{overflow-wrap:anywhere;text-align:right}.hwc-withdraw .wd-copy{padding:6px 9px;border:1px solid #806a3c;border-radius:8px;background:#302819;color:#f3d98d;cursor:pointer}
.hwc-withdraw .wd-detail-grid>div .wd-red,.hwc-withdraw .wd-detail-grid>div .wd-green{font-size:12px}
@media(max-width:420px){.hwc-withdraw .wd-history-stats{grid-template-columns:1fr}.hwc-withdraw .wd-stat-tile{min-height:72px}}
`;
document.head.appendChild(css);

function showUserPage(title,html){
 var dash=$('dashboard'),page=$('modulePage'),card=$('memberCard');
 if(!dash){say('Withdraw page could not open because the dashboard is unavailable. Please refresh and sign in again.');return false;}
 /* Always create the shared subpage mount point if the host page did not create it. */
 if(!page){page=document.createElement('section');page.id='modulePage';page.className='dash-subpage';page.setAttribute('aria-live','polite');var shell=dash.querySelector('.dash-shell')||dash; shell.appendChild(page);}
 dash.querySelectorAll('.dash-subpage').forEach(function(x){x.classList.remove('active');});
 dash.querySelectorAll('[data-hwc-mining-card-hidden],[data-hwc-staking-card-hidden],[data-hwc-withdraw-hidden]').forEach(function(el){el.hidden=false;el.removeAttribute('data-hwc-mining-card-hidden');el.removeAttribute('data-hwc-staking-card-hidden');el.removeAttribute('data-hwc-withdraw-hidden');});
 page.setAttribute('data-hwc-active-module','withdraw');
 var cards=Array.prototype.slice.call(dash.querySelectorAll('#memberCard,#member-card,[id*="memberCard"],[id*="member-card"],[class*="member-card"],[class*="gold-member-card"]'));
 cards.forEach(function(el){if(!el.hidden){el.setAttribute('data-hwc-withdraw-hidden','1');el.hidden=true;}});
 if(card)card.hidden=true;page.hidden=false;page.classList.add('active');
 page.innerHTML='<button class="dash-back-home" id="hwcWithdrawBack" type="button">← Dashboard</button><h2>'+esc(title)+'</h2><div class="hwc-module-content"><div class="hwc-withdraw">'+html+'</div></div>';
 $('hwcWithdrawBack').onclick=function(){page.classList.remove('active');page.hidden=true;if(page.getAttribute('data-hwc-active-module')==='withdraw')page.removeAttribute('data-hwc-active-module');if($('dashboardMain'))$('dashboardMain').classList.add('active');cards.forEach(function(el){if(el.getAttribute('data-hwc-withdraw-hidden')==='1'){el.hidden=false;el.removeAttribute('data-hwc-withdraw-hidden');}});if(card)card.hidden=false;window.scrollTo(0,0);};
 window.scrollTo(0,0);return true;
}
function newKey(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);});}
async function renderHistory(uid){
 var host=$('hwcWithdrawHistory');if(!host)return;var q;
 try{q=await db.from('withdrawal_requests').select('id,asset,amount,network,status,fee_amount,net_amount,tx_hash,created_at,completed_at').eq('user_id',uid).order('created_at',{ascending:false}).limit(20);}
 catch(historyError){host.innerHTML='<p class="wd-muted">Withdrawal history could not be loaded. '+esc(historyError&&historyError.message||'Please try again.')+'</p>';return;}
 if(q.error){host.innerHTML='<p class="wd-muted">'+esc(q.error.message)+'</p>';return;}
 var rows=q.data||[];host.innerHTML=rows.length?rows.map(function(x){return '<div class="wd-history"><div style="display:flex;justify-content:space-between;gap:8px"><b>'+fmt(x.amount,4)+' '+esc(x.asset==='USD'?'USDT':x.asset)+'</b><span class="wd-status '+esc(x.status)+'">'+esc(x.status.toUpperCase())+'</span></div><small class="wd-muted">'+esc(x.network||'—')+' · '+dt(x.created_at)+'</small><div class="wd-muted">Fee: '+fmt(x.fee_amount,4)+' · Net: '+fmt(x.net_amount,4)+'</div>'+(x.tx_hash?'<div class="wd-muted">TX Hash: '+esc(x.tx_hash)+'</div>':'')+'</div>';}).join(''):'<p class="wd-muted">No withdrawal requests yet.</p>';
}
async function renderWithdraw(prefill){
 var u;try{u=await me();}catch(e){say(e.message||'Please sign in first.');return;}
 showUserPage('Withdraw','<div class="wd-card">Loading secure withdrawal settings…</div>');
 var rs;
 try{rs=await Promise.all([db.from('profiles').select('account_status,kyc_status').eq('id',u.id).maybeSingle(),db.from('wallets').select('balance_usd,reserved_usd,staked_usd').eq('user_id',u.id).maybeSingle(),db.rpc('hwc_get_withdrawal_policy',{p_asset:'USD'})]);}
 catch(loadError){console.error('HEWAD Withdraw: initial data load failed',loadError);showUserPage('Withdraw','<div class="wd-card wd-note">Withdrawal information could not be loaded. Please check your connection and try again. '+esc(loadError&&loadError.message||'')+'</div>');return;}
 var err=rs.find(function(x){return x&&x.error;});if(err){console.error('HEWAD Withdraw: database response error',err.error);showUserPage('Withdraw','<div class="wd-card wd-note">Withdrawal information could not be loaded: '+esc(err.error.message||'Unknown database error')+'. Please try again later.</div>');return;}
 var p=rs[0].data||{},w=rs[1].data||{},policy=rs[2].data||{};
 var balance=Math.max(0,Number(w.balance_usd||0)-Number(w.reserved_usd||0)-Number(w.staked_usd||0)),feePercent=policy.no_fee?0:Number(policy.fee_percent||0);
 var rawKyc=String(p.kyc_status||'not_verified').trim().toLowerCase().replace(/[ -]+/g,'_'),kycApproved=['approved','verified','active','kyc_verified','accepted','completed','complete'].includes(rawKyc),accountActive=String(p.account_status||'').trim().toLowerCase()==='active';
 var gate=!accountActive||!kycApproved;
 var html='<div class="wd-hero"><div class="wd-kicker">✦ &nbsp; HEWAD COIN · SECURE PAYOUT</div><h3>USDT Withdrawal</h3><p class="wd-muted">Send your USDT securely through BNB Smart Chain. Check your wallet address and network before confirming.</p><div class="wd-hero-meta"><span><i></i> SECURE NETWORK</span><span>BEP20</span></div></div>'+
 '<div class="wd-balance"><span>AVAILABLE USDT BALANCE</span><b>$'+fmt(balance,8)+'</b></div>'+
 (gate?'<div class="wd-card wd-note">Withdraw is available only to active accounts with approved KYC. Account: '+esc(p.account_status||'unknown')+' · KYC: '+esc(p.kyc_status||'not verified')+'.</div>':'')+
 '<form id="hwcWithdrawForm" class="wd-card"><div class="wd-form-heading"><span class="wd-form-icon">↗</span><div><b>Withdrawal Details</b><small>Enter your payout destination and amount</small></div></div><label for="hwcWithdrawNetwork">Network</label><select id="hwcWithdrawNetwork" required><option value="BEP20">BEP20 · BNB Smart Chain</option></select>'+
 '<label for="hwcWithdrawAddress">BEP20 Wallet Address</label><input id="hwcWithdrawAddress" type="text" maxlength="42" autocomplete="off" spellcheck="false" placeholder="0x…" required>'+
 '<label for="hwcWithdrawAmount">Withdraw Amount (USDT)</label><input id="hwcWithdrawAmount" type="number" min="1" step="0.00000001" placeholder="Minimum 1 USDT" required>'+
 '<div class="wd-summary"><div><span>Withdrawal Fee ('+fmt(feePercent,2)+'%)</span><b id="hwcWithdrawFee">0.00000000 USDT</b></div><div><span>Net Amount</span><b id="hwcWithdrawNet">0.00000000 USDT</b></div></div>'+
 '<div class="wd-note">A valid BEP20 wallet address is required. The request cannot be sent without it. Your amount is reserved while the administrator reviews the request.</div>'+
 '<button class="wd-primary" type="submit" '+(gate?'disabled':'')+'>Send Withdraw</button></form>'+
 '<section class="wd-card"><h3>Withdraw History</h3><div id="hwcWithdrawHistory">Loading history…</div></section>';
 showUserPage('Withdraw',html);await renderHistory(u.id);
 var form=$('hwcWithdrawForm'),amount=$('hwcWithdrawAmount'),address=$('hwcWithdrawAddress');
 if(prefill){amount.value=prefill.amount||'';address.value=prefill.address||'';}
 var minimum=policy.no_minimum?1:Math.max(1,Number(policy.min_amount||1));
 function calc(){var a=Number(amount.value||0),f=policy.no_fee?0:Math.round(a*feePercent/100*1e8)/1e8,n=Math.max(0,a-f);$('hwcWithdrawFee').textContent=fmt(f,8)+' USDT';$('hwcWithdrawNet').textContent=fmt(n,8)+' USDT';var validAddress=/^0x[a-fA-F0-9]{40}$/.test(address.value.trim());var validAmount=Number.isFinite(a)&&a>=minimum&&a<=balance;var submit=$('hwcWithdrawForm').querySelector('button[type="submit"]');if(submit){submit.disabled=gate||balance<minimum||!validAmount||!validAddress;submit.title=balance<minimum?'Available balance is below the minimum withdrawal of '+fmt(minimum,2)+' USDT':(!validAmount?'Enter an amount between '+fmt(minimum,2)+' USDT and your available balance':(!validAddress?'Enter a valid BEP20 wallet address':''));}}
 amount.addEventListener('input',calc);address.addEventListener('input',calc);calc();
 form.addEventListener('submit',function(e){
  e.preventDefault();var a=Number(amount.value),addr=address.value.trim();
  if(!Number.isFinite(a)||a<minimum)return say('Minimum withdrawal is '+fmt(minimum,8)+' USDT.');
  if(!addr)return say('BEP20 wallet address is required.');
  if(!/^0x[a-fA-F0-9]{40}$/.test(addr))return say('Enter a valid BEP20 address: 0x followed by 40 hexadecimal characters.');
  if(a>balance)return say('Insufficient available USDT balance.');
  if(!policy.no_minimum&&a<Number(policy.min_amount||0))return say('Minimum withdrawal is '+fmt(policy.min_amount,8)+' USDT.');
  if(!policy.no_maximum&&Number(policy.max_amount)>0&&a>Number(policy.max_amount))return say('Maximum withdrawal per request is '+fmt(policy.max_amount,8)+' USDT.');
  var fee=policy.no_fee?0:Math.round(a*feePercent/100*1e8)/1e8,net=Math.round((a-fee)*1e8)/1e8,key=newKey();
  var reviewDate=dt(new Date().toISOString());
  function reviewDetails(){return '<div class="wd-review-details">'+
   '<div><span>Network</span><b>BEP20 · BNB Smart Chain</b></div>'+
   '<div><span>Wallet Address</span><b>'+esc(addr)+'</b></div>'+
   '<div><span>Withdrawal Amount</span><b>'+fmt(a,8)+' USDT</b></div>'+
   '<div><span>Withdrawal Fee</span><b>'+fmt(fee,8)+' USDT</b></div>'+
   '<div><span>Net Amount</span><b>'+fmt(net,8)+' USDT</b></div>'+
   '<div><span>Date &amp; Time</span><b>'+esc(reviewDate)+'</b></div></div>';}
  function actionButtons(confirmLabel){return '<div class="wd-actions wd-review-actions">'+
   '<button class="wd-danger" id="hwcWithdrawConfirm" type="button">'+esc(confirmLabel)+'</button>'+
   '<button class="wd-secondary wd-review-edit" id="hwcWithdrawEdit" type="button">✏️ Edit</button></div>';}
  function bindEdit(){var edit=$('hwcWithdrawEdit');if(edit)edit.onclick=function(){renderWithdraw({amount:a,address:addr});};}
  function showReviewStage(finalStage){
   var title=finalStage?'Final Confirmation':'Review Withdrawal';
   var kicker=finalStage?'SECOND CONFIRMATION':'FINAL REVIEW';
   var heading=finalStage?'Confirm your withdrawal':'Confirm your withdrawal';
   var copy=finalStage?'Please confirm all withdrawal details once more before submitting.':'Review every detail before sending your request.';
   showUserPage(title,'<div class="wd-hero"><div class="wd-kicker">'+kicker+'</div><h3>'+heading+'</h3><p class="wd-muted">'+copy+'</p></div>'+
    '<div class="wd-card">'+reviewDetails()+'<div class="wd-note">Confirm reserves the amount and submits a pending request. No payment is sent automatically.</div>'+actionButtons('Confirm')+'</div>');
   bindEdit();
   var confirmButton=$('hwcWithdrawConfirm');
   confirmButton.onclick=function(){
    if(!finalStage){showReviewStage(true);return;}
    submitFinalWithdrawal(confirmButton);
   };
  }
  async function submitFinalWithdrawal(button){
   if(button.disabled)return;
   button.disabled=true;button.textContent='Submitting…';
   try{
    var q=await db.rpc('hwc_create_withdrawal_request',{p_asset:'USDT',p_amount:a,p_withdrawal_method:'BEP20',p_destination:addr,p_request_key:key});
    if(q.error)throw q.error;
    showUserPage('Withdrawal Successful','<div class="wd-card wd-success-card"><div class="wd-success-heading"><div class="wd-success-emoji">🎉 🎊 🥳</div><h3>Congratulations!</h3><b>Withdrawal Request Submitted Successfully</b><div class="wd-success-check">✅</div><p class="wd-muted">Your request has been received and is now pending admin review.</p></div>'+
     '<div class="wd-review-details">'+
     '<div><span>Network</span><b>BEP20 · BNB Smart Chain</b></div>'+
     '<div><span>Wallet Address</span><b>'+esc(addr)+'</b></div>'+
     '<div><span>Withdrawal Amount</span><b>'+fmt(a,8)+' USDT</b></div>'+
     '<div><span>Withdrawal Fee</span><b>'+fmt(fee,8)+' USDT</b></div>'+
     '<div><span>Net Amount</span><b>'+fmt(net,8)+' USDT</b></div>'+
     '<div><span>Date &amp; Time</span><b>'+esc(reviewDate)+'</b></div>'+
     '<div><span>Status</span><b><span class="wd-status">PENDING</span></b></div>'+
     '<div><span>Request ID</span><b>'+esc(q.data)+'</b></div></div>'+
     '<div class="wd-note">Your funds are reserved. No payment has been sent automatically.</div>'+
     '<button class="wd-primary wd-review-done" id="hwcWithdrawReturn" type="button">✓ Done</button></div>');
    $('hwcWithdrawReturn').onclick=function(){renderWithdraw();};
   }catch(err){
    var note=document.querySelector('.hwc-withdraw .wd-review-error');
    if(!note){note=document.createElement('div');note.className='wd-note wd-review-error';var card=button.closest('.wd-card');if(card)card.insertBefore(note,card.querySelector('.wd-actions'));}
    note.textContent='Request could not be submitted: '+(err&&err.message?err.message:'Please try again.');
    button.disabled=false;button.textContent='Confirm';
   }
  }
  showReviewStage(false);
 });
}

var adminView=null;
function getAdminPanel(){return $('adminPanel')||document.querySelector('#adminPanel,[data-admin-panel]');}
function getAdminHome(){return $('adminHome')||(getAdminPanel()&&getAdminPanel().querySelector('#adminHome,[data-admin-home]'));}
function isAdmin(){return window.HEWAD_USER_ROLE==='admin';}
function ensureAdminView(){var panel=getAdminPanel();if(!panel)return null;if(!adminView||!document.contains(adminView)){adminView=$('hwcWithdrawAdminView');if(!adminView){adminView=document.createElement('section');adminView.id='hwcWithdrawAdminView';adminView.className='admin-view hwc-admin-page';adminView.style.display='none';panel.appendChild(adminView);}}return adminView;}
function addAdminMenu(){
 var home=getAdminHome();if(!isAdmin()||!home)return;var grid=home.querySelector('.hwc-admin-grid');if(!grid)return;
 if(!grid.querySelector('[data-hwc-withdraw-admin="settings"]')){var st=document.createElement('button');st.type='button';st.className='hwc-admin-option';st.dataset.hwcWithdrawAdmin='settings';st.innerHTML='<span class="ico">⚙</span><span><strong>Withdraw Management</strong><small>USDT, AFN and HDC withdrawal fees and limits</small></span><span class="arrow">›</span>';grid.appendChild(st);}
 var r=grid.querySelector('[data-hwc-withdraw-admin="requests"]');if(!r){r=document.createElement('button');r.type='button';r.className='hwc-admin-option';r.dataset.hwcWithdrawAdmin='requests';r.innerHTML='<span class="ico">⬇</span><span><strong>Withdraw Requests</strong><small>USD / USDT request review, approval, rejection and history</small></span><span class="arrow">›</span>';grid.appendChild(r);}
}

function showAdmin(html){var panel=getAdminPanel(),home=getAdminHome(),v=ensureAdminView();if(!panel||!v){say('Control Center is still loading. Please reopen it.');return;}if(home){home.hidden=true;home.style.display='none';}panel.querySelectorAll('.admin-view').forEach(function(x){x.hidden=true;x.style.display='none';});v.hidden=false;v.style.display='block';v.innerHTML='<div class="hwc-withdraw">'+html+'</div>';window.scrollTo(0,0);}
function adminBack(){var panel=getAdminPanel(),home=getAdminHome();if(adminView){adminView.hidden=true;adminView.style.display='none';}if(panel)panel.querySelectorAll('.admin-view').forEach(function(x){x.hidden=true;x.style.display='none';});if(home){home.hidden=false;home.style.display='block';}}
function backHtml(){return '<button type="button" class="hwc-admin-back" data-wd-back>‹ Control Center</button>';}
function switchHtml(id,label,checked){return '<div class="wd-switch-row"><span>'+esc(label)+'</span><label class="wd-switch"><input type="checkbox" id="'+id+'" '+(checked?'checked':'')+'><i></i></label></div>';}
var wdAssets=[{key:'USD',sym:'USDT',name:'USDT · US Dollar',step:'0.00000001'},{key:'AFN',sym:'AFN',name:'AFN · Afghan Afghani',step:'0.01'},{key:'HDC',sym:'HDC',name:'HDC · Hewad Coin',step:'0.00000001'}];
 var currentWithdrawMethod='BEP20';
 async function getBinancePolicy(){var q=await db.rpc('hwc_get_binance_uid_withdrawal_policy');if(q.error)throw q.error;return q.data||{};}
 function binancePolicyCard(p,mode){if(mode==='fee')return '<section class="wd-setting"><h4>BINANCE UID · USDT Withdrawal</h4><div class="wd-field"><label>Withdrawal Fee (%)</label><input id="wdFee-BINANCE_UID" type="number" min="0" max="100" step="0.01" value="'+esc(p.fee_percent==null?0:p.fee_percent)+'">'+switchHtml('wdFeeEnabled-BINANCE_UID','Fee Status',!p.no_fee)+'</div><button class="wd-primary" type="button" data-wd-save-binance-fee>Save Binance Fee</button></section>';return '<section class="wd-setting"><h4>BINANCE UID · USDT</h4><div class="wd-field"><label>Minimum Withdrawal (USDT)</label><input id="wdMin-BINANCE_UID" type="number" min="0" step="0.00000001" value="'+esc(p.min_amount==null?0:p.min_amount)+'">'+switchHtml('wdMinEnabled-BINANCE_UID','Minimum Limit',!p.no_minimum)+'</div><div class="wd-field"><label>Maximum Withdrawal (USDT)</label><input id="wdMax-BINANCE_UID" type="number" min="0" step="0.00000001" value="'+esc(p.max_amount==null?0:p.max_amount)+'">'+switchHtml('wdMaxEnabled-BINANCE_UID','Maximum Limit',!p.no_maximum)+'</div><button class="wd-primary" type="button" data-wd-save-binance-control>Save Binance UID Control</button></section>';}
async function loadSettings(){
 showAdmin(backHtml()+'<div class="wd-hero"><div class="wd-kicker">HEWAD COIN · ADMIN FINANCE</div><h3>Withdraw Management</h3><p class="wd-muted">Manage independent fees and withdrawal limits for USDT, AFN and HDC.</p></div>'+
 '<button type="button" class="wd-request-item" data-wd-subview="fee"><b>1. Withdraw Fee</b><small>Percentage fee and independent ON/OFF switch for each asset.</small></button>'+
 '<button type="button" class="wd-request-item" data-wd-subview="control"><b>2. Withdraw Control</b><small>Minimum and single-withdrawal maximum, each with its own ON/OFF switch.</small></button>'+
 '<button type="button" class="wd-request-item" data-wd-subview="convert"><b>3. Convert Fee</b><small>Percentage conversion fee and independent ON/OFF switch for each asset.</small></button>');
}
function bindPolicySwitch(switchId,inputId){
 var sw=$(switchId),inp=$(inputId);if(!sw||!inp)return;
 inp.disabled=!sw.checked;
 sw.addEventListener('change',function(){inp.disabled=!sw.checked;});
}
async function loadFeeSettings(){
 showAdmin(backHtml()+'<div class="wd-hero"><div class="wd-kicker">HEWAD COIN · ADMIN FINANCE</div><h3>Withdraw Fee</h3><p class="wd-muted">Set a percentage fee separately for each coin. OFF means zero fee.</p></div><div id="hwcWithdrawSettings">Loading fee settings…</div>');
 var host=$('hwcWithdrawSettings'),rows=await Promise.all(wdAssets.map(function(a){return db.rpc('hwc_get_withdrawal_policy',{p_asset:a.key});}));
 var bad=rows.find(function(x){return x.error;});if(bad){host.innerHTML='<div class="wd-card wd-note">'+esc(bad.error.message)+'</div>';return;}
 var bp=await getBinancePolicy(),cards=wdAssets.map(function(a,i){var p=rows[i].data||{};return '<section class="wd-setting"><h4>'+a.name+'</h4><div class="wd-field"><label>Withdrawal Fee (%)</label><input id="wdFee-'+a.key+'" type="number" min="0" max="100" step="0.01" value="'+esc(p.fee_percent==null?0:p.fee_percent)+'">'+switchHtml('wdFeeEnabled-'+a.key,'Fee Status',!p.no_fee)+'</div><button class="wd-primary" type="button" data-wd-save-fee="'+a.key+'">Save '+a.sym+' Fee</button></section>';});
 cards.splice(1,0,binancePolicyCard(bp,'fee'));host.innerHTML=cards.join('');
 wdAssets.forEach(function(a){bindPolicySwitch('wdFeeEnabled-'+a.key,'wdFee-'+a.key);});bindPolicySwitch('wdFeeEnabled-BINANCE_UID','wdFee-BINANCE_UID');
}
async function saveFeeSettings(a){
 var asset=wdAssets.find(function(x){return x.key===a;});if(!asset)return;var fee=Number($('wdFee-'+a).value),enabled=$('wdFeeEnabled-'+a).checked;
 if(!Number.isFinite(fee)||fee<0||fee>100)return say('Enter a fee percentage between 0 and 100.');
 var b=document.querySelector('[data-wd-save-fee="'+a+'"]');if(b){b.disabled=true;b.textContent='Saving…';}
 try{var current=await db.rpc('hwc_get_withdrawal_policy',{p_asset:a});if(current.error)throw current.error;var p=current.data||{};
  var q=await db.rpc('hwc_admin_update_withdrawal_policy',{p_asset:a,p_fee_percent:fee,p_no_fee:!enabled,p_min_amount:Number(p.min_amount||0),p_no_minimum:!!p.no_minimum,p_max_24h_amount:Number(p.max_amount||0),p_no_maximum:!!p.no_maximum});
  if(q.error)throw q.error;say(asset.sym+' withdrawal fee saved.');
 }catch(e){say(e.message||'Could not save withdrawal fee.');}finally{if(b){b.disabled=false;b.textContent='Save '+asset.sym+' Fee';}}
}
async function saveBinanceFeeSettings(){var fee=Number($('wdFee-BINANCE_UID').value),enabled=$('wdFeeEnabled-BINANCE_UID').checked;if(!Number.isFinite(fee)||fee<0||fee>100)return say('Enter a fee percentage between 0 and 100.');var b=document.querySelector('[data-wd-save-binance-fee]');if(b){b.disabled=true;b.textContent='Saving…';}try{var p=await getBinancePolicy(),q=await db.rpc('hwc_admin_update_binance_uid_withdrawal_policy',{p_fee_percent:fee,p_no_fee:!enabled,p_min_amount:Number(p.min_amount||0),p_no_minimum:!!p.no_minimum,p_max_amount:Number(p.max_amount||0),p_no_maximum:!!p.no_maximum});if(q.error)throw q.error;say('Binance UID withdrawal fee saved.');}catch(e){say(e.message||'Could not save Binance UID fee.');}finally{if(b){b.disabled=false;b.textContent='Save Binance Fee';}}}
async function loadControlSettings(){
 showAdmin(backHtml()+'<div class="wd-hero"><div class="wd-kicker">HEWAD COIN · ADMIN LIMITS</div><h3>Withdraw Control</h3><p class="wd-muted">Minimum OFF allows a 1-unit withdrawal. Maximum OFF removes the per-request maximum. The internal rolling 24-hour check remains automatic.</p></div><div id="hwcWithdrawSettings">Loading control settings…</div>');
 var host=$('hwcWithdrawSettings'),rows=await Promise.all(wdAssets.map(function(a){return db.rpc('hwc_get_withdrawal_policy',{p_asset:a.key});}));
 var bad=rows.find(function(x){return x.error;});if(bad){host.innerHTML='<div class="wd-card wd-note">'+esc(bad.error.message)+'</div>';return;}
 var bp=await getBinancePolicy(),cards=wdAssets.map(function(a,i){var p=rows[i].data||{};return '<section class="wd-setting"><h4>'+a.name+'</h4><div class="wd-field"><label>Minimum Withdrawal ('+a.sym+')</label><input id="wdMin-'+a.key+'" type="number" min="0" step="'+a.step+'" value="'+esc(p.min_amount==null?0:p.min_amount)+'">'+switchHtml('wdMinEnabled-'+a.key,'Minimum Limit',!p.no_minimum)+'</div><div class="wd-field"><label>Maximum Withdrawal ('+a.sym+')</label><input id="wdMax-'+a.key+'" type="number" min="0" step="'+a.step+'" value="'+esc(p.max_amount==null?0:p.max_amount)+'">'+switchHtml('wdMaxEnabled-'+a.key,'Maximum Limit',!p.no_maximum)+'</div><button class="wd-primary" type="button" data-wd-save-control="'+a.key+'">Save '+a.sym+' Control</button></section>';});
 cards.splice(1,0,binancePolicyCard(bp,'control'));host.innerHTML=cards.join('');
 wdAssets.forEach(function(a){bindPolicySwitch('wdMinEnabled-'+a.key,'wdMin-'+a.key);bindPolicySwitch('wdMaxEnabled-'+a.key,'wdMax-'+a.key);});bindPolicySwitch('wdMinEnabled-BINANCE_UID','wdMin-BINANCE_UID');bindPolicySwitch('wdMaxEnabled-BINANCE_UID','wdMax-BINANCE_UID');
}
async function saveControlSettings(a){
 var asset=wdAssets.find(function(x){return x.key===a;});if(!asset)return;var mn=Number($('wdMin-'+a).value),mx=Number($('wdMax-'+a).value),minEnabled=$('wdMinEnabled-'+a).checked,maxEnabled=$('wdMaxEnabled-'+a).checked;
 if(!Number.isFinite(mn)||mn<0||!Number.isFinite(mx)||mx<0)return say('Enter valid withdrawal limits.');
 if(minEnabled&&mn<=0)return say('Minimum amount must be greater than zero when its switch is ON.');
 if(maxEnabled&&mx<=0)return say('Maximum amount must be greater than zero when its switch is ON.');
 if(minEnabled&&maxEnabled&&mx<mn)return say('Maximum withdrawal cannot be less than minimum withdrawal.');
 var b=document.querySelector('[data-wd-save-control="'+a+'"]');if(b){b.disabled=true;b.textContent='Saving…';}
 try{var current=await db.rpc('hwc_get_withdrawal_policy',{p_asset:a});if(current.error)throw current.error;var p=current.data||{};
  var q=await db.rpc('hwc_admin_update_withdrawal_policy',{p_asset:a,p_fee_percent:Number(p.fee_percent||0),p_no_fee:!!p.no_fee,p_min_amount:mn,p_no_minimum:!minEnabled,p_max_24h_amount:mx,p_no_maximum:!maxEnabled});
  if(q.error)throw q.error;say(asset.sym+' withdrawal controls saved.');
 }catch(e){say(e.message||'Could not save withdrawal controls.');}finally{if(b){b.disabled=false;b.textContent='Save '+asset.sym+' Control';}}
}
async function saveBinanceControlSettings(){var mn=Number($('wdMin-BINANCE_UID').value),mx=Number($('wdMax-BINANCE_UID').value),minEnabled=$('wdMinEnabled-BINANCE_UID').checked,maxEnabled=$('wdMaxEnabled-BINANCE_UID').checked;if(!Number.isFinite(mn)||mn<0||!Number.isFinite(mx)||mx<0)return say('Enter valid Binance UID withdrawal limits.');if(minEnabled&&mn<=0)return say('Minimum amount must be greater than zero when ON.');if(maxEnabled&&mx<=0)return say('Maximum amount must be greater than zero when ON.');if(minEnabled&&maxEnabled&&mx<mn)return say('Maximum cannot be less than minimum.');var b=document.querySelector('[data-wd-save-binance-control]');if(b){b.disabled=true;b.textContent='Saving…';}try{var p=await getBinancePolicy(),q=await db.rpc('hwc_admin_update_binance_uid_withdrawal_policy',{p_fee_percent:Number(p.fee_percent||0),p_no_fee:!!p.no_fee,p_min_amount:mn,p_no_minimum:!minEnabled,p_max_amount:mx,p_no_maximum:!maxEnabled});if(q.error)throw q.error;say('Binance UID withdrawal limits saved.');}catch(e){say(e.message||'Could not save Binance UID limits.');}finally{if(b){b.disabled=false;b.textContent='Save Binance UID Control';}}}
async function loadConvertFeeSettings(){
 showAdmin(backHtml()+'<div class="wd-hero"><div class="wd-kicker">HEWAD COIN · CONVERSION SETTINGS</div><h3>Convert Fee</h3><p class="wd-muted">Set a percentage conversion fee for each asset. OFF means zero conversion fee.</p></div><div id="hwcConvertFeeSettings">Loading conversion fee settings…</div>');
 var host=$('hwcConvertFeeSettings');
 var rows=await Promise.all(wdAssets.map(function(a){return db.rpc('hwc_get_convert_fee_policy',{p_asset:a.key});}));
 var bad=rows.find(function(x){return x.error;});if(bad){host.innerHTML='<div class="wd-card wd-note">'+esc(bad.error.message)+'</div>';return;}
 host.innerHTML=wdAssets.map(function(a,i){var p=rows[i].data||{};
 return '<section class="wd-setting"><h4>'+a.name+'</h4>'+
 '<div class="wd-field"><label>Convert Fee (%)</label><input id="wdConvertFee-'+a.key+'" type="number" min="0" max="100" step="0.01" value="'+esc(p.fee_percent==null?1:p.fee_percent)+'">'+switchHtml('wdConvertFeeEnabled-'+a.key,'Convert Fee Status',!!p.fee_enabled)+'</div>'+
 '<button class="wd-primary" type="button" data-wd-save-convert="'+a.key+'">Save '+a.sym+' Convert Fee</button></section>';}).join('');
 wdAssets.forEach(function(a){bindPolicySwitch('wdConvertFeeEnabled-'+a.key,'wdConvertFee-'+a.key);});
}
async function saveConvertFeeSettings(a){
 var asset=wdAssets.find(function(x){return x.key===a;});if(!asset)return;
 var fee=Number($('wdConvertFee-'+a).value),enabled=$('wdConvertFeeEnabled-'+a).checked;
 if(!Number.isFinite(fee)||fee<0||fee>100)return say('Enter a conversion fee percentage between 0 and 100.');
 var b=document.querySelector('[data-wd-save-convert="'+a+'"]');if(b){b.disabled=true;b.textContent='Saving…';}
 try{
  var q=await db.rpc('hwc_admin_update_convert_fee_policy',{p_asset:a,p_fee_percent:fee,p_fee_enabled:enabled});
  if(q.error)throw q.error;say(asset.sym+' conversion fee saved.');
 }catch(e){say(e.message||'Could not save conversion fee.');}
 finally{if(b){b.disabled=false;b.textContent='Save '+asset.sym+' Convert Fee';}}
}
var currentWithdrawBucket='pending';
function shortRequestId(id){return 'WR-'+String(id||'').replace(/-/g,'').slice(0,8).toUpperCase();}
function withdrawBucketTitle(bucket){return ({pending:'Withdraw Request',approved:'Withdraw Approve',rejected:'Withdraw Reject',all:'All Withdrawals',paid:'Withdrawn Dollars'})[bucket]||'Withdraw History';}
function bucketBackHtml(){return '<button type="button" class="hwc-admin-back" data-wd-back-list>‹ '+esc(withdrawBucketTitle(currentWithdrawBucket))+'</button>';}
async function loadWithdrawHome(){currentWithdrawMethod='BEP20';showAdmin(backHtml()+'<div class="wd-hero"><div class="wd-kicker">HEWAD COIN · ADMIN FINANCE</div><h3>WITHDRAW REQUESTS</h3><p class="wd-muted">Select the withdrawal method to manage its requests separately.</p></div>'+'<button type="button" class="wd-request-item" data-wd-method="BEP20"><b>BEP20 Withdraw Requests</b><small>Normal USDT wallet-address withdrawals</small></button>'+'<button type="button" class="wd-request-item" data-wd-method="BINANCE_UID"><b>Binance UID Withdraw Requests</b><small>USDT withdrawals to Binance UID accounts</small></button>');}
async function loadMethodBuckets(method){currentWithdrawMethod=method==='BINANCE_UID'?'BINANCE_UID':'BEP20';var label=currentWithdrawMethod==='BINANCE_UID'?'Binance UID':'BEP20';showAdmin(backHtml()+'<div class="wd-hero"><div class="wd-kicker">HEWAD COIN · '+label.toUpperCase()+'</div><h3>'+label+' WITHDRAW REQUESTS</h3><p class="wd-muted">Manage only '+label+' requests using the existing approval, rejection and history workflow.</p></div>'+'<button type="button" class="wd-request-item" data-wd-bucket="pending"><b>1. Withdraw Request</b><small>New pending '+label+' requests</small></button>'+'<button type="button" class="wd-request-item" data-wd-bucket="approved"><b>2. Withdraw Approve</b><small>Approved requests awaiting payout or already completed</small></button>'+'<button type="button" class="wd-request-item" data-wd-bucket="rejected"><b>3. Withdraw Reject</b><small>Rejected requests; eligible requests may be re-approved once</small></button>'+'<button type="button" class="wd-request-item" data-wd-history><b>4. Withdraw History</b><small>'+label+' withdrawal statistics and complete history</small></button>');}
async function loadWithdrawHistory(){
 showAdmin(bucketBackHtml()+'<div class="wd-hero"><div class="wd-kicker">HEWAD COIN · WITHDRAW ANALYTICS</div><h3>WITHDRAW HISTORY</h3><p class="wd-muted">USD / USDT withdrawal statistics from recorded requests.</p></div><div id="hwcWithdrawStats">Loading statistics…</div>');
 var host=$('hwcWithdrawStats');
 var q=await db.from('withdrawal_requests').select('id,asset,amount,net_amount,status,created_at,withdrawal_method').eq('asset','USD').eq('withdrawal_method',currentWithdrawMethod).order('created_at',{ascending:false}).limit(5000);
 if(q.error){host.innerHTML='<div class="wd-card wd-note">'+esc(q.error.message)+'</div>';return;}
 var rows=q.data||[],all=rows.length,approved=rows.filter(function(x){return x.status==='approved'||x.status==='completed';}).length,rejected=rows.filter(function(x){return x.status==='rejected';}).length,paid=rows.filter(function(x){return x.status==='completed';}),paidNet=paid.reduce(function(n,x){return n+Number(x.net_amount||0);},0);
 host.innerHTML='<div class="wd-history-stats">'+
 '<button type="button" class="wd-stat-tile" data-wd-bucket="all"><small>ټول ویډراګانې · All Withdrawals</small><b>'+fmt(all,0)+'</b></button>'+
 '<button type="button" class="wd-stat-tile" data-wd-bucket="paid"><small>ویډرا شوي ډالر · Withdrawn Dollars</small><b class="wd-green">$'+fmt(paidNet,8)+'</b></button>'+
 '<button type="button" class="wd-stat-tile" data-wd-bucket="approved"><small>تأیید ویډرا · Approved Withdrawals</small><b class="wd-green">'+fmt(approved,0)+'</b></button>'+
 '<button type="button" class="wd-stat-tile" data-wd-bucket="rejected"><small>رد ویډرا · Rejected Withdrawals</small><b class="wd-red">'+fmt(rejected,0)+'</b></button></div>'+
 '<p class="wd-muted">Withdrawn Dollars includes completed payouts only and totals the net amount actually sent.</p>';
}
async function loadBucket(bucket){
 currentWithdrawBucket=bucket;
 var title=withdrawBucketTitle(bucket);
 showAdmin(bucketBackHtml()+'<div class="wd-hero"><div class="wd-kicker">HEWAD COIN · USD WITHDRAWALS</div><h3>'+esc(title)+'</h3><p class="wd-muted">Select a request card to open its complete details on a separate page.</p></div><div id="hwcWithdrawRequestList">Loading requests…</div>');
 var host=$('hwcWithdrawRequestList'),q=await db.from('withdrawal_requests').select('id,asset,amount,status,created_at,approved_at,rejected_at,completed_at,withdrawal_method,binance_uid').eq('asset','USD').eq('withdrawal_method',currentWithdrawMethod).order('created_at',{ascending:false}).limit(5000);
 if(q.error){host.innerHTML='<div class="wd-card wd-note">'+esc(q.error.message)+'</div>';return;}
 var rows=(q.data||[]).filter(function(x){
  if(bucket==='pending')return x.status==='pending';
  if(bucket==='approved')return x.status==='approved'||x.status==='completed';
  if(bucket==='rejected')return x.status==='rejected';
  if(bucket==='paid')return x.status==='completed';
  return true;
 });
 host.innerHTML=rows.length?rows.map(function(x){var label=x.status==='completed'?'Completed':x.status.charAt(0).toUpperCase()+x.status.slice(1);return '<button type="button" class="wd-request-item wd-compact-request" data-wd-open="'+esc(x.id)+'"><span><b>'+esc(shortRequestId(x.id))+'</b><small>'+esc(label)+'</small></span><span class="wd-compact-chevron">›</span></button>';}).join(''):'<div class="wd-card wd-muted">No USD withdrawal requests in this section.</div>';
}
async function openRequest(id){
 var rq=await db.from('withdrawal_requests').select('id,user_id,asset,amount,withdrawal_method,destination,status,admin_note,created_at,network,fee_rate,fee_amount,net_amount,tx_hash,reviewed_by,reviewed_at,approved_at,rejected_at,completed_at,completed_by,binance_account_name,binance_uid').eq('id',id).eq('asset','USD').eq('withdrawal_method',currentWithdrawMethod).maybeSingle();
 if(rq.error||!rq.data){say(rq.error?rq.error.message:'USD withdrawal request not found.');return;}
 var w=rq.data;
 showAdmin('<button type="button" class="hwc-admin-back" data-wd-back-list>‹ '+esc(withdrawBucketTitle(currentWithdrawBucket))+'</button><div id="hwcWithdrawRequestDetail"><div class="wd-card">Loading complete member details…</div></div>');
 var host=$('hwcWithdrawRequestDetail');
 var rs=await Promise.all([
  db.from('profiles').select('id,first_name,last_name,account_status,kyc_status,card_number,referral_code,created_at').eq('id',w.user_id).maybeSingle(),
  db.from('wallets').select('balance_hwc,balance_usd,balance_afn,reserved_hwc,reserved_usd,reserved_afn,staked_hwc').eq('user_id',w.user_id).maybeSingle(),
  db.from('staking_positions').select('id,plan_name,principal,original_principal,status,started_at,matures_at').eq('user_id',w.user_id).neq('status','reset').order('started_at',{ascending:false}).limit(500),
  db.rpc('hwc_admin_withdrawal_user_email',{p_user_id:w.user_id})
 ]);
 var bad=rs.find(function(x){return x.error;});if(bad){host.innerHTML='<div class="wd-card wd-note">'+esc(bad.error.message)+'</div>';return;}
 var p=rs[0].data||{},bal=rs[1].data||{},pos=rs[2].data||[],email=rs[3].data||'—',name=[p.first_name,p.last_name].filter(Boolean).join(' ')||'Member';
 var staked=pos.reduce(function(n,x){return n+Number(x.original_principal||x.principal||0);},0);
 var detailRow=function(label,value,extra){return '<div'+(extra?' class="'+extra+'"':'')+'><span>'+label+'</span><b>'+value+'</b></div>';};
 var positions=pos.length?pos.map(function(x){return '<div class="wd-history"><b>'+esc(x.plan_name||'HDC Position')+' · '+fmt(x.original_principal||x.principal,8)+' HDC</b><small class="wd-muted">'+esc(x.status)+' · '+dt(x.started_at)+' → '+dt(x.matures_at)+'</small></div>';}).join(''):'<p class="wd-muted">No staking positions.</p>';
 var fee='<b class="wd-red">$'+fmt(w.fee_amount,8)+'</b>',net='<b class="wd-green">$'+fmt(w.net_amount,8)+'</b>';
 var actions='';
 if(w.status==='pending')actions='<div class="wd-actions"><button type="button" class="wd-primary" data-wd-accept="'+esc(w.id)+'">Approve</button><button type="button" class="wd-danger" data-wd-reject="'+esc(w.id)+'">Reject</button></div>';
 else if(w.status==='approved')actions='<div class="wd-note">Approved for manual payout. Send the net amount to the member, then record the '+(w.network==='BINANCE_UID'?'Binance payout reference':'transaction hash')+'.</div><label>'+(w.network==='BINANCE_UID'?'Binance Payment Reference':'TX Hash / Payment Reference')+'</label><input id="wdTxHash" type="text" maxlength="160" placeholder="Enter payout reference"><button type="button" class="wd-primary" data-wd-complete="'+esc(w.id)+'">Submit Payment Reference & Complete</button>';
 else if(w.status==='rejected'&&!w.approved_at)actions='<div class="wd-note">This request was rejected. The reserved funds were released. It may be approved once if the administrator chooses.</div><button type="button" class="wd-primary" data-wd-reapprove="'+esc(w.id)+'">Re-Approve Once</button>';
 else if(w.status==='rejected'&&w.approved_at)actions='<div class="wd-note">This request was already re-approved once. Further approval is disabled.</div>';
 else if(w.status==='completed')actions='<div class="wd-note">Payout completed. TX Hash: '+esc(w.tx_hash||'—')+'</div>';
 host.innerHTML='<div class="wd-detail-top"><b>'+esc(shortRequestId(w.id))+'</b><span class="wd-status '+esc(w.status)+'">'+esc(w.status.toUpperCase())+'</span></div>'+
 '<section class="wd-card"><h3>1. Member Information</h3><div class="wd-detail-grid">'+
 detailRow('Name',esc(name))+detailRow('Email',esc(email))+detailRow('KYC',esc(p.kyc_status||'unknown'))+
 detailRow('AFN Balance',fmt(bal.balance_afn,2)+' AFN')+detailRow('USD Balance','$'+fmt(bal.balance_usd,8))+
 detailRow('HEWAD COIN Balance',fmt(bal.balance_hwc,8)+' HDC')+detailRow('Staked HDC',fmt(staked,8)+' HDC')+
 detailRow('Total Positions',fmt(pos.length,0))+'</div><h4>Position Details</h4>'+positions+'</section>'+
 '<section class="wd-card"><h3>2. Withdraw Request</h3><div class="wd-detail-grid">'+
 detailRow('Name',esc(name))+detailRow('Withdraw Method',esc(w.network||w.withdrawal_method||'BEP20'))+
 (w.network==='BINANCE_UID'?detailRow('Binance Account Name',esc(w.binance_account_name||'—'))+detailRow('Binance UID',esc(w.binance_uid||w.destination||'—')):detailRow('Wallet Address','<span class="wd-address">'+esc(w.destination)+'</span> <button type="button" class="wd-copy" data-wd-copy="'+esc(w.destination)+'">Copy</button>'))+
 detailRow('Amount','
 detailRow('Request Date',dt(w.created_at))+detailRow('Approval Date',dt(w.approved_at||((w.status==='approved'||w.status==='completed')?w.reviewed_at:null)))+
 detailRow('Rejection Date',dt(w.rejected_at|| (w.status==='rejected'?w.reviewed_at:null)))+
 detailRow('Payment Date',dt(w.completed_at))+detailRow('TX Hash',esc(w.tx_hash||'—'))+
 (w.status==='rejected'?detailRow('Rejection Reason',esc(w.admin_note||'Not provided')):'')+
 '</div>'+actions+'</section>';
}
async function showRequestApproval(id){return openRequest(id);}
async function rejectRequest(id){
 var reason=prompt('Enter the reason for rejecting this withdrawal request:');if(reason===null)return;if(!reason.trim())return say('A rejection reason is required.');
 var q=await db.rpc('hwc_review_financial_request',{p_request_type:'withdrawal',p_request_id:id,p_decision:'rejected',p_admin_note:reason.trim()});
 if(q.error)return say(q.error.message);say('Request rejected. Reserved funds were released.');currentWithdrawBucket='rejected';await loadBucket('rejected');await openRequest(id);
}
async function acceptRequest(id){
 if(!confirm('Approve this '+(currentWithdrawMethod==='BINANCE_UID'?'Binance UID':'USDT BEP20')+' withdrawal for manual payout?'))return;
 var q=await db.rpc('hwc_review_financial_request',{p_request_type:'withdrawal',p_request_id:id,p_decision:'approved',p_admin_note:'Approved for manual payout; waiting for transaction hash.'});
 if(q.error)return say(q.error.message);say('Withdrawal approved. Transfer the net amount manually, then record its TX Hash.');currentWithdrawBucket='approved';await loadBucket('approved');await openRequest(id);
}
async function reapproveRequest(id){
 if(!confirm('Re-approve this rejected withdrawal once? Its reserved USD will be restored.'))return;
 var q=await db.rpc('hwc_review_financial_request',{p_request_type:'withdrawal',p_request_id:id,p_decision:'approved',p_admin_note:'Re-approved once after previous rejection.'});
 if(q.error)return say(q.error.message);say('Withdrawal re-approved. It can no longer be approved again.');currentWithdrawBucket='approved';await loadBucket('approved');await openRequest(id);
}
async function completeRequest(id){
 var input=$('wdTxHash');var tx=input?input.value.trim():'';
 if(!tx)return say('TX Hash is required.');
 var q=await db.rpc('hwc_admin_complete_withdrawal',{p_request_id:id,p_tx_hash:tx});
 if(q.error)return say(q.error.message);say('Withdrawal completed after the payout reference was recorded.');currentWithdrawBucket='approved';await loadBucket('approved');await openRequest(id);
}

function findWithdrawTile(){
 var dash=$('dashboard');if(!dash)return;var nodes=dash.querySelectorAll('button,a,[role="button"],.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card'),found=null;
 nodes.forEach(function(el){if(found||el.closest('#adminPanel'))return;var a=(el.getAttribute('data-action')||'').trim().toLowerCase(),t=(el.innerText||el.textContent||'').replace(/\s+/g,' ').trim();if(a==='withdraw'||a==='withdrawal'||/^withdraw(?:al)?(?:\\s|$)/i.test(t))found=el;});
 if(found){found.setAttribute('data-hwc-withdraw-open','1');return;}
 var grid=dash.querySelector('.dash-grid,.dashboard-grid,.menu-grid,.dash-cards')||dash.querySelector('.dash-shell')||$('dashboardMain');
 if(grid&&!grid.querySelector('[data-hwc-withdraw-open]')){var b=document.createElement('button');b.type='button';b.className='dash-tile hwc-withdraw-dashboard-tile';b.dataset.hwcWithdrawOpen='1';b.innerHTML='<span aria-hidden="true">⬇</span><span>Withdraw</span>';grid.appendChild(b);}
}
window.openHwcWithdrawPage=renderWithdraw;
document.addEventListener('click',function(e){
 var el=e.target&&e.target.closest?e.target.closest('[data-hwc-withdraw-open]'):null;if(el){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();renderWithdraw().catch(function(err){console.error('HEWAD Withdraw failed to render:',err);showUserPage('Withdraw','<div class="wd-card wd-note">Withdraw could not be opened. Please refresh and try again. '+esc(err&&err.message||'')+'</div>');});return;}
 el=e.target.closest('[data-hwc-withdraw-admin]');if(el){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();if(!isAdmin())return say('Withdraw Management permission required.');el.dataset.hwcWithdrawAdmin==='settings'?loadSettings():loadWithdrawHome();return;}
 el=e.target.closest('[data-wd-back]');if(el){e.preventDefault();e.stopImmediatePropagation();adminBack();return;}
 el=e.target.closest('[data-wd-back-home]');if(el){e.preventDefault();e.stopImmediatePropagation();loadWithdrawHome();return;}
 el=e.target.closest('[data-wd-back-list]');if(el){e.preventDefault();e.stopImmediatePropagation();loadMethodBuckets(currentWithdrawMethod);return;}
  el=e.target.closest('[data-wd-method]');if(el){e.preventDefault();e.stopImmediatePropagation();loadMethodBuckets(el.dataset.wdMethod);return;}
 el=e.target.closest('[data-wd-bucket]');if(el){e.preventDefault();e.stopImmediatePropagation();loadBucket(el.dataset.wdBucket);return;}
 el=e.target.closest('[data-wd-history]');if(el){e.preventDefault();e.stopImmediatePropagation();loadWithdrawHistory();return;}
 el=e.target.closest('[data-wd-reapprove]');if(el){e.preventDefault();e.stopImmediatePropagation();reapproveRequest(el.dataset.wdReapprove);return;}

 el=e.target.closest('[data-wd-subview]');if(el){e.preventDefault();e.stopImmediatePropagation();var v=el.dataset.wdSubview;if(v==='fee')loadFeeSettings();else if(v==='control')loadControlSettings();else if(v==='convert')loadConvertFeeSettings();return;}
 el=e.target.closest('[data-wd-save-fee]');if(el){e.preventDefault();e.stopImmediatePropagation();saveFeeSettings(el.dataset.wdSaveFee);return;}
  el=e.target.closest('[data-wd-save-binance-fee]');if(el){e.preventDefault();e.stopImmediatePropagation();saveBinanceFeeSettings();return;}
 el=e.target.closest('[data-wd-save-control]');if(el){e.preventDefault();e.stopImmediatePropagation();saveControlSettings(el.dataset.wdSaveControl);return;}
  el=e.target.closest('[data-wd-save-binance-control]');if(el){e.preventDefault();e.stopImmediatePropagation();saveBinanceControlSettings();return;}
 el=e.target.closest('[data-wd-save-convert]');if(el){e.preventDefault();e.stopImmediatePropagation();saveConvertFeeSettings(el.dataset.wdSaveConvert);return;}
 el=e.target.closest('[data-wd-open]');if(el){e.preventDefault();e.stopImmediatePropagation();openRequest(el.dataset.wdOpen);return;}
 el=e.target.closest('[data-wd-ok]');if(el){e.preventDefault();e.stopImmediatePropagation();showRequestApproval(el.dataset.wdOk);return;}
 el=e.target.closest('[data-wd-reject]');if(el){e.preventDefault();e.stopImmediatePropagation();rejectRequest(el.dataset.wdReject);return;}
 el=e.target.closest('[data-wd-accept]');if(el){e.preventDefault();e.stopImmediatePropagation();acceptRequest(el.dataset.wdAccept);return;}
 el=e.target.closest('[data-wd-complete]');if(el){e.preventDefault();e.stopImmediatePropagation();completeRequest(el.dataset.wdComplete);return;}
 el=e.target.closest('[data-wd-copy]');if(el){e.preventDefault();e.stopImmediatePropagation();var t=el.dataset.wdCopy;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){say('Wallet address copied.');}).catch(function(){say('Copy failed. Please copy manually.');});else say('Copy is unavailable in this browser.');return;}
},true);
if(window.MutationObserver){var adminMenuObserver=new MutationObserver(function(){addAdminMenu();});var adminMenuQueued=false;function scheduleAdminMenu(){if(adminMenuQueued)return;adminMenuQueued=true;Promise.resolve().then(function(){adminMenuQueued=false;addAdminMenu();});}adminMenuObserver.observe(document.documentElement,{childList:true,subtree:true});window.addEventListener('hewad-admin-authorized',scheduleAdminMenu);window.addEventListener('load',scheduleAdminMenu);}
if(window.MutationObserver&&$('dashboard'))new MutationObserver(findWithdrawTile).observe($('dashboard'),{childList:true,subtree:true});
findWithdrawTile();addAdminMenu();
})();
/* Netlify preview refresh: retry against the corrected base-branch build configuration. */
+fmt(w.amount,8))+detailRow('Fee',fee)+detailRow('Net Transfer',net)+
 detailRow('Request Date',dt(w.created_at))+detailRow('Approval Date',dt(w.approved_at||((w.status==='approved'||w.status==='completed')?w.reviewed_at:null)))+
 detailRow('Rejection Date',dt(w.rejected_at|| (w.status==='rejected'?w.reviewed_at:null)))+
 detailRow('Payment Date',dt(w.completed_at))+detailRow('TX Hash',esc(w.tx_hash||'—'))+
 (w.status==='rejected'?detailRow('Rejection Reason',esc(w.admin_note||'Not provided')):'')+
 '</div>'+actions+'</section>';
}
async function showRequestApproval(id){return openRequest(id);}
async function rejectRequest(id){
 var reason=prompt('Enter the reason for rejecting this withdrawal request:');if(reason===null)return;if(!reason.trim())return say('A rejection reason is required.');
 var q=await db.rpc('hwc_review_financial_request',{p_request_type:'withdrawal',p_request_id:id,p_decision:'rejected',p_admin_note:reason.trim()});
 if(q.error)return say(q.error.message);say('Request rejected. Reserved funds were released.');currentWithdrawBucket='rejected';await loadBucket('rejected');await openRequest(id);
}
async function acceptRequest(id){
 if(!confirm('Approve this USDT BEP20 withdrawal for manual payout?'))return;
 var q=await db.rpc('hwc_review_financial_request',{p_request_type:'withdrawal',p_request_id:id,p_decision:'approved',p_admin_note:'Approved for manual payout; waiting for transaction hash.'});
 if(q.error)return say(q.error.message);say('Withdrawal approved. Transfer the net amount manually, then record its TX Hash.');currentWithdrawBucket='approved';await loadBucket('approved');await openRequest(id);
}
async function reapproveRequest(id){
 if(!confirm('Re-approve this rejected withdrawal once? Its reserved USD will be restored.'))return;
 var q=await db.rpc('hwc_review_financial_request',{p_request_type:'withdrawal',p_request_id:id,p_decision:'approved',p_admin_note:'Re-approved once after previous rejection.'});
 if(q.error)return say(q.error.message);say('Withdrawal re-approved. It can no longer be approved again.');currentWithdrawBucket='approved';await loadBucket('approved');await openRequest(id);
}
async function completeRequest(id){
 var input=$('wdTxHash');var tx=input?input.value.trim():'';
 if(!tx)return say('TX Hash is required.');
 var q=await db.rpc('hwc_admin_complete_withdrawal',{p_request_id:id,p_tx_hash:tx});
 if(q.error)return say(q.error.message);say('Withdrawal completed after the payout reference was recorded.');currentWithdrawBucket='approved';await loadBucket('approved');await openRequest(id);
}

function findWithdrawTile(){
 var dash=$('dashboard');if(!dash)return;var nodes=dash.querySelectorAll('button,a,[role="button"],.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card'),found=null;
 nodes.forEach(function(el){if(found||el.closest('#adminPanel'))return;var a=(el.getAttribute('data-action')||'').trim().toLowerCase(),t=(el.innerText||el.textContent||'').replace(/\s+/g,' ').trim();if(a==='withdraw'||a==='withdrawal'||/^withdraw(?:al)?(?:\\s|$)/i.test(t))found=el;});
 if(found){found.setAttribute('data-hwc-withdraw-open','1');return;}
 var grid=dash.querySelector('.dash-grid,.dashboard-grid,.menu-grid,.dash-cards')||dash.querySelector('.dash-shell')||$('dashboardMain');
 if(grid&&!grid.querySelector('[data-hwc-withdraw-open]')){var b=document.createElement('button');b.type='button';b.className='dash-tile hwc-withdraw-dashboard-tile';b.dataset.hwcWithdrawOpen='1';b.innerHTML='<span aria-hidden="true">⬇</span><span>Withdraw</span>';grid.appendChild(b);}
}
window.openHwcWithdrawPage=renderWithdraw;
document.addEventListener('click',function(e){
 var el=e.target&&e.target.closest?e.target.closest('[data-hwc-withdraw-open]'):null;if(el){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();renderWithdraw().catch(function(err){console.error('HEWAD Withdraw failed to render:',err);showUserPage('Withdraw','<div class="wd-card wd-note">Withdraw could not be opened. Please refresh and try again. '+esc(err&&err.message||'')+'</div>');});return;}
 el=e.target.closest('[data-hwc-withdraw-admin]');if(el){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();if(!isAdmin())return say('Withdraw Management permission required.');el.dataset.hwcWithdrawAdmin==='settings'?loadSettings():loadWithdrawHome();return;}
 el=e.target.closest('[data-wd-back]');if(el){e.preventDefault();e.stopImmediatePropagation();adminBack();return;}
 el=e.target.closest('[data-wd-back-home]');if(el){e.preventDefault();e.stopImmediatePropagation();loadWithdrawHome();return;}
 el=e.target.closest('[data-wd-back-list]');if(el){e.preventDefault();e.stopImmediatePropagation();loadBucket(currentWithdrawBucket);return;}
 el=e.target.closest('[data-wd-bucket]');if(el){e.preventDefault();e.stopImmediatePropagation();loadBucket(el.dataset.wdBucket);return;}
 el=e.target.closest('[data-wd-history]');if(el){e.preventDefault();e.stopImmediatePropagation();loadWithdrawHistory();return;}
 el=e.target.closest('[data-wd-reapprove]');if(el){e.preventDefault();e.stopImmediatePropagation();reapproveRequest(el.dataset.wdReapprove);return;}

 el=e.target.closest('[data-wd-subview]');if(el){e.preventDefault();e.stopImmediatePropagation();var v=el.dataset.wdSubview;if(v==='fee')loadFeeSettings();else if(v==='control')loadControlSettings();else if(v==='convert')loadConvertFeeSettings();return;}
 el=e.target.closest('[data-wd-save-fee]');if(el){e.preventDefault();e.stopImmediatePropagation();saveFeeSettings(el.dataset.wdSaveFee);return;}
 el=e.target.closest('[data-wd-save-control]');if(el){e.preventDefault();e.stopImmediatePropagation();saveControlSettings(el.dataset.wdSaveControl);return;}
 el=e.target.closest('[data-wd-save-convert]');if(el){e.preventDefault();e.stopImmediatePropagation();saveConvertFeeSettings(el.dataset.wdSaveConvert);return;}
 el=e.target.closest('[data-wd-open]');if(el){e.preventDefault();e.stopImmediatePropagation();openRequest(el.dataset.wdOpen);return;}
 el=e.target.closest('[data-wd-ok]');if(el){e.preventDefault();e.stopImmediatePropagation();showRequestApproval(el.dataset.wdOk);return;}
 el=e.target.closest('[data-wd-reject]');if(el){e.preventDefault();e.stopImmediatePropagation();rejectRequest(el.dataset.wdReject);return;}
 el=e.target.closest('[data-wd-accept]');if(el){e.preventDefault();e.stopImmediatePropagation();acceptRequest(el.dataset.wdAccept);return;}
 el=e.target.closest('[data-wd-complete]');if(el){e.preventDefault();e.stopImmediatePropagation();completeRequest(el.dataset.wdComplete);return;}
 el=e.target.closest('[data-wd-copy]');if(el){e.preventDefault();e.stopImmediatePropagation();var t=el.dataset.wdCopy;if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){say('Wallet address copied.');}).catch(function(){say('Copy failed. Please copy manually.');});else say('Copy is unavailable in this browser.');return;}
},true);
if(window.MutationObserver){var adminMenuObserver=new MutationObserver(function(){addAdminMenu();});var adminMenuQueued=false;function scheduleAdminMenu(){if(adminMenuQueued)return;adminMenuQueued=true;Promise.resolve().then(function(){adminMenuQueued=false;addAdminMenu();});}adminMenuObserver.observe(document.documentElement,{childList:true,subtree:true});window.addEventListener('hewad-admin-authorized',scheduleAdminMenu);window.addEventListener('load',scheduleAdminMenu);}
if(window.MutationObserver&&$('dashboard'))new MutationObserver(findWithdrawTile).observe($('dashboard'),{childList:true,subtree:true});
findWithdrawTile();addAdminMenu();
})();
/* Netlify preview refresh: retry against the corrected base-branch build configuration. */
