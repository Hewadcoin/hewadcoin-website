/* HEWAD COIN — isolated multi-level Referral page and admin controls. */
(function(){
'use strict';
var db=hwcSupabase;
if(!db){console.error('Referral module: Supabase client unavailable.');return;}
var $=function(id){return document.getElementById(id);};
var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var num=function(v,d){return Number(v||0).toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:d==null?2:d});};
var hdc=function(v){return num(v,8)+' HDC';};
var say=function(m){if(typeof window.showNotice==='function')window.showNotice(m);else alert(m);};
var rpc=async function(name,args){var r=await db.rpc(name,args||{});if(r.error)throw r.error;return r.data;};
var css=document.createElement('style');css.id='hwc-referral-system-style';
css.textContent=".hwc-ref-page{max-width:1000px;margin:0 auto;padding:8px 0 34px;color:#f6f3e9}\n.hwc-ref-page .ref-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 16px;padding:16px;border:1px solid #57482c;border-radius:18px;background:radial-gradient(circle at 90% 0%,rgba(211,170,70,.18),transparent 42%),linear-gradient(145deg,#20242d,#11151c)}\n.hwc-ref-page .ref-kicker{font-size:9px;letter-spacing:2px;color:#e7c36d;font-weight:900}\n.hwc-ref-page h2{color:#f4d17c;font-size:21px;margin:5px 0}\n.hwc-ref-page .ref-muted{color:#aeb8c6;font-size:11px;line-height:1.55}\n.hwc-ref-page .ref-back{border:1px solid #77602f;background:#171a20;color:#f3d27d;border-radius:11px;padding:10px 13px;font-weight:800;white-space:nowrap}\n.hwc-ref-page .ref-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:13px 0}\n.hwc-ref-page .ref-stat{position:relative;overflow:hidden;padding:15px;border:1px solid #3c414b;border-radius:15px;background:linear-gradient(145deg,#222832,#141820);min-width:0}\n.hwc-ref-page .ref-stat:after{content:\"\";position:absolute;width:66px;height:66px;border-radius:50%;right:-22px;top:-25px;background:rgba(226,188,95,.07)}\n.hwc-ref-page .ref-stat small{display:block;color:#aeb8c6;font-size:9px;letter-spacing:.8px;text-transform:uppercase}\n.hwc-ref-page .ref-stat b{display:block;color:#f2d17e;font-size:18px;margin-top:8px;overflow-wrap:anywhere}\n.hwc-ref-page .ref-card{padding:15px;margin:12px 0;border:1px solid #363d48;border-radius:17px;background:linear-gradient(145deg,#1b2029,#12161d);box-shadow:0 8px 22px rgba(0,0,0,.12)}\n.hwc-ref-page .ref-card h3{margin:0 0 12px;color:#f2d17e;font-size:14px}\n.hwc-ref-page .ref-link-row{display:flex;gap:8px;align-items:stretch}\n.hwc-ref-page .ref-link-row input,.hwc-ref-page input,.hwc-ref-page select,.hwc-ref-page textarea{box-sizing:border-box;min-width:0;width:100%;padding:12px;border:1px solid #414956;border-radius:10px;background:#0c1118;color:#fff;font-size:12px}\n.hwc-ref-page button.ref-btn{border:0;border-radius:10px;padding:11px 15px;background:linear-gradient(135deg,#f0d17e,#bd8c2c);color:#211a0b;font-weight:900;cursor:pointer;white-space:nowrap}\n.hwc-ref-page button.ref-btn.secondary{background:#303844;color:#f1e8d0;border:1px solid #4b5563}\n.hwc-ref-page button.ref-btn.danger{background:#7e3037;color:#fff}\n.hwc-ref-page .ref-table-wrap{overflow:auto;width:100%;border-radius:10px}\n.hwc-ref-page table{width:100%;border-collapse:collapse;min-width:560px;font-size:11px}\n.hwc-ref-page th,.hwc-ref-page td{padding:11px 10px;border-bottom:1px solid #303844;text-align:left;vertical-align:middle}\n.hwc-ref-page th{color:#e8c66e;font-size:10px;white-space:nowrap;background:#202630}\n.hwc-ref-page td{color:#e6e9ee}\n.hwc-ref-page .ref-pill{display:inline-block;padding:4px 8px;border-radius:20px;background:#26352c;color:#9fe0b0;font-size:9px}\n.hwc-ref-page .ref-pill.off{background:#44282b;color:#ffb4b4}\n.hwc-ref-page .ref-empty,.hwc-ref-page .ref-loading{padding:20px;text-align:center;border:1px dashed #454d59;border-radius:12px;color:#aeb8c6;font-size:11px}\n.hwc-ref-page .ref-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}\n.hwc-ref-page .ref-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}\n.hwc-ref-page .ref-menu-card{display:flex;align-items:center;gap:10px;padding:13px;border:1px solid #51452f;border-radius:13px;background:linear-gradient(145deg,#20232b,#13161c);color:#f6f3e9;text-align:left;min-height:65px}\n.hwc-ref-page .ref-menu-card strong{display:block;font-size:12px}\n.hwc-ref-page .ref-menu-card small{display:block;color:#aeb4c0;font-size:9px;margin-top:4px;line-height:1.4}\n.hwc-ref-page .ref-menu-icon{display:grid;place-items:center;width:34px;height:34px;flex:0 0 34px;border-radius:10px;background:#392f1d;color:#f2d17e;font-size:17px}\n.hwc-ref-page .ref-row{display:flex;gap:9px;align-items:center;flex-wrap:wrap}\n.hwc-ref-page .ref-row>*{flex:1;min-width:110px}\n.hwc-ref-page .ref-level-row{display:grid;grid-template-columns:1fr 100px 70px 90px;gap:8px;align-items:center;padding:10px 0;border-bottom:1px solid #30343c}\n.hwc-ref-page .ref-level-row:last-child{border-bottom:0}\n.hwc-ref-page .ref-switch{display:flex;align-items:center;gap:6px;font-size:10px;color:#cbd0d8}\n.hwc-ref-page .ref-switch input{width:auto;accent-color:#d8ad3e}\n.hwc-ref-page .ref-detail-top{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap}\n.hwc-ref-page .ref-message-form{display:grid;gap:8px}\n.hwc-ref-page .ref-alert{padding:10px;border-radius:10px;background:#2c271b;color:#e8d28e;font-size:10px;line-height:1.5;margin:10px 0}\n.hwc-ref-page .ref-section-label{display:flex;align-items:center;gap:8px;margin:19px 2px 9px;color:#e9cb80;font-size:11px;font-weight:900;letter-spacing:.8px;text-transform:uppercase}\n.hwc-ref-page .ref-section-label:after{content:\"\";height:1px;flex:1;background:#353b45}\n.hwc-ref-page .ref-level-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n.hwc-ref-page .ref-level-card{padding:12px;border:1px solid #44404a;border-radius:13px;background:linear-gradient(145deg,#28252a,#171a20)}\n.hwc-ref-page .ref-level-card small{display:block;color:#aeb8c6;font-size:9px;text-transform:uppercase;letter-spacing:.6px}\n.hwc-ref-page .ref-level-card b{display:block;color:#f2d17e;font-size:17px;margin-top:5px}\n .hwc-ref-page .ref-link-caption{margin:0 0 10px;color:#aeb8c6;font-size:10px}\n.hwc-ref-page .ref-network-six{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;margin-top:10px}.hwc-ref-page .ref-network-node{min-width:0;padding:10px 5px;border:1px solid #3c5875;border-radius:10px;background:#182638;text-align:center;color:#fff;overflow-wrap:anywhere}.hwc-ref-page .ref-network-node small{display:block;font-size:9px;color:#9fc9ef}.hwc-ref-page .ref-network-node b{display:block;font-size:10px;margin-top:5px}@media(max-width:520px){.hwc-ref-page .ref-network-six{grid-template-columns:repeat(3,minmax(0,1fr))}}\n@media(min-width:650px){.hwc-ref-page .ref-stats{grid-template-columns:repeat(4,minmax(0,1fr))}.hwc-ref-page .ref-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hwc-ref-page .ref-level-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}\n@media(max-width:420px){.hwc-ref-page .ref-head{padding:13px}.hwc-ref-page h2{font-size:18px}.hwc-ref-page .ref-head .ref-muted{max-width:220px}.hwc-ref-page .ref-back{padding:9px 10px;font-size:10px}.hwc-ref-page .ref-level-row{grid-template-columns:1fr 75px 60px 76px;gap:5px}.hwc-ref-page .ref-level-row input{padding:8px}.hwc-ref-page .ref-menu-card{padding:10px}.hwc-ref-page .ref-link-row{flex-direction:column}.hwc-ref-page .ref-link-row button{width:100%}}"
css.textContent += "\n/* Referral Center: compact single-row commission levels and site theme integration. */\n.hwc-ref-page .ref-member-level-list{display:flex;flex-direction:column;gap:9px;margin:0 auto;max-width:1000px}\n.hwc-ref-page .ref-member-level-row{display:grid;grid-template-columns:minmax(115px,1fr) minmax(180px,1.5fr) 92px;align-items:center;gap:14px;padding:13px 15px;border:1px solid var(--hwc-ref-border,#dfe4ea);border-radius:13px;background:var(--hwc-ref-surface,#fff);color:var(--hwc-ref-text,#202b3b)}\n.hwc-ref-page .ref-member-level-title{display:flex;align-items:center;justify-content:space-between;gap:10px}\n.hwc-ref-page .ref-member-level-title strong{font-size:13px;color:var(--hwc-ref-text,#202b3b)}\n.hwc-ref-page .ref-member-level-title b{font-size:18px;color:var(--hwc-ref-accent,#9a6c12);white-space:nowrap}\n.hwc-ref-page .ref-member-level-values{display:flex;gap:18px;flex-wrap:wrap;font-size:11px;color:var(--hwc-ref-muted,#64748b)}\n.hwc-ref-page .ref-member-level-values strong{color:var(--hwc-ref-text,#202b3b);font-weight:800}\n.hwc-ref-page .ref-member-level-row .ref-btn{min-height:38px!important;padding:8px 12px!important}\nbody.theme-light .hwc-ref-page{--hwc-ref-surface:#fff;--hwc-ref-text:#202b3b;--hwc-ref-muted:#64748b;--hwc-ref-border:#e1e5eb;--hwc-ref-accent:#9a6c12;color:#202b3b}\nbody.theme-light .hwc-ref-page .ref-head{background:linear-gradient(115deg,#fff,#fffaf0)!important;border-color:#e7d7ae!important}\nbody.theme-light .hwc-ref-page .ref-card{background:#fff!important;border-color:#e1e5eb!important}\nbody.theme-light .hwc-ref-page .ref-section-label{color:#8a671e!important}\nbody.theme-light .hwc-ref-page .ref-member-level-row{background:#fff;border-color:#e1e5eb}\nbody.theme-light .hwc-ref-page .ref-member-level-values{color:#64748b}\nbody.theme-light .hwc-ref-page .ref-member-level-values strong{color:#202b3b}\nbody.theme-dark .hwc-ref-page{--hwc-ref-surface:#171c24;--hwc-ref-text:#f1f5f9;--hwc-ref-muted:#aeb8c6;--hwc-ref-border:#353e4b;--hwc-ref-accent:#f2d17e;color:#f1f5f9}\nbody.theme-dark .hwc-ref-page .ref-head{background:linear-gradient(145deg,#222832,#141820)!important;border-color:#3b4552!important}\nbody.theme-dark .hwc-ref-page .ref-head h2{color:#f2d17e!important}\nbody.theme-dark .hwc-ref-page .ref-head .ref-muted{color:#aeb8c6!important}\nbody.theme-dark .hwc-ref-page .ref-card{background:linear-gradient(145deg,#1b2029,#12161d)!important;border-color:#363d48!important}\nbody.theme-dark .hwc-ref-page .ref-card h3{color:#f2d17e!important}\nbody.theme-dark .hwc-ref-page .ref-section-label{color:#e9cb80!important}\nbody.theme-dark .hwc-ref-page .ref-stat{background:linear-gradient(145deg,#222832,#141820)!important;border-color:#3c414b!important}\nbody.theme-dark .hwc-ref-page .ref-stat small{color:#aeb8c6!important}\nbody.theme-dark .hwc-ref-page .ref-stat b{color:#f2d17e!important}\nbody.theme-dark .hwc-ref-page .ref-member-level-row{background:#171c24;border-color:#353e4b}\nbody.theme-dark .hwc-ref-page .ref-member-level-title strong,body.theme-dark .hwc-ref-page .ref-member-level-values strong{color:#f1f5f9}\nbody.theme-dark .hwc-ref-page .ref-member-level-values{color:#aeb8c6}\nbody.theme-dark .hwc-ref-page button.ref-btn.secondary{background:#303844!important;color:#f1e8d0!important;border-color:#4b5563!important}\n@media(max-width:560px){.hwc-ref-page .ref-member-level-row{grid-template-columns:minmax(0,1fr) 76px;gap:8px;padding:12px}.hwc-ref-page .ref-member-level-title{justify-content:flex-start;gap:14px}.hwc-ref-page .ref-member-level-values{grid-column:1/-1;gap:12px;font-size:10px}.hwc-ref-page .ref-member-level-row .ref-btn{grid-column:2;grid-row:1;min-height:35px!important;padding:7px 9px!important}}";

