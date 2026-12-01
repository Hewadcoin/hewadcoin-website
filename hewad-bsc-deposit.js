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
}
function closePage(){
 var page=$(rootId);if(page){page.classList.remove('active');page.hidden=true;if(page.getAttribute('data-hwc-active-module')==='deposit')page.removeAttribute('data-hwc-active-module');}
 var home=$('dashboardMain');if(home)home.classList.add('active');
 hiddenCards.forEach(function(el){if(el.getAttribute('data-hwc-deposit-card-hidden')==='1'){el.hidden=false;el.removeAttribute('data-hwc-deposit-card-hidden');}});
 window.scrollTo(0,0);
}
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var fmt=function(v,d){return Number(v||0).toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:d==null?8:d});};
var say=function(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);};
var css=doc.createElement('style');css.id='hwc-bsc-deposit-style';
css.textContent=`
.hwc-deposit{max-width:880px;margin:0 auto;color:#f6f4ec;padding-bottom:28px}
.hwc-deposit *{box-sizing:border-box}
.hwc-deposit .hd-hero{display:flex;align-items:center;justify-content:flex-start;gap:10px;padding:14px 16px;border:1px solid #16875f;border-radius:13px;background:linear-gradient(135deg,#087c50,#056442);margin:12px 0 22px}
.hwc-deposit #hd-back{display:block;margin:0 0 22px!important}
.hwc-deposit .hd-rules{display:flex;flex-direction:column;gap:17px;padding:20px 18px;margin:0 0 18px;border:1px solid #3b493f;border-radius:14px;background:linear-gradient(130deg,#142a25,#171c25)}
.hwc-deposit .hd-rule{font-size:15px;font-weight:900;line-height:1.65;letter-spacing:.25px;overflow-wrap:anywhere}
.hwc-deposit .hd-rule-min{color:#ff7777}
.hwc-deposit .hd-rule-network{color:#42dfa8}
.hwc-deposit .hd-brand{display:flex;align-items:center;gap:12px;min-width:0}
.hwc-deposit .hd-logo{display:grid;place-items:center;width:38px;height:38px;flex:0 0 38px;border-radius:50%;background:#ffffff;border:1px solid #d8eee5;box-shadow:0 2px 7px #003d2b55}\n.hwc-deposit .hd-logo svg{width:25px;height:25px;filter:none}
.hwc-deposit h2,.hwc-deposit h3,.hwc-deposit p{margin:0}
.hwc-deposit .hd-hero h2{font-size:16px;color:#ffffff;font-weight:900;letter-spacing:.2px}
.hwc-deposit .hd-hero p{font-size:10px;color:#d8f5e7;margin-top:2px}
.hwc-deposit .hd-pill{display:none}
.hwc-deposit .hd-balance{padding:13px 15px;border:1px solid #3b493f;border-radius:14px;background:linear-gradient(130deg,#142a25,#171c25);margin-bottom:10px}
.hwc-deposit .hd-muted{color:#aeb9c4;font-size:11px}
.hwc-deposit .hd-total{font-size:23px;font-weight:900;color:#f4c84a;margin-top:5px;overflow-wrap:anywhere}
.hwc-deposit .hd-card{padding:17px;border:1px solid #343b46;border-radius:18px;background:#171d27;margin-bottom:14px}
.hwc-deposit .hd-card h3{font-size:15px;color:#f4d58a;margin-bottom:12px}
.hwc-deposit .hd-network{display:grid;grid-template-columns:minmax(105px,1fr) minmax(0,1.5fr);align-items:center;gap:12px;padding:11px 13px;border-radius:12px;background:#222936;margin-bottom:10px;font-size:12px;line-height:1.45}
.hwc-deposit .hd-network b{color:#f4d58a;text-align:right;overflow-wrap:anywhere}
.hwc-deposit .hd-qrwrap{display:flex;align-items:center;justify-content:center;padding:7px;background:#ffffff;border:1px solid #ffffff;border-radius:12px;width:210px;height:210px;max-width:100%;margin:10px auto 15px;min-height:0;min-width:0;overflow:visible;line-height:0;box-shadow:0 2px 12px #0005}
.hwc-deposit .hd-qrwrap table{border-collapse:collapse!important;border-spacing:0!important;margin:0!important;padding:0!important}
.hwc-deposit .hd-qrwrap td{padding:0!important;margin:0!important;line-height:0!important}
.hwc-deposit .hd-qrwrap img,.hwc-deposit .hd-qrwrap canvas{display:block;width:194px!important;height:194px!important;max-width:100%;object-fit:contain;margin:0!important;padding:0!important}
.hwc-deposit .hd-address{padding:13px;border:1px dashed #81652e;border-radius:12px;background:#111720;color:#f7e4b0;font-family:monospace;font-size:12px;line-height:1.6;overflow-wrap:anywhere;word-break:break-all;text-align:center}
.hwc-deposit .hd-copy{display:block;width:100%;border:1px solid #c49b3c;border-radius:9px;padding:8px 10px;margin-top:8px;background:linear-gradient(135deg,#f0d17a,#c18a32);color:#21180a;font-weight:850;font-size:11px;cursor:pointer;min-height:34px}
.hwc-deposit .hd-note{padding:11px 12px;border-radius:12px;background:#242a33;color:#c4cbd4;font-size:11px;line-height:1.55;margin-top:11px}
.hwc-deposit .hd-note strong{color:#f3d47d}
.hwc-deposit .hd-refresh{border:1px solid #80612d;background:#2c2418;color:#f4d58a;border-radius:10px;padding:8px 12px;font-weight:800;cursor:pointer}
.hwc-deposit .hd-history{padding:12px 0;border-bottom:1px solid #2c3440;display:flex;justify-content:space-between;gap:10px;font-size:12px}
.hwc-deposit .hd-history:last-child{border:0}
.hwc-deposit .hd-history a{color:#f0cf78;text-decoration:none}
.hwc-deposit .hd-status{color:#77dfb5;font-weight:800}
.hwc-deposit .hd-empty{padding:18px;text-align:center;color:#aeb9c4;font-size:12px}
@media(max-width:520px){.hwc-deposit .hd-hero{padding:14px 13px;margin:10px 0 20px}.hwc-deposit #hd-back{margin-bottom:20px!important}.hwc-deposit .hd-rules{padding:18px 15px;gap:15px}.hwc-deposit .hd-rule{font-size:14px}.hwc-deposit .hd-logo{width:36px;height:36px;flex-basis:36px}.hwc-deposit .hd-hero h2{font-size:16px}.hwc-deposit .hd-pill{font-size:9px}.hwc-deposit .hd-card{padding:13px}.hwc-deposit .hd-network{grid-template-columns:minmax(88px,.9fr) minmax(0,1.3fr);gap:8px;padding:10px}.hwc-deposit .hd-network b{font-size:11px}}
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
 root.innerHTML='<button class="dash-back-home" id="hd-back" type="button">← Dashboard</button><div class="hwc-deposit"><div class="hd-hero"><div class="hd-brand"><div class="hd-logo" aria-label="Tether USDT"><svg viewBox="0 0 64 64" role="img" aria-hidden="true"><path d="M12 13h40v9H36.5v5.2c10 .5 17 2.3 17 4.8 0 2.8-9.6 5-21.5 5s-21.5-2.2-21.5-5c0-2.5 7-4.3 17-4.8V22H12v-9zm20 21.5c-7.2 0-13.2-.8-15.7-1.8 2.1-.8 7.4-1.5 13.7-1.7v5h4v-5c6.3.2 11.6.9 13.7 1.7-2.5 1-8.5 1.8-15.7 1.8zm-4 5.3h8V53h-8z" fill="#009b72"/></svg></div><div><h2>USDT DEPOSIT</h2><p>Tether · Automatic Deposit</p></div></div></div><div id="hd-content"><div class="hd-empty">Loading your secure deposit address…</div></div></div>';
 var back=$('hd-back');if(back)back.addEventListener('click',closePage);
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
  content.innerHTML='<div class="hd-rules"><div class="hd-rule hd-rule-min">MINIMUM DEPOSIT: 1 USDT</div><div class="hd-rule hd-rule-network">BNB SMART CHAIN (BEP20)</div></div>'+
   '<div class="hd-card"><h3 style="text-align:center">YOUR DEPOSIT QR CODE</h3>'+
   '<div class="hd-qrwrap" id="hd-qr"><span style="color:#333;font-size:12px">Preparing QR code…</span></div>'+
   '<div class="hd-muted" style="margin:0 0 7px">YOUR UNIQUE DEPOSIT ADDRESS</div><div class="hd-address" id="hd-address">'+esc(currentAddress)+'</div>'+
   '<button class="hd-copy" id="hd-copy" type="button">COPY DEPOSIT ADDRESS</button>'+
   '</div>'+
   '<div class="hd-card"><div style="display:flex;align-items:center;justify-content:space-between;gap:10px"><h3 style="margin:0">Deposit history</h3><button class="hd-refresh" id="hd-refresh" type="button">Refresh</button></div>'+
   '<div id="hd-history">'+historyMarkup(history.data||[])+'</div></div>';
  if(qrOk){var holder=$('hd-qr');holder.innerHTML='';new window.QRCode(holder,{text:currentAddress,width:196,height:196,colorDark:'#111111',colorLight:'#ffffff',correctLevel:window.QRCode.CorrectLevel.M});}
  else $('hd-qr').innerHTML='<span style="color:#333;font-size:12px">QR unavailable — copy the address below.</span>';
  $('hd-copy').addEventListener('click',async function(e){
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   var addressToCopy=currentAddress;
   if(!addressToCopy)return;
   try{
    if(navigator.clipboard&&window.isSecureContext){
     await navigator.clipboard.writeText(addressToCopy);
    }else{
     var t=doc.createElement('textarea');t.value=addressToCopy;t.setAttribute('readonly','');
     t.style.position='fixed';t.style.left='-9999px';t.style.top='0';t.style.opacity='0';
     doc.body.appendChild(t);t.focus();t.select();t.setSelectionRange(0,t.value.length);
     var copied=doc.execCommand('copy');t.remove();
     if(!copied)throw new Error('Copy command was blocked.');
    }
    say('Deposit address copied.');
   }catch(err){
    try{
     var fallback=doc.createElement('textarea');fallback.value=addressToCopy;fallback.setAttribute('readonly','');
     fallback.style.position='fixed';fallback.style.left='-9999px';doc.body.appendChild(fallback);
     fallback.focus();fallback.select();fallback.setSelectionRange(0,fallback.value.length);
     var ok=doc.execCommand('copy');fallback.remove();
     if(!ok)throw err;
     say('Deposit address copied.');
    }catch(copyError){say('Copy failed. Please select the address and copy it manually.');}
   }
  },true);
  loaded=true;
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
})();
