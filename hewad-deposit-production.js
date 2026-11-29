/* HEWAD COIN — automatic USDT deposit UI. */
(function () {
  'use strict';
  if (window.__HWC_BSC_DEPOSIT_UI__) return;
  window.__HWC_BSC_DEPOSIT_UI__ = true;

  var db = window.hwcSupabase;
  var modal = document.createElement('div');
  modal.id = 'hwcBscDepositModal';
  modal.innerHTML = '<div class="hwc-bsc-deposit-backdrop"></div><section class="hwc-bsc-deposit-dialog" role="dialog" aria-modal="true" aria-labelledby="hwcBscDepositTitle"><header><h2 id="hwcBscDepositTitle">DEPOSIT USDT</h2><button type="button" id="hwcBscDepositClose" aria-label="Close">×</button></header><div id="hwcBscDepositBody"><p class="hwc-bsc-muted">Preparing your personal deposit address…</p></div></section>';
  document.body.appendChild(modal);

  var css = document.createElement('style');
  css.textContent = [
    '#hwcBscDepositModal{display:none;position:fixed;inset:0;z-index:2147483000}',
    '#hwcBscDepositModal.open{display:block}',
    '.hwc-bsc-deposit-backdrop{position:absolute;inset:0;background:rgba(0,0,0,.82);backdrop-filter:blur(5px)}',
    '.hwc-bsc-deposit-dialog{position:relative;box-sizing:border-box;width:min(94vw,520px);max-height:94dvh;overflow:auto;margin:3dvh auto 0;padding:18px;background:#111319;color:#f5f1e7;border:1px solid #8c6b2c;border-radius:18px;box-shadow:0 20px 70px #000b}',
    '.hwc-bsc-deposit-dialog header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:12px;border-bottom:1px solid #403724;margin-bottom:14px}',
    '.hwc-bsc-deposit-dialog h2{margin:0;color:#e9c35f;font-size:18px;letter-spacing:1px}',
    '.hwc-bsc-deposit-dialog header button{border:0;background:transparent;color:#fff;font-size:29px;line-height:1}',
    '.hwc-bsc-deposit-dialog .hwc-bsc-muted{color:#b7bac2;font-size:12px;line-height:1.6}',
    '.hwc-bsc-deposit-network{padding:11px;border:1px solid #4a402a;border-radius:11px;background:#1a1916;color:#e9d18d;font-weight:700;text-align:center}',
    '.hwc-bsc-deposit-qr{display:flex;justify-content:center;margin:16px 0}',
    '.hwc-bsc-deposit-qr img,.hwc-bsc-deposit-qr canvas{width:190px!important;height:190px!important;padding:8px;background:#fff;border-radius:12px;object-fit:contain;box-sizing:content-box}',
    '.hwc-bsc-deposit-address{padding:12px;border:1px solid #51452d;border-radius:10px;background:#090b10;color:#fff;font-size:12px;line-height:1.7;overflow-wrap:anywhere;word-break:break-all;text-align:center}',
    '.hwc-bsc-deposit-copy{display:block;width:100%;margin-top:10px;padding:12px;border:0;border-radius:10px;background:linear-gradient(135deg,#f0d17b,#c99b32);color:#201704;font-weight:800;font-size:14px}',
    '.hwc-bsc-deposit-warning{margin-top:14px;padding:12px;border:1px solid #765d29;border-radius:10px;background:#211c12;color:#f0d99b;font-size:12px;line-height:1.65}',
    '.hwc-bsc-deposit-contract{margin-top:12px;color:#a8aab1;font-size:10px;overflow-wrap:anywhere}',
    '@media(max-width:480px){.hwc-bsc-deposit-dialog{margin:2dvh auto 0;padding:14px}.hwc-bsc-deposit-qr img{width:170px;height:170px}}'
  ].join('');
  document.head.appendChild(css);

  function notice(message) {
    if (typeof window.showNotice === 'function') window.showNotice(message);
    else alert(message);
  }

  function close() { modal.classList.remove('open'); }
  modal.querySelector('.hwc-bsc-deposit-backdrop').addEventListener('click', close);
  document.getElementById('hwcBscDepositClose').addEventListener('click', close);

  function copyAddress(address) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(address).then(function () {
        notice('BSC deposit address copied.');
      }).catch(function () { fallbackCopy(address); });
    } else fallbackCopy(address);
  }

  function fallbackCopy(address) {
    var input = document.createElement('textarea');
    input.value = address;
    input.style.position = 'fixed';
    input.style.opacity = '0';
    document.body.appendChild(input);
    input.select();
    try { document.execCommand('copy'); notice('BSC deposit address copied.'); }
    catch (error) { notice('Please copy the address manually.'); }
    input.remove();
  }

  function renderQr(address) {
    var host = document.getElementById('hwcBscDepositQr');
    if (!host) return;
    function draw() {
      if (!window.QRCode) return;
      host.innerHTML = '';
      new window.QRCode(host, {
        text: address,
        width: 190,
        height: 190,
        colorDark: '#000000',
        colorLight: '#ffffff',
        correctLevel: window.QRCode.CorrectLevel.M,
      });
    }
    if (window.QRCode) { draw(); return; }
    var script = document.getElementById('hwc-qrcode-library');
    if (script) {
      script.addEventListener('load', draw, { once: true });
      return;
    }
    script = document.createElement('script');
    script.id = 'hwc-qrcode-library';
    script.src = 'https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js';
    script.onload = draw;
    script.onerror = function () {
      host.innerHTML = '<span class="hwc-bsc-muted">QR unavailable. Please use the copy address button.</span>';
    };
    document.head.appendChild(script);
  }

  async function openDeposit() {
    db = window.hwcSupabase || db;
    if (!db || !db.functions || !db.auth || typeof db.auth.getUser !== 'function') {
      notice('Please sign in again before opening your deposit address.');
      return;
    }
    var authResult = await db.auth.getUser();
    if (authResult.error || !authResult.data || !authResult.data.user) {
      notice('Please sign in again before opening your deposit address.');
      return;
    }

    modal.classList.add('open');
    var host = document.getElementById('hwcBscDepositBody');
    host.innerHTML = '<p class="hwc-bsc-muted">Preparing your personal BSC deposit address…</p>';

    try {
      var response = await db.functions.invoke('bsc-usdt-deposit/address', { method: 'POST' });
      if (response.error) {
        var message = response.error.message || 'Deposit address could not be loaded.';
        if (response.error.context && typeof response.error.context.json === 'function') {
          try {
            var details = await response.error.context.json();
            if (details && details.error) message = details.error;
          } catch (_) {}
        }
        throw new Error(message);
      }
      var data = response.data || {};
      if (!data.success || !/^0x[a-fA-F0-9]{40}$/.test(String(data.address || ''))) {
        throw new Error(data.error || 'The deposit service returned an invalid address.');
      }

      var address = String(data.address);
      host.innerHTML =
        '<div class="hwc-bsc-deposit-network">BNB SMART CHAIN · BEP20 · USDT</div>' +
        '<div class="hwc-bsc-deposit-qr" id="hwcBscDepositQr" aria-label="QR code for your personal USDT deposit address"></div>' +
        '<div class="hwc-bsc-deposit-address" id="hwcBscDepositAddress">' + address + '</div>' +
        '<button type="button" class="hwc-bsc-deposit-copy" id="hwcBscDepositCopy">COPY DEPOSIT ADDRESS</button>' +
        '<div class="hwc-bsc-deposit-warning"><b>Important:</b> Send only USDT using the BNB Smart Chain (BEP20) network to this address. Deposits on TRC20, ERC20, or other networks will not be credited. Your balance is updated after the blockchain transfer is confirmed.</div>' +
        '<div class="hwc-bsc-deposit-contract">USDT contract: ' + String(data.token_contract || '') + '</div>';

      document.getElementById('hwcBscDepositCopy').addEventListener('click', function () {
        copyAddress(address);
      });
      renderQr(address);
    } catch (error) {
      host.innerHTML = '<p class="hwc-bsc-muted">' + String(error.message || 'Deposit service is not ready yet.').replace(/[&<>"]/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]); }) + '</p><p class="hwc-bsc-muted">Please try again later or contact support.</p>';
    }
  }

  window.openHwcDepositPage = openDeposit;

  document.addEventListener('click', function (event) {
    var tile = event.target && event.target.closest
      ? event.target.closest('[data-action="Deposit" i]')
      : null;
    if (!tile && event.target && event.target.closest) {
      var candidate = event.target.closest('.dash-tile,.menu-item,.dashboard-item,.dash-card,.menu-card,button,a,[role="button"],[onclick]');
      var label = candidate ? String(candidate.innerText || candidate.textContent || '').replace(/\s+/g, ' ').trim() : '';
      if (candidate && /^(?:usdt\s+deposit|deposit\s+usdt|deposit)$/i.test(label)) tile = candidate;
    }
    if (!tile) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openDeposit();
  }, true);
})();