css.textContent += "\n/* Approved referral color and responsive member profile layout. */"+
".hwc-ref-page .ref-stat b{color:#00e676!important;text-shadow:0 0 10px rgba(0,230,118,.12)}"+
".hwc-ref-page .ref-invite-card{border-color:#2563eb!important;background:linear-gradient(145deg,#eff6ff,#dbeafe)!important;color:#15315f!important}"+
".hwc-ref-page .ref-invite-card h3,.hwc-ref-page .ref-invite-card .ref-muted,.hwc-ref-page .ref-invite-card .ref-link-caption{color:#1e40af!important}"+
".hwc-ref-page .ref-invite-card input{background:#fff!important;color:#16325c!important;border-color:#93c5fd!important}"+
".hwc-ref-page .ref-invite-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}"+
".hwc-ref-page .ref-invite-actions button,.hwc-ref-page .ref-invite-card button.ref-btn,.hwc-ref-page .ref-invite-card button.ref-btn.secondary{background:linear-gradient(135deg,#3b82f6,#1d4ed8)!important;color:#fff!important;border:1px solid #1d4ed8!important}"+
".hwc-ref-page .ref-level-member-list{display:grid;gap:10px;width:100%;min-width:0}"+
".hwc-ref-page .ref-level-member-row{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(145px,1fr) 118px;align-items:center;gap:12px;padding:14px;border:1px solid var(--hwc-ref-border,#dbe2ea);border-radius:13px;background:var(--hwc-ref-surface,#fff);min-width:0}"+
".hwc-ref-page .ref-level-member-identity{display:grid;gap:5px;min-width:0}.hwc-ref-page .ref-level-member-identity strong{color:var(--hwc-ref-text,#1f2937);overflow-wrap:anywhere}.hwc-ref-page .ref-level-member-identity small{color:var(--hwc-ref-muted,#64748b);font-size:11px;overflow-wrap:anywhere}"+
".hwc-ref-page .ref-kyc-badge,.hwc-ref-page .ref-status-badge{display:inline-flex;align-items:center;justify-content:center;width:max-content;max-width:100%;padding:7px 10px;border-radius:20px;font-size:10px;font-weight:900;white-space:normal}"+
".hwc-ref-page .ref-kyc-badge.verified,.hwc-ref-page .ref-status-badge.active{background:#dcfce7;color:#166534;border:1px solid #86efac}.hwc-ref-page .ref-kyc-badge.not-verified,.hwc-ref-page .ref-status-badge.inactive{background:#fee2e2;color:#991b1b;border:1px solid #fca5a5}"+
".hwc-ref-page .ref-profile-hero{display:flex;align-items:center;gap:18px}.hwc-ref-page .ref-profile-avatar{width:88px;height:88px;flex:0 0 88px;display:grid;place-items:center;overflow:hidden;border-radius:50%;background:linear-gradient(145deg,#dbeafe,#93c5fd);color:#1d4ed8;font-size:34px;font-weight:900;border:3px solid #bfdbfe}.hwc-ref-page .ref-profile-avatar img{width:100%;height:100%;object-fit:cover}.hwc-ref-page .ref-profile-heading{min-width:0}.hwc-ref-page .ref-profile-heading h3{margin:0 0 6px}.hwc-ref-page .ref-profile-badges{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}"+
".hwc-ref-page .ref-profile-info{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 20px}.hwc-ref-page .ref-profile-info-row{display:flex;justify-content:space-between;gap:12px;padding:13px 2px;border-bottom:1px solid var(--hwc-ref-border,#e2e8f0);min-width:0}.hwc-ref-page .ref-profile-info-row span{color:var(--hwc-ref-muted,#64748b);font-size:12px}.hwc-ref-page .ref-profile-info-row strong{color:var(--hwc-ref-text,#1f2937);font-size:12px;text-align:right;overflow-wrap:anywhere}.hwc-ref-page .ref-profile-stats{margin-top:16px!important}"+
"body.theme-dark .hwc-ref-page .ref-invite-card{background:linear-gradient(145deg,#172f55,#102443)!important;border-color:#3b82f6!important;color:#eff6ff!important}"+
"body.theme-dark .hwc-ref-page .ref-invite-card h3,body.theme-dark .hwc-ref-page .ref-invite-card .ref-muted,body.theme-dark .hwc-ref-page .ref-invite-card .ref-link-caption{color:#bfdbfe!important}"+
"body.theme-dark .hwc-ref-page .ref-level-member-row{background:#171c24;border-color:#353e4b}"+
"body.theme-dark .hwc-ref-page .ref-level-member-identity strong,body.theme-dark .hwc-ref-page .ref-profile-info-row strong{color:#f1f5f9}"+
"body.theme-dark .hwc-ref-page .ref-profile-info-row{border-color:#353e4b}"+
"body.theme-dark .admin-view.hwc-ref-page{background:#0b111b!important;color:#f1f5f9!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-head{background:linear-gradient(145deg,#1b2635,#101722)!important;border-color:#334155!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-head h2{color:#f1f5f9!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-card{background:#151d29!important;border-color:#334155!important;color:#f1f5f9!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-card h3,body.theme-dark .admin-view.hwc-ref-page .ref-profile-info-row span{color:#dbeafe!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-muted{color:#aeb8c6!important}"+
"@media(max-width:640px){.hwc-ref-page .ref-level-member-row{grid-template-columns:minmax(0,1fr) auto;gap:9px;padding:12px}.hwc-ref-page .ref-level-member-identity{grid-column:1/-1}.hwc-ref-page .ref-level-member-row .ref-kyc-badge{grid-column:1;justify-self:start}.hwc-ref-page .ref-level-member-row button{grid-column:2;grid-row:2;min-height:38px!important;padding:8px 10px!important}.hwc-ref-page .ref-profile-info{grid-template-columns:1fr}.hwc-ref-page .ref-profile-hero{align-items:flex-start;gap:12px}.hwc-ref-page .ref-profile-avatar{width:70px;height:70px;flex-basis:70px}.hwc-ref-page .ref-invite-actions{grid-template-columns:1fr}.hwc-ref-page .ref-center-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important}}";

