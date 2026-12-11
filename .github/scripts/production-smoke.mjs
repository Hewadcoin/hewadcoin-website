import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const siteUrl = process.env.SITE_URL || 'https://hewadcoin.github.io/hewadcoin-website/';
const appUrl = new URL('hewad_coin_homepage_fullscreen.html', siteUrl).toString();
const failures = [];
const pageErrors = [];
const failedFirstPartyScripts = [];
const report = {
  siteUrl,
  appUrl,
  startedAt: new Date().toISOString(),
  viewports: [],
  checks: {},
  pageErrors,
  failedFirstPartyScripts,
};

const browser = await chromium.launch({ headless: true });
try {
  for (const viewport of [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'desktop', width: 1365, height: 900 },
  ]) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: viewport.name === 'mobile' ? 2 : 1,
      isMobile: viewport.name === 'mobile',
      hasTouch: viewport.name === 'mobile',
    });
    const page = await context.newPage();
    let intentionalReload = false;
    page.on('pageerror', error => pageErrors.push({ viewport: viewport.name, message: error.message }));
    page.on('console', message => {
      const value = message.text();
      if (message.type() === 'error' && !/AuthSessionMissingError: Auth session missing|HEWAD Wallet balance refresh/i.test(value)) {
        pageErrors.push({ viewport: viewport.name, message: 'console: ' + value });
      }
    });
    page.on('requestfailed', request => {
      const url = request.url();
      const failure = request.failure()?.errorText || 'unknown';
      /* A full reload intentionally cancels in-flight requests from the
         previous document. Do not misreport those navigation cancellations
         as application network failures; all other failures remain fatal. */
      if (intentionalReload && failure === 'net::ERR_ABORTED') return;
      if (/supabase|jsdelivr|unpkg/i.test(url)) {
        pageErrors.push({ viewport: viewport.name, message: 'request failed: ' + url + ' — ' + failure });
      }
    });
    page.on('response', response => {
      const url = response.url();
      if (url.startsWith(new URL(siteUrl).origin) && /\.js(?:$|\?)/i.test(url) && response.status() >= 400) {
        failedFirstPartyScripts.push({ viewport: viewport.name, status: response.status(), url });
      }
      if (/supabase|jsdelivr|unpkg/i.test(url) && response.status() >= 400) {
        pageErrors.push({ viewport: viewport.name, message: 'third-party script HTTP ' + response.status() + ': ' + url });
      }
    });

    const response = await page.goto(siteUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    assert(response, 'Production homepage returned no HTTP response');
    assert(response.status() < 400, `Homepage returned HTTP ${response.status()}`);
    await page.locator('#hewad-app').waitFor({ state: 'attached', timeout: 15000 });
    const frame = page.frameLocator('#hewad-app');
    /* Wait for the parent startup gate to explicitly confirm core readiness. */
    try {
      await page.waitForFunction(() => window.__HWC_APP_READY__ === true || window.__HWC_APP_BOOT_ERROR__ === true, null, { timeout: 60000 });
    } catch (error) {
      const boot = await page.evaluate(() => {
        const frame = document.querySelector('#hewad-app');
        return {
          ready: window.__HWC_APP_READY__,
          progress: window.__HWC_LOADING_PROGRESS__,
          bootError: window.__HWC_APP_BOOT_ERROR__ || false,
          message: document.querySelector('#hwc-loading-error')?.textContent || '',
          iframeVisibility: frame?.style.visibility || '',
          iframeSrc: frame?.getAttribute('src') || '',
          iframeReadyState: frame?.contentDocument?.readyState || '',
          iframeHasBody: !!frame?.contentDocument?.body,
          iframeAuthUiReady: frame?.contentDocument?.documentElement?.getAttribute('data-hwc-auth-ui-ready') || '',
          iframeAuthRestoreReady: frame?.contentDocument?.documentElement?.getAttribute('data-hwc-auth-restore-ready') || '',
          iframeFeatureModulesReady: frame?.contentDocument?.documentElement?.getAttribute('data-hwc-feature-modules-ready') || '',
          iframeProfileReady: frame?.contentDocument?.documentElement?.getAttribute('data-hwc-profile-ready') || '',
          currentModule: frame?.contentWindow?.__HWC_CURRENT_BOOT_MODULE__ || '',
          loadedModules: frame?.contentWindow?.__HWC_LOADED_BOOT_MODULES__ || [],
          runtimeErrors: frame?.contentWindow?.__HWC_BOOT_RUNTIME_ERRORS__ || [],
        };
      });
      throw new Error('Core startup did not become ready: ' + JSON.stringify(boot) +
        '; browser errors: ' + JSON.stringify(pageErrors.slice(-10)) + '; ' + error.message);
    }
    assert.equal(await page.evaluate(() => window.__HWC_APP_READY__ === true), true,
      'Startup reported a boot error before revealing the app');
    /* The parent gate must wait for both the complete synchronous auth UI
       and the asynchronous Supabase session restoration handshake. */
    await frame.locator('#loginForm').waitFor({ state: 'attached', timeout: 15000 });
    await page.locator('#hewad-app').waitFor({ state: 'visible', timeout: 15000 });
    const readiness = await page.locator('#hewad-app').evaluate(frame => ({
      authUiReady: frame.contentDocument?.documentElement?.getAttribute('data-hwc-auth-ui-ready'),
      authRestoreReady: frame.contentDocument?.documentElement?.getAttribute('data-hwc-auth-restore-ready'),
      featureModulesReady: frame.contentDocument?.documentElement?.getAttribute('data-hwc-feature-modules-ready'),
      profileReady: frame.contentDocument?.documentElement?.getAttribute('data-hwc-profile-ready'),
    }));
    assert.equal(readiness.authUiReady, 'true', 'Authentication UI handlers did not finish initializing');
    assert.equal(readiness.authRestoreReady, 'true', 'Supabase session restoration did not finish before reveal');
    assert.equal(readiness.featureModulesReady, 'true', 'Dashboard feature modules did not finish loading before reveal');
    assert.equal(readiness.profileReady, 'true', 'Profile and wallet readiness was not confirmed before reveal');
    /* Verify real login/signup navigation directly instead of relying on a
       private boot marker that may not reflect usable UI readiness. */
    const requiredIds = [
      'loginForm',
      'loginEmail',
      'loginPassword',
      'signupForm',
      'languageSelect',
      'dashboard',
      'walletPage',
      'adminPanel',
      'supportPage',
    ];
    const present = {};
    for (const id of requiredIds) {
      present[id] = await frame.locator(`#${id}`).count() > 0;
    }
    report.viewports.push({
      ...viewport,
      homepageStatus: response.status(),
      iframeUrl: await page.locator('#hewad-app').getAttribute('src'),
      requiredElements: present,
    });
    for (const [id, exists] of Object.entries(present)) {
      if (!exists) failures.push(`Missing required app element #${id} at ${viewport.name} viewport`);
    }

    const frameTitle = await frame.locator('title').textContent().catch(() => '');
    assert((frameTitle || '').toUpperCase().includes('HEWAD'), 'Embedded application title is missing');
    await frame.locator('#openLogin').click();
    await frame.locator('#login').waitFor({ state: 'visible', timeout: 10000 });
    /* Back/Home controls are intentionally hidden; verify browser history instead. */
    await frame.locator('#loginBack').waitFor({ state: 'hidden', timeout: 10000 });
    const email = frame.locator('#loginEmail');
    await email.fill('smoke-test@example.invalid');
    const inputState = await email.evaluate(element => {
      element.focus();
      return { focused: document.activeElement === element, value: element.value, type: element.type };
    });
    assert.equal(inputState.focused, true, 'Login input cannot receive focus');
    assert.equal(inputState.value, 'smoke-test@example.invalid', 'Login input does not retain typed text');
    /* Allow the in-app route tracker to record the login screen before Back. */
    await page.waitForTimeout(150);
    await page.evaluate(() => history.back());
    await frame.locator('#home').waitFor({ state: 'visible', timeout: 10000 });
    await frame.locator('#openSignup').click();
    await frame.locator('#signup').waitFor({ state: 'visible', timeout: 10000 });
    report.viewports[report.viewports.length - 1].navigationSmoke = 'passed';
    report.viewports[report.viewports.length - 1].interactionSmoke = 'tap, focus, text entry and browser Back passed';
    /* Repeat the full parent-shell startup after a reload; this catches stale
       readiness flags, duplicate initialization and second-load regressions. */
    intentionalReload = true;
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => window.__HWC_APP_READY__ === true || window.__HWC_APP_BOOT_ERROR__ === true, null, { timeout: 60000 });
    await page.locator('#hwc-splash.hwc-splash-hide').waitFor({ state: 'attached', timeout: 10000 });
    const reloadState = await page.evaluate(() => ({
      ready: window.__HWC_APP_READY__ === true,
      splashHidden: document.querySelector('#hwc-splash')?.classList.contains('hwc-splash-hide') === true,
      frameVisible: getComputedStyle(document.querySelector('#hewad-app')).visibility === 'visible',
      authUiReady: document.querySelector('#hewad-app')?.contentDocument?.documentElement?.getAttribute('data-hwc-auth-ui-ready'),
      authRestoreReady: document.querySelector('#hewad-app')?.contentDocument?.documentElement?.getAttribute('data-hwc-auth-restore-ready'),
      featureModulesReady: document.querySelector('#hewad-app')?.contentDocument?.documentElement?.getAttribute('data-hwc-feature-modules-ready'),
      profileReady: document.querySelector('#hewad-app')?.contentDocument?.documentElement?.getAttribute('data-hwc-profile-ready'),
    }));
    assert.equal(reloadState.ready, true, 'Parent startup gate did not recover on reload');
    assert.equal(reloadState.splashHidden, true, 'Loading screen remained visible after reload');
    assert.equal(reloadState.frameVisible, true, 'Application iframe remained hidden after reload');
    assert.equal(reloadState.authUiReady, 'true', 'Authentication UI was not ready after reload');
    assert.equal(reloadState.authRestoreReady, 'true', 'Supabase session restoration was not ready after reload');
    assert.equal(reloadState.featureModulesReady, 'true', 'Feature modules were not ready after reload');
    assert.equal(reloadState.profileReady, 'true', 'Profile readiness was not confirmed after reload');
    intentionalReload = false;
    report.viewports[report.viewports.length - 1].reloadSmoke = 'parent shell, splash, iframe, feature modules and profile readiness passed';

    /* Mock a read-only authenticated member session to exercise the actual
       dashboard/profile/wallet UI without using real member credentials/data. */
    const authContext = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      deviceScaleFactor: viewport.name === 'mobile' ? 2 : 1,
      isMobile: viewport.name === 'mobile',
      hasTouch: viewport.name === 'mobile',
    });
    const smokeUserId = '00000000-0000-4000-8000-000000000123';
    const smokeUser = {
      id: smokeUserId, aud: 'authenticated', role: 'authenticated',
      email: 'dashboard-smoke@example.invalid',
      email_confirmed_at: new Date().toISOString(),
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: { first_name: 'Smoke', last_name: 'Member' },
      created_at: new Date().toISOString(),
    };
    await authContext.addInitScript(({ user, userId }) => {
      const now = Math.floor(Date.now() / 1000);
      const encode = value => btoa(unescape(encodeURIComponent(JSON.stringify(value))))
        .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
      const token = encode({ alg: 'none', typ: 'JWT' }) + '.' +
        encode({ sub: userId, role: 'authenticated', aud: 'authenticated', iat: now, exp: now + 3600 }) + '.';
      localStorage.setItem('sb-qjclffmzkqfgqbbawhaz-auth-token', JSON.stringify({
        access_token: token, token_type: 'bearer', expires_in: 3600,
        expires_at: now + 3600, refresh_token: 'dashboard-smoke-refresh-token', user,
      }));
    }, { user: smokeUser, userId: smokeUserId });
    await authContext.route('https://qjclffmzkqfgqbbawhaz.supabase.co/**', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.method() === 'OPTIONS') {
        await route.fulfill({ status: 204, headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS',
          'access-control-allow-headers': '*',
        }});
        return;
      }
      let body = [];
      if (url.pathname === '/auth/v1/user') body = smokeUser;
      else if (url.pathname === '/rest/v1/profiles') body = [{
        first_name: 'Smoke', last_name: 'Member', mobile_number: '+93000000000',
        referral_code: 'SMOKE123', card_number: '12345678', country: 'Afghanistan',
        kyc_country: 'Afghanistan', kyc_status: 'approved', account_status: 'active',
        created_at: new Date().toISOString(), card_created_at: new Date().toISOString(),
        avatar_url: null,
      }];
      else if (url.pathname === '/rest/v1/wallets') body = [{
        balance_hwc: 12.3456, balance_usd: 45.67, balance_afn: 890.12,
      }];
      else if (url.pathname === '/rest/v1/user_roles') body = [];
      else if (url.pathname === '/rest/v1/rpc/is_hewad_admin') body = false;
      else if (url.pathname.startsWith('/rest/v1/')) body = [];
      else { await route.continue(); return; }
      await route.fulfill({ status: 200, contentType: 'application/json',
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*',
          'access-control-allow-methods': 'GET,POST,PATCH,DELETE,OPTIONS' },
        body: JSON.stringify(body) });
    });
    const authPage = await authContext.newPage();
    authPage.on('pageerror', error => pageErrors.push({ viewport: viewport.name + '-authenticated', message: error.message }));
    const authResponse = await authPage.goto(siteUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    assert(authResponse && authResponse.status() < 400, 'Authenticated smoke homepage did not load');
    try {
      await authPage.waitForFunction(() => window.__HWC_APP_READY__ === true || window.__HWC_APP_BOOT_ERROR__ === true, null, { timeout: 45000 });
    } catch (error) {
      const boot = await authPage.evaluate(() => {
        const frame = document.querySelector('#hewad-app');
        const doc = frame?.contentDocument;
        return {
          ready: window.__HWC_APP_READY__ === true,
          progress: window.__HWC_LOADING_PROGRESS__,
          bootError: window.__HWC_APP_BOOT_ERROR__ || false,
          message: document.querySelector('#hwc-loading-error')?.textContent || '',
          iframeVisibility: frame?.style.visibility || '',
          iframeReadyState: doc?.readyState || '',
          iframeAuthUiReady: doc?.documentElement?.getAttribute('data-hwc-auth-ui-ready') || '',
          iframeAuthRestoreReady: doc?.documentElement?.getAttribute('data-hwc-auth-restore-ready') || '',
          iframeFeatureModulesReady: doc?.documentElement?.getAttribute('data-hwc-feature-modules-ready') || '',
          iframeProfileReady: doc?.documentElement?.getAttribute('data-hwc-profile-ready') || '',
          profileError: doc?.documentElement?.getAttribute('data-hwc-profile-error') || '',
          currentModule: frame?.contentWindow?.__HWC_CURRENT_BOOT_MODULE__ || '',
          loadedModules: frame?.contentWindow?.__HWC_LOADED_BOOT_MODULES__ || [],
          runtimeErrors: frame?.contentWindow?.__HWC_BOOT_RUNTIME_ERRORS__ || [],
        };
      });
      throw new Error('Authenticated startup did not become ready: ' + JSON.stringify(boot) +
        '; browser errors: ' + JSON.stringify(pageErrors.slice(-15)) + '; ' + error.message);
    }
    const authBootError = await authPage.evaluate(() => window.__HWC_APP_BOOT_ERROR__ === true);
    assert.equal(authBootError, false, 'Authenticated startup reported a boot error');
    const authFrame = authPage.frameLocator('#hewad-app');
    await authFrame.locator('#dashboard.screen.active').waitFor({ state: 'visible', timeout: 20000 });
    await authFrame.locator('html[data-hwc-profile-ready="true"]').waitFor({ state: 'attached', timeout: 10000 });
    assert.equal(await authFrame.locator('#hwcBalance').textContent(), '12.3456 HDC', 'HDC balance did not render from the authenticated wallet response');
    assert.equal(await authFrame.locator('#usdBalance').textContent(), '$45.67', 'USD balance did not render from the authenticated wallet response');
    assert.equal(await authFrame.locator('#afnBalance').textContent(), '890.12 AFN', 'AFN balance did not render from the authenticated wallet response');
    await authFrame.locator('[data-hwc-nav-action="wallet"]').click();
    await authFrame.locator('#walletPage.active').waitFor({ state: 'visible', timeout: 15000 });
    await authFrame.locator('#hwcWalletHome').waitFor({ state: 'visible', timeout: 15000 });
    await authFrame.locator('[data-hwc-nav-action="home"]').click();
    await authFrame.locator('#dashboardMain.active').waitFor({ state: 'visible', timeout: 10000 });
    const scrollState = await authFrame.locator('#dashboard').evaluate(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      return { after: window.scrollY, height: document.documentElement.scrollHeight };
    });
    assert(scrollState.height > viewport.height, 'Authenticated dashboard content does not extend beyond the viewport');
    assert(scrollState.after > 0, 'Authenticated dashboard page cannot scroll');
    report.viewports[report.viewports.length - 1].authenticatedDashboardSmoke =
      'mock-authenticated member, profile/wallet balance rendering, wallet navigation and scroll passed';
    await authContext.close();
    await context.close();
  }

  report.checks = {
    homepageAndIframeLoaded: true,
    loginAndRegistrationMarkupPresent: report.viewports.every(v => v.requiredElements.loginForm && v.requiredElements.signupForm),
    languageSelectorPresent: report.viewports.every(v => v.requiredElements.languageSelect),
    dashboardWalletAdminAndSupportMountsPresent: report.viewports.every(v =>
      v.requiredElements.dashboard && v.requiredElements.walletPage && v.requiredElements.adminPanel && v.requiredElements.supportPage),
  };

  if (pageErrors.length) failures.push(...pageErrors.map(e => `Uncaught browser error (${e.viewport}): ${e.message}`));
  if (failedFirstPartyScripts.length) failures.push(...failedFirstPartyScripts.map(e => `First-party script HTTP ${e.status}: ${e.url}`));

  report.finishedAt = new Date().toISOString();
  report.result = failures.length ? 'failed' : 'passed';
  report.failures = failures;
  await mkdir('artifacts', { recursive: true });
  await writeFile('artifacts/production-smoke-summary.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  assert.equal(failures.length, 0, failures.join('\n'));
} finally {
  await browser.close();
}
