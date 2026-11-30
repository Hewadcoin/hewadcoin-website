/* HEWAD COIN — refreshed gold welcome and authentication presentation.
   Visual-only enhancement: preserves existing auth forms, IDs, handlers and Supabase flows. */
(function () {
  'use strict';
  if (window.__HEWAD_GOLD_WELCOME_V1) return;
  window.__HEWAD_GOLD_WELCOME_V1 = true;

  const style = document.createElement('style');
  style.id = 'hewad-gold-welcome-v1';
  style.textContent = `
    html,body{background:#100b02!important}
    #home{background:linear-gradient(145deg,#6e4700 0%,#d79c18 24%,#f7d66b 48%,#8d5b05 72%,#2a1900 100%)!important;padding:0!important}
    #home .home-stage{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(14px,3.2vh,28px);padding:clamp(18px,4vh,36px) 22px!important;background:radial-gradient(ellipse at 50% 18%,#fff1a8 0%,#e6b63e 22%,#a86c0a 52%,#4a2c00 78%,#1b1000 100%)!important;box-shadow:inset 0 0 70px #fff2a0aa!important}
    #home .home-stage:before{content:"";position:absolute;inset:10px;border:1px solid #ffe89a99;border-radius:28px;pointer-events:none}
    .hewad-welcome-brand{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;color:#2a1900;max-width:560px}
    .hewad-welcome-emblem{width:clamp(116px,27vw,190px);height:clamp(116px,27vw,190px);display:grid;place-items:center;border-radius:50%;border:5px ridge #ffe99a;background:radial-gradient(circle at 35% 25%,#fff5bb 0%,#f8d65b 18%,#b77a08 54%,#3a2300 76%,#e4ae29 100%);box-shadow:0 12px 30px #24130099,inset 0 0 0 5px #6b460a,inset 0 0 22px #fff1a0;text-shadow:0 3px 2px #fff6c5,0 7px 8px #4a2a00;color:#fff0a1;font:900 clamp(76px,18vw,132px)/1 Georgia,serif}
    .hewad-welcome-name{margin:13px 0 0;font:900 clamp(29px,7vw,48px)/1.05 Georgia,serif;letter-spacing:2px;color:#fff0ad;text-shadow:0 3px 0 #805000,0 7px 16px #241400}
    .hewad-welcome-tagline{margin:10px 0 0;color:#fff8dd;font-size:clamp(13px,3.5vw,17px);font-weight:700;letter-spacing:.7px;text-shadow:0 2px 5px #321d00}
    #home .language-wrap{top:22px;right:24px}
    #home .language-select{background:#271900eF!important;color:#fff0ad!important;border:1px solid #ffe28a!important}
    #home .home-hit{position:relative!important;top:auto!important;left:auto!important;width:min(100%,420px)!important;height:clamp(52px,7.4vh,64px)!important;min-height:52px;display:flex!important;align-items:center;justify-content:center;border-radius:15px!important;text-decoration:none!important;font-size:clamp(16px,4vw,19px)!important;font-weight:900!important;letter-spacing:.5px;box-shadow:0 7px 16px #24150077,inset 0 1px 0 #ffffff88;transition:transform .15s,filter .15s}
    #home .home-hit:active{transform:translateY(2px);filter:brightness(.94)}
    #home .create-hit{margin-top:clamp(4px,1vh,10px);background:linear-gradient(180deg,#fff07b,#ffc400 55%,#dc8b00)!important;color:#211300!important;border:1px solid #fff0a0!important}
    #home .login-hit{background:linear-gradient(180deg,#ff6b6b,#c8172c 55%,#870d20)!important;color:#fff!important;border:1px solid #ffaaaa!important}
    #home .google-hit{background:linear-gradient(180deg,#fff,#ececec)!important;color:#252525!important;border:1px solid #fff!important}
    #home .google-hit:before{content:"G";font:900 23px Arial,sans-serif;color:#4285f4;margin-right:12px}
    .auth-screen{box-sizing:border-box;min-height:100vh!important;min-height:100dvh!important;padding:22px 14px!important;overflow:auto!important;background:radial-gradient(ellipse at 50% 0%,#fff4c4 0%,#f6d77c 28%,#e6b43f 58%,#c88818 82%,#8b5708 100%)!important;background-image:radial-gradient(ellipse at 50% 0%,#fff4c4 0%,#f6d77c 28%,#e6b43f 58%,#c88818 82%,#8b5708 100%)!important}
    .auth-screen:before{content:"";position:fixed;inset:9px;border:1px solid #fff0b8;border-radius:24px;pointer-events:none;box-shadow:inset 0 0 35px #fff8}
    .auth-panel{width:min(100%,590px)!important;box-sizing:border-box;background:linear-gradient(150deg,#fffdf4f7,#fff2c9f5 58%,#f5d98df5)!important;border:1px solid #fff1bd!important;border-radius:25px!important;box-shadow:0 18px 55px #70450055,0 0 28px #fff1a077,inset 0 1px 0 #fff!important;backdrop-filter:blur(14px)!important}
    .auth-panel .brand{font:900 clamp(29px,7vw,43px)/1.05 Georgia,serif!important;letter-spacing:2px!important;color:#b87808!important;text-shadow:0 1px 0 #fff,0 3px 8px #9b650044!important}
    .auth-panel .brand:before{content:"H";display:grid;place-items:center;width:82px;height:82px;margin:0 auto 13px;border-radius:50%;border:4px ridge #fff0a5;background:radial-gradient(circle at 32% 22%,#fffde0 0%,#ffe47b 22%,#e5a91d 53%,#9b5e05 78%,#f9d66a 100%);color:#fff8cf;font:900 58px Georgia,serif;text-shadow:0 3px 3px #704300;box-shadow:0 9px 22px #7d4d1855,inset 0 0 17px #fff9d6}
    .auth-panel .heading{color:#3c2808!important}
    .auth-panel .hewad-auth-description{color:#76500d!important}
    .auth-panel .field label{color:#563807!important}
    .auth-panel .field input{border:1px solid #d9b45d!important;background:#fff!important;color:#211a0d!important;box-shadow:0 2px 8px #8b5b1010!important}
    .auth-panel .primary{background:linear-gradient(180deg,#fff07b,#ffc400 55%,#df8d00)!important;color:#211300!important;border:1px solid #fff0a0!important;box-shadow:0 6px 16px #bd790044,inset 0 1px 0 #fff9!important}
    #login .auth-panel .primary{background:linear-gradient(180deg,#ff7777,#df263b 55%,#a80e25)!important;color:#fff!important;border:1px solid #ffb8bd!important}
    .auth-panel .secondary{background:linear-gradient(180deg,#fff,#f1f1f1)!important;color:#202020!important;border:1px solid #fff!important;box-shadow:0 4px 12px #5552!important}
    .auth-panel .back,.auth-panel .text-link{color:#875608!important}
    .auth-panel .links{color:#4b3717!important}
    .auth-panel button:focus-visible{outline:3px solid #9b6500!important;outline-offset:3px!important}
    @media(max-height:700px){#home .home-stage{gap:12px;padding-top:54px!important;padding-bottom:18px!important}.hewad-welcome-emblem{width:100px;height:100px;font-size:70px}.hewad-welcome-name{font-size:28px}.hewad-welcome-tagline{margin-top:5px}}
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
    brand.innerHTML = '<div class="hewad-welcome-emblem" aria-label="HEWAD COIN emblem">H</div><h1 class="hewad-welcome-name">HEWAD COIN</h1><p class="hewad-welcome-tagline">A trusted digital asset community</p>';
    stage.appendChild(brand);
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