document.head.appendChild(css);
css.textContent += ".admin-view.hwc-ref-page{position:fixed!important;inset:0!important;z-index:100000!important;width:100vw!important;max-width:none!important;height:100dvh!important;max-height:100dvh!important;overflow:auto!important;box-sizing:border-box!important;padding:22px clamp(14px,3vw,42px) 48px!important;margin:0!important;background:#f4f6f9!important;color:#202124!important}\n.hwc-ref-page .ref-head{max-width:1600px;margin:0 auto 22px!important;padding:24px 28px!important;border-radius:22px!important;background:linear-gradient(115deg,#fff,#fffaf0)!important;border:1px solid #e7d7ae!important;box-shadow:0 10px 30px rgba(31,41,55,.08)!important}\n.hwc-ref-page .ref-kicker{font-size:12px!important;letter-spacing:2px!important;color:#a4771b!important}.hwc-ref-page h2{font-size:clamp(25px,3vw,36px)!important;font-weight:900!important;color:#1f2937!important;margin:8px 0!important}\n.hwc-ref-page .ref-head .ref-muted{font-size:15px!important;color:#64748b!important}.hwc-ref-page .ref-back{font-size:14px!important;padding:13px 19px!important;border-radius:13px!important;background:#fff!important;color:#805b13!important;border:1px solid #d8bd7b!important}\n.hwc-ref-page>.ref-card,.hwc-ref-page>.ref-grid,.hwc-ref-page>.ref-stats,.hwc-ref-page>.ref-table-wrap,.hwc-ref-page>#hwcRefStatsContent{max-width:1600px;margin-left:auto!important;margin-right:auto!important}\n.hwc-ref-page .ref-card{padding:24px!important;margin:18px auto!important;border:1px solid #e1e5eb!important;border-radius:20px!important;background:#fff!important;box-shadow:0 8px 24px rgba(15,23,42,.055)!important}.hwc-ref-page .ref-card h3{font-size:19px!important;font-weight:850!important;color:#202b3b!important;margin:0 0 16px!important}\n.hwc-ref-page .ref-muted,.hwc-ref-page .ref-link-caption{font-size:14px!important;line-height:1.65!important;color:#64748b!important}.hwc-ref-page .ref-stats{grid-template-columns:repeat(auto-fit,minmax(210px,1fr))!important;gap:16px!important;margin:18px auto!important;max-width:1600px}\n.hwc-ref-page .ref-stat{padding:22px!important;border-radius:18px!important;border:1px solid #eadfca!important;background:linear-gradient(145deg,#fff,#fffaf0)!important;min-height:112px!important}.hwc-ref-page .ref-stat small{font-size:12px!important;color:#64748b!important}.hwc-ref-page .ref-stat b{font-size:clamp(21px,2vw,29px)!important;color:#9a6c12!important;margin-top:12px!important}\n.hwc-ref-page .ref-grid{grid-template-columns:repeat(auto-fit,minmax(270px,1fr))!important;gap:18px!important;max-width:1600px}.hwc-ref-page .ref-menu-card{min-height:120px!important;padding:22px!important;border-radius:18px!important;border:1px solid #e6d8b8!important;background:linear-gradient(135deg,#fff,#fffaf0)!important;box-shadow:0 7px 20px rgba(15,23,42,.05)!important;cursor:pointer!important}\n.hwc-ref-page .ref-menu-card strong{font-size:17px!important;color:#1f2937!important}.hwc-ref-page .ref-menu-card small{font-size:13px!important;color:#64748b!important;line-height:1.5!important}.hwc-ref-page .ref-menu-icon{width:52px!important;height:52px!important;flex-basis:52px!important;border-radius:15px!important;font-size:25px!important;background:#f8edcf!important;color:#946b18!important}\n.hwc-ref-page input,.hwc-ref-page select,.hwc-ref-page textarea{min-height:54px!important;padding:14px 16px!important;border-radius:13px!important;font-size:16px!important;background:#fff!important;color:#202124!important;border:1px solid #cbd5e1!important}.hwc-ref-page label.ref-muted{display:block!important;font-size:14px!important;font-weight:800!important;color:#475569!important;margin:10px 0 8px!important}\n.hwc-ref-page button.ref-btn{min-height:50px!important;padding:13px 22px!important;border-radius:13px!important;font-size:14px!important;font-weight:900!important;background:linear-gradient(135deg,#f5d989,#c99a36)!important;color:#30230b!important}.hwc-ref-page button.ref-btn.secondary{background:#f1f5f9!important;color:#334155!important;border:1px solid #cbd5e1!important}.hwc-ref-page button.ref-btn.danger{background:linear-gradient(135deg,#dc7777,#a72e37)!important;color:#fff!important}\n.hwc-ref-page .ref-search-select-row{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:7px!important;margin:0 0 20px!important}.hwc-ref-page .ref-search-input-row{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;gap:12px!important;align-items:end!important}.hwc-ref-page .ref-search-input-row .ref-search-field{min-width:0!important}\n.hwc-ref-page .ref-table-wrap{border:1px solid #e2e8f0!important;border-radius:15px!important;background:#fff!important}.hwc-ref-page table{min-width:760px!important;font-size:14px!important}.hwc-ref-page th,.hwc-ref-page td{padding:15px 14px!important}.hwc-ref-page th{font-size:13px!important;background:#fbf5e8!important;color:#604710!important}.hwc-ref-page td{font-size:13px!important;color:#273244!important}.hwc-ref-page .ref-pill{font-size:12px!important;padding:6px 11px!important}\n.hwc-ref-page .ref-empty,.hwc-ref-page .ref-loading{padding:32px!important;font-size:15px!important;border-radius:15px!important}.hwc-ref-page .ref-section-label{font-size:14px!important;margin:24px auto 12px!important;max-width:1600px!important}.hwc-ref-page .ref-level-card{padding:20px!important;border-radius:17px!important;background:linear-gradient(145deg,#fff,#fffaf0)!important}.hwc-ref-page .ref-level-card h3{font-size:18px!important}.hwc-ref-page .ref-level-card input{margin:8px 0 12px!important}\n.hwc-ref-page .ref-actions{gap:12px!important;margin:16px 0!important}.hwc-ref-page .ref-info-row{padding:15px 4px!important}.hwc-ref-page .ref-info-row span,.hwc-ref-page .ref-info-row strong{font-size:14px!important}.hwc-ref-page .ref-leader-tabs{gap:12px!important;margin:18px auto!important;max-width:1600px!important}.hwc-ref-page .ref-leader-tabs button{min-height:56px!important;font-size:15px!important}\n@media(max-width:640px){.hwc-ref-page{padding:12px 10px 32px!important}.hwc-ref-page .ref-head{padding:17px!important;gap:10px!important}.hwc-ref-page .ref-head .ref-muted{font-size:13px!important}.hwc-ref-page .ref-card{padding:17px!important;margin:13px auto!important}.hwc-ref-page .ref-search-input-row{grid-template-columns:1fr!important}.hwc-ref-page .ref-search-input-row button{width:100%!important}.hwc-ref-page .ref-menu-card{min-height:105px!important;padding:15px!important}.hwc-ref-page .ref-menu-card strong{font-size:15px!important}.hwc-ref-page .ref-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important}.hwc-ref-page .ref-stat{padding:15px!important;min-height:95px!important}.hwc-ref-page .ref-stat b{font-size:19px!important}.hwc-ref-page .ref-level-row{grid-template-columns:1fr 90px!important}.hwc-ref-page .ref-level-row>*{min-width:0!important}.hwc-ref-page .ref-leader-tabs button{min-width:0!important;flex:1!important}.hwc-ref-page .ref-back{font-size:12px!important;padding:10px 12px!important}}";;
css.textContent += "\n/* Final referral palette overrides after admin layout styles. */"+
".hwc-ref-page .ref-stat b{color:#00e676!important;text-shadow:0 0 10px rgba(0,230,118,.14)}"+
".hwc-ref-page .ref-invite-card{border-color:#2563eb!important;background:linear-gradient(145deg,#eff6ff,#dbeafe)!important;color:#15315f!important}"+
".hwc-ref-page .ref-invite-card h3,.hwc-ref-page .ref-invite-card .ref-muted,.hwc-ref-page .ref-invite-card .ref-link-caption{color:#1e40af!important}"+
".hwc-ref-page .ref-invite-card input{background:#fff!important;color:#16325c!important;border-color:#93c5fd!important}"+
".hwc-ref-page .ref-invite-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}"+
".hwc-ref-page .ref-invite-actions button,.hwc-ref-page .ref-invite-card button.ref-btn,.hwc-ref-page .ref-invite-card button.ref-btn.secondary{background:linear-gradient(135deg,#3b82f6,#1d4ed8)!important;color:#fff!important;border:1px solid #1d4ed8!important}"+
"body.theme-dark .hwc-ref-page .ref-invite-card{background:linear-gradient(145deg,#172f55,#102443)!important;border-color:#3b82f6!important;color:#eff6ff!important}"+
"body.theme-dark .hwc-ref-page .ref-invite-card h3,body.theme-dark .hwc-ref-page .ref-invite-card .ref-muted,body.theme-dark .hwc-ref-page .ref-invite-card .ref-link-caption{color:#bfdbfe!important}"+
"body.theme-dark .admin-view.hwc-ref-page{background:#0b111b!important;color:#f1f5f9!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-head{background:linear-gradient(145deg,#1b2635,#101722)!important;border-color:#334155!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-head h2{color:#f1f5f9!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-card{background:#151d29!important;border-color:#334155!important;color:#f1f5f9!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-card h3,body.theme-dark .admin-view.hwc-ref-page .ref-profile-info-row span{color:#dbeafe!important}"+
"body.theme-dark .admin-view.hwc-ref-page .ref-muted{color:#aeb8c6!important}"+
"@media(max-width:640px){.hwc-ref-page .ref-invite-actions{grid-template-columns:1fr}.hwc-ref-page .ref-center-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important}}";

try{var qp=new URLSearchParams(window.parent.location.search||window.location.search);var inviteCode=qp.get('ref')||qp.get('referral_code')||qp.get('referral');if(inviteCode&&$('referral'))$('referral').value=inviteCode.trim();}catch(_e){}

