/* HEWAD COIN — automatic BSC USDT deposits. */
(function(){
'use strict';
var doc=document;
var db=null;
function getDb(){
 var candidate=null;
 try{candidate=typeof hwcSupabase!=='undefined'?hwcSupabase:null;}catch(e){}
 if(!candidate)candidate=window.hwcSupabase||null;
 if(!candidate&&window.supabase&&typeof window.supabase.createClient==='function'){
  candidate=window.supabase.createClient('https://qjclffmzkqfgqbbawhaz.supabase.co','sb_publishable_Sx7vXgrUAvdlWbjfwY6FVQ_DPEfEuPS',
   {auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 }
 if(candidate&&candidate.auth)db=candidate;
 return db;
}
getDb();
var rootId='modulePage',busy=false,currentAddress='',hiddenCards=[],loaded=false,currentUserId='';
var $=function(id){return doc.getElementById(id);};
function activatePage(){
 var dash=$('dashboard'),page=$(rootId);
 if(!dash||!page)throw new Error('Deposit page mount point is unavailable.');
 dash.querySelectorAll('.dash-subpage').forEach(function(x){x.classList.remove('active');});
 dash.querySelectorAll('[data-hwc-mining-card-hidden],[data-hwc-staking-card-hidden],[data-hwc-withdraw-hidden],[data-hwc-deposit-card-hidden]').forEach(function(el){el.hidden=false;el.removeAttribute('data-hwc-mining-card-hidden');el.removeAttribute('data-hwc-staking-card-hidden');el.removeAttribute('data-hwc-withdraw-hidden');el.removeAttribute('data-hwc-deposit-card-hidden');});
 page.setAttribute('data-hwc-active-module','deposit');
 hiddenCards=Array.prototype.slice.call(dash.querySelectorAll('#memberCard,#member-card,[id*="memberCard"],[id*="member-card"],[class*="member-card"],[class*="gold-member-card"]'));
 hiddenCards.forEach(function(el){if(!el.hidden){el.setAttribute('data-hwc-deposit-card-hidden','1');el.hidden=true;}});
 var home=$('dashboardMain');if(home)home.classList.remove('active');
 page.hidden=false;page.classList.add('active');
 var backButton=$('hd-back');
 if(backButton)backButton.textContent=window.__HWC_WALLET_RETURN_TO==='wallet'?'← WALLET':'← Dashboard';
}
function closePage(){
 var page=$(rootId);if(page){page.classList.remove('active');page.hidden=true;if(page.getAttribute('data-hwc-active-module')==='deposit')page.removeAttribute('data-hwc-active-module');}
 if(window.__HWC_WALLET_RETURN_TO==='wallet'&&typeof window.openHwcMainWallet==='function'){
  window.__HWC_WALLET_RETURN_TO='';
  window.openHwcMainWallet();
  return;
 }
 window.__HWC_WALLET_RETURN_TO='';
 var home=$('dashboardMain');if(home)home.classList.add('active');
 hiddenCards.forEach(function(el){if(el.getAttribute('data-hwc-deposit-card-hidden')==='1'){el.hidden=false;el.removeAttribute('data-hwc-deposit-card-hidden');}});
 window.scrollTo(0,0);
}
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var fmt=function(v,d){return Number(v||0).toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:d==null?8:d});};
var say=function(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);};
var css=doc.createElement('style');css.id='hwc-bsc-deposit-style';
css.textContent=`

.hwc-deposit{height:100%;width:100%;max-width:560px;margin:0 auto;color:#f6f4ec;padding:0;display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden}
.hwc-deposit *{box-sizing:border-box}
.hwc-deposit #hd-back{display:block;flex:0 0 34px;height:34px;padding:6px 12px;margin:0!important;font-size:12px;line-height:20px}
.hwc-deposit .hd-hero{display:flex;align-items:center;justify-content:flex-start;gap:10px;flex:0 0 46px;min-height:46px;padding:6px 12px;border:1px solid #16875f;border-radius:11px;background:linear-gradient(135deg,#087c50,#056442);margin:0}
.hwc-deposit .hd-brand{display:flex;align-items:center;gap:10px;min-width:0}
.hwc-deposit .hd-logo{display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;border-radius:50%;background:#fff;border:1px solid #d8eee5;box-shadow:0 2px 7px #003d2b55}
.hwc-deposit .hd-logo svg{width:22px;height:22px;filter:none}
.hwc-deposit h2,.hwc-deposit h3,.hwc-deposit p{margin:0}
.hwc-deposit .hd-hero h2{font-size:15px;color:#fff;font-weight:900;letter-spacing:.2px}
.hwc-deposit .hd-hero p{font-size:10px;color:#d8f5e7;margin-top:1px}
.hwc-deposit .hd-rules{display:grid;grid-template-columns:1fr 1.15fr;align-items:center;gap:8px;padding:9px 11px;margin:0;flex:0 0 auto;min-height:52px;border:1px solid #34483f;border-radius:11px;background:linear-gradient(130deg,#142a25,#171c25)}
.hwc-deposit .hd-rule{font-size:11px;font-weight:900;line-height:1.35;letter-spacing:.1px;overflow-wrap:anywhere}
.hwc-deposit .hd-rule-min{color:#ff7777}
.hwc-deposit .hd-rule-network{color:#42dfa8;text-align:right}
.hwc-deposit .hd-card{padding:10px 11px;border:1px solid #343b46;border-radius:13px;background:#171d27;margin:0;min-height:0}
.hwc-deposit .hd-qr-card{flex:1 1 auto;display:flex;flex-direction:column;align-items:stretch;gap:6px;background:#f5f7f8;border-color:#d8dde2;color:#17191f;min-height:0}
.hwc-deposit .hd-card h3{font-size:12px;color:#15191f;font-weight:900;text-align:center;line-height:1.2;margin:0}
.hwc-deposit .hd-qrwrap{display:flex;align-items:center;justify-content:center;padding:5px;background:#fff;border:1px solid #d8dde2;border-radius:10px;width:140px;height:140px;max-width:100%;margin:0 auto 2px;min-height:0;min-width:0;overflow:hidden;line-height:0;box-shadow:0 2px 8px #00000012;flex:0 0 auto}
.hwc-deposit .hd-qrwrap table{border-collapse:collapse!important;border-spacing:0!important;margin:0!important;padding:0!important}
.hwc-deposit .hd-qrwrap td{padding:0!important;margin:0!important;line-height:0!important}
.hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{display:block;width:128px!important;height:128px!important;max-width:100%;object-fit:contain;margin:0!important;padding:0!important}
.hwc-deposit .hd-muted{color:#3f4852;font-size:10px;font-weight:850;line-height:1.25}
.hwc-deposit .hd-address{padding:8px 10px;border:1px dashed #9a7a36;border-radius:9px;background:#111720;color:#f7e4b0;font-family:monospace;font-size:11px;line-height:1.35;overflow-wrap:anywhere;word-break:break-all;text-align:center}
.hwc-deposit .hd-copy{display:block;width:100%;border:1px solid #b78b2c;border-radius:8px;padding:7px 10px;margin:0;background:linear-gradient(135deg,#f0d17a,#c18a32);color:#21180a;font-weight:900;font-size:10px;cursor:pointer;min-height:32px;touch-action:manipulation}
.hwc-deposit .hd-copy:active{transform:scale(.99);filter:brightness(.96)}
.hwc-deposit .hd-note{padding:8px 10px;border-radius:9px;background:#242a33;color:#c4cbd4;font-size:10px;line-height:1.4;margin-top:5px}
.hwc-deposit .hd-note strong{color:#f3d47d}
.hwc-deposit .hd-history-card{flex:0 0 88px;display:flex;flex-direction:column;gap:5px;padding:8px 10px;overflow:hidden}
.hwc-deposit .hd-refresh{border:1px solid #80612d;background:#2c2418;color:#f4d58a;border-radius:8px;padding:5px 9px;font-size:10px;font-weight:800;cursor:pointer}
.hwc-deposit .hd-history-list{min-height:0;overflow:auto;overscroll-behavior:contain}
.hwc-deposit .hd-history{padding:6px 0;border-bottom:1px solid #2c3440;display:flex;justify-content:space-between;gap:10px;font-size:10px}
.hwc-deposit .hd-history:last-child{border:0}
.hwc-deposit .hd-history a{color:#f0cf78;text-decoration:none}
.hwc-deposit .hd-status{color:#77dfb5;font-weight:800}
.hwc-deposit .hd-empty{padding:7px;text-align:center;color:#aeb9c4;font-size:10px}
#modulePage[data-hwc-active-module="deposit"].active{position:fixed;z-index:19;top:calc(env(safe-area-inset-top,0px) + 62px);bottom:calc(76px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);width:min(100%,560px);min-height:0;height:auto;overflow:hidden;padding:0 12px 7px;margin:0;display:flex;flex-direction:column;background:#090c11}
#modulePage[data-hwc-active-module="deposit"].active>.dash-back-home{display:block;flex:0 0 32px;height:32px;padding:5px 10px;margin:0 0 6px!important;font-size:11px;line-height:20px;align-self:flex-start}
#modulePage[data-hwc-active-module="deposit"].active>.hwc-deposit{flex:1;min-height:0}
@media(max-width:380px){
 #modulePage[data-hwc-active-module="deposit"].active{top:calc(env(safe-area-inset-top,0px) + 58px);padding-left:9px;padding-right:9px}
 .hwc-deposit{gap:6px}
 .hwc-deposit .hd-hero{flex-basis:42px;min-height:42px;padding:5px 10px}
 .hwc-deposit .hd-rules{grid-template-columns:1fr 1.1fr;gap:5px;padding:7px 8px;min-height:46px}
 .hwc-deposit .hd-rule{font-size:10px}
 .hwc-deposit .hd-qrwrap{width:124px;height:124px}
 .hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{width:112px!important;height:112px!important}
 .hwc-deposit .hd-history-card{flex-basis:76px}
}
@media(max-height:700px){
 #modulePage[data-hwc-active-module="deposit"].active{top:calc(env(safe-area-inset-top,0px) + 55px)}
 .hwc-deposit{gap:5px}
 .hwc-deposit .hd-hero{flex-basis:39px;min-height:39px}
 .hwc-deposit .hd-rules{min-height:42px;padding:6px 8px}
 .hwc-deposit .hd-qrwrap{width:112px;height:112px}
 .hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{width:100px!important;height:100px!important}
 .hwc-deposit .hd-history-card{flex-basis:70px}
 .hwc-deposit .hd-address{padding:6px 8px;font-size:10px}
 .hwc-deposit .hd-copy{min-height:29px;padding:5px 8px}
}
`;

/* Compact centered deposit layout; the page scrolls naturally through full history. */
css.textContent += `
.hwc-deposit{height:auto;width:100%;max-width:360px;margin:0 auto;padding:0 0 16px;display:flex;flex-direction:column;gap:9px;min-height:0;overflow:visible}
.hwc-deposit .hd-hero{background:linear-gradient(135deg,#d8f4e6,#b8e8d1);border-color:#16875f}
.hwc-deposit .hd-hero h2{color:#111!important}
.hwc-deposit .hd-hero p{color:#174b38}
.hwc-deposit .hd-rules{width:100%;grid-template-columns:1fr 1.1fr;gap:7px;padding:8px 10px}
.hwc-deposit .hd-qr-card{flex:none;width:100%;max-width:360px;gap:8px;padding:11px 12px;overflow:visible}
.hwc-deposit .hd-qr-card h3{color:#111!important;margin:0 0 1px}
.hwc-deposit .hd-qrwrap{width:144px;height:144px;padding:6px;margin:0 auto 2px}
.hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{width:130px!important;height:130px!important}
.hwc-deposit .hd-history-card{flex:none;width:100%;height:auto;min-height:88px;overflow:visible;margin:0 0 8px}
.hwc-deposit .hd-history-list{min-height:0;max-height:none;overflow:visible}
#modulePage[data-hwc-active-module="deposit"].active{position:fixed;z-index:19;top:calc(env(safe-area-inset-top,0px) + 62px);bottom:calc(76px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);width:min(100%,390px);min-height:0;height:auto;overflow-y:auto;overflow-x:hidden;padding:0 12px 14px;margin:0;display:block;background:#090c11;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
#modulePage[data-hwc-active-module="deposit"].active>.dash-back-home{position:relative;display:block;flex:none;height:32px;padding:5px 10px;margin:0 0 8px!important;font-size:11px;line-height:20px;align-self:flex-start}
#modulePage[data-hwc-active-module="deposit"].active>.hwc-deposit{display:flex;flex:none;width:100%;max-width:360px;min-height:0;overflow:visible}
@media(max-width:380px){#modulePage[data-hwc-active-module="deposit"].active{width:100%;padding-left:11px;padding-right:11px}.hwc-deposit .hd-qrwrap{width:138px;height:138px}.hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{width:124px!important;height:124px!important}}
@media(max-height:700px){.hwc-deposit .hd-qrwrap{width:132px;height:132px}.hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{width:118px!important;height:118px!important}}
`;
if(!doc.getElementById(css.id))doc.head.appendChild(css);
function loadQr(){
 return new Promise(function(resolve){
  if(window.QRCode)return resolve(true);
  var s=doc.createElement('script');s.src='https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js';
  s.onload=function(){resolve(!!window.QRCode);};s.onerror=function(){resolve(false);};doc.head.appendChild(s);
 });
}
async function getUser(){
 db=getDb();
 if(!db)throw new Error('Secure account connection is not ready. Please refresh and try again.');
 if(window.hwcCurrentUser&&window.hwcCurrentUser.id)return window.hwcCurrentUser;
 var r=await db.auth.getUser();if(r.error)throw r.error;
 if(!r.data||!r.data.user)throw new Error('Please sign in to your HEWAD COIN account.');
 return r.data.user;
}
function base(){
 var root=$(rootId);
 if(!root){
  var mount=doc.querySelector('#dashboard .dash-shell')||doc.getElementById('dashboard');
  if(!mount)throw new Error('Dashboard container is not ready. Please refresh.');
  root=doc.createElement('section');root.id=rootId;root.className='dash-subpage';root.setAttribute('aria-live','polite');mount.appendChild(root);
 }
 activatePage();
 root.innerHTML='<button class="dash-back-home" id="hd-back" type="button">← Dashboard</button><div class="hwc-deposit"><div class="hd-hero"><div class="hd-brand"><div class="hd-logo" aria-label="Tether USD"><svg viewBox="0 0 64 64" role="img" aria-hidden="true"><path d="M12 13h40v9H36.5v5.2c10 .5 17 2.3 17 4.8 0 2.8-9.6 5-21.5 5s-21.5-2.2-21.5-5c0-2.5 7-4.3 17-4.8V22H12v-9zm20 21.5c-7.2 0-13.2-.8-15.7-1.8 2.1-.8 7.4-1.5 13.7-1.7v5h4v-5c6.3.2 11.6.9 13.7 1.7-2.5 1-8.5 1.8-15.7 1.8zm-4 5.3h8V53h-8z" fill="#fff"/></svg></div><div><h2>USD</h2><p>Tether USD</p></div></div><span class="hd-network">BEP20 · BSC</span></div><div id="hd-content"><div class="hd-empty">Loading your secure deposit address…</div></div></div>';
 var back=$('hd-back');
 if(back){
  back.textContent=window.__HWC_WALLET_RETURN_TO==='wallet'?'← WALLET':'← Dashboard';
  back.addEventListener('click',closePage);
 }
 return $('hd-content');
}
async function openPage(){
 if(loaded){activatePage();return;}
 if(busy)return;busy=true;
 try{
  db=getDb();
  var content=base(),user=await getUser();
  currentUserId=user.id;
  var result=await db.functions.invoke('hewad-bsc-deposit-address',{body:{}});
  if(result.error)throw result.error;
  var info=result.data||{};
  if(!/^0x[a-fA-F0-9]{40}$/.test(info.address||''))throw new Error(info.error||'A deposit address could not be generated.');
  currentAddress=info.address;
  var [history,qrOk]=await Promise.all([
   db.from('deposit_requests').select('id,amount,status,reference,created_at,deposit_address,confirmations').eq('user_id',user.id).eq('payment_method','USDT_BEP20').order('created_at',{ascending:false}).limit(8),
   loadQr()
  ]);
  if(history.error)throw history.error;
  content.innerHTML='<div class="hd-card hd-qr-card">'+
   '<div class="hd-qrwrap" id="hd-qr"><span style="color:#333;font-size:12px">Preparing QR code…</span></div>'+
   '<div class="hd-address-panel"><div class="hd-address-label"><span class="hd-shield">♧</span><span>DEPOSIT ADDRESS</span><span class="hd-sparkle">✧</span></div>'+
   '<div class="hd-address-row"><div class="hd-address" id="hd-address">'+esc(currentAddress)+'</div>'+
   '<button class="hd-copy" id="hd-copy" type="button" aria-label="Copy deposit address" title="Copy deposit address"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"></path></svg></button></div></div>'+
   '<div class="hd-note"><span class="hd-note-icon">ⓘ</span><span>Only send USD on BEP20 (BSC) network. Other networks may result in loss of funds.</span></div>'+
   '</div>'+
   '<div class="hd-metrics"><div class="hd-metric hd-min"><span>Min</span><strong>1 USD</strong></div><div class="hd-metric hd-confirm"><span>Confirmations</span><strong>~1 min</strong></div></div>'+
   '<div class="hd-history-card"><button class="hd-history-toggle" id="hd-history-toggle" type="button" aria-expanded="true" aria-controls="hd-history-body"><span>Deposit History</span><span class="hd-chevron">⌄</span></button>'+
   '<div class="hd-history-body" id="hd-history-body"><div class="hd-history-tools"><button class="hd-refresh" id="hd-refresh" type="button">Refresh</button></div>'+
   '<div class="hd-history-list" id="hd-history">'+historyMarkup(history.data||[])+'</div></div></div>';
  if(qrOk){var holder=$('hd-qr');holder.innerHTML='';new window.QRCode(holder,{text:currentAddress,width:208,height:208,colorDark:'#111111',colorLight:'#ffffff',correctLevel:window.QRCode.CorrectLevel.M});}
  else $('hd-qr').innerHTML='<span style="color:#333;font-size:12px">QR unavailable — copy the address below.</span>';
  $('hd-copy').addEventListener('click',function(e){
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   var addressToCopy=currentAddress;
   if(!addressToCopy)return;
   var copied=false,field=null;
   try{
    field=doc.createElement('textarea');field.value=addressToCopy;field.setAttribute('readonly','');field.setAttribute('aria-hidden','true');
    field.style.cssText='position:fixed!important;left:0!important;top:0!important;width:2px!important;height:2px!important;padding:0!important;margin:0!important;border:0!important;opacity:.02!important;font-size:16px!important;z-index:2147483647!important;background:#fff!important;color:#000!important;';
    doc.body.appendChild(field);field.focus({preventScroll:true});field.select();field.setSelectionRange(0,field.value.length);
    copied=!!(doc.execCommand&&doc.execCommand('copy'));
   }catch(copyErr){console.warn('Synchronous clipboard fallback failed:',copyErr);}
   finally{if(field&&field.parentNode)field.parentNode.removeChild(field);}
   if(copied){say('Deposit address copied.');return;}
   if(navigator.clipboard&&typeof navigator.clipboard.writeText==='function'){
    navigator.clipboard.writeText(addressToCopy).then(function(){say('Deposit address copied.');}).catch(function(err){console.warn('Clipboard API failed:',err);say('Copy was blocked by this browser. Press and hold the address to copy it.');});
    return;
   }
   say('Copy was blocked by this browser. Press and hold the address to copy it.');
  },true);
  loaded=true;
  var historyToggle=$('hd-history-toggle'),historyBody=$('hd-history-body');
  if(historyToggle&&historyBody)historyToggle.addEventListener('click',function(){
   var expanded=historyToggle.getAttribute('aria-expanded')==='true';
   historyToggle.setAttribute('aria-expanded',expanded?'false':'true');
   historyBody.hidden=expanded;
  });
  $('hd-refresh').addEventListener('click',async function(){
   var button=$('hd-refresh');if(!button||button.disabled)return;
   button.disabled=true;button.textContent='Refreshing…';
   try{var fresh=await db.from('deposit_requests').select('id,amount,status,reference,created_at,deposit_address,confirmations').eq('user_id',currentUserId).eq('payment_method','USDT_BEP20').order('created_at',{ascending:false}).limit(8);if(fresh.error)throw fresh.error;$('hd-history').innerHTML=historyMarkup(fresh.data||[]);}
   catch(err){say(err.message||'Could not refresh deposit history.');}
   finally{button.disabled=false;button.textContent='Refresh';}
  });
 }catch(error){
  loaded=false;
  console.error('HEWAD USDT deposit page:',error);
  var target=$('hd-content');if(target)target.innerHTML='<div class="hd-empty">'+esc(error.message||'Deposit page could not load.')+'<br><br><button class="hd-refresh" onclick="window.openHwcDepositPage()">Try again</button></div>';
 }finally{busy=false;}
}
function historyMarkup(rows){
 if(!rows.length)return '<div class="hd-empty">No USDT deposits yet.</div>';
 return rows.map(function(row){
  var status=String(row.status||'pending').toLowerCase();
  var label=status==='approved'?'Credited':status==='rejected'?'Rejected':'Pending';
  var tx=row.reference&&/^0x[a-fA-F0-9]{64}$/.test(row.reference)?'<a href="https://bscscan.com/tx/'+encodeURIComponent(row.reference)+'" target="_blank" rel="noopener">View TX ↗</a>':'';
  return '<div class="hd-history"><div><b>'+fmt(row.amount,8)+' USDT</b><div class="hd-muted">'+new Date(row.created_at).toLocaleString()+'</div>'+tx+'</div><div class="hd-status">'+esc(label)+'</div></div>';
 }).join('');
}
window.openHwcDepositPage=openPage;
doc.addEventListener('click',function(e){
 var tile=e.target&&e.target.closest?e.target.closest('[data-action="Deposit" i]'):null;
 if(!tile){
  var candidate=e.target&&e.target.closest?e.target.closest('.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card,button,a,[role="button"],[onclick]'):null;
  if(candidate&&!candidate.closest('#adminPanel,#hwcAdminGift')){
   var label=(candidate.innerText||candidate.textContent||'').replace(/\s+/g,' ').trim();
   if(/^(?:usdt\s+)?deposit(?:\s+usdt)?$/i.test(label))tile=candidate;
  }
 }
 if(!tile)return;
 e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
 openPage();
},true);
/* Final mobile layout correction: narrower content, natural full-page scrolling, and a roomier QR frame. */
css.textContent += `
#modulePage[data-hwc-active-module="deposit"].active{
 position:fixed;top:calc(env(safe-area-inset-top,0px) + 62px);
 bottom:calc(76px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);
 width:min(100%,360px);overflow-x:hidden;overflow-y:auto;padding:0 10px 18px;
 display:block;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain;
}
#modulePage[data-hwc-active-module="deposit"].active>.hwc-deposit{
 width:100%;max-width:340px;margin:0 auto;display:flex;flex:none;min-height:0;overflow:visible;
}
.hwc-deposit{width:100%;max-width:340px;gap:10px;padding-bottom:18px;overflow:visible}
.hwc-deposit .hd-hero,.hwc-deposit .hd-rules{width:100%;max-width:340px}
.hwc-deposit .hd-hero h2{color:#111!important}
.hwc-deposit .hd-qr-card{
 width:100%;max-width:340px;flex:none;padding:13px 14px;gap:9px;overflow:visible;
}
.hwc-deposit .hd-qr-card h3{color:#111!important;margin:0 0 2px}
.hwc-deposit .hd-qrwrap{width:152px;height:152px;padding:9px;margin:0 auto 4px}
.hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{width:128px!important;height:128px!important}
.hwc-deposit .hd-history-card{
 width:100%;max-width:340px;flex:none;height:auto;min-height:88px;margin:0 0 10px;overflow:visible;
}
.hwc-deposit .hd-history-list{max-height:none;overflow:visible}
@media(max-width:380px){
 #modulePage[data-hwc-active-module="deposit"].active{width:100%;padding-left:10px;padding-right:10px}
 .hwc-deposit,.hwc-deposit .hd-hero,.hwc-deposit .hd-rules,.hwc-deposit .hd-qr-card,.hwc-deposit .hd-history-card{max-width:340px}
}
`;


css.textContent += `
/* Azad reference layout: keep HEWAD deposit data and actions dynamic. */
.hwc-deposit{max-width:360px!important;gap:12px!important;padding-bottom:18px!important;color:#f4f5f7}
.hwc-deposit .hd-hero{
 min-height:72px!important;flex:0 0 auto!important;padding:12px 16px!important;
 border:1px solid #176b50!important;border-radius:23px!important;
 background:linear-gradient(120deg,#09241d 0%,#101d1b 55%,#17251c 100%)!important;
 box-shadow:0 0 20px #00c68a12!important;justify-content:space-between!important;
}
.hwc-deposit .hd-brand{gap:13px!important}
.hwc-deposit .hd-logo{width:48px!important;height:48px!important;flex-basis:48px!important;border:0!important;border-radius:15px!important;background:linear-gradient(145deg,#00d7a1,#00a879)!important;box-shadow:0 5px 14px #00bd8a45!important}
.hwc-deposit .hd-logo svg{width:28px!important;height:28px!important}
.hwc-deposit .hd-hero h2{font-size:23px!important;color:#f7f8f8!important;font-weight:850!important}
.hwc-deposit .hd-hero p{font-size:14px!important;color:#a9b7b6!important;margin-top:2px!important}
.hwc-deposit .hd-network{display:inline-flex;align-items:center;white-space:nowrap;padding:10px 13px;border:1px solid #92700c;border-radius:30px;background:#473b0c;color:#ffc400;font-size:13px;font-weight:850}
.hwc-deposit .hd-qr-card{
 width:100%!important;max-width:360px!important;flex:none!important;gap:14px!important;
 padding:18px 17px!important;border:1px solid #167354!important;border-radius:28px!important;
 background:linear-gradient(145deg,#09271f 0%,#0c201b 52%,#081b1a 100%)!important;
 box-shadow:inset 0 0 24px #00b77d0b,0 8px 30px #00b77d12!important;overflow:visible!important;
}
.hwc-deposit .hd-qrwrap{
 width:100%!important;height:auto!important;aspect-ratio:1/1!important;max-width:260px!important;
 padding:10px!important;border:0!important;border-radius:24px!important;background:#fff!important;
 margin:2px auto 4px!important;box-shadow:0 10px 30px #0005!important;
}
.hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{width:100%!important;height:100%!important;max-width:100%!important;object-fit:contain!important}
.hwc-deposit .hd-address-panel{padding:15px 14px 13px;border:1px solid #26313e;border-radius:23px;background:#171d27;box-shadow:0 5px 18px #0002}
.hwc-deposit .hd-address-label{display:flex;align-items:center;gap:8px;color:#8d98a6;font-size:12px;letter-spacing:.6px;font-weight:750;margin-bottom:10px}
.hwc-deposit .hd-shield{color:#00d4a1;font-size:17px}
.hwc-deposit .hd-sparkle{margin-left:auto;color:#00d4a1;font-size:21px}
.hwc-deposit .hd-address-row{display:flex;align-items:center;gap:10px}
.hwc-deposit .hd-address{flex:1;min-width:0;padding:0;border:0;background:transparent;color:#f2f4f7;text-align:left;font-size:14px;line-height:1.55;overflow-wrap:anywhere;word-break:break-all}
.hwc-deposit .hd-copy{width:66px;height:66px;min-height:66px;flex:0 0 66px;display:grid;place-items:center;padding:0;border:0;border-radius:19px;background:linear-gradient(145deg,#ffd000,#ffb900);color:#17202a;box-shadow:0 5px 15px #ffbd0038}
.hwc-deposit .hd-copy svg{width:27px;height:27px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.hwc-deposit .hd-note{display:flex;align-items:flex-start;gap:10px;padding:15px 14px;margin:0;border:1px solid #81521c;border-radius:21px;background:linear-gradient(120deg,#302516,#29251c);color:#f1d09b;font-size:14px;line-height:1.55}
.hwc-deposit .hd-note-icon{flex:0 0 auto;color:#ffa23a;font-size:20px;line-height:1.2}
.hwc-deposit .hd-metrics{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.hwc-deposit .hd-metric{min-height:86px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:7px;padding:12px 8px;border:1px solid #17634e;border-radius:23px;background:linear-gradient(135deg,#102b2a,#172b37);color:#a9b2be}
.hwc-deposit .hd-metric span{font-size:13px}
.hwc-deposit .hd-metric strong{font-size:21px;line-height:1.1;font-weight:900}
.hwc-deposit .hd-min strong{color:#00d7a1}
.hwc-deposit .hd-confirm{border-color:#66511c;background:linear-gradient(135deg,#302a20,#2b2c20)}
.hwc-deposit .hd-confirm strong{color:#ffc400}
.hwc-deposit .hd-history-card{width:100%;max-width:360px;flex:none;height:auto;min-height:0;padding:0;border:1px solid #303844;border-radius:22px;background:linear-gradient(135deg,#111821,#11151d);overflow:hidden}
.hwc-deposit .hd-history-toggle{width:100%;min-height:72px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 18px;border:0;background:transparent;color:#ffc400;font-size:18px;font-weight:850;text-align:left;cursor:pointer}
.hwc-deposit .hd-chevron{font-size:25px;line-height:1;transition:transform .2s ease}
.hwc-deposit .hd-history-toggle[aria-expanded="true"] .hd-chevron{transform:rotate(180deg)}
.hwc-deposit .hd-history-body{padding:0 16px 14px;border-top:1px solid #28313d}
.hwc-deposit .hd-history-body[hidden]{display:none!important}
.hwc-deposit .hd-history-tools{display:flex;justify-content:flex-end;padding:10px 0 4px}
.hwc-deposit .hd-history-list{max-height:none;overflow:visible}
.hwc-deposit .hd-history{font-size:12px;padding:10px 0}
#modulePage[data-hwc-active-module="deposit"].active{width:min(100%,390px)!important;max-width:390px!important;overflow-y:auto!important;overflow-x:hidden!important;padding:0 13px 18px!important;display:block!important;-webkit-overflow-scrolling:touch!important}
#modulePage[data-hwc-active-module="deposit"].active>.hwc-deposit{width:100%!important;max-width:360px!important;display:flex!important;flex:none!important;overflow:visible!important}
@media(max-width:380px){
 .hwc-deposit .hd-hero{padding:10px 12px!important}
 .hwc-deposit .hd-network{font-size:11px;padding:8px 10px}
 .hwc-deposit .hd-qr-card{padding:15px 13px!important}
 .hwc-deposit .hd-qrwrap{max-width:236px!important}
 .hwc-deposit .hd-address{font-size:12px}
 .hwc-deposit .hd-copy{width:58px;height:58px;min-height:58px;flex-basis:58px}
 .hwc-deposit .hd-note{font-size:12px}
 .hwc-deposit .hd-history-toggle{min-height:64px;font-size:16px}
}
`;

/* Final compact mobile pass: fit the deposit screen without page scrolling. */
css.textContent += `
.hwc-deposit{width:100%!important;max-width:340px!important;gap:7px!important;padding:0 0 2px!important;overflow:hidden!important}
.hwc-deposit .hd-hero{min-height:50px!important;height:50px!important;padding:6px 10px!important;border-radius:13px!important;gap:8px!important}
.hwc-deposit .hd-brand{gap:8px!important}
.hwc-deposit .hd-logo{width:34px!important;height:34px!important;flex-basis:34px!important;border-radius:10px!important}
.hwc-deposit .hd-logo svg{width:21px!important;height:21px!important}
.hwc-deposit .hd-hero h2{font-size:17px!important;line-height:1.1!important}
.hwc-deposit .hd-hero p{font-size:10px!important;margin-top:1px!important}
.hwc-deposit .hd-network{font-size:10px!important;padding:6px 8px!important;border-radius:18px!important}
.hwc-deposit .hd-rules{min-height:44px!important;padding:6px 9px!important;gap:6px!important;border-radius:11px!important}
.hwc-deposit .hd-rule{font-size:10px!important;line-height:1.25!important}
.hwc-deposit .hd-qr-card{max-width:340px!important;padding:9px 10px!important;gap:7px!important;border-radius:16px!important}
.hwc-deposit .hd-qr-card h3{font-size:10px!important;line-height:1.15!important}
.hwc-deposit .hd-qrwrap{width:116px!important;height:116px!important;max-width:116px!important;padding:6px!important;border-radius:12px!important;margin:0 auto 1px!important}
.hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{width:104px!important;height:104px!important}
.hwc-deposit .hd-address-panel{padding:8px 9px!important;border-radius:12px!important}
.hwc-deposit .hd-address-label{font-size:9px!important;gap:5px!important;margin-bottom:5px!important}
.hwc-deposit .hd-shield{font-size:13px!important}
.hwc-deposit .hd-sparkle{font-size:15px!important}
.hwc-deposit .hd-address-row{gap:7px!important}
.hwc-deposit .hd-address{font-size:10px!important;line-height:1.35!important}
.hwc-deposit .hd-copy{width:38px!important;height:38px!important;min-height:38px!important;flex:0 0 38px!important;border-radius:10px!important;padding:0!important}
.hwc-deposit .hd-copy svg{width:18px!important;height:18px!important}
.hwc-deposit .hd-note{padding:7px 9px!important;gap:6px!important;border-radius:11px!important;font-size:10px!important;line-height:1.35!important}
.hwc-deposit .hd-note-icon{font-size:14px!important}
.hwc-deposit .hd-metrics{gap:7px!important}
.hwc-deposit .hd-metric{min-height:52px!important;padding:6px 5px!important;gap:3px!important;border-radius:12px!important}
.hwc-deposit .hd-metric span{font-size:9px!important}
.hwc-deposit .hd-metric strong{font-size:15px!important}
.hwc-deposit .hd-history-card{min-height:0!important;border-radius:13px!important}
.hwc-deposit .hd-history-toggle{min-height:42px!important;padding:8px 12px!important;font-size:13px!important}
.hwc-deposit .hd-chevron{font-size:18px!important}
.hwc-deposit .hd-history-body{padding:0 10px 8px!important}
.hwc-deposit .hd-history-tools{padding:6px 0 2px!important}
.hwc-deposit .hd-refresh{padding:4px 8px!important;font-size:9px!important}
#modulePage[data-hwc-active-module="deposit"].active{
 top:calc(env(safe-area-inset-top,0px) + 58px)!important;
 bottom:calc(70px + env(safe-area-inset-bottom,0px))!important;
 width:min(100%,370px)!important;max-width:370px!important;
 overflow:hidden!important;padding:0 10px 3px!important;
 display:flex!important;flex-direction:column!important;justify-content:flex-start!important;
}
#modulePage[data-hwc-active-module="deposit"].active>.dash-back-home{
 flex:0 0 27px!important;height:27px!important;padding:3px 8px!important;
 margin:0 0 5px!important;font-size:10px!important;line-height:19px!important;
}
#modulePage[data-hwc-active-module="deposit"].active>.hwc-deposit{
 flex:0 1 auto!important;width:100%!important;max-width:340px!important;
 min-height:0!important;overflow:hidden!important;margin:0 auto!important;
}
@media(max-height:740px){
 #modulePage[data-hwc-active-module="deposit"].active{top:calc(env(safe-area-inset-top,0px) + 52px)!important;bottom:calc(65px + env(safe-area-inset-bottom,0px))!important}
 .hwc-deposit{gap:5px!important}
 .hwc-deposit .hd-qrwrap{width:96px!important;height:96px!important;padding:5px!important}
 .hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{width:86px!important;height:86px!important}
 .hwc-deposit .hd-qr-card{padding:7px 9px!important;gap:5px!important}
 .hwc-deposit .hd-metric{min-height:46px!important}
 .hwc-deposit .hd-note{padding:5px 8px!important}
}
`;


/* Full-screen USDT deposit view: generous QR/address sizing and natural scroll to expanded history. */
css.textContent += `
#modulePage[data-hwc-active-module="deposit"].active{
 position:fixed!important;z-index:19!important;
 top:calc(env(safe-area-inset-top,0px) + 58px)!important;
 bottom:calc(70px + env(safe-area-inset-bottom,0px))!important;
 left:0!important;right:0!important;transform:none!important;
 width:100%!important;max-width:none!important;height:auto!important;min-height:0!important;
 overflow-x:hidden!important;overflow-y:auto!important;
 padding:0 14px 24px!important;margin:0!important;
 display:block!important;background:#090c11!important;
 -webkit-overflow-scrolling:touch!important;overscroll-behavior-y:contain!important;
}
#modulePage[data-hwc-active-module="deposit"].active>.dash-back-home{
 position:relative!important;display:block!important;flex:none!important;
 height:36px!important;padding:7px 12px!important;margin:0 0 10px!important;
 font-size:13px!important;line-height:20px!important;
}
#modulePage[data-hwc-active-module="deposit"].active>.hwc-deposit,
.hwc-deposit{
 display:flex!important;flex-direction:column!important;
 width:100%!important;max-width:none!important;min-height:0!important;height:auto!important;
 flex:none!important;gap:14px!important;padding:0 0 18px!important;
 margin:0 auto!important;overflow:visible!important;
}
.hwc-deposit .hd-hero{
 width:100%!important;max-width:none!important;min-height:70px!important;height:auto!important;
 padding:12px 16px!important;border-radius:18px!important;
}
.hwc-deposit .hd-hero h2{font-size:22px!important}
.hwc-deposit .hd-hero p{font-size:13px!important}
.hwc-deposit .hd-rules{
 width:100%!important;max-width:none!important;min-height:62px!important;
 padding:12px 14px!important;gap:12px!important;
}
.hwc-deposit .hd-rule{font-size:13px!important;line-height:1.4!important}
.hwc-deposit .hd-qr-card{
 width:100%!important;max-width:none!important;flex:none!important;
 padding:18px 16px!important;gap:14px!important;border-radius:22px!important;
 overflow:visible!important;
}
.hwc-deposit .hd-qr-card h3{font-size:15px!important;line-height:1.3!important}
.hwc-deposit .hd-qrwrap{
 width:min(64vw,236px)!important;height:auto!important;aspect-ratio:1/1!important;
 max-width:236px!important;padding:10px!important;margin:4px auto 8px!important;
 border-radius:18px!important;flex:none!important;
}
.hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{
 display:block!important;width:100%!important;height:100%!important;
 max-width:100%!important;object-fit:contain!important;
}
.hwc-deposit .hd-address-panel{padding:16px 14px!important;border-radius:18px!important}
.hwc-deposit .hd-address-label{font-size:12px!important;margin-bottom:9px!important}
.hwc-deposit .hd-address{font-size:14px!important;line-height:1.55!important}
.hwc-deposit .hd-copy{width:58px!important;height:58px!important;min-height:58px!important;flex:0 0 58px!important}
.hwc-deposit .hd-note{font-size:13px!important;line-height:1.5!important;padding:13px 12px!important}
.hwc-deposit .hd-metrics{gap:12px!important}
.hwc-deposit .hd-metric{min-height:76px!important;padding:12px 8px!important}
.hwc-deposit .hd-metric span{font-size:12px!important}
.hwc-deposit .hd-metric strong{font-size:19px!important}
.hwc-deposit .hd-history-card{
 width:100%!important;max-width:none!important;flex:none!important;
 height:auto!important;min-height:0!important;overflow:visible!important;
 border-radius:18px!important;margin:0 0 12px!important;
}
.hwc-deposit .hd-history-toggle{min-height:62px!important;padding:14px 16px!important;font-size:17px!important}
.hwc-deposit .hd-history-body{display:block!important;padding:0 14px 14px!important}
.hwc-deposit .hd-history-body[hidden]{display:none!important}
.hwc-deposit .hd-history-list{max-height:none!important;overflow:visible!important}
.hwc-deposit .hd-history{font-size:12px!important;padding:12px 0!important}
@media(max-width:380px){
 #modulePage[data-hwc-active-module="deposit"].active{padding-left:11px!important;padding-right:11px!important}
 .hwc-deposit .hd-qrwrap{width:min(66vw,220px)!important;max-width:220px!important}
 .hwc-deposit .hd-hero h2{font-size:19px!important}
 .hwc-deposit .hd-rule{font-size:11px!important}
}
`;

/* Compact only the Min / Confirmations information tiles. */
css.textContent += `
.hwc-deposit .hd-metrics{gap:8px!important}
.hwc-deposit .hd-metric{
 min-height:60px!important;padding:8px 7px!important;gap:4px!important;
 border-radius:16px!important;
}
.hwc-deposit .hd-metric span{font-size:10px!important}
.hwc-deposit .hd-metric strong{font-size:16px!important;line-height:1.1!important}
`;

})();

