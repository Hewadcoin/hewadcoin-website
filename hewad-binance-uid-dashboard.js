/* HEWAD COIN — Binance UID standalone withdrawal page. */
(function(){
'use strict';
if(window.__HWC_BINANCE_UID_UI__)return;window.__HWC_BINANCE_UID_UI__=true;
var d=document,w=window,db=typeof hwcSupabase!=='undefined'?hwcSupabase:w.hwcSupabase;
function note(m){if(typeof w.showNotice==='function')w.showNotice(m);else alert(m);}
function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function fmt(v,n){return Number(v||0).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:n==null?8:n});}
function newKey(){try{return crypto.randomUUID();}catch(e){return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){var r=Math.random()*16|0;return(c==='x'?r:(r&3|8)).toString(16);});}}
var logo='<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor" transform="translate(50 50) rotate(45)"><rect x="-10" y="-10" width="20" height="20"/><rect x="-10" y="-38" width="20" height="20"/><rect x="-38" y="-10" width="20" height="20"/><rect x="18" y="-10" width="20" height="20"/><rect x="-10" y="18" width="20" height="20"/><rect x="-34" y="-34" width="13" height="13"/><rect x="21" y="-34" width="13" height="13"/><rect x="-34" y="21" width="13" height="13"/><rect x="21" y="21" width="13" height="13"/></g></svg>';
var css=d.createElement('style');css.id='hwc-binance-uid-style';
css.textContent='.hwc-binance-mark{display:inline-grid;place-items:center;width:38px;height:38px;flex:0 0 38px;border-radius:12px;background:#f0b90b;color:#171717}.hwc-binance-mark svg{width:26px;height:26px}.hwc-binance-tile .dash-tile-icon{display:grid;place-items:center}.hwc-binance-tile .hwc-binance-mark{width:34px;height:34px;flex-basis:34px}.hwc-binance-page{max-width:760px;margin:0 auto;padding:4px 2px 24px;color:#f4f4ec;font-family:Inter,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}.hwc-binance-hero{position:relative;overflow:hidden;padding:25px 22px 19px;border:1px solid rgba(218,184,101,.58);border-radius:23px;background:radial-gradient(ellipse at 88% 0%,rgba(224,190,103,.25),transparent 42%),radial-gradient(ellipse at 8% 110%,rgba(51,151,93,.22),transparent 50%),linear-gradient(135deg,#193d2b 0%,#14251e 48%,#10191a 100%);box-shadow:0 17px 38px rgba(0,0,0,.28)}.hwc-binance-kicker{font-size:9px;letter-spacing:2px;color:#e8c66f;font-weight:900}.hwc-binance-hero h3{position:relative;margin:9px 0 7px;color:#f5d98f;font-size:24px;font-weight:850}.hwc-binance-hero p{margin:0;color:#aebbb2;font-size:11px;line-height:1.6}.hwc-binance-balance{display:block;margin:12px 0 17px;padding:18px 18px 16px;border:1px solid rgba(90,174,123,.42);border-radius:19px;background:linear-gradient(135deg,#172c22,#14231e 60%,#17201e);box-shadow:inset 0 1px 0 rgba(255,255,255,.035),0 10px 25px rgba(0,0,0,.16)}.hwc-binance-balance small{display:block;margin-bottom:8px;color:#b7c9bd;font-size:10px;letter-spacing:1.05px}.hwc-binance-balance strong{display:block;color:#55dc91;font-size:27px;line-height:1.2;font-weight:850}.hwc-binance-form,.hwc-binance-review{padding:19px;border:1px solid rgba(206,174,99,.24);border-radius:21px;background:linear-gradient(150deg,rgba(31,35,32,.98),rgba(17,21,24,.99));box-shadow:0 14px 34px rgba(0,0,0,.19)}.hwc-binance-heading{display:flex;align-items:center;gap:11px;padding-bottom:14px;border-bottom:1px solid rgba(211,185,121,.16);color:#f0d99f;font-weight:850;font-size:14px}.hwc-binance-heading small{display:block;margin-top:3px;color:#9fac9f;font-size:10px;font-weight:500}.hwc-binance-form label{display:flex;align-items:center;gap:8px;margin:17px 0 8px;color:#ead69e;font-size:12px;font-weight:800}.hwc-binance-form label:before{content:"";width:5px;height:5px;flex:0 0 5px;border-radius:50%;background:#dfb957}.hwc-binance-form input{box-sizing:border-box;width:100%;min-height:48px;padding:11px 13px;border:1px solid #4b5145;border-radius:13px;background:linear-gradient(180deg,#101713,#0d1211);color:#f5f5ef;font-size:14px}.hwc-binance-form input:focus{outline:none;border-color:#d9b451;box-shadow:0 0 0 3px rgba(217,180,81,.13)}.hwc-binance-summary{display:grid;gap:9px;margin:18px 0 14px}.hwc-binance-summary>div{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:43px;padding:10px 12px;border:1px solid #343e37;border-radius:12px;background:linear-gradient(110deg,#151c18,#111719);font-size:12px}.hwc-binance-summary span{color:#aebbb2}.hwc-binance-summary b{text-align:right;color:#f2dfb0}.hwc-binance-summary .fee{border-color:rgba(225,91,99,.28);background:linear-gradient(105deg,rgba(105,35,40,.23),rgba(24,22,24,.92))}.hwc-binance-summary .fee span,.hwc-binance-summary .fee b{color:#ff7278}.hwc-binance-summary .net{border-color:rgba(65,197,126,.3);background:linear-gradient(105deg,rgba(27,91,57,.24),rgba(19,29,24,.94))}.hwc-binance-summary .net span,.hwc-binance-summary .net b{color:#54dc91}.hwc-binance-summary .net b{font-size:14px;font-weight:850}.hwc-binance-note{margin:14px 0;padding:13px 14px;border:1px solid rgba(219,182,91,.23);border-radius:13px;background:linear-gradient(110deg,rgba(109,83,31,.2),rgba(28,29,24,.82));color:#d6c99f;font-size:11px;line-height:1.65}.hwc-binance-primary,.hwc-binance-secondary{width:100%;min-height:50px;margin-top:12px;border-radius:14px;font-size:12px;font-weight:950;cursor:pointer}.hwc-binance-primary{border:1px solid rgba(255,226,151,.48);background:linear-gradient(110deg,#f0d17b,#d9ad49 48%,#b9842e);color:#1b2119}.hwc-binance-secondary{min-height:46px;border:1px solid #665735;background:#26251e;color:#f0d17b}.hwc-binance-review h3{margin:0 0 13px;color:#f0d48d;font-size:18px}.hwc-binance-review .line{display:flex;justify-content:space-between;gap:12px;padding:10px;margin:6px 0;border:1px solid rgba(205,176,105,.17);border-radius:9px;background:#151a18;font-size:11px}.hwc-binance-review .line span{color:#e6c66f;font-weight:800}.hwc-binance-review .line b{color:#62dc91;text-align:right;overflow-wrap:anywhere}.hwc-binance-primary:disabled{opacity:.5;cursor:not-allowed}@media(max-width:420px){.hwc-binance-form,.hwc-binance-review{padding:15px}.hwc-binance-hero{padding:19px 16px}}';
d.head.appendChild(css);
function mount(){var p=d.getElementById('hwcBinanceUidPage');if(!p){p=d.createElement('section');p.id='hwcBinanceUidPage';p.className='dash-subpage';p.hidden=true;p.setAttribute('aria-live','polite');var shell=d.querySelector('#dashboard .dash-shell')||d.getElementById('dashboard');if(shell)shell.appendChild(p);}return p;}
function openPage(){
 var dashboard=d.getElementById('dashboard'),p=mount();if(!dashboard||!p)return;
 dashboard.querySelectorAll('.dash-subpage').forEach(function(n){n.classList.remove('active');});
 p.hidden=false;p.classList.add('active');p.setAttribute('data-hwc-active-module','binance-uid');
 var card=d.getElementById('memberCard');if(card)card.hidden=true;
 p.innerHTML='<button class="dash-back-home" id="hwcBinanceBack" type="button">← Dashboard</button><div class="hwc-binance-page"><div class="hwc-binance-hero"><div class="hwc-binance-kicker">✦ &nbsp; HEWAD COIN · SECURE PAYOUT</div><h3>Binance UID Withdrawal</h3><p>Withdraw USDT directly to your Binance account using your Binance UID.</p></div><div class="hwc-binance-balance"><small>AVAILABLE USD BALANCE</small><strong id="hwcBinanceBalance">Loading…</strong></div><form class="hwc-binance-form" id="hwcBinanceForm"><div class="hwc-binance-heading"><span class="hwc-binance-mark">'+logo+'</span><span>Binance Account Details<small>Enter your Binance account information carefully</small></span></div><label for="hwcBinanceName">Binance Account Name</label><input id="hwcBinanceName" type="text" maxlength="80" autocomplete="off" placeholder="Enter Binance Account Name" required><label for="hwcBinanceUid">Binance UID</label><input id="hwcBinanceUid" type="text" inputmode="numeric" pattern="[0-9]{5,20}" maxlength="20" autocomplete="off" placeholder="Enter Binance UID" required><label for="hwcBinanceAmount">Withdrawal Amount (USDT)</label><input id="hwcBinanceAmount" type="number" min="0.00000001" step="0.00000001" placeholder="Enter amount" required><div class="hwc-binance-summary"><div><span>Withdrawal Amount</span><b id="hwcBinanceAmountPreview">0.00 USDT</b></div><div class="fee"><span>Withdrawal Fee</span><b id="hwcBinanceFeePreview">Loading…</b></div><div class="net"><span>Net Amount</span><b id="hwcBinanceNetPreview">0.00 USDT</b></div></div><div class="hwc-binance-note" id="hwcBinancePolicyNote">The Binance UID fee and limits are configured separately by the administrator.</div><button class="hwc-binance-primary" type="submit">REVIEW WITHDRAWAL REQUEST</button></form></div>';
 var main=d.getElementById('dashboardMain');
 d.getElementById('hwcBinanceBack').onclick=function(){p.classList.remove('active');p.hidden=true;p.removeAttribute('data-hwc-active-module');if(card)card.hidden=false;if(main)main.classList.add('active');w.scrollTo(0,0);};
 var bal=0,policy=null,form=d.getElementById('hwcBinanceForm'),amount=d.getElementById('hwcBinanceAmount');
 function calc(){
  var a=Number(amount.value||0),fee=policy&&!policy.no_fee?Math.round(a*Number(policy.fee_percent||0)/100*1e8)/1e8:0,net=Math.max(0,Math.round((a-fee)*1e8)/1e8);
  d.getElementById('hwcBinanceAmountPreview').textContent=fmt(a)+' USDT';
  d.getElementById('hwcBinanceFeePreview').textContent=fmt(fee)+' USDT'+(policy?' ('+fmt(policy.no_fee?0:policy.fee_percent,2)+'%)':'');
  d.getElementById('hwcBinanceNetPreview').textContent=fmt(net)+' USDT';
 }
 amount.oninput=calc;
 if(db&&db.auth&&db.from&&db.rpc){
  Promise.all([
   db.auth.getUser(),
   db.rpc('hwc_get_binance_uid_withdrawal_policy')
  ]).then(async function(rs){
   if(rs[0].error)throw rs[0].error;if(rs[1].error)throw rs[1].error;
   var user=rs[0].data&&rs[0].data.user;if(!user)throw new Error('Please sign in first.');
   var prof=await db.from('profiles').select('account_status,kyc_status').eq('id',user.id).maybeSingle();if(prof.error)throw prof.error;
   if(!prof.data||prof.data.account_status!=='active'||prof.data.kyc_status!=='approved')throw new Error('Approved KYC and an active account are required.');
   var q=await db.from('wallets').select('balance_usd,reserved_usd,staked_usd').eq('user_id',user.id).maybeSingle();if(q.error)throw q.error;
   var x=q.data||{};bal=Math.max(0,Number(x.balance_usd||0)-Number(x.reserved_usd||0)-Number(x.staked_usd||0));
   policy=rs[1].data||{};d.getElementById('hwcBinanceBalance').textContent='$'+fmt(bal);
   var min=policy.no_minimum?0.00000001:Math.max(0.00000001,Number(policy.min_amount||0));
   amount.min=String(min);if(!policy.no_maximum&&Number(policy.max_amount)>0)amount.max=String(policy.max_amount);
   d.getElementById('hwcBinancePolicyNote').textContent='Minimum: '+(policy.no_minimum?'No separate minimum':fmt(policy.min_amount)+' USDT')+' · Maximum: '+(policy.no_maximum?'No separate maximum':fmt(policy.max_amount)+' USDT')+'. The full withdrawal amount is reserved until the administrator approves or rejects the request.';
   calc();
  }).catch(function(e){d.getElementById('hwcBinanceBalance').textContent='Unavailable';d.getElementById('hwcBinancePolicyNote').textContent=e.message||'Could not load Binance UID withdrawal settings.';form.querySelector('button[type=submit]').disabled=true;});
 }else{d.getElementById('hwcBinanceBalance').textContent='Unavailable';form.querySelector('button[type=submit]').disabled=true;}
 form.onsubmit=function(e){
  e.preventDefault();if(!form.reportValidity()||!policy)return;
  var name=d.getElementById('hwcBinanceName').value.trim(),uid=d.getElementById('hwcBinanceUid').value.trim(),a=Number(amount.value);
  var min=policy.no_minimum?0.00000001:Math.max(0.00000001,Number(policy.min_amount||0)),max=policy.no_maximum?Infinity:Number(policy.max_amount||Infinity);
  if(name.length<2||name.length>80||!/^[0-9]{5,20}$/.test(uid)||!Number.isFinite(a)||a<min||a>max||a>bal){note('Check your Binance account details and withdrawal amount.');return;}
  var fee=policy.no_fee?0:Math.round(a*Number(policy.fee_percent||0)/100*1e8)/1e8,net=Math.round((a-fee)*1e8)/1e8;
  var old=d.getElementById('hwcBinanceReview');if(old)old.remove();
  var review=d.createElement('div');review.className='hwc-binance-review';review.id='hwcBinanceReview';
  review.innerHTML='<h3>Review Binance UID Withdrawal</h3><div class="line"><span>Binance Account Name</span><b>'+esc(name)+'</b></div><div class="line"><span>Binance UID</span><b>'+esc(uid)+'</b></div><div class="line"><span>Withdrawal Amount</span><b>'+fmt(a)+' USDT</b></div><div class="line"><span>Withdrawal Fee</span><b>'+fmt(fee)+' USDT</b></div><div class="line"><span>Net Amount to Receive</span><b>'+fmt(net)+' USDT</b></div><div class="hwc-binance-note">Confirm only if the Binance account name and UID are correct. The requested amount will be reserved while your request is reviewed.</div><button class="hwc-binance-primary" id="hwcBinanceConfirm" type="button">CONFIRM WITHDRAWAL</button><button class="hwc-binance-secondary" id="hwcBinanceEdit" type="button">EDIT DETAILS</button>';
  form.parentNode.insertBefore(review,form);form.hidden=true;
  d.getElementById('hwcBinanceConfirm').onclick=async function(){
   var btn=this;btn.disabled=true;btn.textContent='SUBMITTING…';
   try{
    var result=await db.rpc('hwc_create_binance_uid_withdrawal_request',{p_amount:a,p_account_name:name,p_binance_uid:uid,p_request_key:newKey()});
    if(result.error)throw result.error;
    review.innerHTML='<h3>Request Submitted</h3><div class="line"><span>Request ID</span><b>'+esc(result.data)+'</b></div><div class="line"><span>Binance UID</span><b>'+esc(uid)+'</b></div><div class="line"><span>Requested Amount</span><b>'+fmt(a)+' USDT</b></div><div class="line"><span>Fee</span><b>'+fmt(fee)+' USDT</b></div><div class="line"><span>Net Amount</span><b>'+fmt(net)+' USDT</b></div><div class="hwc-binance-note">Your request is pending administrator review. You may submit another withdrawal request while this one is pending.</div><button class="hwc-binance-primary" id="hwcBinanceNewRequest" type="button">NEW WITHDRAWAL REQUEST</button>';
    bal=Math.max(0,bal-a);d.getElementById('hwcBinanceBalance').textContent='$'+fmt(bal);
    d.getElementById('hwcBinanceNewRequest').onclick=function(){review.remove();form.hidden=false;amount.value='';calc();amount.focus();};
    note('Binance UID withdrawal request submitted successfully.');
   }catch(err){note(err.message||'Could not submit the withdrawal request.');btn.disabled=false;btn.textContent='CONFIRM WITHDRAWAL';}
  };
  d.getElementById('hwcBinanceEdit').onclick=function(){review.remove();form.hidden=false;};
 };
}
function addDashboardTile(){
 var grid=d.querySelector('#dashboard .dash-grid')||d.querySelector('#dashboard .dash-grid-container');
 if(!grid)return false;
 if(grid.querySelector('[data-hwc-binance-uid-tile]'))return true;
 var t=d.createElement('button');t.type='button';t.className='dash-tile hwc-binance-tile';t.setAttribute('data-hwc-binance-uid-tile','1');
 t.innerHTML='<span class="dash-tile-icon"><span class="hwc-binance-mark">'+logo+'</span></span><span class="dash-tile-name">Binance UID</span>';
 var wd=Array.prototype.slice.call(grid.querySelectorAll('.dash-tile')).find(function(tile){
  var label=tile.querySelector('.dash-tile-name,.dash-label');return String(label?(label.textContent||''):(tile.textContent||'')).replace(/\\s+/g,' ').trim().toLowerCase()==='withdraw';
 });
 if(wd&&wd.parentNode)wd.parentNode.insertBefore(t,wd.nextSibling);else grid.appendChild(t);
 return true;
}
var tileObserver=null;
function tryDashboardTile(){if(addDashboardTile()&&tileObserver){tileObserver.disconnect();tileObserver=null;}}
tryDashboardTile();
if(!d.querySelector('#dashboard [data-hwc-binance-uid-tile]')&&w.MutationObserver){
 tileObserver=new MutationObserver(tryDashboardTile);
 tileObserver.observe(d.body,{childList:true,subtree:true});
}
d.addEventListener('click',function(e){
 var t=e.target&&e.target.closest?e.target.closest('[data-hwc-binance-uid-tile]'):null;if(!t)return;
 e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
 openPage();
},true);
})();
+fmt(bal);
    d.getElementById('hwcBinanceNewRequest').onclick=function(){review.remove();form.hidden=false;amount.value='';calc();amount.focus();};
    note('Binance UID withdrawal request submitted successfully.');
   }catch(err){note(err.message||'Could not submit the withdrawal request.');btn.disabled=false;btn.textContent='CONFIRM WITHDRAWAL';}
  };
  d.getElementById('hwcBinanceEdit').onclick=function(){review.remove();form.hidden=false;};
 };
}
function addDashboardTile(){
 var grid=d.querySelector('#dashboard .dash-grid')||d.querySelector('#dashboard .dash-grid-container');
 if(!grid)return false;
 if(grid.querySelector('[data-hwc-binance-uid-tile]'))return true;
 var t=d.createElement('button');t.type='button';t.className='dash-tile hwc-binance-tile';t.setAttribute('data-hwc-binance-uid-tile','1');
 t.innerHTML='<span class="dash-tile-icon"><span class="hwc-binance-mark">'+logo+'</span></span><span class="dash-tile-name">Binance UID</span>';
 var wd=Array.prototype.slice.call(grid.querySelectorAll('.dash-tile')).find(function(tile){
  var label=tile.querySelector('.dash-tile-name,.dash-label');return String(label?(label.textContent||''):(tile.textContent||'')).replace(/\\s+/g,' ').trim().toLowerCase()==='withdraw';
 });
 if(wd&&wd.parentNode)wd.parentNode.insertBefore(t,wd.nextSibling);else grid.appendChild(t);
 return true;
}
var tileObserver=null;
function tryDashboardTile(){if(addDashboardTile()&&tileObserver){tileObserver.disconnect();tileObserver=null;}}
tryDashboardTile();
if(!d.querySelector('#dashboard [data-hwc-binance-uid-tile]')&&w.MutationObserver){
 tileObserver=new MutationObserver(tryDashboardTile);
 tileObserver.observe(d.body,{childList:true,subtree:true});
}
d.addEventListener('click',function(e){
 var t=e.target&&e.target.closest?e.target.closest('[data-hwc-binance-uid-tile]'):null;if(!t)return;
 e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
 openPage();
},true);
})();
+fmt(bal);
    d.getElementById('hwcBinanceNewRequest').onclick=function(){review.remove();form.hidden=false;amount.value='';calc();amount.focus();};
    note('Binance UID withdrawal request submitted successfully.');
   }catch(err){note(err.message||'Could not submit the withdrawal request.');btn.disabled=false;btn.textContent='CONFIRM WITHDRAWAL';}
  };
  d.getElementById('hwcBinanceEdit').onclick=function(){review.remove();form.hidden=false;};
 };
}
function addDashboardTile(){
 var grid=d.querySelector('#dashboard .dash-grid')||d.querySelector('#dashboard .dash-grid-container');
 if(!grid)return false;
 if(grid.querySelector('[data-hwc-binance-uid-tile]'))return true;
 var t=d.createElement('button');t.type='button';t.className='dash-tile hwc-binance-tile';t.setAttribute('data-hwc-binance-uid-tile','1');
 t.innerHTML='<span class="dash-tile-icon"><span class="hwc-binance-mark">'+logo+'</span></span><span class="dash-tile-name">Binance UID</span>';
 var wd=Array.prototype.slice.call(grid.querySelectorAll('.dash-tile')).find(function(tile){
  var label=tile.querySelector('.dash-tile-name,.dash-label');return String(label?(label.textContent||''):(tile.textContent||'')).replace(/\\s+/g,' ').trim().toLowerCase()==='withdraw';
 });
 if(wd&&wd.parentNode)wd.parentNode.insertBefore(t,wd.nextSibling);else grid.appendChild(t);
 return true;
}
var tileObserver=null;
function tryDashboardTile(){if(addDashboardTile()&&tileObserver){tileObserver.disconnect();tileObserver=null;}}
tryDashboardTile();
if(!d.querySelector('#dashboard [data-hwc-binance-uid-tile]')&&w.MutationObserver){
 tileObserver=new MutationObserver(tryDashboardTile);
 tileObserver.observe(d.body,{childList:true,subtree:true});
}
d.addEventListener('click',function(e){
 var t=e.target&&e.target.closest?e.target.closest('[data-hwc-binance-uid-tile]'):null;if(!t)return;
 e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
 openPage();
},true);
})();
+fmt(bal);
    d.getElementById('hwcBinanceNewRequest').onclick=function(){review.remove();form.hidden=false;amount.value='';calc();amount.focus();};
    note('Binance UID withdrawal request submitted successfully.');
   }catch(err){note(err.message||'Could not submit the withdrawal request.');btn.disabled=false;btn.textContent='CONFIRM WITHDRAWAL';}
  };
  d.getElementById('hwcBinanceEdit').onclick=function(){review.remove();form.hidden=false;};
 };
}
function addDashboardTile(){
 var grid=d.querySelector('#dashboard .dash-grid')||d.querySelector('#dashboard .dash-grid-container');
 if(!grid)return false;
 if(grid.querySelector('[data-hwc-binance-uid-tile]'))return true;
 var t=d.createElement('button');t.type='button';t.className='dash-tile hwc-binance-tile';t.setAttribute('data-hwc-binance-uid-tile','1');
 t.innerHTML='<span class="dash-tile-icon"><span class="hwc-binance-mark">'+logo+'</span></span><span class="dash-tile-name">Binance UID</span>';
 var wd=Array.prototype.slice.call(grid.querySelectorAll('.dash-tile')).find(function(tile){
  var label=tile.querySelector('.dash-tile-name,.dash-label');return String(label?(label.textContent||''):(tile.textContent||'')).replace(/\\s+/g,' ').trim().toLowerCase()==='withdraw';
 });
 if(wd&&wd.parentNode)wd.parentNode.insertBefore(t,wd.nextSibling);else grid.appendChild(t);
 return true;
}
var tileObserver=null;
function tryDashboardTile(){if(addDashboardTile()&&tileObserver){tileObserver.disconnect();tileObserver=null;}}
tryDashboardTile();
if(!d.querySelector('#dashboard [data-hwc-binance-uid-tile]')&&w.MutationObserver){
 tileObserver=new MutationObserver(tryDashboardTile);
 tileObserver.observe(d.body,{childList:true,subtree:true});
}
d.addEventListener('click',function(e){
 var t=e.target&&e.target.closest?e.target.closest('[data-hwc-binance-uid-tile]'):null;if(!t)return;
 e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
 openPage();
},true);
})();