css.textContent += "\n/* Approved member referral experience: two-by-two summary, horizontal share actions and tappable member rows. */"+
".hwc-ref-page .ref-invite-actions{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important}"+
".hwc-ref-page .ref-invite-actions button{width:100%;min-width:0}"+
".hwc-ref-page .ref-level-summary{grid-template-columns:repeat(2,minmax(0,1fr))!important}"+
".hwc-ref-page .ref-level-member-list{display:grid;gap:9px;width:100%;min-width:0}"+
".hwc-ref-page button.ref-level-member-row{width:100%;display:grid;grid-template-columns:48px minmax(0,1fr) auto 18px;align-items:center;gap:12px;padding:11px 13px;border:1px solid var(--hwc-ref-border,#dfe4ea);border-radius:13px;background:var(--hwc-ref-surface,#fff);color:var(--hwc-ref-text,#202b3b);text-align:left;cursor:pointer;min-width:0}"+
".hwc-ref-page .ref-level-member-avatar{width:44px;height:44px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:#315b43;color:#fff;font-weight:900;font-size:18px}"+
".hwc-ref-page .ref-level-member-avatar img{width:100%;height:100%;object-fit:cover}"+
".hwc-ref-page .ref-level-member-identity{display:grid;gap:4px;min-width:0}.hwc-ref-page .ref-level-member-identity strong{font-size:12px;color:var(--hwc-ref-text,#202b3b);overflow-wrap:anywhere}.hwc-ref-page .ref-level-member-identity small{font-size:10px;color:var(--hwc-ref-muted,#64748b)}"+
".hwc-ref-page .ref-level-member-stake{font-size:11px;font-weight:800;color:var(--hwc-ref-text,#202b3b);white-space:nowrap}.hwc-ref-page .ref-level-member-chevron{font-size:22px;color:#9bd5ac}"+
"body.theme-dark .hwc-ref-page button.ref-level-member-row{background:#171c24;border-color:#353e4b;color:#f1f5f9}"+
"body.theme-dark .hwc-ref-page .ref-level-member-identity strong,body.theme-dark .hwc-ref-page .ref-level-member-stake{color:#f1f5f9}"+
"@media(max-width:420px){.hwc-ref-page .ref-invite-actions{grid-template-columns:repeat(2,minmax(0,1fr))!important}.hwc-ref-page button.ref-level-member-row{grid-template-columns:42px minmax(0,1fr) 16px;gap:9px;padding:10px}.hwc-ref-page .ref-level-member-avatar{width:40px;height:40px}.hwc-ref-page .ref-level-member-stake{display:none}}";
css.textContent += "/* Compact referral controls and green share-link card. */\n.hwc-ref-page .ref-invite-card{background:linear-gradient(145deg,#16864a,#0b6337)!important;border:1px solid #27ae60!important;color:#fff!important;box-shadow:0 8px 22px rgba(0,80,40,.16)!important}\n.hwc-ref-page .ref-invite-card .ref-link-row{display:block;width:100%;min-width:0}\n.hwc-ref-page .ref-invite-card textarea{display:block;width:100%;min-width:0;max-width:100%;min-height:58px;box-sizing:border-box;resize:none;overflow-wrap:anywhere;word-break:break-all;white-space:pre-wrap;line-height:1.45;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,.96)!important;border:1px solid rgba(255,255,255,.78)!important;color:#123b25!important;font:11px/1.45 ui-monospace,monospace}\n.hwc-ref-page .ref-invite-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:8px;margin-top:10px}\n.hwc-ref-page .ref-invite-actions button,.hwc-ref-page .ref-invite-card button.ref-btn,.hwc-ref-page .ref-invite-card button.ref-btn.secondary{display:flex!important;align-items:center!important;justify-content:center!important;width:100%!important;min-width:0!important;min-height:40px!important;height:40px!important;box-sizing:border-box!important;margin:0!important;padding:8px 10px!important;font-size:11px!important;line-height:1!important;font-weight:700!important;background:#13a85c!important;color:#fff!important;border:1px solid #b5f3ce!important;border-radius:10px!important}\n.hwc-ref-page .ref-member-level-row>button[data-ref-member-level]{white-space:nowrap!important;word-break:normal!important;overflow-wrap:normal!important;font-size:9px!important;letter-spacing:0!important;padding:6px 7px!important;min-width:0!important;line-height:1.1!important}\nbody.theme-light .hwc-ref-page .ref-invite-card{color:#111!important}\nbody.theme-dark .hwc-ref-page .ref-invite-card{color:#fff!important}\n@media(max-width:560px){.hwc-ref-page .ref-member-level-row{grid-template-columns:minmax(0,1fr) 78px!important}.hwc-ref-page .ref-member-level-row>button[data-ref-member-level]{width:78px!important;max-width:78px!important;font-size:8px!important;padding:6px 3px!important}.hwc-ref-page .ref-invite-card .ref-link-row{display:block;width:100%;min-width:0}.hwc-ref-page .ref-invite-actions{grid-template-columns:repeat(2,minmax(0,1fr))}.hwc-ref-page .ref-invite-actions button{width:100%!important}}\n";
var memberRoot=null,adminRoot=null,currentLeader=null,currentLeaderTab='profile',currentReferralDetailLevel=null,referralSettingsCache=null,memberDashboardCache=null,currentReferralMembers=[];
function memberPage(){
 if(memberRoot)return memberRoot;
 memberRoot=document.createElement('section');memberRoot.id='hwcReferralMemberPage';memberRoot.className='dash-subpage hwc-ref-page';
 var dash=$('dashboard'),main=$('dashboardMain');
 if(main&&main.parentNode)main.parentNode.insertBefore(memberRoot,main.nextSibling);else if(dash)dash.appendChild(memberRoot);
 return memberRoot;
}
function showMemberPage(){
 var root=memberPage(),dash=$('dashboard');
 if(dash)dash.querySelectorAll('.dash-subpage').forEach(function(x){x.classList.remove('active');});
 root.classList.add('active');
 try{window.parent.hwcPushBackEntry({hwcReferralPage:'center'});}catch(_e){}
 var card=$('memberCard');if(card)card.hidden=true;
 dash&&dash.querySelectorAll('.dash-nav-btn').forEach(function(b){b.classList.toggle('active',b.dataset.tab==='dashboard');});
 loadMemberDashboard();
}
function backMember(){
 var root=memberPage();root.classList.remove('active');
 try{var current=window.parent.history.state||{};if(current.hwcReferralPage){var next={};Object.keys(current).forEach(function(key){if(key!=='hwcReferralPage'&&key!=='level'&&key!=='memberId')next[key]=current[key];});window.parent.history.replaceState(next,'',window.parent.location.href);}}catch(_e){}
 var main=$('dashboardMain');if(main)main.classList.add('active');
 var card=$('memberCard');if(card)card.hidden=false;
}
async function loadMemberDashboard(){
 var root=memberPage();
 root.innerHTML='<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · MEMBER PROGRAM</div><h2>REFERRAL CENTER</h2><p class="ref-muted">Invite friends and track your referral commissions.</p></div></div><div class="ref-loading">Loading your referral information…</div>';
 try{
  var d=await rpc('hwc_referral_member_dashboard',{});
  var code=d.referral_code||'';
  var link=window.parent.location.origin+window.parent.location.pathname+'?ref='+encodeURIComponent(code);
  var levels=d.levels||[];
  memberDashboardCache=d;
  root.innerHTML=
   '<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · MEMBER PROGRAM</div><h2>REFERRAL CENTER</h2><p class="ref-muted">Invite friends, grow your network and follow your HDC commissions.</p></div></div>'+
   '<div class="ref-stats ref-center-stats">'+
    '<div class="ref-stat"><small>Total Invited</small><b>'+num(d.total_referrals,0)+'</b></div>'+
    '<div class="ref-stat"><small>Active Members</small><b>'+num(d.active_referrals,0)+'</b></div>'+
    '<div class="ref-stat"><small>Total Commission</small><b>'+hdc(d.commission_paid)+'</b></div>'+
    '<div class="ref-stat"><small>Referral Levels</small><b>'+num(levels.length,0)+'</b></div>'+
   '</div>'+
   
   '<div class="ref-card ref-invite-card"><div class="ref-link-row"><textarea id="hwcMemberReferralLink" readonly rows="2" wrap="soft" aria-label="Your referral link">'+esc(link)+'</textarea></div><div class="ref-invite-actions"><button class="ref-btn" type="button" data-ref-copy>Copy Link</button><button class="ref-btn secondary" type="button" data-ref-share>Share Link</button></div></div>'+
   '<div class="ref-section-label">COMMISSION LEVELS</div>'+
   '<div class="ref-member-level-list">'+
    (levels.slice().sort(function(a,b){return Number(a.level)-Number(b.level);}).map(function(x){return '<div class="ref-member-level-row"><div class="ref-member-level-title"><strong>Level '+num(x.level,0)+'</strong><b>'+num(x.percent,2)+'%</b></div><button class="ref-btn secondary" type="button" data-ref-member-level="'+num(x.level,0)+'">VIEW MEMBERS</button></div>';}).join('')||'<div class="ref-empty">No commission levels configured.</div>')+
   '</div>';
 }catch(e){
  root.innerHTML='<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN</div><h2>REFERRAL CENTER</h2><p class="ref-muted">Your personal invitation dashboard.</p></div></div><div class="ref-empty">Unable to load referral information: '+esc(e.message||e)+'</div>';
 }
}
async function renderMemberLevelDetails(level){
 currentReferralDetailLevel=Number(level);
 var root=memberPage();
 root.innerHTML='<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · REFERRAL CENTER</div><h2>LEVEL '+Number(level)+' DETAILS</h2><p class="ref-muted">Members and commission summary for this level.</p></div></div><div class="ref-loading">Loading level members…</div>';
 var data=await rpc('hwc_referral_member_level_details',{p_level:Number(level)});
 currentReferralMembers=data.members||[];
 var rows=currentReferralMembers.map(function(m){
  var initial=(String(m.full_name||m.first_name||'M').trim().charAt(0)||'M').toUpperCase();
  var avatar=m.avatar_url?'<img src="'+esc(m.avatar_url)+'" alt="Profile photo" referrerpolicy="no-referrer">':'<span>'+esc(initial)+'</span>';
  return '<button class="ref-level-member-row" type="button" data-ref-member-profile="'+esc(m.user_id)+'"><span class="ref-level-member-avatar">'+avatar+'</span><span class="ref-level-member-identity"><strong>'+esc(m.first_name||'')+' '+esc(m.last_name||'')+'</strong><small>Referral ID: '+esc(m.referral_code||'—')+'</small></span><span class="ref-level-member-stake">'+hdc(m.total_staked_hdc)+'</span><span class="ref-level-member-chevron">›</span></button>';
 }).join('');
 root.innerHTML=
  '<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · REFERRAL CENTER</div><h2>LEVEL '+Number(level)+' DETAILS</h2><p class="ref-muted">Members and commission summary for this level.</p></div></div>'+
  '<div class="ref-stats ref-level-summary">'+
   '<div class="ref-stat"><small>Total Invited</small><b>'+num(data.total_accounts,0)+'</b></div>'+
   '<div class="ref-stat"><small>Active</small><b>'+num(data.active_accounts,0)+'</b></div>'+
   '<div class="ref-stat"><small>Received Commission</small><b>'+hdc(data.received_commission)+'</b></div>'+
   '<div class="ref-stat"><small>Pending Commission</small><b>'+hdc(data.pending_commission)+'</b></div>'+
  '</div>'+
  '<div class="ref-section-label">LEVEL '+Number(level)+' MEMBERS</div>'+
  '<div class="ref-level-member-list">'+(rows||'<div class="ref-empty">No members in this level.</div>')+'</div>';
}
async function renderMemberProfile(id){
 var root=memberPage();
 root.innerHTML='<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · MEMBER PROFILE</div><h2>MEMBER PROFILE</h2></div></div><div class="ref-loading">Loading member profile…</div>';
 var d=(currentReferralMembers||[]).find(function(m){return String(m.user_id)===String(id);});
 if(!d)throw new Error('This member is not part of your selected referral level.');
 var verified=['approved','verified'].indexOf(String(d.kyc_status||'').toLowerCase())>=0;
 var active=String(d.account_status||'').toLowerCase()==='active';
 var first=String(d.first_name||'');
 var last=String(d.last_name||'');
 var initial=(String(d.full_name||first||'M').trim().charAt(0)||'M').toUpperCase();
 var avatar=d.avatar_url?'<img src="'+esc(d.avatar_url)+'" alt="Member profile photo" referrerpolicy="no-referrer">':'<span>'+esc(initial)+'</span>';
 var date=function(v){return v?new Date(v).toLocaleDateString():'—';};
 var fields=[
  ['First Name',first],['Last Name',last],['Referral ID',d.referral_code],
  ['KYC Status',verified?'Approved':'Not Verified'],['Account Status',d.account_status],
  ['Total Staked HDC',hdc(d.total_staked_hdc)],['Active Positions',num(d.active_positions,0)],
  ['Total Positions',num(d.total_positions,0)],['Joined Date',date(d.joined_date)],
  ['Invited Members',num(d.invited_members,0)],['Active Invited Members',num(d.active_invited_members,0)]
 ];
 root.innerHTML=
  '<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · MEMBER PROFILE</div><h2>MEMBER PROFILE</h2></div></div>'+
  '<div class="ref-card ref-profile-hero"><div class="ref-profile-avatar">'+avatar+'</div><div class="ref-profile-heading"><h3>'+esc((first+' '+last).trim()||'Member')+'</h3><div class="ref-profile-badges"><span class="ref-status-badge '+(active?'active':'inactive')+'">'+(active?'ACTIVE':'INACTIVE')+'</span><span class="ref-kyc-badge '+(verified?'verified':'not-verified')+'">'+(verified?'✓ KYC APPROVED':'✕ KYC NOT VERIFIED')+'</span></div></div></div>'+
  '<div class="ref-card"><h3>MEMBER INFORMATION</h3><div class="ref-profile-info">'+fields.map(function(x){return '<div class="ref-profile-info-row"><span>'+esc(x[0])+'</span><strong>'+esc(x[1]==null||x[1]===''?'—':String(x[1]))+'</strong></div>';}).join('')+'</div></div>';
}

