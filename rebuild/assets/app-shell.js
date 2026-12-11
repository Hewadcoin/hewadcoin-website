(function(){
  'use strict';
  if(window.HWC_REBUILD_SHELL)return;
  var doc=document,boot=doc.getElementById('boot-screen'),app=doc.getElementById('app');
  var progressLabel=doc.getElementById('progress-value'),progressRing=doc.getElementById('progress-ring');
  var bootMessage=doc.getElementById('boot-message'),bootError=doc.getElementById('boot-error'),retryButton=doc.getElementById('boot-retry');
  var circumference=2*Math.PI*52,route='home',modules=new Map(),moduleFlights=new Map(),routeCleanup=null;
  var state={phase:'booting',progress:0,error:null};
  function setProgress(value,message){state.progress=Math.max(state.progress,Math.min(100,Math.round(value)));if(progressLabel)progressLabel.textContent=state.progress+'%';if(progressRing)progressRing.style.strokeDashoffset=String(circumference*(1-state.progress/100));if(message&&bootMessage)bootMessage.textContent=message;}
  function showFailure(error){state.phase='failed';state.error=error instanceof Error?error:new Error(String(error||'Startup failed'));if(bootMessage)bootMessage.textContent='The application shell could not start.';if(bootError){bootError.textContent=state.error.message;bootError.hidden=false;}if(retryButton)retryButton.hidden=false;console.error('[HWC shell] startup failure:',state.error);}
  function start(){
    state.phase='booting';state.error=null;if(bootError)bootError.hidden=true;if(retryButton)retryButton.hidden=true;
    setProgress(20,'Preparing application shell…');
    try{
      if(!app||!boot||!doc.getElementById('route-view'))throw new Error('A required shell element is missing.');
      setProgress(55,'Preparing navigation…');
      bindNavigation();
      bindHistory();
      setProgress(85,'Checking local application state…');
      /* This foundation deliberately performs no financial or Supabase writes. */
      setProgress(100,'Application shell ready.');
      state.phase='ready';
      window.setTimeout(function(){boot.hidden=true;app.hidden=false;doc.getElementById('shell-status').textContent='Application shell ready';},180);
    }catch(error){showFailure(error);}
  }
  function bindNavigation(){
    var nav=doc.querySelector('.bottom-nav');if(!nav||nav.dataset.hwcBound==='1')return;nav.dataset.hwcBound='1';
    nav.addEventListener('click',function(event){var button=event.target.closest('[data-route]');if(!button||!nav.contains(button))return;openRoute(button.dataset.route);});
  }
  function bindHistory(){
    if(window.__HWC_REBUILD_HISTORY_BOUND__)return;window.__HWC_REBUILD_HISTORY_BOUND__=true;
    history.replaceState({hwcRebuild:true,route:'home'},'',location.href);
    window.addEventListener('popstate',function(event){var next=event.state&&event.state.route;if(next){renderRoute(next,false);}else{renderRoute('home',false);}});
  }
  function renderRoute(next,push){
    var allowed=['home','wallet','support','profile'];if(!allowed.includes(next))next='home';
    if(typeof routeCleanup==='function'){try{routeCleanup();}catch(error){console.warn('[HWC shell] route cleanup failed:',error);}routeCleanup=null;}
    route=next;if(push){history.pushState({hwcRebuild:true,route:next},'', '#'+next);}
    doc.querySelectorAll('[data-route]').forEach(function(button){var active=button.dataset.route===next;button.classList.toggle('is-active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');});
    var view=doc.getElementById('route-view');
    if(next==='home'){view.innerHTML='<section class="welcome-panel"><p class="eyebrow">FOUNDATION · STEP 01</p><h1>Welcome to HEWAD COIN</h1><p class="muted">The new application shell is running. Member features will be connected one section at a time after their screens and backend contracts are verified.</p><div class="status-row"><span class="status-dot"></span><span>Application shell ready</span></div></section><section class="feature-panel"><div class="panel-heading"><div><p class="eyebrow">WORK IN PROGRESS</p><h2>Core navigation</h2></div><span class="step-count">01 / 13</span></div><p class="muted">Navigation is active. These destinations are placeholders until each feature is rebuilt and tested.</p></section>';return;}
    var labels={wallet:'Wallet',support:'Support',profile:'Profile'};
    view.innerHTML='<section class="welcome-panel"><p class="eyebrow">REBUILD IN PROGRESS</p><h1>'+labels[next]+'</h1><p class="muted">This section has not been connected yet. It will be added as a separate feature module and tested before the next section begins.</p><div class="status-row"><span class="status-dot"></span><span>Shell navigation is working</span></div></section>';
    view.focus({preventScroll:true});
  }
  function withTimeout(promise,ms,label){return new Promise(function(resolve,reject){var timer=window.setTimeout(function(){reject(new Error(label+' timed out after '+ms+'ms'));},ms);Promise.resolve(promise).then(function(value){window.clearTimeout(timer);resolve(value);},function(error){window.clearTimeout(timer);reject(error);});});}
  function registerFeature(definition){
    if(!definition||typeof definition.id!=='string'||!definition.id||typeof definition.version!=='string'||typeof definition.init!=='function')throw new TypeError('Feature registration requires id, version and init().');
    var old=modules.get(definition.id);if(old){if(old.version!==definition.version)throw new Error('Conflicting feature version for '+definition.id);return false;}
    modules.set(definition.id,{id:definition.id,version:definition.version,init:definition.init,mount:definition.mount,destroy:definition.destroy,state:'registered',instance:null});return true;
  }
  function loadFeature(id,src,options){
    options=options||{};var existing=modules.get(id);if(existing&&existing.state==='ready')return Promise.resolve(existing);
    if(moduleFlights.has(id))return moduleFlights.get(id);
    var task=new Promise(function(resolve,reject){
      var feature=modules.get(id),script=null,timeout=options.timeout||12000,settled=false;
      var timer=0;
      function fail(error){if(settled)return;settled=true;if(timer)window.clearTimeout(timer);if(script&&script.parentNode)script.parentNode.removeChild(script);if(feature)feature.state='failed';reject(error instanceof Error?error:new Error(String(error)));}
      timer=window.setTimeout(function(){fail(new Error('Feature '+id+' did not become ready within '+timeout+'ms.'));},timeout);
      function initialize(){
        feature=modules.get(id);if(!feature){fail(new Error('Feature script loaded but did not register '+id+'.'));return;}
        if(feature.state==='ready'){window.clearTimeout(timer);settled=true;resolve(feature);return;}
        feature.state='initializing';
        Promise.resolve().then(function(){return withTimeout(feature.init({shell:api}),timeout,'Feature '+id+' initialization');}).then(function(instance){
          if(settled)return;feature.instance=instance||null;feature.state='ready';window.clearTimeout(timer);settled=true;resolve(feature);
        },fail);
      }
      if(feature){initialize();return;}
      if(!src){fail(new Error('No source is configured for feature '+id+'.'));return;}
      feature={id:id,state:'loading'};script=doc.createElement('script');script.async=true;script.src=src;script.dataset.hwcFeature=id;
      script.onload=initialize;script.onerror=function(){fail(new Error('Could not download feature '+id+'.'));};doc.head.appendChild(script);
    });
    moduleFlights.set(id,task);task.then(function(){moduleFlights.delete(id);},function(){moduleFlights.delete(id);});return task;
  }
  function openFeature(id,src,container,options){
    return loadFeature(id,src,options).then(function(feature){if(typeof feature.mount==='function')return feature.mount(container,{shell:api});return feature;});
  }
  function api(){return api;}
  api={version:'0.1.0-foundation',getState:function(){return {phase:state.phase,progress:state.progress,route:route};},registerFeature:registerFeature,loadFeature:loadFeature,openFeature:openFeature,navigate:function(next){openRoute(next);},setRouteCleanup:function(cleanup){routeCleanup=typeof cleanup==='function'?cleanup:null;}};
  window.HWC_REBUILD_SHELL=api;
  function openRoute(next){renderRoute(next,true);}
  if(retryButton)retryButton.addEventListener('click',function(){window.location.reload();});
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',start,{once:true});else start();
})(); 