/* Final refinement: keep Min and Confirmations as compact, separate tiles below the QR/address card. */
css.textContent += `
.hwc-deposit .hd-metrics{
 width:100%!important;max-width:320px!important;
 margin:6px auto 0!important;
 display:grid!important;grid-template-columns:1fr 1fr!important;
 gap:8px!important;
}
.hwc-deposit .hd-metric{
 min-width:0!important;min-height:46px!important;height:auto!important;
 padding:5px 6px!important;gap:3px!important;
 border-width:1px!important;border-radius:10px!important;
}
.hwc-deposit .hd-metric span{
 font-size:9px!important;line-height:1.15!important;
}
.hwc-deposit .hd-metric strong{
 font-size:14px!important;line-height:1.1!important;
}
`;


/* Add a clear vertical gap below the QR/address card before the Min and Confirmations tiles. */
css.textContent += `
.hwc-deposit .hd-metrics{
 margin-top:18px!important;
}
`;


/* Latest layout adjustment: slimmer info tiles, visibly separated and slightly lower than the QR card. */
css.textContent += `
.hwc-deposit .hd-metrics{
 width:100%!important;
 max-width:276px!important;
 margin:24px auto 0!important;
 padding-top:12px!important;
 border-top:1px solid rgba(255,255,255,.18)!important;
 display:grid!important;
 grid-template-columns:1fr 1fr!important;
 gap:8px!important;
}
.hwc-deposit .hd-metric{
 min-width:0!important;
 min-height:42px!important;
 height:auto!important;
 padding:4px 5px!important;
 gap:2px!important;
 border-width:1px!important;
 border-radius:9px!important;
}
.hwc-deposit .hd-metric span{
 font-size:8px!important;
 line-height:1.1!important;
}
.hwc-deposit .hd-metric strong{
 font-size:13px!important;
 line-height:1.1!important;
}
`;