function adminPage(){
 if(adminRoot)return adminRoot;
 adminRoot=document.createElement('section');adminRoot.id='hwcReferralAdminView';adminRoot.className='admin-view hwc-ref-page';adminRoot.hidden=true;
 var panel=$('adminPanel');if(panel)panel.appendChild(adminRoot);
 return adminRoot;
}
function adminHeader(title,sub){
 return '<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · CONTROL CENTER</div><h2>REFERRAL MANAGEMENT</h2><p class="ref-muted">'+esc(sub||'Manage the multi-level referral program.')+'</p></div><button class="ref-back" type="button" data-ref-admin-home>‹ Control Panel</button></div><div class="ref-card"><div class="ref-detail-top"><h3>'+esc(title)+'</h3><button class="ref-btn secondary" type="button" data-ref-admin-menu>All Referral Tools</button></div>';
}
function adminMenuHtml(){
 var items=[['leaders','👑','Referral Leaders','Search and view complete leader profiles and referral performance'],['blocked','🚫','Blocked Leaders','View blocked leaders and restore their referral status'],['commission','💎','Level & Commission Control','Edit level percentages, ON/OFF status and add new levels'],['stats','📊','All Statistics','Review total referral activity and commission statistics'],['settings','⚙️','Referral Settings','Manage the global referral program settings']];
 return '<div class="ref-grid">'+items.map(function(x){return '<button class="ref-menu-card" type="button" data-ref-admin-page="'+x[0]+'"><span class="ref-menu-icon">'+x[1]+'</span><span><strong>'+x[2]+'</strong><small>'+x[3]+'</small></span></button>';}).join('')+'</div>';
}
function showAdminHome(){
 var root=adminPage(),home=$('adminHome');
 if(home){home.hidden=true;home.style.display='none';}
 document.querySelectorAll('#adminPanel .admin-view').forEach(function(v){if(v!==root){v.hidden=true;v.style.display='none';}});
 root.hidden=false;root.style.display='block';
 root.innerHTML=adminHeader('Referral Management','All referral controls in one secure admin area.')+adminMenuHtml()+'</div>';
}
async function showAdminSection(page){
 var root=adminPage();
 if(page==='menu'){showAdminHome();return;}
 root.hidden=false;root.style.display='block';
 document.querySelectorAll('#adminPanel .admin-view').forEach(function(v){if(v!==root){v.hidden=true;v.style.display='none';}});
 var names={leaders:'Referral Leaders',blocked:'Blocked Leaders',commission:'Level & Commission Control',stats:'All Statistics',settings:'Referral Settings'};
 root.innerHTML=adminHeader(names[page]||'Referral Management','Admin-only referral controls and reports.')+'<div class="ref-loading">Loading…</div></div>';
 try{
  if(page==='leaders')await renderLeaders(root);
  else if(page==='blocked')await renderBlocked(root);
  else if(page==='commission')await renderCommissionSettings(root,'commission');
  else if(page==='stats')await renderStats(root);
  else if(page==='settings')await renderCommissionSettings(root,'settings');
 }catch(e){root.innerHTML=adminHeader(names[page]||'Referral Management')+'<div class="ref-empty">Unable to load this section: '+esc(e.message||e)+'</div></div>';}
}
async function renderLeaders(root,searchType,search){
 var config=await rpc('hwc_admin_referral_get_settings',{});
 window.hwcReferralAdminLevels=(config.levels||[]).map(function(x){return Number(x.level);}).sort(function(a,b){return a-b;});
 var type=searchType||'name',term=(search||'').trim();
 var data=await rpc('hwc_admin_referral_leaders',{p_search_type:type,p_search:term||null});
 var options=[['name','👤 Name'],['verification','🪪 ID Number / Tazkira'],['card','💳 Card Number'],['email','✉️ Email Address'],['phone','📞 Phone Number'],['referral','🔗 Referral Code']];
 root.innerHTML=adminHeader('👑 Referral Leaders','Search by one selected identifier. First choose the type, then enter its value in the separate search row.')+
 '<div class="ref-card"><h3>🔎 Find a Referral Leader</h3><div class="ref-search-select-row"><label class="ref-muted" for="hwcRefLeaderSearchType">① Select Search Type</label><select id="hwcRefLeaderSearchType">'+options.map(function(x){return '<option value="'+x[0]+'">'+x[1]+'</option>';}).join('')+'</select></div><div class="ref-search-input-row"><div class="ref-search-field"><label class="ref-muted" for="hwcRefLeaderSearch">② Enter Search Information</label><input id="hwcRefLeaderSearch" autocomplete="off" placeholder="Enter the selected name, ID or number" value="'+esc(term)+'"></div><button class="ref-btn" type="button" data-ref-search-leaders>🔍 SEARCH</button></div></div>'+
 '<div class="ref-card"><h3>📋 Referral Leader Results <span class="ref-muted">('+num((data||[]).length,0)+')</span></h3><div class="ref-table-wrap"><table><thead><tr><th>Leader</th><th>ID / Tazkira</th><th>Card Number</th><th>Referral Code</th><th>Total Referrals</th><th>Active Referrals</th><th>Paid HDC</th><th>Pending HDC</th><th>Status</th><th>Details</th></tr></thead><tbody>'+
 ((data||[]).map(function(x){return '<tr><td><strong>'+esc(x.full_name||'Leader')+'</strong><div class="ref-muted">'+esc(x.email||'')+'</div><div class="ref-muted">'+esc(x.mobile_number||'')+'</div></td><td>'+esc(x.national_id_number||'—')+'</td><td>'+esc(x.card_number||'—')+'</td><td>'+esc(x.referral_code||'—')+'</td><td>'+num(x.total_referrals,0)+'</td><td>'+num(x.active_referrals,0)+'</td><td>'+hdc(x.total_commission)+'</td><td>'+hdc(x.pending_commission)+'</td><td><span class="ref-pill '+(x.earnings_blocked?'off':'')+'">'+(x.earnings_blocked?'⛔ Blocked':'🟢 Active')+'</span></td><td><button class="ref-btn secondary" type="button" data-ref-leader="'+esc(x.user_id)+'">👁 View Details</button></td></tr>';}).join('')||'<tr><td colspan="10" class="ref-empty">No referral leaders found. Try another search value.</td></tr>')+
 '</tbody></table></div></div></div>';
 if($('hwcRefLeaderSearchType'))$('hwcRefLeaderSearchType').value=type;
}
async function renderBlocked(root){
 var data=await rpc('hwc_admin_referral_blocked_leaders',{});
 root.innerHTML=adminHeader('Blocked Leaders','Blocked referral leaders, their invite totals, unpaid commission and full payment history.')+
 '<div class="ref-table-wrap"><table><thead><tr><th>Leader</th><th>Email</th><th>Referral Code</th><th>Total Invited</th><th>Paid HDC</th><th>Pending HDC</th><th>Commission History</th><th>Action</th></tr></thead><tbody>'+
 ((data||[]).filter(function(x){return x.earnings_blocked;}).map(function(x){return '<tr><td>'+esc(x.full_name||'Leader')+'</td><td>'+esc(x.email||'')+'</td><td>'+esc(x.referral_code||'')+'</td><td>'+num(x.total_referrals,0)+'</td><td>'+hdc(x.total_commission)+'</td><td>'+hdc(x.pending_commission)+'</td><td><button class="ref-btn secondary" type="button" data-ref-leader-history="'+esc(x.user_id)+'">View History</button></td><td><button class="ref-btn" type="button" data-ref-unblock="'+esc(x.user_id)+'">Unblock</button></td></tr>';}).join('')||'<tr><td colspan="8" class="ref-empty">No blocked leaders.</td></tr>')+
 '</tbody></table></div></div>';
}
async function renderLeaderHistory(root,id){
 var data=await rpc('hwc_admin_referral_leader_history',{p_user_id:id,p_limit:500});
 root.innerHTML=adminHeader('Leader Commission History','Complete commission payment history for this referral leader.')+
 '<div class="ref-table-wrap"><table><thead><tr><th>Date</th><th>Invited Member</th><th>Level</th><th>Position ID</th><th>HDC Paid</th><th>Transaction ID</th></tr></thead><tbody>'+
 ((data||[]).map(function(x){return '<tr><td>'+esc(x.date||'')+'</td><td>'+esc(x.staker_name||x.staker_id)+'</td><td>'+num(x.level,0)+'</td><td>'+esc(String(x.position_id||'').slice(0,12))+'</td><td>'+hdc(x.amount)+'</td><td>'+esc(String(x.transaction_id||'').slice(0,12))+'</td></tr>';}).join('')||'<tr><td colspan="6" class="ref-empty">No commission payments recorded for this leader.</td></tr>')+
 '</tbody></table></div></div>';
}
function leaderInfoRow(label,value){
 return '<div class="ref-info-row"><span>'+esc(label)+'</span><strong>'+esc(value==null||value===''?'—':String(value))+'</strong></div>';
}
async function renderLeaderDetail(root,id,tab){
 currentLeader=id;currentLeaderTab=tab||'profile';
 var d=await rpc('hwc_admin_referral_leader_detail',{p_user_id:id});
 var profileRows=[
  ['Full Name',d.full_name],['Email Address',d.email],['Phone Number',d.mobile_number],
  ['Country',d.country],['Province',d.province],['Card Number',d.card_number],
  ['Referral Code',d.referral_code],['KYC Status',d.kyc_status],['Verification Number',d.national_id_number],
  ['Account Status',d.account_status],['Registration Date',d.created_at?new Date(d.created_at).toLocaleString():'—'],
  ['Card Created Date',d.card_created_at?new Date(d.card_created_at).toLocaleDateString():'—'],
  ['HDC Wallet Balance',hdc(d.balance_hwc)],['USD Wallet Balance','$'+num(d.balance_usd,2)],['AFN Wallet Balance',num(d.balance_afn,2)+' AFN']
 ];
 var profileHtml='<div class="ref-card"><div class="ref-detail-top"><div><h3>'+esc(d.full_name||'Leader')+'</h3><div class="ref-muted">'+esc(d.email||'')+' · '+esc(d.referral_code||'')+'</div></div><span class="ref-pill '+(d.earnings_blocked?'off':'')+'">'+(d.earnings_blocked?'Blocked':'Active')+'</span></div><div class="ref-info-grid">'+profileRows.map(function(x){return leaderInfoRow(x[0],x[1]);}).join('')+'</div><div class="ref-actions"><button class="ref-btn '+(d.earnings_blocked?'':'danger')+'" type="button" data-ref-toggle-leader="'+esc(id)+'" data-blocked="'+(!d.earnings_blocked)+'">'+(d.earnings_blocked?'Unblock Leader':'Block Leader')+'</button></div></div>'+
 '<div class="ref-card"><h3>Send Message to Leader</h3><form class="ref-message-form" id="hwcRefLeaderMessage"><input id="hwcRefMessageTitle" required maxlength="120" placeholder="Message title"><textarea id="hwcRefMessageBody" required maxlength="3000" rows="4" placeholder="Write your message"></textarea><button class="ref-btn" type="submit">Send Message</button></form></div>';
 var memberRows=(d.members||[]).map(function(m){return '<tr><td>'+esc(m.name||'Member')+'<div class="ref-muted">'+esc(m.email||'')+'</div></td><td>'+esc(m.referral_code||'—')+'</td><td>'+num(m.level,0)+'</td><td>'+esc(m.account_status||'—')+'</td><td>'+num(m.active_positions,0)+'</td><td>'+hdc(m.staked_hdc)+'</td><td>'+hdc(m.total_profit)+'</td><td>'+hdc(m.total_loss)+'</td><td>'+hdc(m.paid_commission)+'</td><td>'+hdc(m.pending_commission)+'</td></tr>';}).join('');
 var referralHtml='<div class="ref-stats"><div class="ref-stat"><small>Total Referrals</small><b>'+num(d.total_referrals,0)+'</b></div><div class="ref-stat"><small>Direct Referrals</small><b>'+num(d.direct_referrals,0)+'</b></div><div class="ref-stat"><small>Active Referrals</small><b>'+num(d.active_referrals,0)+'</b></div><div class="ref-stat"><small>Inactive Referrals</small><b>'+num(d.inactive_referrals,0)+'</b></div><div class="ref-stat"><small>Team Staked HDC</small><b>'+hdc(d.team_staked_hdc)+'</b></div><div class="ref-stat"><small>Total Profit</small><b>'+hdc(d.team_total_profit)+'</b></div><div class="ref-stat"><small>Total Loss</small><b>'+hdc(d.team_total_loss)+'</b></div><div class="ref-stat"><small>Net Profit / Loss</small><b>'+hdc(Number(d.team_total_profit||0)-Number(d.team_total_loss||0))+'</b></div><div class="ref-stat"><small>Paid Commission</small><b>'+hdc(d.total_commission)+'</b></div><div class="ref-stat"><small>Pending Commission</small><b>'+hdc(d.pending_commission)+'</b></div></div>'+
 '<div class="ref-card"><h3>Referral Members by Level</h3><div class="ref-table-wrap"><table><thead><tr><th>Level</th><th>Members</th></tr></thead><tbody>'+Object.keys(d.level_counts||{}).sort(function(a,b){return Number(a)-Number(b);}).map(function(k){return '<tr><td>Level '+num(k,0)+'</td><td>'+num(d.level_counts[k],0)+'</td></tr>';}).join('')+'</tbody></table></div></div>'+
 '<div class="ref-card"><h3>Commission by Level</h3><div class="ref-table-wrap"><table><thead><tr><th>Level</th><th>Rate</th><th>Status</th><th>Paid</th><th>Pending</th></tr></thead><tbody>'+(d.commission_by_level||[]).map(function(x){return '<tr><td>Level '+num(x.level,0)+'</td><td>'+num(x.percent,2)+'%</td><td><span class="ref-pill '+(x.enabled?'':'off')+'">'+(x.enabled?'ON':'OFF')+'</span></td><td>'+hdc(x.paid)+'</td><td>'+hdc(x.pending)+'</td></tr>';}).join('')+'</tbody></table></div></div>'+
 '<div class="ref-card"><h3>Complete Referral Network</h3><div class="ref-table-wrap"><table><thead><tr><th>Member</th><th>Referral Code</th><th>Level</th><th>Status</th><th>Active Positions</th><th>Staked HDC</th><th>Profit</th><th>Loss</th><th>Paid Commission</th><th>Pending Commission</th></tr></thead><tbody>'+(memberRows||'<tr><td colspan="10" class="ref-empty">No referral members found.</td></tr>')+'</tbody></table></div></div>';
 root.innerHTML=adminHeader('Referral Leader Details','Complete profile information and referral performance in separate sections.')+
 '<div class="ref-leader-tabs"><button class="ref-btn '+(currentLeaderTab==='profile'?'':'secondary')+'" type="button" data-ref-leader-tab="profile">Profile Information</button><button class="ref-btn '+(currentLeaderTab==='referral'?'':'secondary')+'" type="button" data-ref-leader-tab="referral">Referral Information</button></div>'+
 (currentLeaderTab==='profile'?profileHtml:referralHtml)+'</div>';
}
async function renderLevels(root){
 var d=await rpc('hwc_admin_referral_get_settings',{});
 root.innerHTML=adminHeader('Level Control','Edit each level percentage and switch it ON or OFF. Rate changes apply to new staking positions; existing positions keep their saved rate.')+
 '<div class="ref-alert">Default rates: Level 1 = 5%, Level 2 = 4%, Level 3 = 3%, Level 4 = 2%, Level 5 = 1%.</div>'+
 '<div class="ref-card"><div class="ref-level-row"><strong>Level</strong><strong>Percent</strong><strong>Status</strong><strong>Action</strong></div>'+
 (d.levels||[]).map(function(x){return '<div class="ref-level-row"><strong>Level '+num(x.level,0)+'</strong><input type="number" min="0" max="100" step="0.0001" id="hwcRefPct'+x.level+'" value="'+esc(x.percent)+'"><label class="ref-switch"><input type="checkbox" id="hwcRefOn'+x.level+'" '+(x.enabled?'checked':'')+'> ON</label><button class="ref-btn" type="button" data-ref-save-level="'+x.level+'">Save</button></div>';}).join('')+
 '<div class="ref-actions"><button class="ref-btn secondary" type="button" data-ref-add-level>＋ Add Level</button></div><div id="hwcRefAddLevel" hidden><div class="ref-row"><input id="hwcRefNewLevel" type="number" min="1" step="1" placeholder="Level number"><input id="hwcRefNewPct" type="number" min="0" max="100" step="0.0001" placeholder="Commission %"><button class="ref-btn" type="button" data-ref-create-level>Add Level</button></div></div></div></div>';
}
async function renderCommissionSettings(root,page){
 var d=await rpc('hwc_admin_referral_get_settings',{});
 referralSettingsCache=d;
 if(page==='settings'){
  root.innerHTML=adminHeader('Referral Settings','Global controls for the referral program. Existing records and history are preserved.')+
   '<div class="ref-card"><h3>Program Status</h3><label class="ref-switch"><input type="checkbox" id="hwcRefSystemEnabled" '+(d.system_enabled?'checked':'')+'> Referral System ON</label><p class="ref-muted">OFF pauses new referral commission schedules and payouts. Existing member and payment history is preserved.</p></div>'+
   '<div class="ref-card"><h3>Current Configuration</h3><div class="ref-table-wrap"><table><tbody><tr><th>Configured Commission Levels</th><td>'+num((d.levels||[]).length,0)+'</td></tr><tr><th>Highest Level Number</th><td>'+num((d.levels||[]).reduce(function(m,x){return Math.max(m,Number(x.level)||0);},0),0)+'</td></tr><tr><th>Distribution Mode</th><td>'+(d.distribution_enabled?'Daily':'One-time')+'</td></tr><tr><th>Distribution Days</th><td>'+num(d.distribution_days,0)+'</td></tr><tr><th>Commission Asset</th><td>HDC</td></tr></tbody></table></div></div>'+
   '<div class="ref-actions"><button class="ref-btn" type="button" data-ref-save-system>Save Program Status</button></div></div>';
  return;
 }
 var levels=(d.levels||[]).slice().sort(function(a,b){return Number(a.level)-Number(b.level);});
 var maxLevel=levels.reduce(function(m,x){return Math.max(m,Number(x.level)||0);},0);
 var nextLevel=maxLevel+1;
 root.innerHTML=adminHeader('Level & Commission Control','Edit the percentage and ON/OFF switch for each level. Add the next level automatically.')+
  '<div class="ref-card"><h3>Existing Commission Levels</h3><p class="ref-muted">Each level has its own editable commission percentage and ON/OFF switch. Changes are saved for that level only.</p>'+
  (levels.map(function(x){return '<div class="ref-level-card"><h3>LEVEL '+num(x.level,0)+'</h3><label class="ref-muted" for="hwcRefPct'+x.level+'">Commission Percentage (%)</label><input type="number" min="0" max="100" step="0.0001" id="hwcRefPct'+x.level+'" value="'+esc(x.percent)+'"><label class="ref-switch"><input type="checkbox" id="hwcRefOn'+x.level+'" '+(x.enabled?'checked':'')+'>'+(x.enabled?'ON':'OFF')+'</label><div class="ref-actions"><button class="ref-btn" type="button" data-ref-save-level="'+x.level+'">SAVE LEVEL</button><button class="ref-btn secondary" type="button" data-ref-level-view="'+x.level+'">VIEW</button></div></div>';}).join('')||'<p class="ref-empty">No commission levels configured.</p>')+'</div>'+
  '<div class="ref-card"><button class="ref-btn" type="button" data-ref-add-level>＋ ADD LEVEL '+nextLevel+'</button><div id="hwcRefAddLevel" hidden><h3 style="margin-top:14px">LEVEL '+nextLevel+'</h3><p class="ref-muted">The next level number is generated automatically.</p><label class="ref-muted" for="hwcRefNewPct">Commission Percentage (%)</label><input type="number" min="0" max="100" step="0.0001" id="hwcRefNewPct" value="0"><label class="ref-switch"><input type="checkbox" id="hwcRefNewEnabled" checked><span data-ref-level-state>ON</span></label><button class="ref-btn" type="button" data-ref-create-level>SAVE LEVEL '+nextLevel+'</button></div></div>'+
  '<div class="ref-card"><h3>Commission Distribution</h3><label class="ref-switch"><input type="checkbox" id="hwcRefDistributionEnabled" '+(d.distribution_enabled?'checked':'')+'> Daily Distribution ON</label><p class="ref-muted">This existing distribution setting is retained. It does not change the 360-day staking rule.</p><label class="ref-muted" for="hwcRefDays">Distribution Days (1–360)</label><input id="hwcRefDays" type="number" min="1" max="360" step="1" value="'+num(d.distribution_days,0)+'"><div class="ref-alert">New settings apply to newly created referral commission schedules. Existing schedules retain their saved configuration.</div><button class="ref-btn" type="button" data-ref-save-settings>Save Distribution Settings</button></div></div>';
}
 async function renderLevelDetails(root,level){
  currentReferralDetailLevel=Number(level);
  var data=await rpc('hwc_admin_referral_level_details',{p_level:Number(level)});
  var rows=(data.members||[]).map(function(m){
   var verified=['approved','verified'].indexOf(String(m.kyc_status||'').toLowerCase())>=0;
   return '<div class="ref-level-member-row"><div class="ref-level-member-identity"><strong>'+esc(m.full_name||'Member')+'</strong><small>Referral ID: '+esc(m.referral_code||'—')+'</small></div><span class="ref-kyc-badge '+(verified?'verified':'not-verified')+'">'+(verified?'✓ KYC Verified':'✕ KYC Not Verified')+'</span><button class="ref-btn secondary" type="button" data-ref-member-profile="'+esc(m.user_id)+'">VIEW PROFILE</button></div>';
  }).join('');
  root.innerHTML=adminHeader('LEVEL '+Number(level)+' DETAILS','Accounts, commission totals and members in this referral level.')+
   '<div class="ref-stats"><div class="ref-stat"><small>Total Accounts</small><b>'+num(data.total_accounts,0)+'</b></div><div class="ref-stat"><small>Active Accounts</small><b>'+num(data.active_accounts,0)+'</b></div><div class="ref-stat"><small>Received Profit</small><b>'+hdc(data.received_profit)+'</b></div><div class="ref-stat"><small>Pending Profit</small><b>'+hdc(data.pending_profit)+'</b></div></div>'+
   '<div class="ref-card"><h3>LEVEL '+Number(level)+' MEMBERS</h3><div class="ref-level-member-list">'+(rows||'<div class="ref-empty">No members in this level.</div>')+'</div></div></div>';
 }
 async function renderAdminMemberProfile(root,id){
  var d=await rpc('hwc_admin_referral_member_profile',{p_user_id:id});
  var verified=['approved','verified'].indexOf(String(d.kyc_status||'').toLowerCase())>=0;
  var active=String(d.account_status||'').toLowerCase()==='active';
  var initial=(String(d.full_name||'M').trim().charAt(0)||'M').toUpperCase();
  var avatar=d.avatar_url
   ? '<img src="'+esc(d.avatar_url)+'" alt="Member profile picture" referrerpolicy="no-referrer">'
   : '<span>'+esc(initial)+'</span>';
  var date=function(v){return v?new Date(v).toLocaleDateString():'—';};
  var personal=[
   ['Full Name',d.full_name],['Email',d.email],['Phone Number',d.mobile_number],
   ['KYC Status',verified?'Verified':'Not Verified'],['Referral Code',d.referral_code],
   ['Joined Date',date(d.joined_date)],['Invited Date',date(d.invited_date)]
  ];
  root.innerHTML=
   '<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · REFERRAL NETWORK</div><h2>MEMBER PROFILE</h2><p class="ref-muted">Invited member details</p></div><button class="ref-back" type="button" data-ref-profile-back>← LEVEL '+Number(currentReferralDetailLevel||1)+' DETAILS</button></div>'+
   '<div class="ref-card ref-profile-hero"><div class="ref-profile-avatar">'+avatar+'</div><div class="ref-profile-heading"><h3>'+esc(d.full_name||'Member')+'</h3><p class="ref-muted">Member ID: '+esc(d.user_id)+'</p><div class="ref-profile-badges"><span class="ref-status-badge '+(active?'active':'inactive')+'">'+(active?'ACTIVE':'INACTIVE')+'</span><span class="ref-kyc-badge '+(verified?'verified':'not-verified')+'">'+(verified?'✓ KYC VERIFIED':'✕ KYC NOT VERIFIED')+'</span></div></div></div>'+
   '<div class="ref-card"><h3>PERSONAL INFORMATION</h3><div class="ref-profile-info">'+personal.map(function(x){return '<div class="ref-profile-info-row"><span>'+esc(x[0])+'</span><strong>'+esc(x[1]==null||x[1]===''?'—':String(x[1]))+'</strong></div>';}).join('')+'</div></div>'+
   '<div class="ref-stats ref-profile-stats">'+
    '<div class="ref-stat"><small>Total Invited Members</small><b>'+num(d.total_invited_members,0)+'</b></div>'+
    '<div class="ref-stat"><small>Active Invited Members</small><b>'+num(d.active_invited_members,0)+'</b></div>'+
    '<div class="ref-stat"><small>Total Staked HDC</small><b>'+hdc(d.total_staked_hdc)+'</b></div>'+
    '<div class="ref-stat"><small>Total Positions</small><b>'+num(d.total_positions,0)+'</b></div>'+
   '</div>';
 }
