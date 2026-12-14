/* HEWAD COIN — approved four-step KYC flow and verification gates */
(function () {
  'use strict';
  // Restore public aliases when the initialized module is requested again.
  if (window.__hwcKycFourStepInitialized) {
    if (typeof window.__hwcKycOpen === 'function') {
      window.renderHwcKycFlow = window.__hwcKycOpen;
      window.openHwcKyc = window.__hwcKycOpen;
    }
    return;
  }
  let overlay = document.getElementById('kycScreen');
  // Create the overlay even when this script executes in the document head.
  // A detached overlay is safe to initialize now and is attached once body exists.
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'kycScreen';
    overlay.hidden = true;
    if (document.body) document.body.appendChild(overlay);
    else document.addEventListener('DOMContentLoaded', function () {
      if (!overlay.isConnected && document.body) document.body.appendChild(overlay);
    }, {once:true});
  }
  const countryCodes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
  const regionNames = (() => { try { if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') return new Intl.DisplayNames(['en'], {type:'region'}); } catch (error) { console.warn('Country-name localization unavailable; using ISO codes.', error); } return {of: code => ({AF:'Afghanistan',AL:'Albania',DZ:'Algeria',AR:'Argentina',AU:'Australia',AT:'Austria',BD:'Bangladesh',BE:'Belgium',BR:'Brazil',CA:'Canada',CN:'China',DK:'Denmark',EG:'Egypt',FI:'Finland',FR:'France',DE:'Germany',IN:'India',ID:'Indonesia',IR:'Iran',IQ:'Iraq',IT:'Italy',JP:'Japan',JO:'Jordan',KW:'Kuwait',MY:'Malaysia',NP:'Nepal',NL:'Netherlands',NZ:'New Zealand',NG:'Nigeria',NO:'Norway',OM:'Oman',PK:'Pakistan',QA:'Qatar',RU:'Russia',SA:'Saudi Arabia',SG:'Singapore',ZA:'South Africa',ES:'Spain',SE:'Sweden',CH:'Switzerland',TR:'Turkey',AE:'United Arab Emirates',GB:'United Kingdom',US:'United States',YE:'Yemen'}[code] || code)}; })();
  const countries = countryCodes.map(code=>regionNames.of(code)).filter(Boolean).sort((a,b)=>a.localeCompare(b));
  const countryCodeFor = name => countryCodes.find(code=>regionNames.of(code).toLowerCase()===String(name||'').trim().toLowerCase());
  const flagForCountry = name => { const code=countryCodeFor(name); return code ? String.fromCodePoint(...[...code].map(ch=>127397+ch.charCodeAt(0))) : ''; };
  const dialCodes = {'Afghanistan':'+93','Pakistan':'+92','India':'+91','Iran':'+98','United Arab Emirates':'+971','Saudi Arabia':'+966','Turkey':'+90','United States':'+1','United Kingdom':'+44','Canada':'+1','Australia':'+61','Germany':'+49','France':'+33','China':'+86','Russia':'+7','Qatar':'+974','Kuwait':'+965','Oman':'+968','Bahrain':'+973','Malaysia':'+60','Indonesia':'+62','Bangladesh':'+880','Nepal':'+977'};
  const countryFlags = {'Afghanistan':'🇦🇫','Pakistan':'🇵🇰','India':'🇮🇳','Iran':'🇮🇷','United Arab Emirates':'🇦🇪','Saudi Arabia':'🇸🇦','Turkey':'🇹🇷','United States':'🇺🇸','United Kingdom':'🇬🇧','Canada':'🇨🇦','Australia':'🇦🇺','Germany':'🇩🇪','France':'🇫🇷','China':'🇨🇳','Russia':'🇷🇺','Qatar':'🇶🇦','Kuwait':'🇰🇼','Oman':'🇴🇲','Bahrain':'🇧🇭','Malaysia':'🇲🇾','Indonesia':'🇮🇩','Bangladesh':'🇧🇩','Nepal':'🇳🇵'};
  const provinces = ['Badakhshan','Badghis','Baghlan','Balkh','Bamyan','Daykundi','Farah','Faryab','Ghazni','Ghor','Helmand','Herat','Jowzjan','Kabul','Kandahar','Kapisa','Khost','Kunar','Kunduz','Laghman','Logar','Nangarhar','Nimroz','Nuristan','Paktia','Paktika','Panjshir','Parwan','Samangan','Sar-e Pol','Takhar','Uruzgan','Wardak','Zabul'];
  const state = {type:'',step:1,values:{},files:{},previewUrls:{},submitting:false,editing:false,opening:false};
  function clearKycFiles(){Object.values(state.previewUrls).forEach(url=>URL.revokeObjectURL(url));state.files={};state.previewUrls={};}
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const status = () => String(window.HEWAD_KYC_STATUS || 'not_verified');
  const isApproved = () => status() === 'approved';
  // Publish the opener before optional page enhancements run.
  window.__hwcKycOpen = openKyc;
  window.renderHwcKycFlow = window.__hwcKycOpen;
  window.openHwcKyc = window.__hwcKycOpen;

  const style = document.createElement('style');
  style.id = 'hwc-kyc-four-step-styles';
  style.textContent = '#kycScreen{z-index:100000;padding:12px 10px;align-items:flex-start;background:rgba(2,7,8,.82);backdrop-filter:blur(7px)}#kycScreen .hwc-kyc-premium-panel{width:min(100%,520px);padding:15px 14px 18px;border:1px solid #d3b45d;border-radius:20px;background:var(--hwc-card,#151a20);color:var(--hwc-text,#f4f1e9);box-shadow:0 22px 70px #0009}.hwc-kyc-topline{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}.hwc-kyc-topline b{font-size:11px;letter-spacing:1.6px;color:#d9b75c}.hwc-kyc-home{border:0;background:transparent;color:#d9b75c;font-size:11px;font-weight:800;padding:6px 0}.hwc-kyc-green-card{min-height:112px;border-radius:15px;padding:13px 15px;background:linear-gradient(135deg,#176044,#0c382b 72%,#102b24);color:#fff;box-shadow:inset 0 1px #ffffff30,0 8px 20px #0003}.hwc-kyc-green-card h3{margin:0 0 5px;color:#fff;font-size:16px;letter-spacing:0}.hwc-kyc-green-card p{margin:0;color:#dcece4;font-size:10px;line-height:1.5}.hwc-kyc-steps{display:flex;align-items:center;gap:7px;margin-top:12px}.hwc-kyc-steps span{width:23px;height:23px;flex:0 0 23px;border-radius:50%;display:grid;place-items:center;background:#ffffff25;color:#fff;font-size:10px;font-weight:900}.hwc-kyc-steps span.active{background:#f2c94c;color:#1b1b1b}.hwc-kyc-steps span.complete{background:#25a66b;color:#fff}.hwc-kyc-steps i{height:2px;flex:1;background:#ffffff35}.hwc-kyc-body{padding:12px 2px 0}.hwc-kyc-body h4{margin:3px 0 8px;font-size:14px;color:var(--hwc-text,#f4f1e9)}.hwc-kyc-help{margin:0 0 10px;color:var(--hwc-muted,#aab1bc);font-size:10px;line-height:1.55}.hwc-kyc-body label{display:block;margin:10px 0;color:var(--hwc-text,#e8e8e8);font-size:11px;font-weight:750}.hwc-kyc-body input,.hwc-kyc-body select{box-sizing:border-box;width:100%;margin-top:5px;padding:11px 12px;border:1px solid var(--hwc-border,#454b55);border-radius:10px;background:var(--hwc-input-bg,#10151b);color:var(--hwc-text,#fff);font:inherit;font-size:12px}.hwc-kyc-body input[type=file]{padding:9px;font-size:10px}.hwc-kyc-file-camera,.hwc-kyc-file-gallery{display:none!important}.hwc-kyc-photo-grid{display:grid;grid-template-columns:1fr!important;gap:16px}.hwc-kyc-photo{width:100%;box-sizing:border-box;padding:16px;border:1px solid #b99743;border-radius:16px;background:linear-gradient(145deg,#c9a33a12,#c9a33a05)}.hwc-kyc-photo b{font-size:14px;margin-bottom:10px}.hwc-kyc-photo small{font-size:11px;min-height:0}.hwc-kyc-photo-preview{display:flex;align-items:center;justify-content:center;width:100%;height:230px;margin:10px 0 12px;overflow:hidden;border:1px dashed #a78a42;border-radius:13px;background:#0c1218;color:var(--hwc-muted,#aab1bc)}.hwc-kyc-photo-preview img{display:block;width:100%;height:100%;object-fit:contain}.hwc-kyc-photo-actions button{min-height:46px;font-size:12px}.hwc-country-suggestions{display:grid;gap:5px;margin-top:6px;max-height:190px;overflow:auto}.hwc-country-suggestions button{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:1px solid var(--hwc-border,#454b55);border-radius:9px;background:var(--hwc-card-2,#1c232b);color:var(--hwc-text,#fff);text-align:left;font-size:12px}.hwc-country-flag{font-size:20px}.hwc-kyc-photo{min-width:0;padding:10px 7px;border:1px dashed #a78a42;border-radius:11px;background:#c9a33a0b}.hwc-kyc-photo b{display:block;margin-bottom:5px;font-size:10px;color:#d8b85d}.hwc-kyc-photo small{display:block;min-height:26px;color:var(--hwc-muted,#aab1bc);font-size:9px;line-height:1.35}.hwc-kyc-actions{display:flex;gap:9px;margin-top:15px}.hwc-kyc-actions button{flex:1;min-width:0;border:0;border-radius:11px;padding:12px 9px;font-size:11px;font-weight:900;cursor:pointer}.hwc-kyc-yellow{background:linear-gradient(135deg,#ffe28a,#d6a52c);color:#241b08;box-shadow:0 5px 14px #c99b2933}.hwc-kyc-back{background:transparent;border:1px solid var(--hwc-border,#454b55)!important;color:var(--hwc-text,#e9e9e9)}.hwc-kyc-choice{display:flex;align-items:center;gap:12px;width:100%;margin:10px 0;padding:14px;border:1px solid var(--hwc-border,#414751);border-radius:14px;background:var(--hwc-card-2,#1c232b);color:var(--hwc-text,#fff);text-align:left}.hwc-kyc-choice-icon{width:48px;height:48px;flex:0 0 48px;display:grid;place-items:center;border-radius:13px;background:#c69b2b20;color:#e3c16a;font-size:25px}.hwc-kyc-choice-copy{flex:1;min-width:0}.hwc-kyc-choice-copy b{display:block;font-size:12px}.hwc-kyc-choice-copy small{display:block;margin-top:4px;color:var(--hwc-muted,#aab1bc);font-size:10px}.hwc-kyc-choice-count{font-size:9px;color:#d8b75c;font-weight:800}.hwc-kyc-review{display:grid;gap:7px}.hwc-kyc-review-row{display:flex;justify-content:space-between;gap:10px;padding:9px 10px;border:1px solid var(--hwc-border,#414751);border-radius:9px;font-size:10px}.hwc-kyc-review-row span{color:var(--hwc-muted,#aab1bc)}.hwc-kyc-review-row b{max-width:62%;text-align:right;overflow-wrap:anywhere}.hwc-kyc-status{padding:20px 12px;text-align:center;border:1px solid #c59a3c55;border-radius:14px;background:#c59a3c0d}.hwc-kyc-status strong{display:block;margin-bottom:7px;color:#e4c56d;font-size:15px}.hwc-kyc-status p{margin:0;color:var(--hwc-muted,#aab1bc);font-size:11px;line-height:1.6}.hwc-country-dial{min-width:42px;height:27px;padding:0 9px;display:inline-flex;align-items:center;justify-content:center;border-radius:7px;border:1px solid #f1d27a;background:linear-gradient(135deg,#f9e5a0,#b17b13 50%,#fff0ac);color:#251a08;font-size:10px;font-weight:900}.hwc-copy[hidden]{display:none!important}body.theme-light #kycScreen .hwc-kyc-premium-panel{background:#fff;color:#202630}body.theme-light .hwc-kyc-body h4,body.theme-light .hwc-kyc-body label{color:#202630}body.theme-light .hwc-kyc-body input,body.theme-light .hwc-kyc-body select{background:#f7f8fa;color:#202630;border-color:#d9dde4}body.theme-light .hwc-kyc-choice{background:#f8f9fb;color:#202630;border-color:#e0e3e8}body.theme-light .hwc-kyc-review-row{border-color:#e0e3e8}@media(max-width:370px){.hwc-kyc-photo-grid{grid-template-columns:1fr!important}.hwc-kyc-photo small{min-height:0}.hwc-kyc-green-card{min-height:106px}.hwc-kyc-photo-preview{height:210px}}#kycScreen{position:fixed!important;inset:0!important;width:100vw;height:100vh;height:100dvh;padding:0!important;align-items:stretch!important;justify-content:stretch!important;overflow-y:auto;overflow-x:hidden}#kycScreen .hwc-kyc-premium-panel{box-sizing:border-box;width:100%!important;max-width:none!important;min-height:100vh;min-height:100dvh;height:auto;border:0;border-radius:0;padding:calc(14px + env(safe-area-inset-top)) 16px calc(18px + env(safe-area-inset-bottom));box-shadow:none;overflow:visible}.hwc-kyc-topline{flex:0 0 auto}.hwc-kyc-green-card{width:100%;box-sizing:border-box}.hwc-kyc-step-help{margin-top:12px;padding:12px 14px;border:1px solid var(--hwc-border,#414751);border-radius:12px;background:var(--hwc-card-2,#1c232b)}.hwc-kyc-step-help b{display:block;margin-bottom:5px;color:#d8b75c;font-size:12px}.hwc-kyc-step-help p{margin:0;color:var(--hwc-muted,#aab1bc);font-size:11px;line-height:1.65}.hwc-kyc-photo-actions{display:flex;gap:7px;margin-top:9px}.hwc-kyc-photo-actions button{flex:1;padding:9px 6px;border:1px solid #b99743;border-radius:9px;background:#c69b2b18;color:var(--hwc-text,#fff);font-size:10px;font-weight:800}.hwc-kyc-photo small.hwc-uploaded{color:#39b979;font-weight:800}.hwc-kyc-photo small.hwc-uploaded:before{content:"✓ ";font-size:14px}.hwc-kyc-review-photo{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid var(--hwc-border,#414751);border-radius:10px}.hwc-kyc-review-photo img{width:58px;height:58px;object-fit:cover;border-radius:8px;background:#222}.hwc-kyc-review-photo b{font-size:10px;overflow-wrap:anywhere}.hwc-kyc-confirm{display:flex!important;align-items:flex-start;gap:9px;padding:12px;border:1px solid #299a66;border-radius:10px;background:#16834b12;font-size:11px!important;line-height:1.5}.hwc-kyc-confirm input{width:18px!important;height:18px!important;flex:0 0 18px;margin:0!important;accent-color:#25a66b}.hwc-kyc-submit{background:linear-gradient(135deg,#25a66b,#117448);color:#fff;box-shadow:0 5px 14px #16834b33}.hwc-kyc-edit{background:transparent;border:1px solid #d3b45d!important;color:#d8b75c}.hwc-kyc-edit-options{display:grid;grid-template-columns:1fr;gap:8px;margin-top:12px}.hwc-kyc-edit-options button{padding:12px;border:1px solid var(--hwc-border,#454b55);border-radius:10px;background:var(--hwc-card-2,#1c232b);color:var(--hwc-text,#fff);font-weight:800;text-align:right}@media(min-width:700px){#kycScreen .hwc-kyc-premium-panel{padding-left:clamp(24px,6vw,90px);padding-right:clamp(24px,6vw,90px)}.hwc-kyc-body,.hwc-kyc-step-help{max-width:1100px;width:100%;margin-left:auto;margin-right:auto}.hwc-kyc-green-card{max-width:1100px;margin-left:auto;margin-right:auto}.hwc-kyc-photo-grid{grid-template-columns:1fr!important}.hwc-kyc-photo-preview{height:300px}}';
  style.textContent += '#kycScreen #hwcCountryFlagPreview,.hwc-country-flag{display:none!important}.hwc-kyc-body input.hwc-kyc-invalid,.hwc-kyc-body select.hwc-kyc-invalid{border:1px solid #ef4444!important;box-shadow:0 0 0 2px #ef444433!important;background:#2b1114!important}.hwc-kyc-body label.hwc-kyc-label-invalid{color:#ff7777!important}.hwc-kyc-error-hint{display:block!important;color:#ff6868!important;font-size:10px!important;font-weight:850!important;margin-top:5px!important;text-align:right!important}.hwc-kyc-celebration{position:relative;overflow:hidden;text-align:center;padding:22px 14px;margin-bottom:12px;border:1px solid rgba(255,196,0,.35);border-radius:16px;background:rgba(255,196,0,.07)}.hwc-kyc-party{font-size:38px;display:block;margin-bottom:8px}.hwc-kyc-confirm.hwc-kyc-confirm-invalid{display:block!important;padding:10px!important;border:1px solid #ef4444!important;border-radius:10px!important;background:#3b1115!important;box-shadow:0 0 0 2px #ef444433!important}.hwc-kyc-confirm-error{display:block!important;color:#ff6868!important;font-size:11px!important;font-weight:900!important;margin-top:7px!important;text-align:right!important;direction:ltr!important}.hwc-kyc-confirm-invalid:after{content:"← د تایید نښه حتمي ده";display:block;color:#ff7777;font-size:10px;font-weight:900;margin-top:6px}.hwc-kyc-confirm-invalid input[type=checkbox]{accent-color:#ef4444!important;outline:2px solid #ef4444!important;outline-offset:2px;border-radius:4px}.hwc-kyc-photo.hwc-kyc-photo-invalid{border-color:#ef4444!important;box-shadow:0 0 0 2px #ef444433!important}.hwc-kyc-photo-invalid:after{content:"دا عکس اړین دی";display:block;color:#ff6868;font-size:11px;font-weight:900;margin-top:8px;text-align:right}';
  style.textContent += '.hwc-kyc-choose-image{display:flex;flex-direction:column;gap:4px;margin-top:10px;padding:10px 11px;border:1px solid #b99743;border-radius:9px;background:#c69b2b0d}.hwc-kyc-choose-image strong{font-size:12px;color:var(--hwc-text,#fff)}.hwc-kyc-choose-image span{font-size:10px;color:var(--hwc-muted,#aab1bc)}.hwc-kyc-photo-preview-small{height:104px!important;margin:8px 0!important;border-style:solid!important}.hwc-kyc-photo-preview-small img{object-fit:contain!important}.hwc-kyc-photo-actions button{min-height:30px!important;padding:6px 8px!important;font-size:10px!important;border-radius:8px!important}.hwc-kyc-photo-actions{gap:7px!important;margin-top:8px!important}';
  style.textContent += '#kycScreen{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-height:100%!important;max-height:100%!important;padding:0!important;z-index:20!important;display:flex;align-items:stretch!important;justify-content:stretch!important;overflow-x:hidden!important;overflow-y:auto!important;background:var(--app-bg,var(--hwc-bg,#090909))!important;backdrop-filter:none!important;-webkit-overflow-scrolling:touch;overscroll-behavior:contain!important}#kycScreen .hwc-kyc-premium-panel{box-sizing:border-box;width:100%!important;max-width:none!important;min-width:0!important;min-height:100%!important;height:auto!important;max-height:none!important;margin:0!important;padding:14px 16px calc(18px + env(safe-area-inset-bottom))!important;border:0!important;border-radius:0!important;box-shadow:none!important;overflow:visible!important;background:var(--app-bg,var(--hwc-card,#151a20))!important}.hwc-kyc-topline{position:sticky;top:0;z-index:5;margin:0 -16px 16px!important;padding:10px 16px!important;background:var(--app-bg,#090909)!important;border-bottom:1px solid var(--app-line,rgba(217,170,61,.28))}.hwc-kyc-body{box-sizing:border-box;width:100%!important;max-width:100%!important;margin:0 auto!important;padding:12px 0 20px!important}.hwc-kyc-body h4{font-size:clamp(19px,4vw,24px)!important;line-height:1.4!important;margin:8px 0 12px!important}.hwc-kyc-help{font-size:14px!important;line-height:1.7!important;margin-bottom:16px!important}.hwc-kyc-choice{box-sizing:border-box;min-height:126px!important;width:100%!important;margin:14px 0!important;padding:20px!important;gap:16px!important;border:1px solid #d3b45d!important;border-radius:20px!important;background:linear-gradient(135deg,#1d3028,#17232a 58%,#292315)!important;box-shadow:0 10px 26px #0004,inset 0 1px #ffffff20!important}.hwc-kyc-choice-icon{width:70px!important;height:70px!important;flex-basis:70px!important;border-radius:18px!important;background:linear-gradient(135deg,#f6d77b,#b88722)!important;color:#211807!important;font-size:38px!important;box-shadow:0 5px 16px #0004!important}.hwc-kyc-choice-copy b{font-size:clamp(17px,4vw,21px)!important;line-height:1.5!important}.hwc-kyc-choice-copy small{font-size:13px!important;line-height:1.6!important;margin-top:6px!important}.hwc-kyc-choice-count{font-size:12px!important;white-space:nowrap!important}.hwc-kyc-step-help{max-width:100%!important;width:100%!important}.hwc-kyc-green-card{max-width:100%!important;width:100%!important;min-height:130px!important;padding:18px!important}.hwc-kyc-green-card h3{font-size:20px!important}.hwc-kyc-green-card p{font-size:13px!important}.hwc-kyc-steps span{width:30px!important;height:30px!important;flex-basis:30px!important;font-size:13px!important}.hwc-kyc-body label{font-size:14px!important;margin:14px 0!important}.hwc-kyc-body input,.hwc-kyc-body select{font-size:16px!important;min-height:48px!important;padding:13px!important}.hwc-kyc-actions{position:sticky;bottom:0;z-index:4;padding:12px 0 calc(10px + env(safe-area-inset-bottom));margin:18px 0 0!important;background:linear-gradient(180deg,transparent,var(--app-bg,#090909) 22%)!important}.hwc-kyc-actions button{min-height:50px!important;font-size:14px!important}.hwc-kyc-status{padding:24px 16px!important}.hwc-kyc-status strong{font-size:19px!important}.hwc-kyc-status p{font-size:14px!important;line-height:1.8!important}@media(min-width:700px){#kycScreen .hwc-kyc-premium-panel{padding-left:clamp(24px,7vw,110px)!important;padding-right:clamp(24px,7vw,110px)!important}.hwc-kyc-choice{max-width:100%!important}.hwc-kyc-photo-grid{grid-template-columns:1fr!important}}@media(max-width:390px){.hwc-kyc-choice{min-height:112px!important;padding:14px!important;gap:11px!important}.hwc-kyc-choice-icon{width:58px!important;height:58px!important;flex-basis:58px!important;font-size:31px!important}.hwc-kyc-choice-count{font-size:10px!important}}';
  style.textContent += '#kycScreen{position:absolute!important;top:calc(58px + env(safe-area-inset-top))!important;bottom:calc(67px + env(safe-area-inset-bottom))!important;left:0!important;right:0!important;inset:calc(58px + env(safe-area-inset-top)) 0 calc(67px + env(safe-area-inset-bottom)) 0!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important;padding:0!important;z-index:1002!important;display:flex!important;align-items:stretch!important;justify-content:stretch!important;overflow:hidden!important;background:var(--app-bg,#090909)!important;backdrop-filter:none!important}#kycScreen .hwc-kyc-premium-panel{display:flex!important;flex-direction:column!important;box-sizing:border-box!important;width:100%!important;height:100%!important;min-height:0!important;max-height:100%!important;max-width:none!important;margin:0!important;padding:8px 12px calc(8px + env(safe-area-inset-bottom))!important;overflow:hidden!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:var(--app-bg,#090909)!important}.hwc-kyc-topline{flex:0 0 36px!important;min-height:36px!important;margin:0 -12px 6px!important;padding:5px 12px!important;position:relative!important;top:auto!important}.hwc-kyc-topline b{font-size:11px!important}.hwc-kyc-home{font-size:12px!important;padding:5px 8px!important}.hwc-kyc-green-card{flex:0 0 auto!important;min-height:66px!important;height:66px!important;padding:8px 12px!important;margin:0!important;border-radius:12px!important}.hwc-kyc-green-card h3{font-size:16px!important;margin:0 0 2px!important}.hwc-kyc-green-card p{font-size:10px!important;line-height:1.25!important}.hwc-kyc-steps{margin-top:5px!important;gap:5px!important}.hwc-kyc-steps span{width:21px!important;height:21px!important;flex-basis:21px!important;font-size:10px!important}.hwc-kyc-step-help{display:none!important}.hwc-kyc-body{flex:1 1 auto!important;min-height:0!important;max-height:none!important;width:100%!important;max-width:none!important;margin:0!important;padding:7px 0 0!important;overflow:hidden!important;display:flex!important;flex-direction:column!important}.hwc-kyc-body h4{flex:0 0 auto!important;font-size:17px!important;line-height:1.3!important;margin:3px 0 7px!important}.hwc-kyc-body .hwc-kyc-help{font-size:10px!important;line-height:1.35!important;margin:0 0 5px!important}.hwc-kyc-body form{flex:1 1 auto!important;min-height:0!important;height:100%!important;display:flex!important;flex-direction:column!important;overflow:hidden!important}.hwc-kyc-body form>label:not(.hwc-kyc-confirm){width:100%!important;min-width:0!important;margin:4px 0!important;font-size:11px!important;line-height:1.2!important}.hwc-kyc-body form>label:not(.hwc-kyc-confirm) input,.hwc-kyc-body form>label:not(.hwc-kyc-confirm) select{height:36px!important;min-height:36px!important;margin-top:3px!important;padding:6px 9px!important;font-size:14px!important;border-radius:8px!important}.hwc-kyc-body form:has(input[name="document_number"])>label:not(.hwc-kyc-confirm),.hwc-kyc-body form:has(input[name="country"])>label:not(.hwc-kyc-confirm){width:calc(50% - 5px)!important;display:inline-flex!important;flex-direction:column!important;vertical-align:top!important;margin-inline-end:5px!important}.hwc-kyc-body form:has(input[name="document_number"])>h4,.hwc-kyc-body form:has(input[name="country"])>h4{margin-bottom:5px!important}.hwc-kyc-photo-grid{flex:1 1 auto!important;min-height:0!important;display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-template-rows:repeat(2,minmax(0,1fr))!important;gap:7px!important;overflow:hidden!important}.hwc-kyc-photo{min-height:0!important;min-width:0!important;padding:7px!important;display:flex!important;flex-direction:column!important;justify-content:space-between!important;overflow:hidden!important;border-radius:10px!important}.hwc-kyc-photo b{font-size:11px!important;margin:0 0 3px!important}.hwc-kyc-photo small{font-size:9px!important;min-height:0!important;line-height:1.2!important}.hwc-kyc-choose-image{margin-top:4px!important;padding:5px!important;gap:2px!important}.hwc-kyc-choose-image strong{font-size:10px!important}.hwc-kyc-choose-image span{font-size:8px!important}.hwc-kyc-photo-preview-small{height:42px!important;min-height:42px!important;margin:4px 0!important}.hwc-kyc-photo-actions{margin-top:4px!important;gap:4px!important}.hwc-kyc-photo-actions button{min-height:29px!important;padding:4px!important;font-size:9px!important}.hwc-kyc-review{flex:1 1 auto!important;min-height:0!important;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-auto-rows:minmax(25px,auto)!important;gap:4px!important;overflow:hidden!important}.hwc-kyc-review-row{min-width:0!important;padding:5px 6px!important;gap:3px!important;font-size:9px!important;display:flex!important;flex-direction:column!important;justify-content:center!important;overflow:hidden!important}.hwc-kyc-review-row span,.hwc-kyc-review-row b{max-width:100%!important;text-align:right!important;font-size:9px!important;line-height:1.15!important}.hwc-kyc-review-photo{min-width:0!important;padding:3px!important;gap:4px!important;overflow:hidden!important}.hwc-kyc-review-photo img{width:28px!important;height:28px!important;flex:0 0 28px!important}.hwc-kyc-review-photo b{font-size:8px!important;line-height:1.1!important}.hwc-kyc-body form>.hwc-kyc-help{display:none!important}.hwc-kyc-confirm{flex:0 0 auto!important;margin:5px 0!important;padding:6px!important;font-size:9px!important;line-height:1.25!important}.hwc-kyc-confirm input{width:15px!important;height:15px!important;flex-basis:15px!important}.hwc-kyc-actions{flex:0 0 auto!important;position:static!important;display:flex!important;gap:7px!important;margin:6px 0 0!important;padding:6px 0 calc(5px + env(safe-area-inset-bottom))!important;background:var(--app-bg,#090909)!important}.hwc-kyc-actions button{min-height:39px!important;padding:7px 8px!important;font-size:11px!important;border-radius:9px!important}.hwc-kyc-choice-body{justify-content:center!important;gap:12px!important;padding:10px 0!important}.hwc-kyc-choice-body h4{font-size:22px!important;margin-bottom:0!important}.hwc-kyc-choice-body>.hwc-kyc-help{font-size:13px!important;line-height:1.5!important;margin:0 0 5px!important}.hwc-kyc-choice{flex:1 1 0!important;min-height:125px!important;max-height:190px!important;margin:0!important;padding:18px!important;border-radius:18px!important}.hwc-kyc-choice-icon{width:66px!important;height:66px!important;flex-basis:66px!important;font-size:35px!important}.hwc-kyc-choice-copy b{font-size:18px!important}.hwc-kyc-choice-copy small{font-size:12px!important}.hwc-kyc-choice-count{font-size:11px!important}.hwc-kyc-status{flex:1 1 auto!important;display:flex!important;flex-direction:column!important;justify-content:center!important;margin-top:10px!important}.hwc-kyc-body:has(.hwc-kyc-status){justify-content:center!important}@media(max-height:680px){#kycScreen .hwc-kyc-premium-panel{padding-top:4px!important}.hwc-kyc-topline{flex-basis:30px!important;min-height:30px!important;margin-bottom:4px!important}.hwc-kyc-green-card{height:56px!important;min-height:56px!important;padding:5px 10px!important}.hwc-kyc-green-card h3{font-size:14px!important}.hwc-kyc-steps{margin-top:2px!important}.hwc-kyc-steps span{width:18px!important;height:18px!important;flex-basis:18px!important}.hwc-kyc-body{padding-top:4px!important}.hwc-kyc-body h4{font-size:15px!important;margin:2px 0 4px!important}.hwc-kyc-body form>label:not(.hwc-kyc-confirm){margin:2px 0!important;font-size:10px!important}.hwc-kyc-body form>label:not(.hwc-kyc-confirm) input{height:31px!important;min-height:31px!important;padding:4px 7px!important}.hwc-kyc-photo{padding:5px!important}.hwc-kyc-photo-preview-small{height:32px!important;min-height:32px!important}.hwc-kyc-actions button{min-height:34px!important}}@media(max-width:390px){.hwc-kyc-choice{padding:13px!important;gap:9px!important}.hwc-kyc-choice-icon{width:56px!important;height:56px!important;flex-basis:56px!important;font-size:29px!important}.hwc-kyc-choice-copy b{font-size:16px!important}.hwc-kyc-choice-copy small{font-size:10px!important}.hwc-kyc-review{grid-template-columns:repeat(2,minmax(0,1fr))!important}}';
  document.head.appendChild(style);

  function closeKyc(goHome) {
    overlay.hidden = true; overlay.removeAttribute('data-hwc-back-route'); overlay.innerHTML = ''; document.body.style.overflow = '';
    if (goHome !== false) {
      document.querySelectorAll('#dashboard .dash-subpage').forEach(el=>el.classList.remove('active'));
      const home=document.getElementById('dashboardMain'); if(home)home.classList.add('active');
      const card=document.getElementById('memberCard'); if(card)card.hidden=false;
      document.querySelectorAll('.dash-nav-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab==='dashboard'));
      window.scrollTo(0,0);
    }
  }
  const kycTranslations={
    en:{
      'اصلي صفحې ته':'Back to Home','د KYC سیستم چمتو نه دی':'KYC is not ready','مهرباني وکړئ پاڼه تازه کړئ او بیا هڅه وکړئ.':'Please refresh the page and try again.','بیا هڅه وکړئ':'Try Again','د KYC حالت کتل کېږي…':'Checking KYC status…','مهرباني وکړئ لږ انتظار وکړئ. پاڼه بنده نه ده.':'Please wait. This page is still working.','د KYC معلومات نه ښکاري':'Unable to load KYC information','د سرور له خوا ځواب ترلاسه نه شو. مهرباني وکړئ بیا هڅه وکړئ.':'The server did not respond. Please try again.','د هویت سند انتخاب کړئ':'Choose an identity document','د کارت اضافه کولو لپاره د خپل سند ډول وټاکئ.':'Choose your document type to complete identity verification.','برېښنايي تذکره':'National ID / Tazkira','د تذکرې له لارې د هویت تصدیق':'Verify your identity using your Tazkira','پاسپورټ':'Passport','د پاسپورټ له لارې د هویت تصدیق':'Verify your identity using your passport','۴ مرحلې':'4 Steps','ستاسو شخصي معلومات او اسناد په خوندي ډول ساتل کېږي.':'Your personal information and documents are stored securely.','تذکرې':'Tazkira','پاسپورټ':'Passport','تصدیق':'Verification','د هویت د تایید څلور مرحلې':'Four identity verification steps','شخصي معلومات':'Personal Information','د استوګنې معلومات':'Residence Information','د اسنادو عکسونه':'Document Photos','وروستۍ بیاکتنه':'Final Review','خپل نوم، تخلص، د سند شمېره او د زېږېدو نېټه د خپل سند مطابق ولیکئ.':'Enter your first name, last name, document number and date of birth exactly as shown on your document.','خپل هېواد او ولایت په دقت وټاکئ؛ معلومات باید له اوسني استوګنځي سره سمون ولري.':'Enter your country and region accurately. The information must match your current residence.','د سند روښانه عکس او یوه تازه سلفي واخلئ یا یې له ګالرۍ پورته کړئ.':'Take clear document photos and a recent selfie, or choose them from your gallery.','خپل ټول معلومات او عکسونه وګورئ. که تېروتنه وي اصلاح یې کړئ، که سم وي غوښتنه وسپارئ.':'Review all information and photos. Edit any errors, or submit if everything is correct.','د تذکرې شمېره یا ID':'Tazkira number or ID','د پاسپورټ شمېره یا ID':'Passport number or ID','نوم':'First Name','تخلص':'Last Name','د زېږېدو نېټه':'Date of Birth','د پاسپورټ د ختمېدو نېټه':'Passport Expiry Date','هېواد (په انګلیسي یې ولیکئ)':'Country (enter in English)','ولایت (په انګلیسي یې ولیکئ)':'Province / State (enter in English)','ولسوالۍ (په انګلیسي یې ولیکئ)':'District (enter in English)','Choose Image':'Choose Image','JPG, PNG, WebP · Maximum 10 MB':'JPG, PNG, WebP · Maximum 10 MB','عکس په بریالیتوب چمتو دی':'Photo ready','Gallery':'Gallery','Camera':'Camera','یوازې JPG، PNG یا WebP عکسونه؛ هر عکس تر ۱۰ MB پورې.':'JPG, PNG or WebP images only; maximum 10 MB per image.','مخکینی عکس':'Front Photo','د تذکرې مخ':'Front of Tazkira','شاتنی عکس':'Back Photo','د تذکرې شا':'Back of Tazkira','د معلوماتو لرونکې پاڼې عکس':'Passport Data Page Photo','یوازې هغه پاڼه چې نوم او عکس پکې وي':'The page showing your name and photo only','شخصي سلفي':'Selfie','مخ باید روښانه ښکاره وي':'Your face must be clearly visible','د سند ډول':'Document Type','د تذکرې ID':'Tazkira ID','د ختمېدو نېټه':'Expiry Date','هېواد':'Country','ولایت':'Province / State','ولسوالۍ':'District','د لېږلو وروسته به اډمین ستاسو غوښتنه وارزوي. تر تأیید مخکې حساب تصدیق شوی نه وي.':'After submission, an administrator will review your application. Your account is not verified until approval.','د اصلاح لپاره برخه وټاکئ:':'Choose a section to edit:','شخصي معلومات اصلاح کړئ':'Edit personal information','د استوګنې معلومات اصلاح کړئ':'Edit residence information','د اسنادو عکسونه اصلاح کړئ':'Edit document photos','زه تاییدوم چې پورته معلومات او اسناد زما خپل دي او ټول صحیح دي.':'I confirm that the information and documents above belong to me and are accurate.','مخکینۍ صفحه':'Previous','بلې صفحې ته':'Next','د KYC غوښتنه وسپارئ':'Submit KYC Application','اصلاح':'Edit','دا اړین معلومات ډک کړئ.':'This field is required.','Please confirm this checkbox before submitting.':'Please confirm this checkbox before submitting.','دا اړین معلومات په سمه توګه ډک کړئ.':'Please complete this field correctly.','مهرباني وکړئ سور رنګ شوې برخه بشپړه کړئ.':'Please complete the fields marked in red.','د پاسپورټ د ختمېدو نېټه باید راتلونکې نېټه وي.':'The passport expiry date must be in the future.','عکس باید JPG، PNG یا WebP وي او تر ۱۰ MB زیات نه وي.':'Images must be JPG, PNG or WebP and no larger than 10 MB.','مهرباني وکړئ ټول اړین عکسونه پورته کړئ.':'Please upload all required photos.','مهرباني وکړئ د معلوماتو د سمون تایید نښه کړئ.':'Please confirm that the information is accurate.','لېږل کېږي…':'Submitting…','د KYC غوښتنه ونه لېږل شوه: ':'KYC submission failed: ','د غوښتنې لېږلو کې ستونزه: ':'Submission error: ','دا د تذکرې یا پاسپورټ شمېره له مخکې د بل حساب لپاره ثبت شوې ده. هر سند یوازې د یوه حساب لپاره کارېدلی شي.':'This Tazkira or passport number is already registered to another account. Each document can only be used for one account.','مبارک مو شه!':'Congratulations!','ستاسو د KYC غوښتنه په بریالیتوب ثبت او د HEWAD COIN تخنیکي ټیم ته ولېږل شوه.':'Your KYC application was successfully submitted to the HEWAD COIN technical team.','تخنیکي ټیم به ستاسو اسناد د راتلونکو ۲۴ ساعتونو په موده کې وارزوي. د تایید یا رد پایله به درته ښکاره شي.':'The technical team will review your documents within 24 hours. You will be notified of the approval or rejection result.','هویت مو تأیید شوی':'Your identity is verified','د هویت غوښتنه تر ارزونې لاندې ده':'Identity verification is under review','د KYC بیا غوښتنه':'Resubmit KYC','ستاسو حساب تصدیق شوی او د کارت اسانتیاوې فعالې دي.':'Your account is verified and card features are active.','ستاسو غوښتنه تر ارزونې لاندې ده.':'Your application is under review.','ستاسو پخوانۍ غوښتنه رد شوې ده. د رد دلیل: ':'Your previous application was rejected. Reason: ','له ملاتړ سره اړیکه ونیسئ':'contact support','بیا غوښتنه وکړئ':'Submit Again','Please log in to continue.':'Please log in to continue.'
    },
    ps:{},
    fa:{
      'اصلي صفحې ته':'بازگشت به صفحه اصلی','د KYC سیستم چمتو نه دی':'سامانه احراز هویت آماده نیست','مهرباني وکړئ پاڼه تازه کړئ او بیا هڅه وکړئ.':'لطفاً صفحه را تازه کرده و دوباره تلاش کنید.','بیا هڅه وکړئ':'تلاش دوباره','د KYC حالت کتل کېږي…':'وضعیت احراز هویت در حال بررسی است…','مهرباني وکړئ لږ انتظار وکړئ. پاڼه بنده نه ده.':'لطفاً کمی صبر کنید. صفحه همچنان فعال است.','د KYC معلومات نه ښکاري':'بارگذاری اطلاعات احراز هویت ممکن نیست','د سرور له خوا ځواب ترلاسه نه شو. مهرباني وکړئ بیا هڅه وکړئ.':'پاسخی از سرور دریافت نشد. لطفاً دوباره تلاش کنید.','د هویت سند انتخاب کړئ':'سند هویتی را انتخاب کنید','د کارت اضافه کولو لپاره د خپل سند ډول وټاکئ.':'برای تکمیل احراز هویت، نوع سند خود را انتخاب کنید.','برېښنايي تذکره':'تذکره الکترونیکی','د تذکرې له لارې د هویت تصدیق':'تأیید هویت با استفاده از تذکره','پاسپورټ':'گذرنامه','د پاسپورټ له لارې د هویت تصدیق':'تأیید هویت با استفاده از گذرنامه','۴ مرحلې':'۴ مرحله','ستاسو شخصي معلومات او اسناد په خوندي ډول ساتل کېږي.':'اطلاعات شخصی و اسناد شما به‌صورت امن نگهداری می‌شود.','شخصي معلومات':'اطلاعات شخصی','د استوګنې معلومات':'اطلاعات محل سکونت','د اسنادو عکسونه':'تصاویر اسناد','وروستۍ بیاکتنه':'بازبینی نهایی','خپل نوم، تخلص، د سند شمېره او د زېږېدو نېټه د خپل سند مطابق ولیکئ.':'نام، نام خانوادگی، شماره سند و تاریخ تولد را مطابق سند خود وارد کنید.','خپل هېواد او ولایت په دقت وټاکئ؛ معلومات باید له اوسني استوګنځي سره سمون ولري.':'کشور و ولایت خود را دقیق وارد کنید؛ اطلاعات باید با محل سکونت فعلی مطابقت داشته باشد.','د سند روښانه عکس او یوه تازه سلفي واخلئ یا یې له ګالرۍ پورته کړئ.':'تصویر واضح سند و سلفی جدید بگیرید یا از گالری انتخاب کنید.','خپل ټول معلومات او عکسونه وګورئ. که تېروتنه وي اصلاح یې کړئ، که سم وي غوښتنه وسپارئ.':'همه اطلاعات و تصاویر را بررسی کنید؛ در صورت اشتباه اصلاح و در صورت صحت ارسال کنید.','د تذکرې شمېره یا ID':'شماره تذکره یا شناسه','د پاسپورټ شمېره یا ID':'شماره گذرنامه یا شناسه','نوم':'نام','تخلص':'نام خانوادگی','د زېږېدو نېټه':'تاریخ تولد','د پاسپورټ د ختمېدو نېټه':'تاریخ انقضای گذرنامه','هېواد (په انګلیسي یې ولیکئ)':'کشور (به انگلیسی وارد کنید)','ولایت (په انګلیسي یې ولیکئ)':'ولایت (به انگلیسی وارد کنید)','ولسوالۍ (په انګلیسي یې ولیکئ)':'ولسوالی (به انگلیسی وارد کنید)','عکس په بریالیتوب چمتو دی':'تصویر آماده است','مخکینی عکس':'تصویر روی تذکره','د تذکرې مخ':'روی تذکره','شاتنی عکس':'تصویر پشت تذکره','د تذکرې شا':'پشت تذکره','د معلوماتو لرونکې پاڼې عکس':'تصویر صفحه اطلاعات گذرنامه','یوازې هغه پاڼه چې نوم او عکس پکې وي':'فقط صفحه‌ای که نام و عکس دارد','شخصي سلفي':'تصویر سلفی','مخ باید روښانه ښکاره وي':'چهره باید واضح دیده شود','د سند ډول':'نوع سند','د تذکرې ID':'شناسه تذکره','د ختمېدو نېټه':'تاریخ انقضا','هېواد':'کشور','ولایت':'ولایت','ولسوالۍ':'ولسوالی','د لېږلو وروسته به اډمین ستاسو غوښتنه وارزوي. تر تأیید مخکې حساب تصدیق شوی نه وي.':'پس از ارسال، مدیر درخواست شما را بررسی می‌کند. حساب تا زمان تأیید، احراز‌شده نیست.','د اصلاح لپاره برخه وټاکئ:':'بخش موردنظر برای اصلاح را انتخاب کنید:','شخصي معلومات اصلاح کړئ':'اصلاح اطلاعات شخصی','د استوګنې معلومات اصلاح کړئ':'اصلاح اطلاعات محل سکونت','د اسنادو عکسونه اصلاح کړئ':'اصلاح تصاویر اسناد','زه تاییدوم چې پورته معلومات او اسناد زما خپل دي او ټول صحیح دي.':'تأیید می‌کنم که اطلاعات و اسناد بالا متعلق به من و صحیح هستند.','مخکینۍ صفحه':'قبلی','بلې صفحې ته':'بعدی','د KYC غوښتنه وسپارئ':'ارسال درخواست احراز هویت','اصلاح':'ویرایش','دا اړین معلومات ډک کړئ.':'تکمیل این مورد الزامی است.','دا اړین معلومات په سمه توګه ډک کړئ.':'لطفاً این مورد را به‌درستی تکمیل کنید.','مهرباني وکړئ سور رنګ شوې برخه بشپړه کړئ.':'لطفاً بخش‌های مشخص‌شده با رنگ سرخ را تکمیل کنید.','د پاسپورټ د ختمېدو نېټه باید راتلونکې نېټه وي.':'تاریخ انقضای گذرنامه باید در آینده باشد.','عکس باید JPG، PNG یا WebP وي او تر ۱۰ MB زیات نه وي.':'تصاویر باید JPG، PNG یا WebP و حداکثر ۱۰ مگابایت باشند.','مهرباني وکړئ ټول اړین عکسونه پورته کړئ.':'لطفاً همه تصاویر ضروری را بارگذاری کنید.','مهرباني وکړئ د معلوماتو د سمون تایید نښه کړئ.':'لطفاً صحت اطلاعات را تأیید کنید.','لېږل کېږي…':'در حال ارسال…','د KYC غوښتنه ونه لېږل شوه: ':'ارسال درخواست احراز هویت ناموفق بود: ','د غوښتنې لېږلو کې ستونزه: ':'خطا در ارسال درخواست: ','مبارک مو شه!':'تبریک!','ستاسو د KYC غوښتنه په بریالیتوب ثبت او د HEWAD COIN تخنیکي ټیم ته ولېږل شوه.':'درخواست احراز هویت شما با موفقیت ثبت و به تیم فنی HEWAD COIN ارسال شد.','تخنیکي ټیم به ستاسو اسناد د راتلونکو ۲۴ ساعتونو په موده کې وارزوي. د تایید یا رد پایله به درته ښکاره شي.':'تیم فنی مدارک شما را ظرف ۲۴ ساعت آینده بررسی می‌کند و نتیجه اعلام می‌شود.','هویت مو تأیید شوی':'هویت شما تأیید شده است','د هویت غوښتنه تر ارزونې لاندې ده':'درخواست احراز هویت در حال بررسی است','د KYC بیا غوښتنه':'ارسال مجدد درخواست احراز هویت','ستاسو حساب تصدیق شوی او د کارت اسانتیاوې فعالې دي.':'حساب شما تأیید شده و امکانات کارت فعال است.','ستاسو غوښتنه تر ارزونې لاندې ده.':'درخواست شما در حال بررسی است.','ستاسو پخوانۍ غوښتنه رد شوې ده. د رد دلیل: ':'درخواست قبلی شما رد شده است. دلیل: ','له ملاتړ سره اړیکه ونیسئ':'با پشتیبانی تماس بگیرید','بیا غوښتنه وکړئ':'ارسال دوباره درخواست'
    },
    ar:{
      'اصلي صفحې ته':'العودة إلى الصفحة الرئيسية','د KYC سیستم چمتو نه دی':'نظام التحقق من الهوية غير جاهز','مهرباني وکړئ پاڼه تازه کړئ او بیا هڅه وکړئ.':'يرجى تحديث الصفحة والمحاولة مرة أخرى.','بیا هڅه وکړئ':'إعادة المحاولة','د KYC حالت کتل کېږي…':'جارٍ التحقق من حالة الهوية…','مهرباني وکړئ لږ انتظار وکړئ. پاڼه بنده نه ده.':'يرجى الانتظار قليلاً. الصفحة لا تزال تعمل.','د KYC معلومات نه ښکاري':'تعذر تحميل معلومات التحقق','د سرور له خوا ځواب ترلاسه نه شو. مهرباني وکړئ بیا هڅه وکړئ.':'لم يتم تلقي رد من الخادم. يرجى المحاولة مرة أخرى.','د هویت سند انتخاب کړئ':'اختر وثيقة الهوية','د کارت اضافه کولو لپاره د خپل سند ډول وټاکئ.':'اختر نوع وثيقتك لإكمال التحقق من الهوية.','برېښنايي تذکره':'الهوية الوطنية / التذكرة','د تذکرې له لارې د هویت تصدیق':'تحقق من هويتك باستخدام التذكرة','پاسپورټ':'جواز السفر','د پاسپورټ له لارې د هویت تصدیق':'تحقق من هويتك باستخدام جواز السفر','۴ مرحلې':'٤ خطوات','ستاسو شخصي معلومات او اسناد په خوندي ډول ساتل کېږي.':'يتم حفظ معلوماتك الشخصية ووثائقك بأمان.','شخصي معلومات':'المعلومات الشخصية','د استوګنې معلومات':'معلومات الإقامة','د اسنادو عکسونه':'صور الوثائق','وروستۍ بیاکتنه':'المراجعة النهائية','خپل نوم، تخلص، د سند شمېره او د زېږېدو نېټه د خپل سند مطابق ولیکئ.':'أدخل اسمك واسم العائلة ورقم الوثيقة وتاريخ الميلاد كما تظهر في وثيقتك.','خپل هېواد او ولایت په دقت وټاکئ؛ معلومات باید له اوسني استوګنځي سره سمون ولري.':'أدخل بلدك ومنطقتك بدقة، ويجب أن تطابق المعلومات محل إقامتك الحالي.','د سند روښانه عکس او یوه تازه سلفي واخلئ یا یې له ګالرۍ پورته کړئ.':'التقط صوراً واضحة للوثيقة وصورة شخصية حديثة أو اخترها من المعرض.','خپل ټول معلومات او عکسونه وګورئ. که تېروتنه وي اصلاح یې کړئ، که سم وي غوښتنه وسپارئ.':'راجع جميع المعلومات والصور. صحح الأخطاء أو أرسل الطلب إذا كانت صحيحة.','د تذکرې شمېره یا ID':'رقم التذكرة أو المعرّف','د پاسپورټ شمېره یا ID':'رقم جواز السفر أو المعرّف','نوم':'الاسم الأول','تخلص':'اسم العائلة','د زېږېدو نېټه':'تاريخ الميلاد','د پاسپورټ د ختمېدو نېټه':'تاريخ انتهاء جواز السفر','هېواد (په انګلیسي یې ولیکئ)':'الدولة (أدخلها باللغة الإنجليزية)','ولایت (په انګلیسي یې ولیکئ)':'المقاطعة / الولاية (بالإنجليزية)','ولسوالۍ (په انګلیسي یې ولیکئ)':'المنطقة (بالإنجليزية)','عکس په بریالیتوب چمتو دی':'الصورة جاهزة','مخکینی عکس':'الصورة الأمامية','د تذکرې مخ':'الوجه الأمامي للتذكرة','شاتنی عکس':'الصورة الخلفية','د تذکرې شا':'ظهر التذكرة','د معلوماتو لرونکې پاڼې عکس':'صورة صفحة بيانات جواز السفر','یوازې هغه پاڼه چې نوم او عکس پکې وي':'الصفحة التي تحتوي على الاسم والصورة فقط','شخصي سلفي':'صورة شخصية','مخ باید روښانه ښکاره وي':'يجب أن يكون الوجه واضحاً','د سند ډول':'نوع الوثيقة','د تذکرې ID':'رقم التذكرة','د ختمېدو نېټه':'تاريخ الانتهاء','هېواد':'الدولة','ولایت':'المقاطعة','ولسوالۍ':'المنطقة','د لېږلو وروسته به اډمین ستاسو غوښتنه وارزوي. تر تأیید مخکې حساب تصدیق شوی نه وي.':'بعد الإرسال، سيراجع المسؤول طلبك. لن يتم التحقق من حسابك قبل الموافقة.','د اصلاح لپاره برخه وټاکئ:':'اختر القسم الذي تريد تعديله:','شخصي معلومات اصلاح کړئ':'تعديل المعلومات الشخصية','د استوګنې معلومات اصلاح کړئ':'تعديل معلومات الإقامة','د اسنادو عکسونه اصلاح کړئ':'تعديل صور الوثائق','زه تاییدوم چې پورته معلومات او اسناد زما خپل دي او ټول صحیح دي.':'أؤكد أن المعلومات والوثائق أعلاه تخصني وأنها صحيحة.','مخکینۍ صفحه':'السابق','بلې صفحې ته':'التالي','د KYC غوښتنه وسپارئ':'إرسال طلب التحقق','اصلاح':'تعديل','دا اړین معلومات ډک کړئ.':'هذا الحقل مطلوب.','دا اړین معلومات په سمه توګه ډک کړئ.':'يرجى إكمال هذا الحقل بشكل صحيح.','مهرباني وکړئ سور رنګ شوې برخه بشپړه کړئ.':'يرجى إكمال الحقول المحددة باللون الأحمر.','د پاسپورټ د ختمېدو نېټه باید راتلونکې نېټه وي.':'يجب أن يكون تاريخ انتهاء جواز السفر في المستقبل.','عکس باید JPG، PNG یا WebP وي او تر ۱۰ MB زیات نه وي.':'يجب أن تكون الصور JPG أو PNG أو WebP وألا تتجاوز 10 ميغابايت.','مهرباني وکړئ ټول اړین عکسونه پورته کړئ.':'يرجى تحميل جميع الصور المطلوبة.','مهرباني وکړئ د معلوماتو د سمون تایید نښه کړئ.':'يرجى تأكيد صحة المعلومات.','لېږل کېږي…':'جارٍ الإرسال…','د KYC غوښتنه ونه لېږل شوه: ':'فشل إرسال طلب التحقق: ','د غوښتنې لېږلو کې ستونزه: ':'خطأ في إرسال الطلب: ','مبارک مو شه!':'تهانينا!','ستاسو د KYC غوښتنه په بریالیتوب ثبت او د HEWAD COIN تخنیکي ټیم ته ولېږل شوه.':'تم تسجيل طلب التحقق وإرساله بنجاح إلى الفريق الفني في HEWAD COIN.','تخنیکي ټیم به ستاسو اسناد د راتلونکو ۲۴ ساعتونو په موده کې وارزوي. د تایید یا رد پایله به درته ښکاره شي.':'سيراجع الفريق الفني مستنداتك خلال 24 ساعة وسيتم إبلاغك بالنتيجة.','هویت مو تأیید شوی':'تم التحقق من هويتك','د هویت غوښتنه تر ارزونې لاندې ده':'طلب التحقق قيد المراجعة','د KYC بیا غوښتنه':'إعادة تقديم طلب التحقق','ستاسو حساب تصدیق شوی او د کارت اسانتیاوې فعالې دي.':'تم التحقق من حسابك وتفعيل ميزات البطاقة.','ستاسو غوښتنه تر ارزونې لاندې ده.':'طلبك قيد المراجعة.','ستاسو پخوانۍ غوښتنه رد شوې ده. د رد دلیل: ':'تم رفض طلبك السابق. السبب: ','له ملاتړ سره اړیکه ونیسئ':'اتصل بالدعم','بیا غوښتنه وکړئ':'إعادة تقديم الطلب'
    }
  };
  function kycLanguage(){const lang=String(document.documentElement.lang||localStorage.getItem('hwc-language')||'ps').toLowerCase();return ['ps','en','fa','ar'].includes(lang)?lang:'ps';}
  function panel(content) {
    const lang=kycLanguage(),dict=kycTranslations[lang]||{};
    if(lang!=='ps'){Object.keys(dict).sort((a,b)=>b.length-a.length).forEach(source=>{content=content.split(source).join(dict[source]);});}
    // Keep KYC outside the replaceable page-content node so app re-renders
    // cannot detach the form or make the document chooser disappear.
    const appShell=document.getElementById('hwc-app');
    if(appShell && overlay.parentElement!==appShell) appShell.appendChild(overlay);
    else if(!appShell && document.body && overlay.parentElement!==document.body) document.body.appendChild(overlay);
    overlay.hidden=false;
    document.body.style.overflow='hidden';
    const direction=lang==='en'?'ltr':'rtl';
    const homeLabel=lang==='ps'?'اصلي صفحې ته':lang==='fa'?'بازگشت به صفحه اصلی':lang==='ar'?'العودة إلى الصفحة الرئيسية':'Back to Home';
    overlay.innerHTML='<div class="kyc-panel hwc-kyc-premium-panel" dir="'+direction+'" lang="'+lang+'" role="dialog" aria-modal="true" aria-label="KYC verification"><div class="hwc-kyc-topline"><b>HEWAD COIN · KYC</b><button class="hwc-kyc-home" type="button" data-kyc-home>'+homeLabel+'</button></div>'+content+'</div>';
    overlay.setAttribute('data-hwc-back-route', overlay.querySelector('#hwcKycStepForm') ? 'step-' + state.step : 'overview');
  }
  function renderStatus(s, reason) {
    const approved=s==='approved', pending=s==='pending';
    const celebration=pending?'<div class="hwc-kyc-celebration"><span class="hwc-kyc-party">🎉🥳✨</span><strong>مبارک مو شه!</strong><p>ستاسو د KYC غوښتنه په بریالیتوب ثبت او د HEWAD COIN تخنیکي ټیم ته ولېږل شوه.</p><p>تخنیکي ټیم به ستاسو اسناد د راتلونکو ۲۴ ساعتونو په موده کې وارزوي. د تایید یا رد پایله به درته ښکاره شي.</p></div>':'';
    panel(celebration+'<div class="hwc-kyc-status"><strong>'+(approved?'✓ هویت مو تأیید شوی':pending?'⏳ د هویت غوښتنه تر ارزونې لاندې ده':'د KYC بیا غوښتنه')+'</strong><p>'+(approved?'ستاسو حساب تصدیق شوی او د کارت اسانتیاوې فعالې دي.':pending?'ستاسو غوښتنه تر ارزونې لاندې ده.':'ستاسو پخوانۍ غوښتنه رد شوې ده. د رد دلیل: '+esc(reason||'له ملاتړ سره اړیکه ونیسئ')+'. تاسو کولای شئ معلومات اصلاح او بیا یې ولېږئ.')+'</p></div>'+(approved||pending?'':'<button type="button" class="hwc-kyc-yellow" style="width:100%;margin-top:12px;padding:13px;border:0;border-radius:10px;font-weight:900" data-kyc-restart>بیا غوښتنه وکړئ</button>'));
  }
  async function openKyc() {
    if(state.opening)return;
    const user=window.hwcCurrentUser,db=window.hwcSupabase;
    if(!user){if(typeof showNotice==='function')showNotice('Please log in to continue.');return;}
    if(!db){panel('<div class="hwc-kyc-body" dir="rtl"><h4>د KYC سیستم چمتو نه دی</h4><p class="hwc-kyc-help">مهرباني وکړئ پاڼه تازه کړئ او بیا هڅه وکړئ.</p><button type="button" class="hwc-kyc-yellow" data-kyc-retry style="width:100%;padding:13px;border:0;border-radius:10px;font-weight:900">بیا هڅه وکړئ</button></div>');return;}
    state.opening=true;
    panel('<div class="hwc-kyc-body" dir="rtl" role="status"><h4>د KYC حالت کتل کېږي…</h4><p class="hwc-kyc-help">مهرباني وکړئ لږ انتظار وکړئ. پاڼه بنده نه ده.</p><div aria-hidden="true" style="height:5px;border-radius:8px;background:#303744;overflow:hidden"><span style="display:block;width:38%;height:100%;background:#d8b75c;border-radius:8px"></span></div></div>');
    try {
      const result=await db.from('kyc_applications').select('status,rejection_reason').eq('user_id',user.id).order('created_at',{ascending:false}).limit(1).maybeSingle();
      if(result.error)throw result.error;
      const latest=result.data;
      let current=latest&&latest.status;
      if(!current){const profileStatus=await db.from('profiles').select('kyc_status').eq('id',user.id).maybeSingle();if(profileStatus.error)throw profileStatus.error;current=profileStatus.data&&profileStatus.data.kyc_status||window.HEWAD_KYC_STATUS||'not_verified';}
      window.HEWAD_KYC_STATUS=current;window.dispatchEvent(new Event('hwc-kyc-status-change'));
      if(current==='approved'||current==='pending'){renderStatus(current,latest&&latest.rejection_reason);return;}
      if(current==='rejected'){renderStatus('rejected',latest&&latest.rejection_reason);return;}
      state.type='';state.step=1;state.values={};clearKycFiles();state.editing=false;renderChoice();
    } catch(error) { console.error('HEWAD KYC status could not be loaded:',error); panel('<div class="hwc-kyc-body" dir="rtl"><h4>د KYC معلومات نه ښکاري</h4><p class="hwc-kyc-help">د سرور له خوا ځواب ترلاسه نه شو. مهرباني وکړئ بیا هڅه وکړئ.</p><p class="hwc-kyc-help" style="overflow-wrap:anywhere">'+esc(error&&error.message||'Connection error')+'</p><button type="button" class="hwc-kyc-yellow" data-kyc-retry style="width:100%;padding:13px;border:0;border-radius:10px;font-weight:900">بیا هڅه وکړئ</button><button type="button" class="hwc-kyc-back" data-kyc-home style="width:100%;margin-top:8px;padding:12px;border-radius:10px">اصلي صفحې ته</button></div>'); } finally { state.opening=false; }
  }
  function renderChoice() {
    panel('<div class="hwc-kyc-body hwc-kyc-choice-body" dir="rtl"><h4>د هویت سند انتخاب کړئ</h4><p class="hwc-kyc-help">د کارت اضافه کولو لپاره د خپل سند ډول وټاکئ.</p><button type="button" class="hwc-kyc-choice" data-kyc-doc="tazkira"><span class="hwc-kyc-choice-icon">🪪</span><span class="hwc-kyc-choice-copy"><b>برېښنايي تذکره</b><small>د تذکرې له لارې د هویت تصدیق</small></span><span class="hwc-kyc-choice-count">۴ مرحلې ›</span></button><button type="button" class="hwc-kyc-choice" data-kyc-doc="passport"><span class="hwc-kyc-choice-icon">🛂</span><span class="hwc-kyc-choice-copy"><b>پاسپورټ</b><small>د پاسپورټ له لارې د هویت تصدیق</small></span><span class="hwc-kyc-choice-count">۴ مرحلې ›</span></button><p class="hwc-kyc-help">ستاسو شخصي معلومات او اسناد په خوندي ډول ساتل کېږي.</p></div>');
  }
  function greenCard() {
    let dots=''; for(let i=1;i<=4;i++){dots+='<span class="'+(i===state.step?'active':i<state.step?'complete':'')+'">'+(i<state.step?'✓':i)+'</span>';if(i<4)dots+='<i></i>';}
    return '<div class="hwc-kyc-green-card" dir="rtl"><h3>د '+(state.type==='tazkira'?'تذکرې':'پاسپورټ')+' تصدیق</h3><p>د هویت د تایید څلور مرحلې</p><div class="hwc-kyc-steps">'+dots+'</div></div>';
  }
  function stepHelp(){
    const titles=['شخصي معلومات','د استوګنې معلومات','د اسنادو عکسونه','وروستۍ بیاکتنه'];
    const hints=['خپل نوم، تخلص، د سند شمېره او د زېږېدو نېټه د خپل سند مطابق ولیکئ.','خپل هېواد او ولایت په دقت وټاکئ؛ معلومات باید له اوسني استوګنځي سره سمون ولري.','د سند روښانه عکس او یوه تازه سلفي واخلئ یا یې له ګالرۍ پورته کړئ.','خپل ټول معلومات او عکسونه وګورئ. که تېروتنه وي اصلاح یې کړئ، که سم وي غوښتنه وسپارئ.'];
    return '<div class="hwc-kyc-step-help" dir="rtl"><b>'+titles[state.step-1]+'</b><p>'+hints[state.step-1]+'</p></div>';
  }
  function renderStep() {
    const v=state.values; let body='';
    if(state.step===1){
      body='<h4>شخصي معلومات</h4><label>د '+(state.type==='tazkira'?'تذکرې':'پاسپورټ')+' شمېره یا ID<input name="document_number" required maxlength="100" value="'+esc(v.document_number)+'"></label><label>نوم<input name="first_name" required maxlength="80" value="'+esc(v.first_name)+'"></label><label>تخلص<input name="last_name" required maxlength="80" value="'+esc(v.last_name)+'"></label><label>د زېږېدو نېټه<input name="date_of_birth" type="date" required value="'+esc(v.date_of_birth)+'"></label>'+(state.type==='passport'?'<label>د پاسپورټ د ختمېدو نېټه<input name="passport_expiry_date" type="date" required value="'+esc(v.passport_expiry_date)+'"></label>':'');
    } else if(state.step===2){
      body='<h4>د استوګنې معلومات</h4><label>هېواد (په انګلیسي یې ولیکئ)<input name="country" id="hwcKycCountry" type="text" required maxlength="100" autocomplete="off" placeholder="" value="'+esc(v.country)+'"><div id="hwcCountryFlagPreview" style="display:'+(v.country&&countryCodeFor(v.country)?'flex':'none')+';align-items:center;gap:9px;margin-top:7px;padding:8px 10px;border:1px solid #b99743;border-radius:9px"><span style="font-size:24px">'+flagForCountry(v.country)+'</span><b>'+esc(v.country||'')+'</b></div><div class="hwc-country-suggestions" id="hwcCountrySuggestions" hidden></div></label><label>ولایت (په انګلیسي یې ولیکئ)<input name="province" type="text" required maxlength="100" autocomplete="off" placeholder="" value="'+esc(v.province)+'"></label><label>ولسوالۍ (په انګلیسي یې ولیکئ)<input name="district" type="text" required maxlength="100" autocomplete="off" placeholder="" value="'+esc(v.district)+'"></label>';
    } else if(state.step===3){
      const photo=(name,title,help)=>'<div class="hwc-kyc-photo"><b>'+title+'</b><small>'+help+'</small><div class="hwc-kyc-choose-image"><strong>Choose Image</strong><span>JPG, PNG, WebP · Maximum 10 MB</span></div>'+(state.previewUrls[name]?'<div class="hwc-kyc-photo-preview hwc-kyc-photo-preview-small"><img src="'+state.previewUrls[name]+'" alt="'+title+'"></div><small class="hwc-uploaded">عکس په بریالیتوب چمتو دی</small>':'')+'<div class="hwc-kyc-photo-actions"><button type="button" data-kyc-gallery="'+name+'">Gallery</button><button type="button" data-kyc-camera="'+name+'">Camera</button></div><input class="hwc-kyc-file-camera" type="file" name="'+name+'" accept="image/jpeg,image/png,image/webp" capture="'+(name==='selfie'?'user':'environment')+'" hidden><input class="hwc-kyc-file-gallery" type="file" data-file-key="'+name+'" accept="image/jpeg,image/png,image/webp" hidden></div>';
      body='<h4>د اسنادو عکسونه</h4><p class="hwc-kyc-help">یوازې JPG، PNG یا WebP عکسونه؛ هر عکس تر ۱۰ MB پورې.</p><div class="hwc-kyc-photo-grid">'+(state.type==='tazkira'?photo('front','مخکینی عکس','د تذکرې مخ')+photo('back','شاتنی عکس','د تذکرې شا'):photo('passport_page','د معلوماتو لرونکې پاڼې عکس','یوازې هغه پاڼه چې نوم او عکس پکې وي'))+photo('selfie','شخصي سلفي','مخ باید روښانه ښکاره وي')+'</div>';
    } else {
      const rows=[['د سند ډول',state.type==='tazkira'?'برېښنايي تذکره':'پاسپورټ'],[(state.type==='tazkira'?'د تذکرې ID':'د پاسپورټ شمېره'),v.document_number],['نوم',v.first_name],['تخلص',v.last_name],['د زېږېدو نېټه',v.date_of_birth],['هېواد',v.country],['ولایت',v.province],['ولسوالۍ',v.district]];
      if(state.type==='passport')rows.push(['د ختمېدو نېټه',v.passport_expiry_date]);
      const names=state.type==='tazkira'?[['مخکینی عکس',state.files.front],['شاتنی عکس',state.files.back],['سلفي عکس',state.files.selfie]]:[['د معلوماتو لرونکې پاڼې عکس',state.files.passport_page],['سلفي عکس',state.files.selfie]];
      body='<h4>وروستۍ بیاکتنه</h4><div class="hwc-kyc-review">'+rows.map(r=>'<div class="hwc-kyc-review-row"><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>').join('')+names.map(r=>'<div class="hwc-kyc-review-photo"><img src="'+(state.previewUrls[(state.type==='tazkira'?({'مخکینی عکس':'front','شاتنی عکس':'back','سلفي عکس':'selfie'}[r[0]]):({'د معلوماتو لرونکې پاڼې عکس':'passport_page','سلفي عکس':'selfie'}[r[0]]))]||'')+'" alt="'+esc(r[0])+'"><b>'+esc(r[0])+'</b></div>').join('')+'</div><p class="hwc-kyc-help" style="margin-top:10px">د لېږلو وروسته به اډمین ستاسو غوښتنه وارزوي. تر تأیید مخکې حساب تصدیق شوی نه وي.</p>'+(state.editing?'<div class="hwc-kyc-edit-options"><b>د اصلاح لپاره برخه وټاکئ:</b><button type="button" data-kyc-edit-step="1">✏️ شخصي معلومات اصلاح کړئ</button><button type="button" data-kyc-edit-step="2">✏️ د استوګنې معلومات اصلاح کړئ</button><button type="button" data-kyc-edit-step="3">✏️ د اسنادو عکسونه اصلاح کړئ</button></div>':'')+'<label class="hwc-kyc-confirm"><input type="checkbox" name="kyc_confirm" required>زه تاییدوم چې پورته معلومات او اسناد زما خپل دي او ټول صحیح دي.</label>';
    }
    const back=state.step>1?'<button type="button" class="hwc-kyc-back" data-kyc-back>مخکینۍ صفحه</button>':'';
    const action=state.step<4?'<button type="button" class="hwc-kyc-yellow" data-kyc-next>بلې صفحې ته</button>':'<button type="button" class="hwc-kyc-submit" data-kyc-submit>🟢 د KYC غوښتنه وسپارئ</button><button type="button" class="hwc-kyc-edit" data-kyc-edit>✏️ اصلاح</button>';
    panel(greenCard()+stepHelp()+'<div class="hwc-kyc-body" dir="rtl"><form id="hwcKycStepForm" novalidate>'+body+'<div class="hwc-kyc-actions">'+back+action+'</div></form></div>');
  }
  window.hwcKycBack = function () {
    if (overlay.hidden) return false;
    if (overlay.querySelector('#hwcKycStepForm') && state.step > 1) {
      readStep();
      state.step = Math.max(1, state.step - 1);
      renderStep();
      return true;
    }
    closeKyc(false);
    return true;
  };
  function readStep(){
    const form=overlay.querySelector('form'); if(!form)return;
    const data=new FormData(form);
    ['document_number','first_name','last_name','date_of_birth','passport_expiry_date','country','province','district'].forEach(k=>{if(data.has(k))state.values[k]=String(data.get(k)||'').trim();});
  }
  function clearFieldError(field){
    if(!field)return;
    field.classList.remove('hwc-kyc-invalid');field.removeAttribute('aria-invalid');
    const label=field.closest('label');if(label){label.classList.remove('hwc-kyc-label-invalid');const hint=label.querySelector('.hwc-kyc-error-hint');if(hint)hint.remove();}
  }
  function markFieldError(field,message){
    if(!field)return;
    field.classList.add('hwc-kyc-invalid');field.setAttribute('aria-invalid','true');
    const label=field.closest('label');if(label){label.classList.add('hwc-kyc-label-invalid');let hint=label.querySelector('.hwc-kyc-error-hint');if(!hint){hint=document.createElement('small');hint.className='hwc-kyc-error-hint';label.appendChild(hint);}hint.textContent=message||'دا اړین معلومات ډک کړئ.';}
  }
  function markConfirmError(confirm){
    const label=confirm&&confirm.closest('.hwc-kyc-confirm');if(!label)return;
    label.classList.add('hwc-kyc-confirm-invalid');
    confirm.setAttribute('aria-invalid','true');
    let hint=label.querySelector('.hwc-kyc-confirm-error');
    if(!hint){hint=document.createElement('small');hint.className='hwc-kyc-confirm-error';hint.textContent='Please confirm this checkbox before submitting.';label.appendChild(hint);}
    label.scrollIntoView({behavior:'smooth',block:'center'});
    confirm.focus({preventScroll:true});
  }
  function clearConfirmError(confirm){
    const label=confirm&&confirm.closest('.hwc-kyc-confirm');if(label){label.classList.remove('hwc-kyc-confirm-invalid');const hint=label.querySelector('.hwc-kyc-error-hint');if(hint)hint.remove();const confirmHint=label.querySelector('.hwc-kyc-confirm-error');if(confirmHint)confirmHint.remove();}
    if(confirm)confirm.removeAttribute('aria-invalid');
  }
  function validateStep(){
    const fields=Array.from(overlay.querySelectorAll('.hwc-kyc-body input:not([type=file]),.hwc-kyc-body select'));
    const invalid=[];
    for(const field of fields){
      const empty=field.required&&!String(field.value||'').trim();
      if(empty||!field.checkValidity()){markFieldError(field,'دا اړین معلومات په سمه توګه ډک کړئ.');invalid.push(field);}
      else clearFieldError(field);
    }
    if(invalid.length){
      const first=invalid[0];first.scrollIntoView({behavior:'smooth',block:'center'});first.focus({preventScroll:true});
      if(typeof showNotice==='function')showNotice('مهرباني وکړئ سور رنګ شوې برخه بشپړه کړئ.');
      return false;
    }
    if(state.step===1&&state.type==='passport'&&state.values.passport_expiry_date<=new Date().toISOString().slice(0,10)){if(typeof showNotice==='function')showNotice('د پاسپورټ د ختمېدو نېټه باید راتلونکې نېټه وي.');return false;}
    return true;
  }
  function validateFiles(){
    const keys=state.type==='tazkira'?['front','back','selfie']:['passport_page','selfie'];
    let firstMissing=null;
    for(const key of keys){
      const trigger=overlay.querySelector('[data-kyc-camera="'+key+'"]');
      const photo=trigger&&trigger.closest('.hwc-kyc-photo');
      const file=state.files[key];
      if(!file){if(photo)photo.classList.add('hwc-kyc-photo-invalid');if(!firstMissing)firstMissing=photo;continue;}
      if(photo)photo.classList.remove('hwc-kyc-photo-invalid');
      if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>10*1024*1024){if(typeof showNotice==='function')showNotice('عکس باید JPG، PNG یا WebP وي او تر ۱۰ MB زیات نه وي.');return false;}
    }
    if(firstMissing){firstMissing.scrollIntoView({behavior:'smooth',block:'center'});if(typeof showNotice==='function')showNotice('مهرباني وکړئ ټول اړین عکسونه پورته کړئ.');return false;}
    return true;
  }
  async function submitKyc(){
    if(state.submitting)return;state.submitting=true;
    const button=overlay.querySelector('[data-kyc-submit]');if(button){button.disabled=true;button.textContent='لېږل کېږي…';}
    const uploaded=[];
    let saved=false;
    try{
      const profileResult=await hwcSupabase.from('profiles').select('mobile_number').eq('id',hwcCurrentUser.id).maybeSingle();
      if(profileResult.error)throw profileResult.error;
      const keys=state.type==='tazkira'?['front','back','selfie']:['passport_page','selfie'];
      const kinds=state.type==='tazkira'?['front','back','selfie']:['passport','selfie'];
      const paths={};
      for(let i=0;i<keys.length;i++){
        const file=state.files[keys[i]],safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-70);
        const path=hwcCurrentUser.id+'/'+Date.now()+'_'+kinds[i]+'_'+safe;
        const result=await hwcSupabase.storage.from('kyc-documents').upload(path,file,{upsert:false,contentType:file.type});
        if(result.error)throw result.error;uploaded.push(path);paths[keys[i]]=path;
      }
      const insert=await hwcSupabase.from('kyc_applications').insert({
        user_id:hwcCurrentUser.id,first_name:state.values.first_name,last_name:state.values.last_name,
        country:state.values.country,province:state.values.province,district:state.values.district,
        mobile_number:profileResult.data&&profileResult.data.mobile_number||null,
        document_type:state.type==='tazkira'?'National ID / Tazkira':'Passport',
        national_id_number:state.values.document_number,date_of_birth:state.values.date_of_birth,
        passport_expiry_date:state.type==='passport'?state.values.passport_expiry_date:null,
        front_document_path:state.type==='tazkira'?paths.front:paths.passport_page,
        back_document_path:state.type==='tazkira'?paths.back:null,selfie_document_path:paths.selfie
      }).select('id,status,created_at').single();
      if(insert.error)throw insert.error;
      if(!insert.data||insert.data.status!=='pending')throw new Error('KYC request was not saved as pending. Please try again.');
      saved=true;
      // Do not publish country/name to the member card before admin approval.
      // The database review trigger copies the verified identity details only on approval.
      window.HEWAD_KYC_STATUS='pending';window.dispatchEvent(new Event('hwc-kyc-status-change'));
      try{if(typeof loadHwcProfile==='function')await loadHwcProfile(hwcCurrentUser);}catch(refreshError){console.warn('KYC saved; profile refresh will retry later:',refreshError);}
      renderStatus('pending','');
    }catch(error){
      if(!saved){for(const path of uploaded){try{await hwcSupabase.storage.from('kyc-documents').remove([path]);}catch(_){}}}
      const duplicate=error&&(error.code==='23505'||/kyc_one_active_document|already linked to another account/i.test(error.message||''));
      const message=duplicate?'دا د تذکرې یا پاسپورټ شمېره له مخکې د بل حساب لپاره ثبت شوې ده. هر سند یوازې د یوه حساب لپاره کارېدلی شي.':(error&&error.message?error.message:'KYC submission failed.');
      console.error('HEWAD KYC submission failed:',error);
      if(typeof showNotice==='function')showNotice('د KYC غوښتنه ونه لېږل شوه: '+message);
      const form=overlay.querySelector('#hwcKycStepForm');
      if(form){let alertBox=form.querySelector('[data-kyc-submit-error]');if(!alertBox){alertBox=document.createElement('p');alertBox.dataset.kycSubmitError='1';alertBox.style.cssText='color:#ff8d8d;font-size:11px;line-height:1.6;padding:10px;border:1px solid #a94442;border-radius:9px';form.insertBefore(alertBox,form.querySelector('.hwc-kyc-actions'));}alertBox.textContent='د غوښتنې لېږلو کې ستونزه: '+message;}
      if(button){button.disabled=false;button.textContent='🟢 د KYC غوښتنه وسپارئ';}
    }finally{state.submitting=false;}
  }
  overlay.addEventListener('click',function(event){
    const retry=event.target.closest('[data-kyc-retry]');if(retry){openKyc();return;}
    const home=event.target.closest('[data-kyc-home]');if(home){closeKyc(true);return;}
    const restart=event.target.closest('[data-kyc-restart]');if(restart){state.type='';state.step=1;state.values={};clearKycFiles();state.editing=false;renderChoice();return;}
    const choice=event.target.closest('[data-kyc-doc]');if(choice){state.type=choice.dataset.kycDoc;state.step=1;state.values={};clearKycFiles();state.editing=false;renderStep();return;}
    const next=event.target.closest('[data-kyc-next]');if(next){readStep();if(!validateStep())return;if(state.step===3&&!validateFiles())return;state.step=Math.min(4,state.step+1);renderStep();return;}
    const back=event.target.closest('[data-kyc-back]');if(back){readStep();state.step=Math.max(1,state.step-1);renderStep();return;}
    const edit=event.target.closest('[data-kyc-edit]');if(edit){state.editing=!state.editing;renderStep();return;}
    const editStep=event.target.closest('[data-kyc-edit-step]');if(editStep){state.step=Number(editStep.dataset.kycEditStep);state.editing=false;renderStep();return;}
    const camera=event.target.closest('[data-kyc-camera]');if(camera){const input=camera.closest('.hwc-kyc-photo').querySelector('.hwc-kyc-file-camera');if(input)input.click();return;}
    const gallery=event.target.closest('[data-kyc-gallery]');if(gallery){const input=gallery.closest('.hwc-kyc-photo').querySelector('.hwc-kyc-file-gallery');if(input)input.click();return;}
    const submit=event.target.closest('[data-kyc-submit]');if(submit){const confirm=overlay.querySelector('[name="kyc_confirm"]');if(!confirm||!confirm.checked){if(typeof showNotice==='function')showNotice('مهرباني وکړئ د معلوماتو د سمون تایید نښه کړئ.');return;}submitKyc();return;}
  });
  overlay.addEventListener('input',function(event){
    const input=event.target;
    if(input&&input.required&&String(input.value||'').trim()&&input.checkValidity())clearFieldError(input);
    if(!input||input.name!=='country')return;
    const box=overlay.querySelector('#hwcCountrySuggestions');if(!box)return;
    const q=input.value.trim().toLowerCase();
    const matches=q?countries.filter(name=>name.toLowerCase().includes(q)).slice(0,8):[];
    box.innerHTML=matches.map(name=>'<button type="button" data-country-suggest="'+esc(name)+'"><span class="hwc-country-flag">'+flagForCountry(name)+'</span><span>'+esc(name)+'</span></button>').join('');
    box.hidden=!matches.length;
    const preview=overlay.querySelector('#hwcCountryFlagPreview'),match=countryCodeFor(input.value);
    if(preview){preview.style.display=match?'flex':'none';if(match)preview.innerHTML='<span style="font-size:24px">'+flagForCountry(input.value)+'</span><b>'+esc(input.value)+'</b>';}

  });
  overlay.addEventListener('click',function(event){
    const suggestion=event.target.closest('[data-country-suggest]');if(!suggestion)return;
    const input=overlay.querySelector('[name="country"]');if(!input)return;
    input.value=suggestion.dataset.countrySuggest;state.values.country=input.value;
    const preview=overlay.querySelector('#hwcCountryFlagPreview');if(preview){preview.style.display='flex';preview.innerHTML='<span style="font-size:24px">'+flagForCountry(input.value)+'</span><b>'+esc(input.value)+'</b>';}
    const box=overlay.querySelector('#hwcCountrySuggestions');if(box){box.hidden=true;box.innerHTML='';}
  });
  overlay.addEventListener('change',function(event){
    const input=event.target;
    if(input&&input.type==='file'&&input.files&&input.files[0]){const key=input.name||input.dataset.fileKey;const file=input.files[0];if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>10*1024*1024){input.value='';if(typeof showNotice==='function')showNotice('عکس باید JPG، PNG یا WebP وي او تر ۱۰ MB زیات نه وي.');return;}if(state.previewUrls[key])URL.revokeObjectURL(state.previewUrls[key]);state.files[key]=file;state.previewUrls[key]=URL.createObjectURL(file);renderStep();}
    if(input&&input.name==='country'){state.values.country=input.value;state.values.province='';renderStep();}
  });
  overlay.addEventListener('change',function(event){
    if(event.target&&event.target.name==='kyc_confirm'&&event.target.checked)clearConfirmError(event.target);
  });
  // Capture the final action before legacy/nested handlers can swallow the click.
  document.addEventListener('click',function(event){
    const submit=event.target&&event.target.closest&&event.target.closest('#kycScreen [data-kyc-submit]');
    if(!submit)return;
    event.preventDefault();event.stopPropagation();
    if(event.stopImmediatePropagation)event.stopImmediatePropagation();
    if(state.submitting)return;
    const confirm=overlay.querySelector('[name="kyc_confirm"]');
    if(!confirm||!confirm.checked){if(confirm)markConfirmError(confirm);return;}
    clearConfirmError(confirm);
    readStep();
    if(!validateFiles())return;
    submitKyc();
  },true);


  // Replace the legacy demo KYC click handlers with the production four-step flow.
  document.addEventListener('click',function(event){
    const trigger=event.target.closest&&event.target.closest('#addCardBtn,#kycProfileRow');
    if(!trigger)return;
    event.preventDefault();event.stopPropagation();
    if(event.stopImmediatePropagation)event.stopImmediatePropagation();
    openKyc();
  },true);

  const lockedActions=['Deposit','Withdraw','Gift','Gift Code','Mining','Send Hewad','Send','Referral'];
  const locked=action=>!isApproved()&&lockedActions.includes(action);
  const originalOpen=window.openHwcModule;
  if(typeof originalOpen==='function')window.openHwcModule=async function(action){if(locked(action))return openKyc();return originalOpen.apply(this,arguments);};

  document.addEventListener('click',function(event){
    const target=event.target;
    const action=target.closest&&target.closest('[data-action]');
    const walletAction=target.closest&&target.closest('#walletUsdtDeposit,#walletUsdtWithdraw');
    if((walletAction||(action&&locked(action.dataset.action)))&&!isApproved()){
      const requestedAction=action&&String(action.dataset.action||'');
      if(requestedAction){
        try{window.sessionStorage.setItem('hwc_pending_kyc_action',JSON.stringify({action:requestedAction,createdAt:Date.now()}));}
        catch(storageError){console.warn('Could not retain the requested KYC destination:',storageError);}
      }else if(walletAction){
        const walletMap={walletUsdtDeposit:'Deposit',walletUsdtWithdraw:'Withdraw'};
        const walletName=walletMap[walletAction.id];
        if(walletName){try{window.sessionStorage.setItem('hwc_pending_kyc_action',JSON.stringify({action:walletName,createdAt:Date.now()}));}catch(storageError){}}
      }
      event.preventDefault();event.stopPropagation();if(event.stopImmediatePropagation)event.stopImmediatePropagation();openKyc();
    }
  },true);

  function countryFlagForName(name){
    const code=countryCodeFor(name);
    return code?String.fromCodePoint(...[...code].map(ch=>127397+ch.charCodeAt(0))):'🌐';
  }
  function refreshCard(){
    const country=document.getElementById('memberCountry'),dial=document.getElementById('memberDialCode');
    const statusEl=document.getElementById('cardKycStatus'),number=document.getElementById('memberCardNumber'),copy=document.getElementById('copyCardNumber');
    if(dial&&country){const selected=country.textContent.trim();const flag=countryFlagForName(selected);const code=dialCodes[selected]||'';dial.textContent=code?flag+' '+code:flag;dial.setAttribute('aria-label',selected+' country flag and calling code');}
    if(!number||!statusEl)return;
    if(number.textContent.trim()!=='KYC REQUIRED'&&number.textContent.trim()!=='—')number.dataset.memberNumber=number.textContent.trim();
    const approved=window.HEWAD_KYC_STATUS==='approved'||statusEl.textContent.trim()==='ACTIVE';
    if(approved){if(number.dataset.memberNumber&&number.textContent!==number.dataset.memberNumber)number.textContent=number.dataset.memberNumber;if(copy)copy.hidden=false;}
    else{if(number.textContent!=='KYC REQUIRED')number.textContent='KYC REQUIRED';if(copy)copy.hidden=true;}
  }
  // Optional card observers must never prevent KYC from initializing.
  if(typeof MutationObserver==='function'){
    const cardObserver=new MutationObserver(()=>{try{refreshCard();}catch(error){console.warn('KYC member-card enhancement skipped:',error);}});
    ['memberCountry','memberCardNumber','cardKycStatus'].forEach(id=>{const el=document.getElementById(id);if(el)cardObserver.observe(el,{childList:true,characterData:true,subtree:true});});
  }
  try{refreshCard();}catch(error){console.warn('KYC member-card enhancement skipped:',error);}
  document.addEventListener('click',function(event){
    const trigger=event.target&&event.target.closest&&event.target.closest('#hwc-kyc-gate-open,#hwcu-add-kyc,[data-open="kyc"]');
    if(!trigger)return;
    event.preventDefault();event.stopPropagation();if(event.stopImmediatePropagation)event.stopImmediatePropagation();
    const open=window.renderHwcKycFlow||window.openHwcKyc||openKyc;
    try{const result=open();if(result&&typeof result.catch==='function')result.catch(function(error){console.error('KYC could not be opened:',error);if(typeof showNotice==='function')showNotice(error&&error.message||'KYC could not be opened.');});}
    catch(error){console.error('KYC could not be opened:',error);if(typeof showNotice==='function')showNotice(error&&error.message||'KYC could not be opened.');}
  },true);
  const profileStatus=document.getElementById('profileKycStatus');
  if(profileStatus){if(typeof MutationObserver==='function'){const obs=new MutationObserver(()=>{if(profileStatus.textContent.trim()==='Not Verified')profileStatus.textContent='Unverified';});obs.observe(profileStatus,{childList:true,characterData:true,subtree:true});}if(profileStatus.textContent.trim()==='Not Verified')profileStatus.textContent='Unverified';}
  window.__hwcKycFourStepInitialized = true;
})();