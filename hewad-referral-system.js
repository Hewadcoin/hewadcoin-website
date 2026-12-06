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
css.textContent=".hwc-ref-page{max-width:1000px;margin:0 auto;padding:8px 0 34px;color:#f6f3e9}\n.hwc-ref-page .ref-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 16px;padding:16px;border:1px solid #57482c;border-radius:18px;background:radial-gradient(circle at 90% 0%,rgba(211,170,70,.18),transparent 42%),linear-gradient(145deg,#20242d,#11151c)}\n.hwc-ref-page .ref-kicker{font-size:9px;letter-spacing:2px;color:#e7c36d;font-weight:900}\n.hwc-ref-page h2{color:#f4d17c;font-size:21px;margin:5px 0}\n.hwc-ref-page .ref-muted{color:#aeb8c6;font-size:11px;line-height:1.55}\n.hwc-ref-page .ref-back{border:1px solid #77602f;background:#171a20;color:#f3d27d;border-radius:11px;padding:10px 13px;font-weight:800;white-space:nowrap}\n.hwc-ref-page .ref-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:13px 0}\n.hwc-ref-page .ref-stat{position:relative;overflow:hidden;padding:15px;border:1px solid #3c414b;border-radius:15px;background:linear-gradient(145deg,#222832,#141820);min-width:0}\n.hwc-ref-page .ref-stat:after{content:\"\";position:absolute;width:66px;height:66px;border-radius:50%;right:-22px;top:-25px;background:rgba(226,188,95,.07)}\n.hwc-ref-page .ref-stat small{display:block;color:#aeb8c6;font-size:9px;letter-spacing:.8px;text-transform:uppercase}\n.hwc-ref-page .ref-stat b{display:block;color:#f2d17e;font-size:18px;margin-top:8px;overflow-wrap:anywhere}\n.hwc-ref-page .ref-card{padding:15px;margin:12px 0;border:1px solid #363d48;border-radius:17px;background:linear-gradient(145deg,#1b2029,#12161d);box-shadow:0 8px 22px rgba(0,0,0,.12)}\n.hwc-ref-page .ref-card h3{margin:0 0 12px;color:#f2d17e;font-size:14px}\n.hwc-ref-page .ref-link-row{display:flex;gap:8px;align-items:stretch}\n.hwc-ref-page .ref-link-row input,.hwc-ref-page input,.hwc-ref-page select,.hwc-ref-page textarea{box-sizing:border-box;min-width:0;width:100%;padding:12px;border:1px solid #414956;border-radius:10px;background:#0c1118;color:#fff;font-size:12px}\n.hwc-ref-page button.ref-btn{border:0;border-radius:10px;padding:11px 15px;background:linear-gradient(135deg,#f0d17e,#bd8c2c);color:#211a0b;font-weight:900;cursor:pointer;white-space:nowrap}\n.hwc-ref-page button.ref-btn.secondary{background:#303844;color:#f1e8d0;border:1px solid #4b5563}\n.hwc-ref-page button.ref-btn.danger{background:#7e3037;color:#fff}\n.hwc-ref-page .ref-table-wrap{overflow:auto;width:100%;border-radius:10px}\n.hwc-ref-page table{width:100%;border-collapse:collapse;min-width:560px;font-size:11px}\n.hwc-ref-page th,.hwc-ref-page td{padding:11px 10px;border-bottom:1px solid #303844;text-align:left;vertical-align:middle}\n.hwc-ref-page th{color:#e8c66e;font-size:10px;white-space:nowrap;background:#202630}\n.hwc-ref-page td{color:#e6e9ee}\n.hwc-ref-page .ref-pill{display:inline-block;padding:4px 8px;border-radius:20px;background:#26352c;color:#9fe0b0;font-size:9px}\n.hwc-ref-page .ref-pill.off{background:#44282b;color:#ffb4b4}\n.hwc-ref-page .ref-empty,.hwc-ref-page .ref-loading{padding:20px;text-align:center;border:1px dashed #454d59;border-radius:12px;color:#aeb8c6;font-size:11px}\n.hwc-ref-page .ref-actions{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}\n.hwc-ref-page .ref-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}\n.hwc-ref-page .ref-menu-card{display:flex;align-items:center;gap:10px;padding:13px;border:1px solid #51452f;border-radius:13px;background:linear-gradient(145deg,#20232b,#13161c);color:#f6f3e9;text-align:left;min-height:65px}\n.hwc-ref-page .ref-menu-card strong{display:block;font-size:12px}\n.hwc-ref-page .ref-menu-card small{display:block;color:#aeb4c0;font-size:9px;margin-top:4px;line-height:1.4}\n.hwc-ref-page .ref-menu-icon{display:grid;place-items:center;width:34px;height:34px;flex:0 0 34px;border-radius:10px;background:#392f1d;color:#f2d17e;font-size:17px}\n.hwc-ref-page .ref-row{display:flex;gap:9px;align-items:center;flex-wrap:wrap}\n.hwc-ref-page .ref-row>*{flex:1;min-width:110px}\n.hwc-ref-page .ref-level-row{display:grid;grid-template-columns:1fr 100px 70px 90px;gap:8px;align-items:center;padding:10px 0;border-bottom:1px solid #30343c}\n.hwc-ref-page .ref-level-row:last-child{border-bottom:0}\n.hwc-ref-page .ref-switch{display:flex;align-items:center;gap:6px;font-size:10px;color:#cbd0d8}\n.hwc-ref-page .ref-switch input{width:auto;accent-color:#d8ad3e}\n.hwc-ref-page .ref-detail-top{display:flex;justify-content:space-between;gap:10px;align-items:flex-start;flex-wrap:wrap}\n.hwc-ref-page .ref-message-form{display:grid;gap:8px}\n.hwc-ref-page .ref-alert{padding:10px;border-radius:10px;background:#2c271b;color:#e8d28e;font-size:10px;line-height:1.5;margin:10px 0}\n.hwc-ref-page .ref-section-label{display:flex;align-items:center;gap:8px;margin:19px 2px 9px;color:#e9cb80;font-size:11px;font-weight:900;letter-spacing:.8px;text-transform:uppercase}\n.hwc-ref-page .ref-section-label:after{content:\"\";height:1px;flex:1;background:#353b45}\n.hwc-ref-page .ref-level-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}\n.hwc-ref-page .ref-level-card{padding:12px;border:1px solid #44404a;border-radius:13px;background:linear-gradient(145deg,#28252a,#171a20)}\n.hwc-ref-page .ref-level-card small{display:block;color:#aeb8c6;font-size:9px;text-transform:uppercase;letter-spacing:.6px}\n.hwc-ref-page .ref-level-card b{display:block;color:#f2d17e;font-size:17px;margin-top:5px}\n.hwc-ref-page .ref-link-caption{margin:0 0 10px;color:#aeb8c6;font-size:10px}\n@media(min-width:650px){.hwc-ref-page .ref-stats{grid-template-columns:repeat(4,minmax(0,1fr))}.hwc-ref-page .ref-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hwc-ref-page .ref-level-grid{grid-template-columns:repeat(5,minmax(0,1fr))}}\n@media(max-width:420px){.hwc-ref-page .ref-head{padding:13px}.hwc-ref-page h2{font-size:18px}.hwc-ref-page .ref-head .ref-muted{max-width:220px}.hwc-ref-page .ref-back{padding:9px 10px;font-size:10px}.hwc-ref-page .ref-level-row{grid-template-columns:1fr 75px 60px 76px;gap:5px}.hwc-ref-page .ref-level-row input{padding:8px}.hwc-ref-page .ref-menu-card{padding:10px}.hwc-ref-page .ref-link-row{flex-direction:column}.hwc-ref-page .ref-link-row button{width:100%}}"
document.head.appendChild(css);
css.textContent += "\n.hwc-ref-page{position:fixed!important;inset:0!important;z-index:100000!important;width:100vw!important;max-width:none!important;height:100dvh!important;max-height:100dvh!important;overflow-y:auto!important;overflow-x:hidden!important;box-sizing:border-box!important;padding:22px clamp(14px,3vw,42px) 48px!important;margin:0!important;background:#f4f6f9!important;color:#202124!important;font-family:inherit!important}
.hwc-ref-page .ref-head{max-width:1600px;margin:0 auto 22px!important;padding:24px 28px!important;border-radius:22px!important;background:linear-gradient(115deg,#fff 0%,#fffaf0 100%)!important;border:1px solid #e7d7ae!important;box-shadow:0 10px 30px rgba(31,41,55,.08)!important}
.hwc-ref-page .ref-kicker{font-size:12px!important;letter-spacing:2px!important;color:#a4771b!important}
.hwc-ref-page h2{font-size:clamp(25px,3vw,36px)!important;font-weight:900!important;color:#1f2937!important;margin:8px 0!important}
.hwc-ref-page .ref-head .ref-muted{font-size:15px!important;color:#64748b!important}
.hwc-ref-page .ref-back{font-size:14px!important;padding:13px 19px!important;border-radius:13px!important;background:#fff!important;color:#805b13!important;border:1px solid #d8bd7b!important}
.hwc-ref-page>.ref-card,.hwc-ref-page>.ref-grid,.hwc-ref-page>.ref-stats,.hwc-ref-page>.ref-table-wrap,.hwc-ref-page>#hwcRefStatsContent{max-width:1600px;margin-left:auto!important;margin-right:auto!important}
.hwc-ref-page .ref-card{padding:24px!important;margin:18px auto!important;border:1px solid #e1e5eb!important;border-radius:20px!important;background:#fff!important;box-shadow:0 8px 24px rgba(15,23,42,.055)!important}
.hwc-ref-page .ref-card h3{font-size:19px!important;font-weight:850!important;color:#202b3b!important;margin:0 0 16px!important}
.hwc-ref-page .ref-muted,.hwc-ref-page .ref-link-caption{font-size:14px!important;line-height:1.65!important;color:#64748b!important}
.hwc-ref-page .ref-stats{grid-template-columns:repeat(auto-fit,minmax(210px,1fr))!important;gap:16px!important;margin:18px auto!important;max-width:1600px}
.hwc-ref-page .ref-stat{padding:22px!important;border-radius:18px!important;border:1px solid #eadfca!important;background:linear-gradient(145deg,#fff,#fffaf0)!important;min-height:112px!important}
.hwc-ref-page .ref-stat small{font-size:12px!important;letter-spacing:.6px!important;color:#64748b!important}
.hwc-ref-page .ref-stat b{font-size:clamp(21px,2vw,29px)!important;color:#9a6c12!important;margin-top:12px!important}
.hwc-ref-page .ref-grid{grid-template-columns:repeat(auto-fit,minmax(270px,1fr))!important;gap:18px!important;max-width:1600px}
.hwc-ref-page .ref-menu-card{min-height:120px!important;padding:22px!important;border-radius:18px!important;border:1px solid #e6d8b8!important;background:linear-gradient(135deg,#fff,#fffaf0)!important;box-shadow:0 7px 20px rgba(15,23,42,.05)!important;cursor:pointer!important;transition:transform .18s ease,box-shadow .18s ease!important}
.hwc-ref-page .ref-menu-card:hover{transform:translateY(-3px)!important;box-shadow:0 12px 28px rgba(15,23,42,.1)!important}
.hwc-ref-page .ref-menu-card strong{font-size:17px!important;color:#1f2937!important}
.hwc-ref-page .ref-menu-card small{font-size:13px!important;color:#64748b!important;line-height:1.5!important}
.hwc-ref-page .ref-menu-icon{width:52px!important;height:52px!important;flex-basis:52px!important;border-radius:15px!important;font-size:25px!important;background:#f8edcf!important;color:#946b18!important}
.hwc-ref-page input,.hwc-ref-page select,.hwc-ref-page textarea{min-height:54px!important;padding:14px 16px!important;border-radius:13px!important;font-size:16px!important;background:#fff!important;color:#202124!important;border:1px solid #cbd5e1!important}
.hwc-ref-page label.ref-muted{display:block!important;font-size:14px!important;font-weight:800!important;color:#475569!important;margin:10px 0 8px!important}
.hwc-ref-page button.ref-btn{min-height:50px!important;padding:13px 22px!important;border-radius:13px!important;font-size:14px!important;font-weight:900!important;background:linear-gradient(135deg,#f5d989,#c99a36)!important;color:#30230b!important;box-shadow:0 4px 12px rgba(177,132,39,.18)!important}
.hwc-ref-page button.ref-btn.secondary{background:#f1f5f9!important;color:#334155!important;border:1px solid #cbd5e1!important;box-shadow:none!important}
.hwc-ref-page button.ref-btn.danger{background:linear-gradient(135deg,#dc7777,#a72e37)!important;color:#fff!important}
.hwc-ref-page .ref-search-select-row{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:7px!important;margin:0 0 20px!important}
.hwc-ref-page .ref-search-input-row{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;gap:12px!important;align-items:end!important}
.hwc-ref-page .ref-search-input-row .ref-search-field{min-width:0!important}
.hwc-ref-page .ref-table-wrap{border:1px solid #e2e8f0!important;border-radius:15px!important;background:#fff!important}
.hwc-ref-page table{min-width:760px!important;font-size:14px!important}
.hwc-ref-page th,.hwc-ref-page td{padding:15px 14px!important}
.hwc-ref-page th{font-size:13px!important;background:#fbf5e8!important;color:#604710!important}
.hwc-ref-page td{font-size:13px!important;color:#273244!important}
.hwc-ref-page .ref-pill{font-size:12px!important;padding:6px 11px!important}
.hwc-ref-page .ref-empty,.hwc-ref-page .ref-loading{padding:32px!important;font-size:15px!important;border-radius:15px!important}
.hwc-ref-page .ref-section-label{font-size:14px!important;margin:24px auto 12px!important;max-width:1600px!important}
.hwc-ref-page .ref-level-card{padding:20px!important;border-radius:17px!important;background:linear-gradient(145deg,#fff,#fffaf0)!important}
.hwc-ref-page .ref-level-card h3{font-size:18px!important}
.hwc-ref-page .ref-level-card input{margin:8px 0 12px!important}
.hwc-ref-page .ref-actions{gap:12px!important;margin:16px 0!important}
.hwc-ref-page .ref-info-row{padding:15px 4px!important}
.hwc-ref-page .ref-info-row span,.hwc-ref-page .ref-info-row strong{font-size:14px!important}
.hwc-ref-page .ref-leader-tabs{gap:12px!important;margin:18px auto!important;max-width:1600px!important}
.hwc-ref-page .ref-leader-tabs button{min-height:56px!important;font-size:15px!important}
@media(max-width:640px){.hwc-ref-page{padding:12px 10px 32px!important}.hwc-ref-page .ref-head{padding:17px!important;gap:10px!important}.hwc-ref-page .ref-head .ref-muted{font-size:13px!important}.hwc-ref-page .ref-card{padding:17px!important;margin:13px auto!important}.hwc-ref-page .ref-search-input-row{grid-template-columns:1fr!important}.hwc-ref-page .ref-search-input-row button{width:100%!important}.hwc-ref-page .ref-menu-card{min-height:105px!important;padding:15px!important}.hwc-ref-page .ref-menu-card strong{font-size:15px!important}.hwc-ref-page .ref-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important}.hwc-ref-page .ref-stat{padding:15px!important;min-height:95px!important}.hwc-ref-page .ref-stat b{font-size:19px!important}.hwc-ref-page .ref-level-row{grid-template-columns:1fr 90px!important}.hwc-ref-page .ref-level-row>*{min-width:0!important}.hwc-ref-page .ref-leader-tabs button{min-width:0!important;flex:1!important}.hwc-ref-page .ref-back{font-size:12px!important;padding:10px 12px!important}}
.hwc-ref-page .ref-head{background:#fff;border:1px solid #d8dce2;box-shadow:0 4px 16px rgba(0,0,0,.05)}.hwc-ref-page .ref-kicker{color:#9a6c12}.hwc-ref-page h2,.hwc-ref-page .ref-card h3{color:#252525}.hwc-ref-page .ref-muted,.hwc-ref-page .ref-link-caption{color:#555!important}.hwc-ref-page .ref-back{background:#fff;color:#805b13;border-color:#d8bd7b}.hwc-ref-page .ref-card,.hwc-ref-page .ref-stat,.hwc-ref-page .ref-menu-card,.hwc-ref-page .ref-level-card{background:#fff;border:1px solid #d9dde3;box-shadow:0 3px 12px rgba(0,0,0,.04);color:#202124}.hwc-ref-page .ref-info-row{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #e5e7eb}.hwc-ref-page .ref-info-row:last-child{border-bottom:0}.hwc-ref-page .ref-info-row span{color:#555;font-size:12px}.hwc-ref-page .ref-info-row strong{color:#202124;text-align:right;overflow-wrap:anywhere;font-size:12px}.hwc-ref-page .ref-leader-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}.hwc-ref-page .ref-leader-tabs button{flex:1;min-width:145px}.hwc-ref-page .ref-stat small,.hwc-ref-page .ref-menu-card small,.hwc-ref-page .ref-level-card small{color:#555}.hwc-ref-page .ref-stat b,.hwc-ref-page .ref-level-card b,.hwc-ref-page .ref-menu-icon{color:#9a6c12}.hwc-ref-page .ref-menu-icon{background:#f8f0dc}.hwc-ref-page input,.hwc-ref-page select,.hwc-ref-page textarea{background:#fff!important;color:#202124!important;border:1px solid #c8cdd4!important;font-size:14px!important}.hwc-ref-page input::placeholder,.hwc-ref-page textarea::placeholder{color:#777}.hwc-ref-page table{background:#fff}.hwc-ref-page th{background:#f6f0e2;color:#4a3711;border-bottom:1px solid #ded4bd}.hwc-ref-page td{color:#252525;border-bottom:1px solid #e5e7eb}.hwc-ref-page .ref-level-row{border-color:#e1e4e8}.hwc-ref-page .ref-level-row strong{color:#252525}.hwc-ref-page .ref-switch{color:#333}.hwc-ref-page .ref-empty,.hwc-ref-page .ref-loading{color:#555;border-color:#cbd0d7}.hwc-ref-page .ref-alert{background:#fff7e6;color:#5a4317;border:1px solid #ead9ad}.hwc-ref-page .ref-section-label{color:#8a6418}.hwc-ref-page .ref-section-label:after{background:#d9dde3}.hwc-ref-page .ref-pill{background:#e5f4e8;color:#236b35}.hwc-ref-page .ref-pill.off{background:#fde9e9;color:#a52c2c}.hwc-ref-page .ref-btn.secondary{background:#f2f3f5;color:#333;border:1px solid #d1d5db}\n";
css.textContent += ".hwc-ref-page{position:fixed!important;inset:0!important;z-index:100000!important;width:100vw!important;max-width:none!important;height:100dvh!important;max-height:100dvh!important;overflow:auto!important;box-sizing:border-box!important;padding:22px clamp(14px,3vw,42px) 48px!important;margin:0!important;background:#f4f6f9!important;color:#202124!important}\n.hwc-ref-page .ref-head{max-width:1600px;margin:0 auto 22px!important;padding:24px 28px!important;border-radius:22px!important;background:linear-gradient(115deg,#fff,#fffaf0)!important;border:1px solid #e7d7ae!important;box-shadow:0 10px 30px rgba(31,41,55,.08)!important}\n.hwc-ref-page .ref-kicker{font-size:12px!important;letter-spacing:2px!important;color:#a4771b!important}.hwc-ref-page h2{font-size:clamp(25px,3vw,36px)!important;font-weight:900!important;color:#1f2937!important;margin:8px 0!important}\n.hwc-ref-page .ref-head .ref-muted{font-size:15px!important;color:#64748b!important}.hwc-ref-page .ref-back{font-size:14px!important;padding:13px 19px!important;border-radius:13px!important;background:#fff!important;color:#805b13!important;border:1px solid #d8bd7b!important}\n.hwc-ref-page>.ref-card,.hwc-ref-page>.ref-grid,.hwc-ref-page>.ref-stats,.hwc-ref-page>.ref-table-wrap,.hwc-ref-page>#hwcRefStatsContent{max-width:1600px;margin-left:auto!important;margin-right:auto!important}\n.hwc-ref-page .ref-card{padding:24px!important;margin:18px auto!important;border:1px solid #e1e5eb!important;border-radius:20px!important;background:#fff!important;box-shadow:0 8px 24px rgba(15,23,42,.055)!important}.hwc-ref-page .ref-card h3{font-size:19px!important;font-weight:850!important;color:#202b3b!important;margin:0 0 16px!important}\n.hwc-ref-page .ref-muted,.hwc-ref-page .ref-link-caption{font-size:14px!important;line-height:1.65!important;color:#64748b!important}.hwc-ref-page .ref-stats{grid-template-columns:repeat(auto-fit,minmax(210px,1fr))!important;gap:16px!important;margin:18px auto!important;max-width:1600px}\n.hwc-ref-page .ref-stat{padding:22px!important;border-radius:18px!important;border:1px solid #eadfca!important;background:linear-gradient(145deg,#fff,#fffaf0)!important;min-height:112px!important}.hwc-ref-page .ref-stat small{font-size:12px!important;color:#64748b!important}.hwc-ref-page .ref-stat b{font-size:clamp(21px,2vw,29px)!important;color:#9a6c12!important;margin-top:12px!important}\n.hwc-ref-page .ref-grid{grid-template-columns:repeat(auto-fit,minmax(270px,1fr))!important;gap:18px!important;max-width:1600px}.hwc-ref-page .ref-menu-card{min-height:120px!important;padding:22px!important;border-radius:18px!important;border:1px solid #e6d8b8!important;background:linear-gradient(135deg,#fff,#fffaf0)!important;box-shadow:0 7px 20px rgba(15,23,42,.05)!important;cursor:pointer!important}\n.hwc-ref-page .ref-menu-card strong{font-size:17px!important;color:#1f2937!important}.hwc-ref-page .ref-menu-card small{font-size:13px!important;color:#64748b!important;line-height:1.5!important}.hwc-ref-page .ref-menu-icon{width:52px!important;height:52px!important;flex-basis:52px!important;border-radius:15px!important;font-size:25px!important;background:#f8edcf!important;color:#946b18!important}\n.hwc-ref-page input,.hwc-ref-page select,.hwc-ref-page textarea{min-height:54px!important;padding:14px 16px!important;border-radius:13px!important;font-size:16px!important;background:#fff!important;color:#202124!important;border:1px solid #cbd5e1!important}.hwc-ref-page label.ref-muted{display:block!important;font-size:14px!important;font-weight:800!important;color:#475569!important;margin:10px 0 8px!important}\n.hwc-ref-page button.ref-btn{min-height:50px!important;padding:13px 22px!important;border-radius:13px!important;font-size:14px!important;font-weight:900!important;background:linear-gradient(135deg,#f5d989,#c99a36)!important;color:#30230b!important}.hwc-ref-page button.ref-btn.secondary{background:#f1f5f9!important;color:#334155!important;border:1px solid #cbd5e1!important}.hwc-ref-page button.ref-btn.danger{background:linear-gradient(135deg,#dc7777,#a72e37)!important;color:#fff!important}\n.hwc-ref-page .ref-search-select-row{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:7px!important;margin:0 0 20px!important}.hwc-ref-page .ref-search-input-row{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;gap:12px!important;align-items:end!important}.hwc-ref-page .ref-search-input-row .ref-search-field{min-width:0!important}\n.hwc-ref-page .ref-table-wrap{border:1px solid #e2e8f0!important;border-radius:15px!important;background:#fff!important}.hwc-ref-page table{min-width:760px!important;font-size:14px!important}.hwc-ref-page th,.hwc-ref-page td{padding:15px 14px!important}.hwc-ref-page th{font-size:13px!important;background:#fbf5e8!important;color:#604710!important}.hwc-ref-page td{font-size:13px!important;color:#273244!important}.hwc-ref-page .ref-pill{font-size:12px!important;padding:6px 11px!important}\n.hwc-ref-page .ref-empty,.hwc-ref-page .ref-loading{padding:32px!important;font-size:15px!important;border-radius:15px!important}.hwc-ref-page .ref-section-label{font-size:14px!important;margin:24px auto 12px!important;max-width:1600px!important}.hwc-ref-page .ref-level-card{padding:20px!important;border-radius:17px!important;background:linear-gradient(145deg,#fff,#fffaf0)!important}.hwc-ref-page .ref-level-card h3{font-size:18px!important}.hwc-ref-page .ref-level-card input{margin:8px 0 12px!important}\n.hwc-ref-page .ref-actions{gap:12px!important;margin:16px 0!important}.hwc-ref-page .ref-info-row{padding:15px 4px!important}.hwc-ref-page .ref-info-row span,.hwc-ref-page .ref-info-row strong{font-size:14px!important}.hwc-ref-page .ref-leader-tabs{gap:12px!important;margin:18px auto!important;max-width:1600px!important}.hwc-ref-page .ref-leader-tabs button{min-height:56px!important;font-size:15px!important}\n@media(max-width:640px){.hwc-ref-page{padding:12px 10px 32px!important}.hwc-ref-page .ref-head{padding:17px!important;gap:10px!important}.hwc-ref-page .ref-head .ref-muted{font-size:13px!important}.hwc-ref-page .ref-card{padding:17px!important;margin:13px auto!important}.hwc-ref-page .ref-search-input-row{grid-template-columns:1fr!important}.hwc-ref-page .ref-search-input-row button{width:100%!important}.hwc-ref-page .ref-menu-card{min-height:105px!important;padding:15px!important}.hwc-ref-page .ref-menu-card strong{font-size:15px!important}.hwc-ref-page .ref-stats{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important}.hwc-ref-page .ref-stat{padding:15px!important;min-height:95px!important}.hwc-ref-page .ref-stat b{font-size:19px!important}.hwc-ref-page .ref-level-row{grid-template-columns:1fr 90px!important}.hwc-ref-page .ref-level-row>*{min-width:0!important}.hwc-ref-page .ref-leader-tabs button{min-width:0!important;flex:1!important}.hwc-ref-page .ref-back{font-size:12px!important;padding:10px 12px!important}}";
try{var qp=new URLSearchParams(window.parent.location.search||window.location.search);var inviteCode=qp.get('ref')||qp.get('referral_code')||qp.get('referral');if(inviteCode&&$('referral'))$('referral').value=inviteCode.trim();}catch(_e){}
var memberRoot=null,adminRoot=null,currentLeader=null,currentLeaderTab='profile',referralSettingsCache=null;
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
 var card=$('memberCard');if(card)card.hidden=true;
 dash&&dash.querySelectorAll('.dash-nav-btn').forEach(function(b){b.classList.toggle('active',b.dataset.tab==='dashboard');});
 loadMemberDashboard();
}
function backMember(){
 var root=memberPage();root.classList.remove('active');
 var main=$('dashboardMain');if(main)main.classList.add('active');
 var card=$('memberCard');if(card)card.hidden=false;
}
async function loadMemberDashboard(){
 var root=memberPage();
 root.innerHTML='<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · MEMBER PROGRAM</div><h2>REFERRAL CENTER</h2><p class="ref-muted">Invite friends and track your referral network.</p></div><button class="ref-back" type="button" data-ref-member-back>← Home</button></div><div class="ref-loading">Loading your referral information…</div>';
 try{
  var d=await rpc('hwc_referral_member_dashboard',{});
  var code=d.referral_code||'';
  var link=window.parent.location.origin+window.parent.location.pathname+'?ref='+encodeURIComponent(code);
  var members=d.members||[],levels=d.levels||[],history=d.history||[];
  root.innerHTML=
   '<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN · MEMBER PROGRAM</div><h2>REFERRAL CENTER</h2><p class="ref-muted">Invite friends, grow your network and follow your HDC rewards.</p></div><button class="ref-back" type="button" data-ref-member-back>← Home</button></div>'+
   '<div class="ref-stats">'+
    '<div class="ref-stat"><small>👥 Total Referrals</small><b>'+num(d.total_referrals,0)+'</b></div>'+
    '<div class="ref-stat"><small>🟢 Active Referrals</small><b>'+num(d.active_referrals,0)+'</b></div>'+
    '<div class="ref-stat"><small>💰 Commission Paid</small><b>'+hdc(d.commission_paid)+'</b></div>'+
    '<div class="ref-stat"><small>⌛ Pending Commission</small><b>'+hdc(d.commission_pending)+'</b></div>'+
   '</div>'+
   '<div class="ref-section-label">YOUR INVITATION LINK</div>'+
   '<div class="ref-card"><h3>🔗 Share your personal link</h3><p class="ref-link-caption">Invite new members using your unique referral link.</p><p class="ref-muted">Your Referral Code: <strong style="color:#f2d17e">'+esc(code||'—')+'</strong></p><div class="ref-link-row"><input id="hwcMemberReferralLink" readonly value="'+esc(link)+'" aria-label="Your referral link"><button class="ref-btn" type="button" data-ref-copy>Copy Link</button></div></div>'+
   '<div class="ref-section-label">COMMISSION LEVELS</div>'+
   '<div class="ref-level-grid">'+
    (levels.map(function(x){return '<div class="ref-level-card"><small>Level '+num(x.level,0)+'</small><b>'+num(x.percent,2)+'%</b><div class="ref-muted">Paid: '+hdc(x.paid)+'</div><div class="ref-muted">Pending: '+hdc(x.pending)+'</div></div>';}).join('')||'<div class="ref-empty">No commission levels configured.</div>')+
   '</div>'+
   '<div class="ref-section-label">YOUR INVITED MEMBERS</div>'+
   '<div class="ref-card"><h3>👥 Referral Network</h3><div class="ref-table-wrap"><table><thead><tr><th>Member</th><th>Level</th><th>Active Positions</th><th>Staked HDC</th></tr></thead><tbody>'+
    (members.map(function(x){return '<tr><td>'+esc((x.first_name||'')+' '+(x.last_name||''))+'<div class="ref-muted">'+esc(x.referral_code||'')+'</div></td><td><span class="ref-pill">Level '+num(x.level,0)+'</span></td><td>'+num(x.active_positions,0)+'</td><td>'+hdc(x.stake_total)+'</td></tr>';}).join('')||'<tr><td colspan="4" class="ref-empty">No invited members yet.</td></tr>')+
   '</tbody></table></div></div>'+
   '<div class="ref-section-label">REWARD ACTIVITY</div>'+
   '<div class="ref-card"><h3>📊 Commission History</h3><div class="ref-table-wrap"><table><thead><tr><th>Date</th><th>Member</th><th>Level</th><th>Reward</th></tr></thead><tbody>'+
    (history.map(function(x){return '<tr><td>'+esc(x.payment_date||'—')+'</td><td>'+esc(x.staker_name||'Member')+'</td><td>Level '+num(x.level,0)+'</td><td><strong style="color:#9fe0b0">'+hdc(x.amount)+'</strong></td></tr>';}).join('')||'<tr><td colspan="4" class="ref-empty">No commission payments yet.</td></tr>')+
   '</tbody></table></div></div>';
 }catch(e){
  root.innerHTML='<div class="ref-head"><div><div class="ref-kicker">HEWAD COIN</div><h2>REFERRAL CENTER</h2><p class="ref-muted">Your personal invitation dashboard.</p></div><button class="ref-back" type="button" data-ref-member-back>← Home</button></div><div class="ref-empty">Unable to load referral information: '+esc(e.message||e)+'</div>';
 }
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
 var items=[['leaders','♙','Referral Leaders','Search and view complete leader profiles and referral performance'],['blocked','⊘','Blocked Leaders','View blocked leaders and restore their referral status'],['commission','⇧','Level & Commission Control','Edit level percentages, ON/OFF status and add new levels'],['stats','▥','All Statistics','Review total referral activity and commission statistics'],['settings','⚙','Referral Settings','Manage the global referral program settings']];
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
 root.innerHTML=adminHeader('👑 Referral Leaders','Search for a leader using one identifier. Select the search type first, then enter the value in the separate search row.')+
 '<div class="ref-card"><h3>🔎 Find a Referral Leader</h3><div class="ref-search-select-row"><label class="ref-muted" for="hwcRefLeaderSearchType">① Select Search Type</label><select id="hwcRefLeaderSearchType">'+options.map(function(x){return '<option value="'+x[0]+'">'+x[1]+'</option>';}).join('')+'</select></div><div class="ref-search-input-row"><div class="ref-search-field"><label class="ref-muted" for="hwcRefLeaderSearch">② Enter Search Information</label><input id="hwcRefLeaderSearch" autocomplete="off" placeholder="Type the selected name, ID or number" value="'+esc(term)+'"></div><button class="ref-btn" type="button" data-ref-search-leaders>🔍 SEARCH</button></div></div>'+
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
  (levels.map(function(x){return '<div class="ref-level-card"><h3>LEVEL '+num(x.level,0)+'</h3><label class="ref-muted" for="hwcRefPct'+x.level+'">Commission Percentage (%)</label><input type="number" min="0" max="100" step="0.0001" id="hwcRefPct'+x.level+'" value="'+esc(x.percent)+'"><label class="ref-switch"><input type="checkbox" id="hwcRefOn'+x.level+'" '+(x.enabled?'checked':'')+'>'+(x.enabled?'ON':'OFF')+'</label><button class="ref-btn" type="button" data-ref-save-level="'+x.level+'">SAVE LEVEL</button></div>';}).join('')||'<p class="ref-empty">No commission levels configured.</p>')+'</div>'+
  '<div class="ref-card"><button class="ref-btn" type="button" data-ref-add-level>＋ ADD LEVEL '+nextLevel+'</button><div id="hwcRefAddLevel" hidden><h3 style="margin-top:14px">LEVEL '+nextLevel+'</h3><p class="ref-muted">The next level number is generated automatically.</p><label class="ref-muted" for="hwcRefNewPct">Commission Percentage (%)</label><input type="number" min="0" max="100" step="0.0001" id="hwcRefNewPct" value="0"><label class="ref-switch"><input type="checkbox" id="hwcRefNewEnabled" checked><span data-ref-level-state>ON</span></label><button class="ref-btn" type="button" data-ref-create-level>SAVE LEVEL '+nextLevel+'</button></div></div>'+
  '<div class="ref-card"><h3>Commission Distribution</h3><label class="ref-switch"><input type="checkbox" id="hwcRefDistributionEnabled" '+(d.distribution_enabled?'checked':'')+'> Daily Distribution ON</label><p class="ref-muted">This existing distribution setting is retained. It does not change the 360-day staking rule.</p><label class="ref-muted" for="hwcRefDays">Distribution Days (1–360)</label><input id="hwcRefDays" type="number" min="1" max="360" step="1" value="'+num(d.distribution_days,0)+'"><div class="ref-alert">New settings apply to newly created referral commission schedules. Existing schedules retain their saved configuration.</div><button class="ref-btn" type="button" data-ref-save-settings>Save Distribution Settings</button></div></div>';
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
 if(t.hasAttribute('data-ref-copy')){var inp=$('hwcMemberReferralLink');if(inp){inp.select();if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(inp.value).then(function(){say('Referral link copied.');}).catch(function(){document.execCommand('copy');say('Referral link copied.');});else{document.execCommand('copy');say('Referral link copied.');}}return;}
 if(t.hasAttribute('data-ref-member-back')){backMember();return;}
 if(adminRoot&&adminRoot.contains(t)){
  if(t.hasAttribute('data-ref-admin-home')){adminRoot.hidden=true;adminRoot.style.display='none';var h=$('adminHome');if(h){h.hidden=false;h.style.display='block';}return;}
  if(t.hasAttribute('data-ref-admin-menu')){showAdminHome();return;}
  if(t.hasAttribute('data-ref-admin-page')){showAdminSection(t.getAttribute('data-ref-admin-page'));return;}
  if(t.hasAttribute('data-ref-search-leaders')){renderLeaders(adminRoot,$('hwcRefLeaderSearchType').value,$('hwcRefLeaderSearch').value.trim());return;}
  if(t.hasAttribute('data-ref-leader-tab')){renderLeaderDetail(adminRoot,currentLeader,t.getAttribute('data-ref-leader-tab'));return;}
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