async function renderStats(root){
 var d=await rpc('hwc_admin_referral_stats',{p_period:'all'});
 root.innerHTML=adminHeader('All Statistics','Referral activity and HDC commissions by selected period.')+
 '<div class="ref-row"><select id="hwcRefStatsPeriod"><option value="all">All Time</option><option value="day">Today</option><option value="week">Last 7 Days</option><option value="month">This Month</option><option value="year">This Year</option></select><button class="ref-btn" type="button" data-ref-refresh-stats>Refresh</button></div><div id="hwcRefStatsContent">'+statsHtml(d)+'</div></div>';
}
function statsHtml(d){
 return '<div class="ref-stats"><div class="ref-stat"><small>Total Leaders</small><b>'+num(d.total_leaders,0)+'</b></div><div class="ref-stat"><small>Referral Members</small><b>'+num(d.referral_members,0)+'</b></div><div class="ref-stat"><small>Active Referrals</small><b>'+num(d.active_referrals,0)+'</b></div><div class="ref-stat"><small>Paid Commission</small><b>'+hdc(d.paid_commission)+'</b></div></div><div class="ref-card"><h3>Commission Summary</h3><div class="ref-table-wrap"><table><tbody><tr><th>Scheduled Commission</th><td>'+hdc(d.scheduled_commission)+'</td></tr><tr><th>Pending Commission</th><td>'+hdc(d.pending_commission)+'</td></tr><tr><th>Commission Paid Today</th><td>'+hdc(d.daily_commission)+' · '+num(d.daily_payments,0)+' payments</td></tr><tr><th>Paid This Year</th><td>'+hdc(d.year_payments)+'</td></tr></tbody></table></div></div>';
}
async function renderHistory(root){
 var data=await rpc('hwc_admin_referral_history',{p_limit:200});
 root.innerHTML=adminHeader('Commission History','Every completed referral reward payment recorded in HDC.')+
 '<div class="ref-table-wrap"><table><thead><tr><th>Date</th><th>Leader</th><th>Member</th><th>Level</th><th>Position</th><th>Amount</th></tr></thead><tbody>'+
 ((data||[]).map(function(x){return '<tr><td>'+esc(x.date||'')+'</td><td>'+esc(x.leader_name||x.leader_id)+'</td><td>'+esc(x.staker_name||x.staker_id)+'</td><td>'+num(x.level,0)+'</td><td>'+esc(String(x.position_id||'').slice(0,8))+'</td><td>'+hdc(x.amount)+'</td></tr>';}).join('')||'<tr><td colspan="6" class="ref-empty">No commission payments recorded.</td></tr>')+
 '</tbody></table></div></div>';
}
async function renderMembers(root,search,level){
 var levelConfig=await rpc('hwc_admin_referral_get_settings',{});
 var levelOptions=(levelConfig.levels||[]).map(function(x){return Number(x.level);}).sort(function(a,b){return a-b;});
 var data=await rpc('hwc_admin_referral_all_members',{p_search:search||null,p_level:level!==''&&level!=null?Number(level):null});
 root.innerHTML=adminHeader('Referral Members','All accounts with a referral code are listed here, including users who have not invited anyone yet.')+
 '<div class="ref-row"><input id="hwcRefMemberSearch" placeholder="Search name, email or referral code" value="'+esc(search||'')+'"><select id="hwcRefMemberLevel"><option value="">All Network Levels</option><option value="0" '+(String(level)==='0'?'selected':'')+'>Root / No Inviter</option>'+levelOptions.map(function(n){return '<option value="'+n+'" '+(String(level||'')===String(n)?'selected':'')+'>Network Level '+n+'</option>';}).join('')+'</select><button class="ref-btn" type="button" data-ref-search-members>Search</button></div>'+
 '<div class="ref-table-wrap"><table><thead><tr><th>Member</th><th>Email</th><th>Referral Code</th><th>Invited By</th><th>Network Level</th><th>Direct Invites</th><th>Total Network</th><th>Account Status</th><th>Active Positions</th><th>Staked HDC</th><th>Paid Commission</th><th>Pending Commission</th><th>Joined</th></tr></thead><tbody>'+
 ((data||[]).map(function(x){return '<tr><td>'+esc((x.first_name||'')+' '+(x.last_name||''))+'</td><td>'+esc(x.email||'')+'</td><td>'+esc(x.referral_code||'—')+'</td><td>'+esc(x.leader_name||'No inviter')+'<div class="ref-muted">'+esc(x.leader_email||'')+'</div></td><td>'+num(x.level_no,0)+'</td><td>'+num(x.direct_referrals,0)+'</td><td>'+num(x.total_network_referrals,0)+'</td><td>'+esc(x.account_status||'—')+'</td><td>'+num(x.active_positions,0)+'</td><td>'+hdc(x.active_staked_hdc)+'</td><td>'+hdc(x.paid_commission)+'</td><td>'+hdc(x.pending_commission)+'</td><td>'+esc(x.created_at?new Date(x.created_at).toLocaleDateString():'—')+'</td></tr>';}).join('')||'<tr><td colspan="13" class="ref-empty">No referral-enabled accounts found.</td></tr>')+
 '</tbody></table></div></div>';
}
document.addEventListener('click',function(e){
 var t=e.target&&e.target.closest?e.target.closest('button'):null;if(!t)return;
 if(t.matches('[data-action="Referral"]')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();showMemberPage();return;}
 if(t.matches('.dash-nav-btn')&&memberRoot&&memberRoot.classList.contains('active'))backMember();
 if(t.matches('.admin-nav-btn')){if(adminRoot){adminRoot.hidden=true;adminRoot.style.display='none';}return;}
 if(t.matches('[data-admin-open="referral"]')){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();showAdminHome();return;}
 if(t.hasAttribute('data-ref-copy')){var inp=$('hwcMemberReferralLink');if(inp){inp.select();if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(inp.value).then(function(){say('Referral link copied.');}).catch(function(){document.execCommand('copy');say('Referral link copied.');});else{document.execCommand('copy');say('Referral link copied.');}}return;}if(t.hasAttribute('data-ref-share')){var shareInput=$('hwcMemberReferralLink'),shareUrl=shareInput?shareInput.value:'';if(shareUrl&&navigator.share){navigator.share({title:'HEWAD COIN Referral Link',text:'Join HEWAD COIN using my referral link:',url:shareUrl}).catch(function(err){if(err&&err.name!=='AbortError')say('Unable to share the referral link.');});}else if(shareUrl&&navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(shareUrl).then(function(){say('Referral link copied. Sharing is not available on this device.');}).catch(function(){say('Unable to share the referral link.');});}return;}
 if(t.hasAttribute('data-ref-member-level')){var selectedLevel=Number(t.getAttribute('data-ref-member-level'));try{window.parent.hwcPushBackEntry({hwcReferralPage:'level',level:selectedLevel});}catch(_e){}renderMemberLevelDetails(selectedLevel).catch(function(err){memberRoot.innerHTML='<div class="ref-empty">'+esc(err.message||err)+'</div>';});return;}
 if(t.hasAttribute('data-ref-member-profile')){var selectedMember=t.getAttribute('data-ref-member-profile');if(adminRoot&&adminRoot.contains(t)){renderAdminMemberProfile(adminRoot,selectedMember).catch(function(err){adminRoot.innerHTML=adminHeader('MEMBER PROFILE','Unable to load the approved member profile.')+'<div class="ref-empty">'+esc(err.message||err)+'</div></div>';});}else{try{window.parent.hwcPushBackEntry({hwcReferralPage:'profile',level:currentReferralDetailLevel,memberId:selectedMember});}catch(_e){}renderMemberProfile(selectedMember).catch(function(err){memberRoot.innerHTML='<div class="ref-empty">'+esc(err.message||err)+'</div>';});}return;}
 if(adminRoot&&adminRoot.contains(t)){
  if(t.hasAttribute('data-ref-admin-home')){adminRoot.hidden=true;adminRoot.style.display='none';var h=$('adminHome');if(h){h.hidden=false;h.style.display='block';}return;}
  if(t.hasAttribute('data-ref-admin-menu')){showAdminHome();return;}
  if(t.hasAttribute('data-ref-admin-page')){showAdminSection(t.getAttribute('data-ref-admin-page'));return;}
  if(t.hasAttribute('data-ref-search-leaders')){renderLeaders(adminRoot,$('hwcRefLeaderSearchType').value,$('hwcRefLeaderSearch').value.trim());return;}
  if(t.hasAttribute('data-ref-level-view')){renderLevelDetails(adminRoot,t.getAttribute('data-ref-level-view'));return;}if(t.hasAttribute('data-ref-member-profile')){renderAdminMemberProfile(adminRoot,t.getAttribute('data-ref-member-profile')).catch(function(err){adminRoot.innerHTML=adminHeader('MEMBER PROFILE','Unable to load the approved member profile.')+'<div class="ref-empty">'+esc(err.message||err)+'</div></div>';});return;}if(t.hasAttribute('data-ref-profile-back')){renderLevelDetails(adminRoot,currentReferralDetailLevel||1);return;}if(t.hasAttribute('data-ref-leader-tab')){renderLeaderDetail(adminRoot,currentLeader,t.getAttribute('data-ref-leader-tab'));return;}
  if(t.hasAttribute('data-ref-search-members')){renderMembers(adminRoot,$('hwcRefMemberSearch').value.trim(),$('hwcRefMemberLevel').value);return;}
  if(t.hasAttribute('data-ref-leader')){renderLeaderDetail(adminRoot,t.getAttribute('data-ref-leader'));return;}
   if(t.hasAttribute('data-ref-leader-history')){renderLeaderHistory(adminRoot,t.getAttribute('data-ref-leader-history'));return;}
  if(t.hasAttribute('data-ref-unblock')){rpc('hwc_admin_referral_set_leader_block',{p_user_id:t.getAttribute('data-ref-unblock'),p_blocked:false,p_reason:null}).then(function(){say('Leader unblocked.');renderBlocked(adminRoot);}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-toggle-leader')){rpc('hwc_admin_referral_set_leader_block',{p_user_id:t.getAttribute('data-ref-toggle-leader'),p_blocked:t.dataset.blocked==='true',p_reason:t.dataset.blocked==='true'?'Blocked by administrator':null}).then(function(){say('Leader referral earnings updated.');renderLeaderDetail(adminRoot,currentLeader);}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-save-level')){var n=t.getAttribute('data-ref-save-level');rpc('hwc_admin_referral_save_level',{p_level:Number(n),p_percent:Number($('hwcRefPct'+n).value),p_enabled:$('hwcRefOn'+n).checked}).then(function(){say('Commission Level '+n+' saved.');showAdminSection('commission');}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-add-level')){$('hwcRefAddLevel').hidden=false;var field=$('hwcRefNewPct');if(field)field.focus();return;}
  if(t.hasAttribute('data-ref-create-level')){var newLevel=(referralSettingsCache.levels||[]).reduce(function(m,x){return Math.max(m,Number(x.level)||0);},0)+1,newPct=Number($('hwcRefNewPct').value),newEnabled=$('hwcRefNewEnabled').checked;if(!Number.isInteger(newLevel)||newLevel<1||newLevel>32767||!Number.isFinite(newPct)||newPct<0||newPct>100){say('Enter a commission percentage from 0 to 100.');return;}rpc('hwc_admin_referral_save_level',{p_level:newLevel,p_percent:newPct,p_enabled:newEnabled}).then(function(){say('Level '+newLevel+' saved.');showAdminSection('commission');}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-save-system')){rpc('hwc_admin_referral_save_settings',{p_system_enabled:$('hwcRefSystemEnabled').checked,p_distribution_enabled:referralSettingsCache.distribution_enabled,p_days:referralSettingsCache.distribution_days}).then(function(){say('Referral program status saved.');renderCommissionSettings(adminRoot,'settings');}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-save-settings')){var days=Number($('hwcRefDays').value);if(!Number.isInteger(days)||days<1||days>360){say('Enter a whole number from 1 to 360 days.');return;}rpc('hwc_admin_referral_save_settings',{p_system_enabled:referralSettingsCache?referralSettingsCache.system_enabled:true,p_distribution_enabled:$('hwcRefDistributionEnabled').checked,p_days:days}).then(function(){say('Commission settings saved.');renderCommissionSettings(adminRoot,'commission');}).catch(function(x){say(x.message||x);});return;}
  if(t.hasAttribute('data-ref-refresh-stats')){renderStats(adminRoot);return;}
 }
},true);
window.parent.addEventListener('popstate',function(e){
 if(!memberRoot||!memberRoot.classList.contains('active'))return;
 var state=e.state||{};
 if(state.hwcReferralPage==='profile'&&state.memberId){currentReferralDetailLevel=Number(state.level||currentReferralDetailLevel||1);renderMemberProfile(state.memberId).catch(function(err){memberRoot.innerHTML='<div class="ref-empty">'+esc(err.message||err)+'</div>';});}
 else if(state.hwcReferralPage==='level'&&state.level){renderMemberLevelDetails(Number(state.level)).catch(function(err){memberRoot.innerHTML='<div class="ref-empty">'+esc(err.message||err)+'</div>';});}
 else if(state.hwcReferralPage==='center'){loadMemberDashboard();}
 else{backMember();}
});
document.addEventListener('change',function(e){
 if(e.target&&(/^hwcRefOn\d+$/.test(e.target.id)||e.target.id==='hwcRefNewEnabled')){var stateLabel=e.target.parentNode&&e.target.parentNode.querySelector('[data-ref-level-state]');if(stateLabel)stateLabel.textContent=e.target.checked?'ON':'OFF';}
 if(e.target&&e.target.id==='hwcRefStatsPeriod'){
  rpc('hwc_admin_referral_stats',{p_period:e.target.value}).then(function(d){var host=$('hwcRefStatsContent');if(host)host.innerHTML=statsHtml(d);}).catch(function(x){say(x.message||x);});
 }
},true);
document.addEventListener('submit',function(e){
 if(e.target&&e.target.id==='hwcRefLeaderMessage'){
  e.preventDefault();var title=$('hwcRefMessageTitle').value.trim(),message=$('hwcRefMessageBody').value.trim();
  rpc('hwc_admin_referral_send_message',{p_user_id:currentLeader,p_title:title,p_message:message}).then(function(){say('Message sent to leader.');e.target.reset();}).catch(function(x){say(x.message||x);});
 }
},true);
var adminEntryObserver=null;
function installAdminEntry(){
 var home=$('adminHome');
 if(!home)return;
 /* The live Control Panel replaces .admin-menu with .hwc-admin-grid after login.
    Support both layouts and re-inject after the panel rebuilds its cards. */
 var menu=home.querySelector('.hwc-admin-grid')||home.querySelector('.admin-menu');
 if(!menu)return;
 if(!menu.querySelector('[data-admin-open="referral"]')){
  var modern=menu.classList.contains('hwc-admin-grid');
  var b=document.createElement('button');b.type='button';
  b.className=modern?'hwc-admin-option':'admin-menu-card';
  b.setAttribute('data-admin-open','referral');
  b.innerHTML=modern
   ?'<span class="ico">🔗</span><span><strong>Referral Management</strong><small>Detailed leaders, all referral members, unlimited commission levels and reports</small></span><span class="arrow">›</span>'
   :'<span class="admin-menu-icon">🔗</span><span class="admin-menu-copy"><strong>Referral Management</strong><small>Leaders, levels, commissions and statistics</small></span><span class="admin-chevron">›</span>';
  menu.appendChild(b);
 }
 var future=home.querySelector('.admin-future-space');if(future)future.hidden=true;
 if(!adminEntryObserver){
  adminEntryObserver=new MutationObserver(function(){installAdminEntry();});
  adminEntryObserver.observe(home,{childList:true,subtree:true});
 }
}
installAdminEntry();
window.addEventListener('hewad-admin-authorized',installAdminEntry);
window.addEventListener('hewad-admin-state-changed',installAdminEntry);
var adminNav=document.querySelector('.admin-nav-btn');
if(adminNav)adminNav.addEventListener('click',installAdminEntry);
console.info('HEWAD multi-level Referral module initialized.');
})();