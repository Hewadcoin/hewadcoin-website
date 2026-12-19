(function () {
  'use strict';
  if (window.HewadLeaderboard) return;
  const state = { category:'stake', userId:null, cache:Object.create(null), loading:Object.create(null) };
  const categories = ['stake','referral','country'];
  const words = {
    en:{title:'LEADERBOARD',subtitle:'Discover the leading members of HEWAD COIN',viewMe:'VIEW ME',top:'TOP 500 MEMBERS',stake:'STAKE LEADER',referral:'REFERRAL LEADER',hewad:'HEWAD LEADER',country:'COUNTRY (COMING SOON)',loading:'Loading live rankings…',retry:'TRY AGAIN',empty:'No ranked members yet.',noRank:'You are not ranked in this category yet.',viewMore:'VIEW MORE',staked:'Staked Coins',totalPositions:'Total Positions',activePositions:'Active Positions',upcoming:'Upcoming Date',invited:'Invited Members',active:'Active Members',verified:'Verified Members',totalCommission:'Total Commission',received:'Received Commission',remaining:'Remaining Commission',score:'Hewad Score',hewadStaked:'Hewad Staked Coins',activeReferrals:'Active Referrals',earnedCommission:'Earned Commission',members:'Members',points:'Points',error:'Leaderboard data could not be loaded.',personal:'YOUR RANKING',back:'Back',refresh:'Refresh'},
    ps:{title:'د غړو درجه‌بندي',subtitle:'د HEWAD COIN مخکښ غړي وګورئ',viewMe:'خپل مقام وګوره',top:'لومړي ۵۰۰ غړي',stake:'د سټېک مشران',referral:'د ریفرل مشران',hewad:'د هيواد مشران',country:'هېواد (ژر راځي)',loading:'ژوندۍ درجه‌بندي لوډ کېږي…',retry:'بیا هڅه',empty:'تر اوسه درجه‌بندي شوي غړي نشته.',noRank:'تاسو په دې برخه کې لا مقام نه لرئ.',viewMore:'نور وګوره',staked:'سټېک شوي کواینونه',totalPositions:'ټول پوزیشنونه',activePositions:'فعال پوزیشنونه',upcoming:'راتلونکې نېټه',invited:'رابلل شوي کسان',active:'فعال کسان',verified:'تایید شوي کسان',totalCommission:'ټول کمېشن',received:'ترلاسه شوی کمېشن',remaining:'پاتې کمېشن',score:'د هيواد نمرې',hewadStaked:'د هيواد سټېک شوي کواینونه',activeReferrals:'فعال ریفرلونه',earnedCommission:'ترلاسه شوی کمېشن',members:'کسان',points:'نمرې',error:'د Leaderboard معلومات نه شول لوډ کېدای.',personal:'ستاسو مقامونه',back:'شاته',refresh:'تازه کول'},
    fa:{title:'رتبه‌بندی اعضا',subtitle:'اعضای برتر HEWAD COIN را ببینید',viewMe:'مشاهده رتبه من',top:'۵۰۰ عضو برتر',stake:'رهبران استیک',referral:'رهبران دعوت',hewad:'رهبران هيواد',country:'کشور (به‌زودی)',loading:'رتبه‌بندی زنده در حال بارگذاری…',retry:'تلاش دوباره',empty:'هنوز عضوی رتبه‌بندی نشده است.',noRank:'شما هنوز در این بخش رتبه ندارید.',viewMore:'مشاهده بیشتر',staked:'کوین‌های استیک‌شده',totalPositions:'مجموع پوزیشن‌ها',activePositions:'پوزیشن‌های فعال',upcoming:'تاریخ بعدی',invited:'اعضای دعوت‌شده',active:'اعضای فعال',verified:'اعضای تأییدشده',totalCommission:'مجموع کمیسیون',received:'کمیسیون دریافت‌شده',remaining:'کمیسیون باقی‌مانده',score:'امتیاز هيواد',hewadStaked:'کوین‌های استیک‌شده هيواد',activeReferrals:'دعوت‌های فعال',earnedCommission:'کمیسیون کسب‌شده',members:'عضو',points:'امتیاز',error:'اطلاعات رتبه‌بندی بارگذاری نشد.',personal:'رتبه من',back:'بازگشت',refresh:'تازه‌سازی'},
    ar:{title:'تصنيف الأعضاء',subtitle:'اكتشف الأعضاء الأوائل في HEWAD COIN',viewMe:'اعرف ترتيبي',top:'أفضل 500 عضو',stake:'قادة التخزين',referral:'قادة الإحالة',hewad:'قادة هيواد',country:'الدولة (قريبًا)',loading:'جارٍ تحميل التصنيف المباشر…',retry:'إعادة المحاولة',empty:'لا يوجد أعضاء مصنفون بعد.',noRank:'ليس لديك ترتيب في هذه الفئة بعد.',viewMore:'عرض المزيد',staked:'العملات المخزنة',totalPositions:'إجمالي المراكز',activePositions:'المراكز النشطة',upcoming:'التاريخ القادم',invited:'الأعضاء المدعوون',active:'الأعضاء النشطون',verified:'الأعضاء الموثقون',totalCommission:'إجمالي العمولة',received:'العمولة المستلمة',remaining:'العمولة المتبقية',score:'نقاط هيواد',hewadStaked:'عملات هيواد المخزنة',activeReferrals:'الإحالات النشطة',earnedCommission:'العمولة المكتسبة',members:'أعضاء',points:'نقاط',error:'تعذر تحميل بيانات التصنيف.',personal:'ترتيبي',back:'رجوع',refresh:'تحديث'}
  };
  function t(lang){return words[lang]||words.en;}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]);});}
  function fmt(v,max){const n=Number(v||0);return Number.isFinite(n)?n.toLocaleString('en-US',{maximumFractionDigits:max==null?4:max}):'0';}
  function hdc(v){return fmt(v,8)+' HDC';}
  function rankLabel(v){const n=Number(v||0),medal=n===1?'🥇':n===2?'🥈':n===3?'🥉':'🏅';return medal+' #'+fmt(n,0);}
  function date(v,lang){if(!v)return '—';const d=new Date(v);return Number.isNaN(d.getTime())?'—':d.toLocaleDateString(lang||'en',{year:'numeric',month:'short',day:'numeric'});}
  function styles(){
    if(document.getElementById('hwc-leaderboard-styles'))return;
    const s=document.createElement('style');s.id='hwc-leaderboard-styles';
    s.textContent='#hwc-app .hwc-lb-page{width:100%;max-width:760px;margin:0 auto;padding:12px 14px 24px;color:var(--app-text)}'
    +'#hwc-app .home-leaderboard-open{--tile-accent:#43ce87;--tile-glow:#185c3c;--tile-shadow:#43ce8744}'
    +'#hwc-app .hwc-lb-head{display:flex;align-items:center;gap:10px;margin:0 0 13px}'
    +'#hwc-app .hwc-lb-back{width:34px;height:32px;flex:0 0 34px;border:1px solid var(--app-line);border-radius:9px;background:var(--app-panel);color:var(--app-text);font-size:21px;cursor:pointer}'
    +'#hwc-app .hwc-lb-title{min-width:0;flex:1;margin:0;font-size:23px;font-weight:900}'
    +'#hwc-app .hwc-lb-subtitle{margin:0 0 14px;color:var(--app-muted);font-size:14px;line-height:1.6}'
    +'#hwc-app .hwc-lb-viewme{width:100%;min-height:47px;margin:0 0 15px;padding:10px 13px;display:flex;align-items:center;justify-content:space-between;border:1px solid rgba(47,190,112,.5);border-radius:11px;background:rgba(38,170,95,.09);color:var(--app-text);font:800 15px system-ui;cursor:pointer}'
    +'#hwc-app .hwc-lb-viewme strong{color:#2bc777}'
    +'#hwc-app .hwc-lb-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0 0 15px}'
    +'#hwc-app .hwc-lb-tab{min-width:0;min-height:41px;padding:7px 4px;border:1px solid var(--app-line);border-radius:9px;background:var(--app-panel);color:var(--app-muted);font:800 12px/1.35 system-ui;cursor:pointer}'
    +'#hwc-app .hwc-lb-tab[aria-pressed=true]{border-color:#2ebd76;background:rgba(38,170,95,.12);color:#2bc777}'
    +'#hwc-app .hwc-lb-tab:disabled{opacity:.62;cursor:not-allowed}'
    +'#hwc-app .hwc-lb-list-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 5px}'
    +'#hwc-app .hwc-lb-list-head strong{font-size:16px;font-weight:900}'
    +'#hwc-app .hwc-lb-count{color:var(--app-muted);font-size:12px}'
    +'#hwc-app .hwc-lb-refresh{border:0;background:transparent;color:#2bc777;font:700 12px system-ui;cursor:pointer}'
    +'#hwc-app .hwc-lb-row{width:100%;min-height:67px;padding:11px 3px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 9px;align-items:center;border:0;border-bottom:1px solid var(--app-line);border-radius:0;background:transparent;color:var(--app-text);text-align:start;cursor:pointer}'
    +'#hwc-app .hwc-lb-row:active{background:rgba(38,170,95,.07)}'
    +'#hwc-app .hwc-lb-row-main{min-width:0;display:flex;align-items:center;gap:10px}'
    +'#hwc-app .hwc-lb-rank{width:58px;flex:0 0 58px;color:var(--app-muted);font-size:17px;font-weight:900;font-variant-numeric:tabular-nums}'
    +'#hwc-app .hwc-lb-row:nth-child(1) .hwc-lb-rank{color:#d6ad46}#hwc-app .hwc-lb-row:nth-child(2) .hwc-lb-rank{color:#aab4c1}#hwc-app .hwc-lb-row:nth-child(3) .hwc-lb-rank{color:#b77a4c}'
    +'#hwc-app .hwc-lb-member-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:16px;font-weight:800}'
    +'#hwc-app .hwc-lb-row-metric{color:#2bc777;font-size:15px;font-weight:900;direction:ltr;text-align:end;white-space:nowrap}'
    +'#hwc-app .hwc-lb-row-foot{grid-column:2;display:flex;justify-content:flex-end;gap:5px;color:var(--app-muted);font-size:11px}'
    +'#hwc-app .hwc-lb-state{padding:22px 12px;color:var(--app-muted);font-size:14px;line-height:1.8;text-align:center}'
    +'#hwc-app .hwc-lb-state button{margin-top:9px;padding:8px 14px;border:1px solid var(--app-line);border-radius:8px;background:var(--app-panel);color:var(--app-text);font-weight:800}'
    +'#hwc-app .hwc-lb-detail-name{margin:0 0 3px;font-size:25px;font-weight:900}'
    +'#hwc-app .hwc-lb-detail-kicker{margin:0 0 14px;color:var(--app-muted);font-size:12px;font-weight:800;letter-spacing:.8px}'
    +'#hwc-app .hwc-lb-detail-list{border-top:1px solid var(--app-line)}'
    +'#hwc-app .hwc-lb-detail-row{min-height:49px;padding:12px 2px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--app-line)}'
    +'#hwc-app .hwc-lb-detail-row span{color:var(--app-muted);font-size:14px}#hwc-app .hwc-lb-detail-row strong{color:var(--app-text);font-size:15px;font-weight:850;text-align:end}#hwc-app .hwc-lb-detail-row strong.hwc-lb-green{color:#2bc777}'
    +'#hwc-app .hwc-lb-me-section{margin:0 0 17px}#hwc-app .hwc-lb-me-section h2{margin:0 0 7px;font-size:16px;font-weight:900}'
    +'#hwc-app .hwc-lb-me-rank{width:100%;padding:12px 3px;display:flex;align-items:center;justify-content:space-between;gap:10px;border:0;border-bottom:1px solid var(--app-line);background:transparent;color:var(--app-text);text-align:start;cursor:pointer}'
    +'#hwc-app .hwc-lb-me-rank b{font-size:17px}#hwc-app .hwc-lb-me-rank small{display:block;margin-top:3px;color:var(--app-muted);font-size:12px}#hwc-app .hwc-lb-me-rank strong{color:#2bc777;font-size:14px;white-space:nowrap}@media(min-width:600px){#hwc-app .hwc-lb-page{padding-inline:22px}}';
    document.head.appendChild(s);
  }
  function head(T,title,back){return '<div class="hwc-lb-head"><button class="hwc-lb-back" type="button" aria-label="'+esc(T.back)+'">‹</button><h1 class="hwc-lb-title">'+esc(title)+'</h1></div>';}
  function bindBack(c,o){const b=c.querySelector('.hwc-lb-back');if(b)b.addEventListener('click',function(){if(o.onBack)o.onBack();});}
  function metric(x,cat,T){return cat==='stake'?hdc(x.staked_coins):cat==='referral'?fmt(x.invited_members,0)+' '+T.members:fmt(x.hewad_score,2)+' '+T.points;}
  function fetchData(client,cat,force,userId){
    const requestKey=String(userId||'')+'|'+cat;
    if(!force&&state.userId===userId&&state.cache[cat])return Promise.resolve(state.cache[cat]);
    if(!force&&state.loading[requestKey])return state.loading[requestKey];
    state.loading[requestKey]=client.rpc('hwc_member_leaderboard',{p_category:cat}).then(function(r){
      if(r.error)throw r.error;const d=r.data||{};if(!Array.isArray(d.top_members))d.top_members=[];
      if(state.userId===userId)state.cache[cat]=d;return d;
    }).finally(function(){delete state.loading[requestKey];});
    return state.loading[requestKey];
  }
  function showState(host,T,msg,retry){
    host.innerHTML='<div class="hwc-lb-state">'+esc(msg)+(retry?'<br><button type="button" class="hwc-lb-retry">'+esc(T.retry)+'</button>':'')+'</div>';
    const b=host.querySelector('.hwc-lb-retry');if(b)b.addEventListener('click',retry);
  }
  function drawList(host,o,T){
    const cat=state.category,d=state.cache[cat]||{},members=d.top_members||[];
    const rows=members.map(function(x,i){
      return '<button type="button" class="hwc-lb-row" data-lb-index="'+i+'"><span class="hwc-lb-row-main"><span class="hwc-lb-rank">'+esc(rankLabel(x.rank))+'</span><span class="hwc-lb-member-name">'+esc(x.name||'HEWAD Member')+'</span></span><strong class="hwc-lb-row-metric">'+esc(metric(x,cat,T))+'</strong><span class="hwc-lb-row-foot">'+esc(T.viewMore)+' ›</span></button>';
    }).join('');
    host.innerHTML='<div class="hwc-lb-list-head"><strong>'+esc(cat==='stake'?T.stake:cat==='referral'?T.referral:T.hewad)+'</strong><span class="hwc-lb-count">'+fmt(d.total_members,0)+' / 500</span></div><div class="hwc-lb-list">'+(rows||'<div class="hwc-lb-state">'+esc(T.empty)+'</div>')+'</div>';
    host.querySelectorAll('[data-lb-index]').forEach(function(b){b.addEventListener('click',function(){const x=members[Number(b.dataset.lbIndex)];if(x&&o.onOpenMember)o.onOpenMember(cat,x);});});
  }
  function loadList(c,o,T){
    const host=c.querySelector('.hwc-lb-list-host');if(state.cache[state.category]){drawList(host,o,T);return;}
    showState(host,T,T.loading,null);
    fetchData(o.client,state.category,false,o.user.id).then(function(){
      const app=document.getElementById('hwc-app');if(state.userId===o.user.id&&window.hwcCurrentUser&&window.hwcCurrentUser.id===o.user.id&&app&&app.dataset.page==='leaderboard')drawList(host,o,T);
    }).catch(function(){
      const app=document.getElementById('hwc-app');if(app&&app.dataset.page==='leaderboard')showState(host,T,T.error,function(){loadList(c,o,T);});
    });
  }
  function detailRows(x,cat,T,lang){
    const rows=[];
    if(cat==='stake'){
      rows.push([T.staked,hdc(x.staked_coins),true],[T.totalPositions,fmt(x.total_positions,0),false],[T.activePositions,fmt(x.active_positions,0),false],[T.upcoming,date(x.upcoming_date,lang),false]);
    }else if(cat==='referral'){
      rows.push([T.invited,fmt(x.invited_members,0),false],[T.active,fmt(x.active_members,0),false],[T.verified,fmt(x.verified_members,0),false],[T.totalCommission,hdc(x.total_commission),true],[T.received,hdc(x.received_commission),false],[T.remaining,hdc(x.remaining_commission),false]);
    }else{
      rows.push([T.score,fmt(x.hewad_score,2)+' '+T.points,true],[T.hewadStaked,hdc(x.hewad_staked),true],[T.totalPositions,fmt(x.total_positions,0),false],[T.activePositions,fmt(x.active_positions,0),false],[T.activeReferrals,fmt(x.score_active_referrals,0),false],[T.earnedCommission,hdc(x.hewad_commission),true]);
    }
    return rows.map(function(r){return '<div class="hwc-lb-detail-row"><span>'+esc(r[0])+'</span><strong'+(r[2]?' class="hwc-lb-green"':'')+'>'+esc(r[1])+'</strong></div>';}).join('');
  }
  function renderMember(c,o,T){
    const sel=window.__hwcLeaderboardSelected;
    if(!sel||!sel.item){c.innerHTML='<div class="hwc-lb-page">'+head(T,T.title)+'</div>';bindBack(c,o);return;}
    const x=sel.item,cat=sel.category,title=cat==='stake'?T.stake:cat==='referral'?T.referral:T.hewad;
    c.innerHTML='<div class="hwc-lb-page">'+head(T,T.title)+'<h2 class="hwc-lb-detail-name">'+esc(x.name||'HEWAD Member')+'</h2><p class="hwc-lb-detail-kicker">'+esc(title)+' · '+rankLabel(x.rank)+'</p><div class="hwc-lb-detail-list">'+detailRows(x,cat,T,o.lang)+'</div></div>';
    bindBack(c,o);
  }
  function renderMe(c,o,T){
    c.innerHTML='<div class="hwc-lb-page">'+head(T,T.personal)+'<p class="hwc-lb-subtitle">'+esc(T.subtitle)+'</p><div class="hwc-lb-me-host"><div class="hwc-lb-state">'+esc(T.loading)+'</div></div></div>';
    bindBack(c,o);
    const host=c.querySelector('.hwc-lb-me-host');
    const liveCategories=categories.filter(function(cat){return cat!=='country';});
    Promise.all(liveCategories.map(function(cat){return fetchData(o.client,cat,false,o.user.id);})).then(function(){
      const app=document.getElementById('hwc-app');if(state.userId!==o.user.id||!window.hwcCurrentUser||window.hwcCurrentUser.id!==o.user.id||!app||app.dataset.page!=='leaderboard-me')return;
      host.innerHTML=liveCategories.map(function(cat){
        const d=state.cache[cat]||{},x=d.my_rank,title=cat==='stake'?T.stake:cat==='referral'?T.referral:T.hewad;
        return '<section class="hwc-lb-me-section"><h2>'+esc(title)+'</h2><button type="button" class="hwc-lb-me-rank" data-lb-me="'+cat+'"><span><b>'+(x?rankLabel(x.rank):esc(T.noRank))+'</b><small>'+esc(x?x.name||'':T.noRank)+'</small></span><strong>'+esc(x?metric(x,cat,T):'—')+'</strong></button></section>';
      }).join('');
      host.querySelectorAll('[data-lb-me]').forEach(function(b){b.addEventListener('click',function(){const cat=b.dataset.lbMe,x=(state.cache[cat]||{}).my_rank;if(x&&o.onOpenMember)o.onOpenMember(cat,x);});});
    }).catch(function(){showState(host,T,T.error,function(){renderMe(c,o,T);});});
  }
  function render(c,o){
    styles();const T=t(o.lang);
    if(o.user&&state.userId!==o.user.id){state.userId=o.user.id;state.cache=Object.create(null);}
    if(!o.client||!o.user){c.innerHTML='<div class="hwc-lb-page">'+head(T,T.title)+'<div class="hwc-lb-state">'+esc(T.error)+'</div></div>';bindBack(c,o);return;}
    if(o.page==='leaderboard-member'){renderMember(c,o,T);return;}
    if(o.page==='leaderboard-me'){renderMe(c,o,T);return;}
    c.innerHTML='<div class="hwc-lb-page">'+head(T,T.title)+'<p class="hwc-lb-subtitle">'+esc(T.subtitle)+'</p><button type="button" class="hwc-lb-viewme" id="hwc-lb-view-me"><strong>'+esc(T.viewMe)+'</strong><span>›</span></button><div class="hwc-lb-tabs" role="group" aria-label="'+esc(T.title)+'">'+categories.map(function(cat){const label=cat==='stake'?T.stake:cat==='referral'?T.referral:T.country;const disabled=cat==='country'?' disabled aria-disabled="true"':'';return '<button type="button" class="hwc-lb-tab" data-lb-category="'+cat+'" aria-pressed="'+(state.category===cat?'true':'false')+'"'+disabled+'>'+esc(label)+'</button>';}).join('')+'</div><div class="hwc-lb-list-head"><strong>'+esc(T.top)+'</strong><button type="button" class="hwc-lb-refresh" id="hwc-lb-refresh">'+esc(T.refresh)+'</button></div><div class="hwc-lb-list-host"></div></div>';
    bindBack(c,o);
    const me=c.querySelector('#hwc-lb-view-me');if(me)me.addEventListener('click',function(){if(o.onOpenMe)o.onOpenMe();});
    c.querySelectorAll('[data-lb-category]').forEach(function(b){b.addEventListener('click',function(){if(b.disabled)return;state.category=b.dataset.lbCategory;c.querySelectorAll('[data-lb-category]').forEach(function(tab){tab.setAttribute('aria-pressed',tab===b?'true':'false');});loadList(c,o,T);});});
    const refresh=c.querySelector('#hwc-lb-refresh');if(refresh)refresh.addEventListener('click',function(){delete state.cache[state.category];loadList(c,o,T);});
    loadList(c,o,T);
  }
  styles();
  window.HewadLeaderboard={render:render};
})();