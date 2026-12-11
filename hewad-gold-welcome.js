/* HEWAD COIN — refreshed gold welcome and authentication presentation.
   Visual-only enhancement: preserves existing auth forms, IDs, handlers and Supabase flows. */
(function () {
  'use strict';
  if (window.__HEWAD_GOLD_WELCOME_V4) return;
  window.__HEWAD_GOLD_WELCOME_V4 = true;

  const style = document.createElement('style');
  style.id = 'hewad-gold-welcome-v4';
  style.textContent = `
    html,body{background:#24190d!important}
    #home{background:linear-gradient(145deg,#21180e,#72501d 48%,#302012)!important;padding:0!important}
    #home .home-stage{box-sizing:border-box;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;height:100dvh;min-height:100dvh;overflow:hidden;gap:0;padding:clamp(24px,4vh,42px) 20px clamp(18px,3vh,28px)!important;background:radial-gradient(ellipse at 50% 22%,#86642d 0%,#59401e 42%,#392819 76%,#24190f 100%)!important;box-shadow:inset 0 0 70px #10090088!important}
    #home .home-stage:before{content:"";position:absolute;inset:9px;border:1px solid #e9c77a88;border-radius:26px;pointer-events:none}
    .hewad-welcome-brand{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;flex:0 0 auto;margin:0 auto!important}
    .hewad-welcome-emblem{position:relative;width:clamp(138px,24vh,190px);height:clamp(138px,24vh,190px);display:grid;place-items:center;border:0;background:transparent;box-shadow:0 14px 32px #0008;transform:perspective(600px) rotateX(5deg);font-size:0}
    .hewad-welcome-emblem:before,.hewad-welcome-emblem:after{display:none}
    .hewad-trading-logo{display:block;width:100%;height:100%;overflow:visible;filter:drop-shadow(0 10px 9px #0009)}
    .hewad-trading-logo .logo-h{font:900 106px Georgia,serif;fill:url(#hewadGold);stroke:#8b5b08;stroke-width:1.5;paint-order:stroke fill;filter:url(#hewadHDepth)}
    .hewad-trading-logo .logo-plate{fill:url(#hewadWhite);stroke:#d7e1ea;stroke-width:3}
    .hewad-trading-logo .logo-grid{fill:none;stroke:#4ca9ed;stroke-width:1.6;opacity:.58}
    .hewad-trading-logo .logo-bars{fill:url(#hewadBlue);stroke:#1265b0;stroke-width:1}
    .hewad-trading-logo .logo-arrow{fill:none;stroke:#00d45a;stroke-width:9;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 2px 2px #005b2a)}
    .hewad-trading-logo .logo-arrowhead{fill:#00d45a;stroke:#007b35;stroke-width:1.5}

    .hewad-welcome-emblem:before{content:"";position:absolute;width:78%;height:34%;border:7px solid #fff56b;border-left-color:#c17b00;border-bottom-color:#e3a500;border-radius:50%;transform:rotate(-28deg);filter:drop-shadow(0 5px 3px #170d04);pointer-events:none}
    .hewad-welcome-emblem:after{content:"✦";position:absolute;top:9%;right:14%;font:900 25px Georgia,serif;color:#fffed0;text-shadow:0 2px 5px #6a3e00;pointer-events:none}
    .hewad-welcome-name{margin:12px 0 0;font:900 clamp(30px,7vw,46px)/1.05 Georgia,serif;letter-spacing:2.2px;color:#fff200;text-shadow:1px 1px 0 #fffba8,2px 2px 0 #f2c900,4px 5px 0 #a96800,0 8px 16px #241400}
    .hewad-welcome-description{flex:0 1 auto;margin:auto auto!important;max-width:460px;padding:16px 22px;border:1px solid #e2bd6c99;border-radius:16px;background:linear-gradient(145deg,#392a18dd,#62471fdd);color:#fff0ce;font:800 clamp(14px,3.7vw,18px)/1.65 Georgia,serif;letter-spacing:.8px;text-align:center;text-shadow:0 2px 6px #000;box-shadow:0 10px 26px #0005,inset 0 1px 0 #fff2}
    #home .language-wrap{top:14px;right:18px;z-index:3}
    #home .language-select{background:#332516!important;color:#fff0ad!important;border:1px solid #e6c778!important}
    #home .home-hit{position:relative!important;top:auto!important;left:auto!important;transform:translateY(-12px)!important;flex:0 0 auto!important;width:min(100%,420px)!important;height:clamp(50px,7vh,60px)!important;min-height:50px;display:flex!important;align-items:center;justify-content:center;margin:0 auto 10px!important;border-radius:15px!important;text-decoration:none!important;font-size:clamp(16px,4vw,19px)!important;font-weight:900!important;letter-spacing:.5px;box-shadow:0 7px 16px #24150077,inset 0 1px 0 #ffffff88}
    #home .create-hit{margin-top:0!important;background:linear-gradient(180deg,#fff77a,#ffd900 55%,#e9a300)!important;color:#211300!important;border:1px solid #fff7a8!important}
    #home .login-hit{margin-top:auto!important;background:linear-gradient(180deg,#ff7777,#c8172c 55%,#870d20)!important;color:#fff!important;border:1px solid #ffaaaa!important}
    #home .google-hit{background:linear-gradient(180deg,#fff,#ececec)!important;color:#252525!important;border:1px solid #fff!important;margin-bottom:0!important}
    #home .google-hit:before{content:"G";font:900 23px Arial,sans-serif;color:#4285f4;margin-right:12px}
    .auth-screen{box-sizing:border-box;min-height:100vh!important;min-height:100dvh!important;padding:18px 14px!important;overflow:auto!important;background:radial-gradient(ellipse at 50% 0%,#86642d 0%,#59401e 38%,#392819 72%,#24190f 100%)!important}
    .auth-panel{width:min(100%,590px)!important;box-sizing:border-box;background:linear-gradient(155deg,#332516f5,#21170df5 58%,#3b2a16f5)!important;border:1px solid #e2c16d!important;box-shadow:0 18px 55px #0008,0 0 24px #ffcc3b22!important}
    .auth-panel .brand{font:900 clamp(26px,6vw,40px)/1.05 Georgia,serif!important;letter-spacing:2px!important;color:#ffdc79!important}
    .auth-panel .brand:before{content:"H";display:grid;place-items:center;width:66px;height:66px;margin:0 auto 10px;border-radius:50%;border:3px ridge #ffe58b;background:radial-gradient(circle at 35% 25%,#fff1a5,#d99b18 46%,#4c2d00 80%);color:#fff0a0;font:900 48px Georgia,serif;text-shadow:0 3px 3px #4b2c00;box-shadow:0 7px 20px #0009,inset 0 0 14px #fff5bd}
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
    brand.innerHTML = '<div class="hewad-welcome-emblem" role="img" aria-label="HEWAD COIN trading emblem with metallic gold H, white plate, green rising arrow and blue market grid"><svg class="hewad-trading-logo" viewBox="0 0 200 200" aria-hidden="true"><defs><linearGradient id="hewadGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a6"/><stop offset=".24" stop-color="#f6d65b"/><stop offset=".52" stop-color="#d4a52b"/><stop offset=".78" stop-color="#a66c10"/><stop offset="1" stop-color="#ffe98a"/></linearGradient><linearGradient id="hewadWhite" x1="0" y1="0" x2="0.9" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".58" stop-color="#f5f8fb"/><stop offset="1" stop-color="#dbe4ec"/></linearGradient><linearGradient id="hewadBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8bd8ff"/><stop offset="1" stop-color="#176ab6"/></linearGradient><filter id="hewadHDepth" x="-30%" y="-20%" width="170%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="2" result="blur"/><feOffset in="blur" dx="3" dy="5" result="offset"/><feComponentTransfer in="offset" result="shadow"><feFuncA type="linear" slope=".65"/></feComponentTransfer><feMerge><feMergeNode in="shadow"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><path d="M100 8 181 53v94l-81 45-81-45V53Z" fill="#102536" stroke="#4aa8e8" stroke-width="3"/><path class="logo-plate" d="M100 19 169 58v80l-69 39-69-39V58Z"/><path class="logo-grid" d="M42 126h116M48 111h104M56 96h88M64 81h72M58 70v65M82 70v65M106 70v65M130 70v65M154 70v65"/><rect class="logo-bars" x="51" y="116" width="12" height="20" rx="2"/><rect class="logo-bars" x="73" y="103" width="12" height="33" rx="2"/><rect class="logo-bars" x="95" y="91" width="12" height="45" rx="2"/><rect class="logo-bars" x="117" y="78" width="12" height="58" rx="2"/><text class="logo-h" x="100" y="116" text-anchor="middle">H</text><path class="logo-arrow" d="m43 83 29-20 22 10 39-36"/><path class="logo-arrowhead" d="m122 34 20-5-3 21Z"/></svg></div><h1 class="hewad-welcome-name">HEWAD COIN</h1>';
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