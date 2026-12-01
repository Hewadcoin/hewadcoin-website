/* HEWAD COIN — 3D trading-arrow emblem and authentication presentation.
   Visual-only enhancement: preserves existing auth forms, IDs, handlers and Supabase flows. */
(function () {
  'use strict';
  if (window.__HEWAD_TRADING_LOGO_V5) return;
  window.__HEWAD_TRADING_LOGO_V5 = true;

  const tradingLogoSvg = `<svg class="hewad-trading-logo" viewBox="0 0 220 220" role="img" aria-label="HEWAD COIN H logo with rising market chart"><defs><linearGradient id="hdc-silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".24" stop-color="#b9c8d2"/><stop offset=".48" stop-color="#f4f7f8"/><stop offset=".72" stop-color="#718493"/><stop offset="1" stop-color="#e4edf1"/></linearGradient><linearGradient id="hdc-gold" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#fff1b0"/><stop offset=".35" stop-color="#d8ae58"/><stop offset=".7" stop-color="#9b6a20"/><stop offset="1" stop-color="#f5d88a"/></linearGradient><linearGradient id="hdc-blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#294c62"/><stop offset="1" stop-color="#101d2a"/></linearGradient><filter id="hdc-shadow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="blur"/><feOffset dy="4" result="offset"/><feComponentTransfer><feFuncA type="linear" slope=".55"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><circle cx="110" cy="110" r="99" fill="url(#hdc-blue)" stroke="url(#hdc-gold)" stroke-width="5"/><circle cx="110" cy="110" r="88" fill="none" stroke="#8ca3b0" stroke-opacity=".45" stroke-width="1.5"/><g opacity=".8" stroke="url(#hdc-gold)" stroke-width="5" stroke-linecap="round" fill="none"><path d="M43 133 L75 111 L100 119 L132 82 L158 91 L183 53"/><path d="M166 53 H183 V70"/></g><g fill="url(#hdc-gold)" stroke="#533d1e" stroke-width="1.5" opacity=".88"><path d="M47 145 V121 H57 V145 Z"/><path d="M68 128 V101 H78 V128 Z"/><path d="M146 125 V98 H156 V125 Z"/><path d="M168 91 V66 H178 V91 Z"/></g><g filter="url(#hdc-shadow)" stroke="#526574" stroke-width="2" stroke-linejoin="round"><path d="M75 58 L98 58 L98 101 L139 101 L139 58 L162 58 L162 163 L139 163 L139 122 L98 122 L98 163 L75 163 Z" fill="url(#hdc-silver)"/><path d="M75 58 L86 49 L109 49 L98 58 Z M139 58 L150 49 L173 49 L162 58 Z M139 163 L150 154 L173 154 L162 163 Z" fill="#f5f7f8" opacity=".85"/></g><path d="M75 58 L86 49 L86 154 L75 163 Z M98 101 L109 92 L150 92 L139 101 Z" fill="#657b89" opacity=".85"/><path d="M54 178 H166" stroke="url(#hdc-gold)" stroke-width="2.5" stroke-linecap="round" opacity=".9"/></svg>`;

  const style = document.createElement('style');
  style.id = 'hewad-trading-logo-v5';
  style.textContent = `
    html,body{background:#24190d!important}
    #home{background:linear-gradient(145deg,#21180e,#72501d 48%,#302012)!important;padding:0!important}
    #home .home-stage{box-sizing:border-box;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;height:100dvh;min-height:100dvh;overflow:hidden;gap:0;padding:clamp(24px,4vh,42px) 20px clamp(18px,3vh,28px)!important;background:radial-gradient(ellipse at 50% 22%,#86642d 0%,#59401e 42%,#392819 76%,#24190f 100%)!important;box-shadow:inset 0 0 70px #10090088!important}
    #home .home-stage:before{content:"";position:absolute;inset:9px;border:1px solid #e9c77a88;border-radius:26px;pointer-events:none}
    .hewad-welcome-brand{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;flex:0 0 auto;margin:0 auto!important}
    .hewad-welcome-emblem{position:relative;width:clamp(138px,24vh,190px);height:clamp(138px,24vh,190px);display:grid;place-items:center;border-radius:50%;border:4px ridge #d8ae58;background:radial-gradient(circle at 32% 18%,#31495a 0%,#172735 52%,#080f17 100%);box-shadow:0 14px 32px #050a10cc,0 0 26px #b88a3d55,inset 0 0 0 4px #6d5129,inset 0 0 22px #c7d9e522;transform:perspective(500px) rotateX(7deg);overflow:hidden}
    .hewad-welcome-emblem .hewad-trading-logo{width:100%;height:100%;display:block;filter:drop-shadow(0 5px 7px #0009)}
    .hewad-trading-logo{display:block;width:64px;height:64px;margin:0 auto 9px;filter:drop-shadow(0 5px 8px #0009)}
    .hewad-welcome-name{margin:12px 0 0;font:900 clamp(30px,7vw,46px)/1.05 Georgia,serif;letter-spacing:2.2px;color:#fff200;text-shadow:1px 1px 0 #fffba8,2px 2px 0 #f2c900,4px 5px 0 #a96800,0 8px 16px #241400}
    .hewad-welcome-description{flex:0 1 auto;margin:auto auto!important;max-width:460px;padding:16px 22px;border:1px solid #e2bd6c99;border-radius:16px;background:linear-gradient(145deg,#392a18dd,#62471fdd);color:#fff0ce;font:800 clamp(14px,3.7vw,18px)/1.65 Georgia,serif;letter-spacing:.8px;text-align:center;text-shadow:0 2px 6px #000;box-shadow:0 10px 26px #0005,inset 0 1px 0 #fff2}
    #home .language-wrap{top:14px;right:18px;z-index:3}
    #home .language-select{background:#332516!important;color:#fff0ad!important;border:1px solid #e6c778!important}
    #home .home-hit{position:relative!important;top:auto!important;left:auto!important;flex:0 0 auto!important;width:min(100%,420px)!important;height:clamp(50px,7vh,60px)!important;min-height:50px;display:flex!important;align-items:center;justify-content:center;margin:0 auto 10px!important;border-radius:15px!important;text-decoration:none!important;font-size:clamp(16px,4vw,19px)!important;font-weight:900!important;letter-spacing:.5px;box-shadow:0 7px 16px #24150077,inset 0 1px 0 #ffffff88}
    #home .create-hit{margin-top:0!important;background:linear-gradient(180deg,#fff77a,#ffd900 55%,#e9a300)!important;color:#211300!important;border:1px solid #fff7a8!important}
    #home .login-hit{margin-top:auto!important;background:linear-gradient(180deg,#ff7777,#c8172c 55%,#870d20)!important;color:#fff!important;border:1px solid #ffaaaa!important}
    #home .google-hit{background:linear-gradient(180deg,#fff,#ececec)!important;color:#252525!important;border:1px solid #fff!important;margin-bottom:0!important}
    #home .google-hit:before{content:"G";font:900 23px Arial,sans-serif;color:#4285f4;margin-right:12px}
    .auth-screen{box-sizing:border-box;min-height:100vh!important;min-height:100dvh!important;padding:18px 14px!important;overflow:auto!important;background:radial-gradient(ellipse at 50% 0%,#86642d 0%,#59401e 38%,#392819 72%,#24190f 100%)!important}
    .auth-panel{width:min(100%,590px)!important;box-sizing:border-box;background:linear-gradient(155deg,#332516f5,#21170df5 58%,#3b2a16f5)!important;border:1px solid #e2c16d!important;box-shadow:0 18px 55px #0008,0 0 24px #ffcc3b22!important}
    .auth-panel .brand{font:900 clamp(26px,6vw,40px)/1.05 Georgia,serif!important;letter-spacing:2px!important;color:#ffdc79!important}
    .auth-panel .brand:before{content:none!important;display:none!important}
    .auth-panel .brand{display:flex!important;flex-direction:column;align-items:center}
    .auth-panel .brand .hewad-trading-logo{width:64px;height:64px;margin:0 auto 9px}
    .auth-panel .heading{color:#fff!important}
    .auth-panel .primary{background:linear-gradient(180deg,#ffe875,#ffc400 55%,#df8d00)!important;color:#211300!important;border:1px solid #fff0a0!important}
    #login .auth-panel .primary{background:linear-gradient(180deg,#ff7278,#d51f36 55%,#8e1022)!important;color:#fff!important;border:1px solid #ffabb1!important}
    .auth-panel .secondary{background:linear-gradient(180deg,#fff,#e9e9e9)!important;color:#202020!important;border:1px solid #fff!important}
    .auth-panel .back,.auth-panel .text-link{color:#ffe28a!important}
    #login .auth-panel #goSignup,#login .auth-panel #goSignupRow,#signup .auth-panel .links a[href*="login"]{display:none!important}
    #signup.auth-screen{height:100vh!important;height:100dvh!important;min-height:100vh!important;min-height:100dvh!important;max-height:100vh!important;overflow:hidden!important;padding:6px 12px!important;align-items:center!important}
    #signup .auth-panel{width:min(100%,590px)!important;max-height:calc(100dvh - 12px)!important;overflow:hidden!important;padding:8px 16px!important;display:flex!important;flex-direction:column!important;justify-content:center!important}
    #signup .brand{font-size:clamp(21px,4.5vw,28px)!important;margin:0 0 2px!important}
    #signup .heading{font-size:clamp(15px,3.5vw,19px)!important;margin:0 0 5px!important}
    #signup .hewad-auth-description{font-size:11px!important;margin:2px 0 5px!important}
    #signup .form-grid{gap:5px 8px!important}
    #signup .field{gap:2px!important}
    #signup .field label{font-size:11px!important}
    #signup .field input{height:34px!important;min-height:34px!important;font-size:13px!important;padding:0 9px!important}
    #signup .primary{height:38px!important;min-height:38px!important;margin-top:6px!important;font-size:15px!important}
    #signup .back{margin:3px auto 0!important;padding:2px 0!important}
    @media(max-height:720px){#home .home-stage{padding-top:18px!important;padding-bottom:14px!important}.hewad-welcome-emblem{width:112px;height:112px;font-size:78px}.hewad-welcome-name{font-size:27px}.hewad-welcome-description{padding:10px 14px;font-size:13px}#home .home-hit{height:44px!important;min-height:44px!important;margin-bottom:7px!important}#signup .auth-panel{padding:5px 12px!important}#signup .form-grid{gap:4px 7px!important}#signup .field input{height:31px!important;min-height:31px!important}#signup .primary{height:35px!important;min-height:35px!important;margin-top:5px!important}}
    @media(max-width:350px){#signup .field label{font-size:10px!important}#signup .field input{font-size:12px!important}}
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
    brand.innerHTML = '<div class="hewad-welcome-emblem" aria-label="HEWAD COIN 3D trading emblem">' + tradingLogoSvg + '</div><h1 class="hewad-welcome-name">HEWAD COIN</h1>';
    const description = document.createElement('p');
    description.className = 'hewad-welcome-description';
    description.textContent = 'HEWAD COIN IS YOUR FUTURE';
    stage.append(brand, description);
    create.textContent = 'CREATE ACCOUNT';
    login.textContent = 'LOGIN';
    google.textContent = 'Continue with Google';
    stage.append(login, create, google);
    const signupRow = document.getElementById('goSignup');
    if (signupRow) {
      const row = signupRow.closest('.links');
      if (row) row.remove();
    }
    stage.dataset.goldWelcome = '1';
  }

  function polishAuth() {
    ['signup','login'].forEach(id => {
      const screen = document.getElementById(id);
      const panel = screen && screen.querySelector('.auth-panel');
      if (!panel || panel.dataset.goldBrand === '1') return;
      const authBrand = panel.querySelector('.brand');
      if (authBrand && !authBrand.querySelector('.hewad-trading-logo')) authBrand.insertAdjacentHTML('afterbegin', tradingLogoSvg);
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