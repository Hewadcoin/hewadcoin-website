(function () {
  'use strict';
  if (window.__hewadChangePasswordLoaded) return;
  window.__hewadChangePasswordLoaded = true;

  const db = typeof hwcSupabase !== 'undefined' ? hwcSupabase : window.hwcSupabase;
  if (!db || !db.auth) {
    console.error('HEWAD Change Password: Supabase client is unavailable.');
    return;
  }

  const style = document.createElement('style');
  style.id = 'hwc-change-password-style';
  style.textContent = `
    #hwcChangePasswordPage{display:none;position:fixed;inset:0;z-index:100002;overflow-y:auto;padding:clamp(10px,2.5vh,24px) 12px;background:radial-gradient(ellipse at 12% 0%,#173c2a 0%,#151b19 28%,#080b09 72%);box-sizing:border-box}
    #hwcChangePasswordPage.open{display:block}
    #hwcChangePasswordPage *{box-sizing:border-box}
    #hwcChangePasswordPage .hwc-cp-card{position:relative;width:min(100%,700px);min-height:calc(100vh - 2 * clamp(10px,2.5vh,24px));margin:0 auto;padding:24px clamp(18px,4vw,42px);border:1px solid #397b55;border-radius:24px;background:radial-gradient(ellipse at top right,#1c3b2b 0%,transparent 42%),linear-gradient(155deg,#151d18,#090d0b 72%);color:#f7f7f7;box-shadow:0 24px 80px #000c,0 0 34px #2bb66b12}
    #hwcChangePasswordPage .hwc-cp-close{position:absolute;top:12px;right:14px;width:34px;height:34px;border:1px solid #514323;border-radius:50%;background:#ffffff08;color:#d9bd76;font-size:21px;cursor:pointer}
    #hwcChangePasswordPage .hwc-cp-progress{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:0 0 20px;padding:13px 10px;border:1px solid #43b978;border-radius:15px;background:linear-gradient(120deg,#176b43 0%,#0d4b30 48%,#123b28 100%);box-shadow:0 8px 28px #0008,0 0 22px #2fc87925}
    #hwcChangePasswordPage .hwc-cp-step{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0;color:#9aa49d;font-size:10px;text-align:center}
    #hwcChangePasswordPage .hwc-cp-step:not(:last-child):after{content:"";position:absolute;z-index:0;top:14px;left:calc(50% + 18px);width:calc(100% - 28px);height:2px;background:#39443e}
    #hwcChangePasswordPage .hwc-cp-step.done:not(:last-child):after{background:#35bd79}
    #hwcChangePasswordPage .hwc-cp-step-number{position:relative;z-index:1;display:grid;place-items:center;width:29px;height:29px;border:1px solid #56645b;border-radius:50%;background:#151b17;color:#b7c0b9;font-size:12px;font-weight:800}
    #hwcChangePasswordPage .hwc-cp-step.active .hwc-cp-step-number{border-color:#e5bd58;background:#d8ad48;color:#17130b;box-shadow:0 0 0 4px #d8ad4820}
    #hwcChangePasswordPage .hwc-cp-step.done .hwc-cp-step-number{border-color:#35bd79;background:#35bd79;color:#062012}
    #hwcChangePasswordPage .hwc-cp-step.active{color:#f0cf79;font-weight:700}
    #hwcChangePasswordPage .hwc-cp-step.done{color:#74d9a4}
    #hwcChangePasswordPage .hwc-cp-mark{display:grid;place-items:center;width:58px;height:58px;margin:2px auto 14px;border:1px solid #b58a36;border-radius:18px;background:linear-gradient(145deg,#3b2d12,#17130b);color:#e8bd4a;font-size:28px;box-shadow:0 8px 26px #0008}
    #hwcChangePasswordPage h2{margin:0 24px 9px;text-align:center;color:#e8bd4a;font-size:21px;letter-spacing:.04em}
    #hwcChangePasswordPage .hwc-cp-desc{margin:0 auto 20px;max-width:340px;color:#b9bbc3;text-align:center;font-size:13px;line-height:1.55}
    #hwcChangePasswordPage label{display:block;margin:13px 0 7px;color:#e5e5e5;font-size:13px;font-weight:600}
    #hwcChangePasswordPage input{width:100%;height:47px;padding:0 13px;border:1px solid #45434a;border-radius:11px;background:#090a0e;color:#fff;font:inherit;outline:none}
    #hwcChangePasswordPage input:focus{border-color:#d1a33c;box-shadow:0 0 0 3px #d1a33c20}
    #hwcChangePasswordPage .hwc-cp-field{position:relative}
    #hwcChangePasswordPage .hwc-cp-field input{padding-right:48px}
    #hwcChangePasswordPage .hwc-cp-eye{position:absolute;right:7px;top:6px;width:35px;height:35px;border:0;border-radius:8px;background:transparent;color:#d8b65d;cursor:pointer}
    #hwcChangePasswordPage .hwc-cp-primary{width:100%;min-height:48px;margin-top:14px;position:sticky;bottom:8px;z-index:3;border:1px solid #e6bd58;border-radius:12px;background:linear-gradient(135deg,#f4d477,#c59635);color:#17130b;box-shadow:0 8px 22px #0008;font-size:13px;font-weight:800;letter-spacing:.05em;cursor:pointer}
    #hwcChangePasswordPage .hwc-cp-primary:disabled{opacity:.55;cursor:wait}
    #hwcChangePasswordPage .hwc-cp-message{min-height:18px;margin:12px 0 0;color:#bfc2cb;text-align:center;font-size:12px;line-height:1.5}
    #hwcChangePasswordPage .hwc-cp-message.error{color:#ff8585}
    #hwcChangePasswordPage .hwc-cp-otp{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin:18px 0 12px}
    #hwcChangePasswordPage .hwc-cp-otp input{height:52px;padding:0;text-align:center;font-size:21px;font-weight:800;border-color:#92702f}
    #hwcChangePasswordPage .hwc-cp-meta{display:flex;justify-content:space-between;gap:8px;color:#b9bbc3;font-size:11px}
    #hwcChangePasswordPage .hwc-cp-resend{display:block;margin:15px auto 0;padding:5px 8px;border:0;background:none;color:#e8bd4a;font-size:12px;text-decoration:underline;cursor:pointer}
    #hwcChangePasswordPage .hwc-cp-resend:disabled{color:#858585;text-decoration:none;cursor:default}
    #hwcChangePasswordPage .hwc-cp-strength{height:5px;margin-top:8px;overflow:hidden;border-radius:5px;background:#34343a}
    #hwcChangePasswordPage .hwc-cp-strength span{display:block;width:0;height:100%;background:#d5a638;transition:width .2s}
    #hwcChangePasswordPage .hwc-cp-success{color:#38ce83;text-align:center;font-size:48px;margin:4px 0 12px}
    @media(max-width:520px){#hwcChangePasswordPage{padding:6px;scroll-padding-bottom:16px}#hwcChangePasswordPage .hwc-cp-card{min-height:calc(100vh - 12px);min-height:calc(100dvh - 12px);padding:14px 13px 18px;border-radius:18px}#hwcChangePasswordPage .hwc-cp-progress{padding:9px 5px;margin-bottom:15px;gap:2px}#hwcChangePasswordPage .hwc-cp-step{font-size:9px;gap:5px}#hwcChangePasswordPage .hwc-cp-step-number{width:26px;height:26px}#hwcChangePasswordPage .hwc-cp-step:not(:last-child):after{top:12px}#hwcChangePasswordPage .hwc-cp-mark{width:43px;height:43px;margin:0 auto 8px;border-radius:13px;font-size:22px}#hwcChangePasswordPage h2{font-size:18px;margin:0 20px 6px}#hwcChangePasswordPage .hwc-cp-desc{font-size:12px;margin-bottom:12px}#hwcChangePasswordPage label{margin:9px 0 6px}#hwcChangePasswordPage input{height:45px}#hwcChangePasswordPage .hwc-cp-primary{margin-top:10px;min-height:46px}#hwcChangePasswordPage .hwc-cp-step:not(:last-child):after{left:calc(50% + 15px);width:calc(100% - 24px)}#hwcChangePasswordPage .hwc-cp-otp{gap:6px}#hwcChangePasswordPage .hwc-cp-otp input{height:47px;font-size:19px}}
  `;
  document.head.appendChild(style);

  const modal = document.createElement('div');
  modal.id = 'hwcChangePasswordPage';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'Change Password');
  modal.innerHTML = `
    <div class="hwc-cp-card">
      <button class="hwc-cp-close" type="button" aria-label="Close">×</button>
      <div class="hwc-cp-content"></div>
    </div>`;
  document.body.appendChild(modal);

  const content = modal.querySelector('.hwc-cp-content');
  const closeButton = modal.querySelector('.hwc-cp-close');
  let stage = 'email';
  let newPasswordValue = '';
  let accountEmail = '';
  let expiresAt = 0;
  let resendAt = 0;
  let ticker = null;
  let busy = false;

  function message(text, isError) {
    const el = content.querySelector('.hwc-cp-message');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('error', !!isError);
  }
  function stopTicker() {
    if (ticker) window.clearInterval(ticker);
    ticker = null;
  }
  function close() {
    stopTicker();
    modal.classList.remove('open');
    modal.removeAttribute('data-hwc-back-route');
    content.innerHTML = '';
    stage = 'email';
    accountEmail = '';
    newPasswordValue = '';
    busy = false;
  }
  function progressMarkup() {
    const labels = ['Email', 'OTP', 'New Password', 'Confirm'];
    const stages = ['email', 'otp', 'newPassword', 'confirmPassword'];
    const current = stage === 'success' ? 4 : stages.indexOf(stage);
    return '<div class="hwc-cp-progress" aria-label="Password change progress">' + labels.map((label, i) => {
      const done = i < current;
      const active = i === current;
      return '<div class="hwc-cp-step ' + (done ? 'done ' : '') + (active ? 'active' : '') + '"><span class="hwc-cp-step-number">' + (done ? '✓' : String(i + 1)) + '</span><span>' + label + '</span></div>';
    }).join('') + '</div>';
  }
  function frame(icon, heading, description, body) {
    modal.setAttribute('data-hwc-back-route', stage);
    content.innerHTML = progressMarkup() + '<div class="hwc-cp-mark">' + icon + '</div><h2>' + heading + '</h2><p class="hwc-cp-desc">' + description + '</p>' + body;
  }
  function renderEmail() {
    stage = 'email';
    frame('♙', 'CHANGE PASSWORD', 'Enter the email address registered to your HEWAD COIN account. We will send a six-digit verification code.', `
      <form id="hwcCpEmailForm">
        <label for="hwcCpEmail">Email Address</label>
        <input id="hwcCpEmail" type="email" inputmode="email" enterkeyhint="go" autocomplete="email" maxlength="254" required placeholder="Enter your email address">
        <button class="hwc-cp-primary" type="submit">CONTINUE</button>
        <p class="hwc-cp-message" role="status" aria-live="polite"></p>
      </form>`);
    content.querySelector('#hwcCpEmail').value = accountEmail;
    content.querySelector('#hwcCpEmailForm').addEventListener('submit', sendCode);
  }
  function escapeHtml(value) { return String(value).replace(/[&<>\"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' }[char])); }
  function maskedEmail(email) {
    const parts = email.split('@');
    const name = parts[0] || '';
    return escapeHtml((name.length > 2 ? name.slice(0, 2) + '•••' : name.slice(0, 1) + '••') + '@' + (parts[1] || ''));
  }
  function renderOtp() {
    stage = 'otp';
    frame('✉', 'VERIFY YOUR EMAIL ADDRESS', 'Enter the six-digit code sent to ' + maskedEmail(accountEmail) + '.', `
      <form id="hwcCpOtpForm">
        <div class="hwc-cp-otp" aria-label="Six-digit verification code">
          <input aria-label="Digit 1" inputmode="numeric" autocomplete="one-time-code" maxlength="1" required>
          <input aria-label="Digit 2" inputmode="numeric" maxlength="1" required>
          <input aria-label="Digit 3" inputmode="numeric" maxlength="1" required>
          <input aria-label="Digit 4" inputmode="numeric" maxlength="1" required>
          <input aria-label="Digit 5" inputmode="numeric" maxlength="1" required>
          <input aria-label="Digit 6" inputmode="numeric" maxlength="1" required>
        </div>
        <div class="hwc-cp-meta"><span id="hwcCpExpiry">Code expires in 05:00</span><span>6-digit code</span></div>
        <button class="hwc-cp-primary" type="submit">VERIFY EMAIL</button>
        <button class="hwc-cp-resend" id="hwcCpResend" type="button" disabled>Resend Code in 60s</button>
        <p class="hwc-cp-message" role="status" aria-live="polite"></p>
      </form>`);
    const boxes = Array.from(content.querySelectorAll('.hwc-cp-otp input'));
    boxes.forEach((box, index) => {
      box.addEventListener('input', () => {
        box.value = box.value.replace(/\D/g, '').slice(-1);
        if (box.value && boxes[index + 1]) boxes[index + 1].focus();
      });
      box.addEventListener('keydown', event => {
        if (event.key === 'Backspace' && !box.value && boxes[index - 1]) boxes[index - 1].focus();
        if (event.key === 'ArrowLeft' && boxes[index - 1]) boxes[index - 1].focus();
        if (event.key === 'ArrowRight' && boxes[index + 1]) boxes[index + 1].focus();
      });
      box.addEventListener('paste', event => {
        const pasted = (event.clipboardData || window.clipboardData).getData('text').replace(/\D/g, '').slice(0, 6);
        if (!pasted) return;
        event.preventDefault();
        pasted.split('').forEach((digit, i) => { if (boxes[i]) boxes[i].value = digit; });
        boxes[Math.min(pasted.length, 5)].focus();
      });
    });
    content.querySelector('#hwcCpOtpForm').addEventListener('submit', verifyCode);
    content.querySelector('#hwcCpResend').addEventListener('click', resendCode);
    updateTimers();
    stopTicker();
    ticker = window.setInterval(updateTimers, 1000);
    boxes[0].focus();
  }
  function updateTimers() {
    const expiry = content.querySelector('#hwcCpExpiry');
    const resend = content.querySelector('#hwcCpResend');
    if (!expiry || !resend) { stopTicker(); return; }
    const left = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
    const wait = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
    expiry.textContent = left ? 'Code expires in ' + String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0') : 'Code expired';
    resend.disabled = wait > 0 || busy;
    resend.textContent = wait ? 'Resend Code in ' + wait + 's' : 'Resend Code';
    const submit = content.querySelector('#hwcCpOtpForm button[type="submit"]');
    if (submit) submit.disabled = !left || busy;
  }
  async function sendCode(event) {
    event.preventDefault();
    if (busy) return;
    const email = content.querySelector('#hwcCpEmail').value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return message('Please enter a valid email address.', true);
    busy = true;
    const button = content.querySelector('button[type="submit"]');
    button.disabled = true;
    message('Checking your account and sending the verification code…');
    try {
      const userResult = await db.auth.getUser();
      if (userResult.error) throw userResult.error;
      const user = userResult.data && userResult.data.user;
      if (!user || !user.email) throw new Error('Your account session has expired. Please sign in again.');
      if (String(user.email).trim().toLowerCase() !== email) throw new Error('Please enter the email address currently registered to your signed-in account.');
      const result = await db.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname });
      if (result.error) throw result.error;
      accountEmail = email;
      expiresAt = Date.now() + 5 * 60 * 1000;
      resendAt = Date.now() + 60 * 1000;
      renderOtp();
    } catch (error) {
      console.error('HEWAD Change Password email step:', error);
      message(error && error.message ? error.message : 'The verification code could not be sent. Please try again.', true);
    } finally {
      busy = false;
      if (stage === 'otp') updateTimers();
      const currentButton = content.querySelector('button[type="submit"]');
      if (currentButton && stage === 'email') currentButton.disabled = false;
    }
  }
  async function resendCode() {
    if (busy || Date.now() < resendAt) return;
    busy = true;
    const resend = content.querySelector('#hwcCpResend');
    if (resend) resend.disabled = true;
    message('Sending a new verification code…');
    try {
      const result = await db.auth.resetPasswordForEmail(accountEmail, { redirectTo: window.location.origin + window.location.pathname });
      if (result.error) throw result.error;
      expiresAt = Date.now() + 5 * 60 * 1000;
      resendAt = Date.now() + 60 * 1000;
      content.querySelectorAll('.hwc-cp-otp input').forEach(input => { input.value = ''; });
      message('A new verification code has been sent to your email.');
      updateTimers();
      content.querySelector('.hwc-cp-otp input')?.focus();
    } catch (error) {
      console.error('HEWAD Change Password resend:', error);
      message(error && error.message ? error.message : 'Could not resend the code. Please wait and try again.', true);
    } finally {
      busy = false;
      updateTimers();
    }
  }
  async function verifyCode(event) {
    event.preventDefault();
    if (busy) return;
    if (Date.now() > expiresAt) return message('This verification code has expired. Please request a new code.', true);
    const token = Array.from(content.querySelectorAll('.hwc-cp-otp input')).map(input => input.value).join('');
    if (!/^\d{6}$/.test(token)) return message('Please enter all six digits of the verification code.', true);
    busy = true;
    const button = content.querySelector('button[type="submit"]');
    button.disabled = true;
    message('Verifying your email address…');
    try {
      const result = await db.auth.verifyOtp({ email: accountEmail, token: token, type: 'recovery' });
      if (result.error) throw result.error;
      if (!result.data || !result.data.session) throw new Error('Email verification did not complete. Please request a new code.');
      stopTicker();
      renderPassword();
    } catch (error) {
      console.error('HEWAD Change Password verification:', error);
      message(error && error.message ? error.message : 'The code is incorrect or expired. Please try again.', true);
      button.disabled = false;
    } finally {
      busy = false;
    }
  }
  function renderPassword() {
    stage = 'newPassword';
    frame('🔐', 'CREATE NEW PASSWORD', 'Your email is verified. Enter a strong new password to continue.', `
      <form id="hwcCpPasswordForm">
        <label for="hwcCpNewPassword">Enter New Password</label>
        <div class="hwc-cp-field"><input id="hwcCpNewPassword" type="password" autocomplete="new-password" minlength="8" required placeholder="Enter new password"><button class="hwc-cp-eye" type="button" data-target="hwcCpNewPassword" aria-label="Show password">◉</button></div>
        <div class="hwc-cp-strength"><span id="hwcCpStrength"></span></div>
        <button class="hwc-cp-primary" type="submit">CONTINUE</button>
        <p class="hwc-cp-message" role="status" aria-live="polite"></p>
      </form>`);
    const password = content.querySelector('#hwcCpNewPassword');
    password.focus();
    password.addEventListener('input', () => {
      const value = password.value;
      let score = 0;
      if (value.length >= 8) score++;
      if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
      if (/\d/.test(value)) score++;
      if (/[^A-Za-z0-9]/.test(value)) score++;
      content.querySelector('#hwcCpStrength').style.width = (score * 25) + '%';
    });
    content.querySelectorAll('.hwc-cp-eye').forEach(button => button.addEventListener('click', () => {
      const input = content.querySelector('#' + button.dataset.target);
      input.type = input.type === 'password' ? 'text' : 'password';
      button.setAttribute('aria-label', input.type === 'password' ? 'Show password' : 'Hide password');
      button.textContent = input.type === 'password' ? '◉' : '◎';
    }));
    content.querySelector('#hwcCpPasswordForm').addEventListener('submit', event => {
      event.preventDefault();
      if (busy) return;
      const value = password.value;
      if (value.length < 8) return message('Password must be at least 8 characters.', true);
      newPasswordValue = value;
      renderConfirmPassword();
    });
  }
  function renderConfirmPassword() {
    stage = 'confirmPassword';
    frame('✓', 'CONFIRM NEW PASSWORD', 'Re-enter your new password to confirm and securely save the change.', `
      <form id="hwcCpConfirmForm">
        <label for="hwcCpConfirmPassword">Confirm New Password</label>
        <div class="hwc-cp-field"><input id="hwcCpConfirmPassword" type="password" autocomplete="new-password" minlength="8" required placeholder="Re-enter new password"><button class="hwc-cp-eye" type="button" data-target="hwcCpConfirmPassword" aria-label="Show password">◉</button></div>
        <button class="hwc-cp-primary" type="submit">CONFIRM & UPDATE PASSWORD</button>
        <p class="hwc-cp-message" role="status" aria-live="polite"></p>
      </form>`);
    const confirmInput = content.querySelector('#hwcCpConfirmPassword');
    confirmInput.focus();
    content.querySelector('.hwc-cp-eye').addEventListener('click', () => {
      confirmInput.type = confirmInput.type === 'password' ? 'text' : 'password';
    });
    content.querySelector('#hwcCpConfirmForm').addEventListener('submit', updatePassword);
  }
  async function updatePassword(event) {
    event.preventDefault();
    if (busy) return;
    const confirm = content.querySelector('#hwcCpConfirmPassword').value;
    if (newPasswordValue.length < 8) { renderPassword(); return; }
    if (newPasswordValue !== confirm) return message('The passwords do not match. Please try again.', true);
    busy = true;
    const button = content.querySelector('button[type="submit"]');
    button.disabled = true;
    message('Updating your password securely…');
    try {
      const result = await db.auth.updateUser({ password: newPasswordValue });
      if (result.error) throw result.error;
      renderSuccess();
    } catch (error) {
      console.error('HEWAD Change Password update:', error);
      message(error && error.message ? error.message : 'Your password could not be updated. Please try again.', true);
      button.disabled = false;
    } finally {
      busy = false;
    }
  }
  function renderSuccess() {
    stage = 'success';
    frame('<span class="hwc-cp-success">✓</span>', 'CONGRATULATIONS!', 'PASSWORD UPDATED SUCCESSFULLY', `
      <p class="hwc-cp-desc">Your account password has been changed successfully. You can now continue using your HEWAD COIN account.</p>
      <button class="hwc-cp-primary" id="hwcCpBack" type="button">BACK TO YOUR ACCOUNT</button>`);
    content.querySelector('#hwcCpBack').addEventListener('click', close);
  }
  window.hwcChangePasswordBack = function () {
    if (!modal.classList.contains('open')) return false;
    if (stage === 'success') { close(); return true; }
    if (stage === 'confirmPassword') { renderPassword(); return true; }
    if (stage === 'newPassword') { renderOtp(); return true; }
    if (stage === 'otp') { renderEmail(); return true; }
    close();
    return true;
  };
  function open() {
    stopTicker();
    busy = false;
    accountEmail = '';
    renderEmail();
    modal.classList.add('open');
  }
  closeButton.addEventListener('click', close);
  modal.addEventListener('click', event => { if (event.target === modal) close(); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('open')) close();
  });
  document.addEventListener('click', event => {
    const trigger = event.target && event.target.closest ? event.target.closest('[data-profile-action="Change Password"]') : null;
    if (!trigger) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    open();
  }, true);
})();