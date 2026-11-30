/* HEWAD COIN — refreshed gold welcome and authentication presentation.
   Visual-only enhancement: preserves existing auth forms, IDs, handlers and Supabase flows. */
(function () {
  'use strict';
  if (window.__HEWAD_GOLD_WELCOME_V3) return;
  window.__HEWAD_GOLD_WELCOME_V1 = true;

  const style = document.createElement('style');
  style.id = 'hewad-gold-welcome-v2';
  style.textContent = `
    html,body{background:#100b02!important}
    #home{background:linear-gradient(145deg,#171006 0%,#49300a 24%,#76500f 48%,#382507 72%,#100b04 100%)!important;padding:0!important}
    #home .home-stage{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:clamp(12px,2.2vh,20px);min-height:100%;padding:clamp(62px,9vh,90px) 22px clamp(24px,6vh,54px)!important;background:radial-gradient(ellipse at 50% 28%,#6f5018 0%,#49330f 35%,#261b0b 68%,#100b04 100%)!important;box-shadow:inset 0 0 70px #0009!important}
    #home .home-stage:before{content:"";position:absolute;inset:10px;border:1px solid #ffe89a99;border-radius:28px;pointer-events:none}
    .hewad-welcome-brand{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;color:#2a1900;max-width:560px}
    .hewad-welcome-emblem{width:clamp(150px,34vw,224px);height:clamp(150px,34vw,224px);display:grid;place-items:center;border-radius:50%;border:5px ridge #ffe99a;background:radial-gradient(circle at 35% 25%,#fff5bb 0%,#f8d65b 18%,#b77a08 54%,#3a2300 76%,#e4ae29 100%);box-shadow:0 12px 30px #24130099,inset 0 0 0 5px #6b460a,inset 0 0 22px #fff1a0;text-shadow:0 3px 2px #fff6c5,0 7px 8px #4a2a00;color:#fff0a1;font:900 clamp(96px,22vw,156px)/1 Georgia,serif}
    .hewad-welcome-name{margin:13px 0 0;font:900 clamp(29px,7vw,48px)/1.05 Georgia,serif;letter-spacing:2px;color:#fff0ad;text-shadow:0 3px 0 #805000,0 7px 16px #241400}
    .hewad-welcome-tagline{margin:10px 0 0;color:#fff8dd;font-size:clamp(13px,3.5vw,17px);font-weight:700;letter-spacing:.7px;text-shadow:0 2px 5px #321d00}
    #home .language-wrap{top:22px;right:24px}
    #home .language-select{background:#271900eF!important;color:#fff0ad!important;border:1px solid #ffe28a!important}
    #home .home-hit{position:relative!important;top:auto!important;left:auto!important;width:min(100%,420px)!important;height:clamp(52px,7.4vh,64px)!important;min-height:52px;display:flex!important;align-items:center;justify-content:center;border-radius:15px!important;text-decoration:none!important;font-size:clamp(16px,4vw,19px)!important;font-weight:900!important;letter-spacing:.5px;box-shadow:0 7px 16px #24150077,inset 0 1px 0 #ffffff88;transition:transform .15s,filter .15s}
    #home .home-hit:active{transform:translateY(2px);filter:brightness(.94)}
    #home .create-hit{margin-top:0;background:linear-gradient(180deg,#fff07b,#ffc400 55%,#dc8b00)!important;color:#211300!important;border:1px solid #fff0a0!important}
    #home .login-hit{background:linear-gradient(180deg,#ff6b6b,#c8172c 55%,#870d20)!important;color:#fff!important;border:1px solid #ffaaaa!important}
    #home .google-hit{background:linear-gradient(180deg,#fff,#ececec)!important;color:#252525!important;border:1px solid #fff!important}
    #home .google-hit:before{content:"G";font:900 23px Arial,sans-serif;color:#4285f4;margin-right:12px}
    .auth-screen{box-sizing:border-box;min-height:100vh!important;min-height:100dvh!important;padding:22px 14px!important;overflow:auto!important;background:radial-gradient(ellipse at 50% 0%,#75551b 0%,#49330e 30%,#261b0a 62%,#100b04 100%)!important;background-image:radial-gradient(ellipse at 50% 0%,#75551b 0%,#49330e 30%,#261b0a 62%,#100b04 100%)!important}
    .auth-screen:before{content:"";position:fixed;inset:9px;border:1px solid #ffdf7b88;border-radius:24px;pointer-events:none}
    .auth-panel{width:min(100%,590px)!important;box-sizing:border-box;background:linear-gradient(155deg,#261900f2,#100b03f5 55%,#2c1c05f2)!important;border:1px solid #f5cf5c!important;box-shadow:0 18px 55px #0009,0 0 28px #ffcc3b55!important}
    .auth-panel .brand{font:900 clamp(29px,7vw,43px)/1.05 Georgia,serif!important;letter-spacing:2px!important;color:#ffd75c!important;text-shadow:0 2px 0 #704400,0 5px 14px #000!important}
    .auth-panel .brand:before{content:"H";display:grid;place-items:center;width:76px;height:76px;margin:0 auto 13px;border-radius:50%;border:3px ridge #ffe58b;background:radial-gradient(circle at 35% 25%,#fff1a5,#d99b18 46%,#4c2d00 80%);color:#fff0a0;font:900 54px Georgia,serif;text-shadow:0 3px 3px #4b2c00;box-shadow:0 7px 20px #0009,inset 0 0 14px #fff5bd}
    .auth-panel .heading{color:#fff!important}
    .auth-panel .primary{background:linear-gradient(180deg,#ffe875,#ffc400 55%,#df8d00)!important;color:#211300!important;border:1px solid #fff0a0!important}
    #login .auth-panel .primary{background:linear-gradient(180deg,#ff7278,#d51f36 55%,#8e1022)!important;color:#fff!important;border:1px solid #ffabb1!important}
    .auth-panel .secondary{background:linear-gradient(180deg,#fff,#e9e9e9)!important;color:#202020!important;border:1px solid #fff!important}
    .auth-panel .back,.auth-panel .text-link{color:#ffe28a!important}\n    #login .auth-panel > .links{display:none!important}\n    .hewad-welcome-brand{margin-top:auto!important;margin-bottom:auto!important}\n    #home .home-hit{flex:0 0 auto!important}\n    @media(max-height:700px){.hewad-welcome-emblem{width:132px;height:132px;font-size:92px}.hewad-welcome-brand{margin-top:auto!important;margin-bottom:auto!important}#home .home-stage{padding-top:56px!important;padding-bottom:20px!important}}
    @media(max-height:700px){#home .home-stage{gap:12px;padding-top:54px!important;padding-bottom:18px!important}.hewad-welcome-emblem{width:100px;height:100px;font-size:70px}.hewad-welcome-name{font-size:28px}.hewad-welcome-tagline{margin-top:5px}}

    /* Final requested layout: top brand, centered description, bottom actions */
    #home .home-stage{height:100%!important;min-height:100%!important;overflow:hidden!important;justify-content:flex-start!important;gap:0!important;padding:clamp(34px,5vh,54px) 22px clamp(20px,3.5vh,32px)!important;background:radial-gradient(ellipse at 50% 20%,#74551d 0%,#50390f 38%,#2c210f 72%,#171109 100%)!important}
    .hewad-welcome-brand{flex:0 0 auto!important;margin:0 auto!important;max-width:560px!important}
    .hewad-welcome-description{flex:0 1 auto!important;margin:auto auto!important;max-width:460px!important;padding:15px 22px!important;border:1px solid #d5ad5d99!important;border-radius:16px!important;background:linear-gradient(145deg,#211809dd,#4b3516dd)!important;color:#f8e7bd!important;font:800 clamp(14px,3.7vw,18px)/1.6 Georgia,serif!important;letter-spacing:.8px!important;text-align:center!important;text-shadow:0 2px 6px #000!important;box-shadow:0 10px 26px #0006,inset 0 1px 0 #fff2!important}
    .hewad-welcome-emblem{width:clamp(118px,22vh,176px)!important;height:clamp(118px,22vh,176px)!important;font-size:clamp(78px,15vh,122px)!important;border-width:6px!important;box-shadow:0 14px 32px #080500bb,inset 0 0 0 5px #73500f,inset 0 0 28px #fff4b8!important}
    .hewad-welcome-name{margin-top:10px!important;font-size:clamp(27px,6vw,43px)!important;letter-spacing:2.5px!important}
    .hewad-welcome-tagline{margin:clamp(10px,2vh,18px) auto 0!important;max-width:440px!important;padding:12px 18px!important;border:1px solid #d5ad5d99!important;border-radius:14px!important;background:linear-gradient(145deg,#211809bb,#4b3516bb)!important;color:#f8e7bd!important;font-size:clamp(13px,3.4vw,16px)!important;line-height:1.55!important;letter-spacing:.55px!important;text-shadow:0 2px 5px #000!important;box-shadow:0 8px 22px #0005,inset 0 1px 0 #fff2!important}
    #home .home-hit{flex:0 0 auto!important;width:min(100%,420px)!important;height:clamp(50px,7vh,60px)!important;margin:0 auto 12px!important}
    #home .create-hit{margin-top:auto!important}
    #home .google-hit{margin-bottom:0!important}
    #signup.auth-screen{height:100vh!important;height:100dvh!important;min-height:100vh!important;min-height:100dvh!important;max-height:100vh!important;max-height:100dvh!important;overflow:hidden!important;padding:6px 12px!important;align-items:center!important}
    #signup .auth-panel{width:min(100%,590px)!important;max-height:calc(100dvh - 12px)!important;overflow:hidden!important;padding:10px 18px 8px!important;display:flex!important;flex-direction:column!important;justify-content:center!important}
    #signup .brand{font-size:clamp(22px,4.5vw,29px)!important;margin:0 0 2px!important}
    #signup .heading{font-size:clamp(16px,3.5vw,20px)!important;margin:0 0 7px!important}
    #signup .hewad-auth-description{font-size:12px!important;margin:2px 0 7px!important}
    #signup .form-grid{gap:7px 10px!important}
    #signup .field{gap:3px!important}
    #signup .field label{font-size:12px!important}
    #signup .field input{height:39px!important;min-height:39px!important;font-size:14px!important;padding:0 10px!important}
    #signup .primary{height:43px!important;min-height:43px!important;margin-top:9px!important;font-size:16px!important}
    #signup .back{margin:4px auto 0!important;padding:3px 0!important}
    @media(max-height:720px){#home .home-stage{padding-top:24px!important;padding-bottom:16px!important}.hewad-welcome-emblem{width:104px!important;height:104px!important;font-size:70px!important}.hewad-welcome-name{font-size:26px!important}.hewad-welcome-tagline{margin-top:7px!important;padding:8px 12px!important}#home .home-hit{height:46px!important;margin-bottom:8px!important}#signup .auth-panel{padding:6px 14px 5px!important}#signup .form-grid{gap:5px 8px!important}#signup .field input{height:35px!important;min-height:35px!important}#signup .primary{height:39px!important;min-height:39px!important;margin-top:6px!important}}
    @media(max-width:350px){#signup .field label{font-size:11px!important}#signup .field input{font-size:13px!important}}

  `;
  document.head.appendChild(style);

  function buildWelcome() {
    const home = document.getElementById('home');
    const stage = home && home.querySelector('.home-stage');
    if (!stage || stage.dataset.goldWelcome === '1') return;
    const language = stage.querySelector('.language-wrap');
    const create = document.getElementById('openSignup');
    const login = document.getElementById('openLogin');
    const google = document.getElementById('googleHome');
    if (!create || !login || !google) return;
    stage.replaceChildren();
    if (language) stage.appendChild(language);
    const brand = document.createElement('div');
    brand.className = 'hewad-welcome-brand';
    brand.innerHTML = '<div class="hewad-welcome-emblem" aria-label="HEWAD COIN emblem">H</div><h1 class="hewad-welcome-name">HEWAD COIN</h1>';
    const description = document.createElement('p');
    description.className = 'hewad-welcome-description';
    description.textContent = 'HEWAD GROUP • INVESTMENT & TRADING COMPANY';
    stage.append(brand, description);
    create.textContent = 'CREATE ACCOUNT';
    login.textContent = 'LOGIN';
    google.textContent = 'Continue with Google';
    stage.append(create, login, google);
    stage.dataset.goldWelcome = '1';
  }

  function polishAuth() {
    ['signup','login'].forEach(id => {
      const screen = document.getElementById(id);
      const panel = screen && screen.querySelector('.auth-panel');
      if (!panel || panel.dataset.goldBrand === '1') return;
      const heading = panel.querySelector('.heading');
      if (heading) {
        const desc = document.createElement('p');
        desc.className = 'hewad-auth-description';
        desc.textContent = id === 'signup' ? 'Create your HEWAD COIN account' : 'Welcome back to your HEWAD COIN account';
        desc.style.cssText = 'margin:8px 0 18px;text-align:center;color:#f5dfaa;font-size:15px';
        heading.insertAdjacentElement('afterend', desc);
      }
      panel.dataset.goldBrand = '1';
    });
  }
  buildWelcome();
  polishAuth();
  document.addEventListener('DOMContentLoaded', function(){buildWelcome();polishAuth();});
  const observer = new MutationObserver(function(){buildWelcome();polishAuth();});
  observer.observe(document.documentElement,{childList:true,subtree:true});
})();