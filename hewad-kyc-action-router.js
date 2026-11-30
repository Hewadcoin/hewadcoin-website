/* HEWAD COIN — resume the exact member feature after KYC approval. */
(function(){
  'use strict';
  var KEY='hwc_pending_kyc_action', checking=false, resumed=false, rejectionShown=false, timer=null;
  var win=window, doc=document;
  function readPending(){
    try{
      var raw=win.sessionStorage.getItem(KEY);
      if(!raw)return null;
      var value=JSON.parse(raw);
      if(!value||!value.action||!value.createdAt)return null;
      if(Date.now()-Number(value.createdAt)>24*60*60*1000){win.sessionStorage.removeItem(KEY);return null;}
      return value;
    }catch(error){return null;}
  }
  function clearPending(){try{win.sessionStorage.removeItem(KEY);}catch(error){}}
  function openRequestedAction(action){
    var name=String(action||'').trim().toLowerCase();
    try{
      if(name==='withdraw'&&typeof win.openHwcWithdrawPage==='function')return win.openHwcWithdrawPage();
      if(name==='staking'&&typeof win.openHwcStakingPage==='function')return win.openHwcStakingPage();
      if(name==='mining'&&typeof win.openHwcMiningPage==='function')return win.openHwcMiningPage();
      if((name==='gift'||name==='gift code'||name==='daily gift')&&typeof win.openHwcGiftPage==='function')return win.openHwcGiftPage();
      if(typeof win.openHwcModule==='function')return win.openHwcModule(action);
      var candidates=Array.from(doc.querySelectorAll('[data-action]'));
      var tile=candidates.find(function(el){return String(el.getAttribute('data-action')||'').trim().toLowerCase()===name;});
      if(!tile&&name==='gift')tile=Array.from(doc.querySelectorAll('.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card,button,a,[role="button"]')).find(function(el){return /^(?:daily\s+)?gift$/i.test(String(el.innerText||el.textContent||'').replace(/\s+/g,' ').trim())&&!el.closest('#adminPanel,#hwcAdminGift');});
      if(tile){tile.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:win}));return;}
      if(typeof win.showNotice==='function')win.showNotice('KYC is verified. Please select the requested feature again if it did not open.');
    }catch(error){console.error('Could not reopen the requested HEWAD feature:',error);if(typeof win.showNotice==='function')win.showNotice('KYC is verified, but the requested feature could not open. Please select it again.');}
  }
  async function checkAndResume(){
    if(checking||resumed)return;
    var pending=readPending();
    var user=win.__HWC_USER||(typeof hwcCurrentUser!=='undefined'?hwcCurrentUser:win.hwcCurrentUser);
    var client=typeof hwcSupabase!=='undefined'?hwcSupabase:win.hwcSupabase;
    if(!user||!user.id||!client)return;
    checking=true;
    try{
      var result=await client.from('profiles').select('kyc_status,account_status').eq('id',user.id).maybeSingle();
      if(result.error)throw result.error;
      var status=String(result.data&&result.data.kyc_status||'').trim().toLowerCase();
      var accountStatus=String(result.data&&result.data.account_status||'').trim().toLowerCase();
      win.HEWAD_KYC_STATUS=status;
      win.HEWAD_ACCOUNT_STATUS=accountStatus;
      if(status==='rejected'){
        if(pending&&!rejectionShown&&typeof win.openHwcKyc==='function'){rejectionShown=true;win.openHwcKyc();}
        return;
      }
      if(status!=='approved'||accountStatus!=='active')return;

      // Provision the unique BSC address server-side as soon as approval is visible.
      // The endpoint is idempotent; failed attempts are retried without exposing any key.
      if(win.__HWC_BSC_ADDRESS_PROVISIONED_FOR!==user.id &&
         Date.now()-Number(win.__HWC_BSC_ADDRESS_ATTEMPT_AT||0)>=60000){
        win.__HWC_BSC_ADDRESS_ATTEMPT_AT=Date.now();
        var provision=await client.functions.invoke('hewad-bsc-deposit-address',{body:{}});
        if(provision.error)throw provision.error;
        var address=String(provision.data&&provision.data.address||'');
        if(!/^0x[a-fA-F0-9]{40}$/.test(address))throw new Error((provision.data&&provision.data.error)||'Deposit address provisioning did not return a valid address.');
        win.__HWC_BSC_ADDRESS_PROVISIONED_FOR=user.id;
        win.HEWAD_BSC_DEPOSIT_ADDRESS_STATUS='ready';
      }
      if(!pending)return;
      if(typeof win.loadHwcProfile==='function')await win.loadHwcProfile(user);
      var stillPending=readPending();
      if(!stillPending||stillPending.action!==pending.action)return;
      var overlay=doc.getElementById('kycScreen');
      var homeButton=overlay&&overlay.querySelector('[data-kyc-home]');
      if(homeButton)homeButton.click();
      clearPending();
      resumed=true;
      win.setTimeout(function(){openRequestedAction(pending.action);},300);
    }catch(error){
      win.HEWAD_BSC_DEPOSIT_ADDRESS_STATUS='retry';
      console.warn('KYC activation/address provisioning will retry:',error&&error.message||error);
    }finally{checking=false;}
  }
  function scheduleCheck(){if(readPending())checkAndResume();}
  win.addEventListener('focus',scheduleCheck);
  doc.addEventListener('visibilitychange',function(){if(!doc.hidden)scheduleCheck();});
  win.addEventListener('pageshow',scheduleCheck);
  if(win.hwcSessionRestorePromise&&typeof win.hwcSessionRestorePromise.then==='function')win.hwcSessionRestorePromise.then(scheduleCheck).catch(function(){});
  timer=win.setInterval(scheduleCheck,12000);
  scheduleCheck();
  win.addEventListener('beforeunload',function(){if(timer)win.clearInterval(timer);});
})();