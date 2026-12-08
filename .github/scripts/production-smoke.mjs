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
    page.on('pageerror', error => pageErrors.push({ viewport: viewport.name, message: error.message }));
    page.on('console', message => {
      if (message.type() === 'error') pageErrors.push({ viewport: viewport.name, message: 'console: ' + message.text() });
    });
    page.on('requestfailed', request => {
      const url = request.url();
      if (/supabase|jsdelivr|unpkg/i.test(url)) {
        pageErrors.push({ viewport: viewport.name, message: 'request failed: ' + url + ' — ' + (request.failure()?.errorText || 'unknown') });
      }
    });
    page.on('response', response => {
      const url = response.url();
      if (url.startsWith(new URL(siteUrl).origin) && /\.js(?:$|\?)/i.test(url) && response.status() >= 400) {
        failedFirstPartyScripts.push({ viewport: viewport.name, status: response.status(), url });
      }
    });

    const response = await page.goto(siteUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    assert(response, 'Production homepage returned no HTTP response');
    assert(response.status() < 400, `Homepage returned HTTP ${response.status()}`);
    await page.locator('#hewad-app').waitFor({ state: 'attached', timeout: 15000 });
    const frame = page.frameLocator('#hewad-app');
    /* Wait for the real app markup, not a transient iframe navigation. */
    await frame.locator('#loginForm').waitFor({ state: 'attached', timeout: 60000 });
    /* The form markup exists before its inline authentication handlers are attached. */
    try {
      await frame.locator('html[data-hwc-auth-ui-ready="true"]').waitFor({ state: 'attached', timeout: 60000 });
    } catch (error) {
      const diagnostics = await frame.locator('html').evaluate(el => ({
        readyState: document.readyState,
        authUiReady: el.getAttribute('data-hwc-auth-ui-ready'),
        supabaseGlobal: typeof window.supabase,
        supabaseCreateClient: typeof window.supabase?.createClient,
        supabaseResources: performance.getEntriesByType('resource')
          .map(item => item.name).filter(url => /supabase|jsdelivr|unpkg/i.test(url))
      })).catch(() => ({ frameDocument: 'unavailable' }));
      console.error('AUTH UI BOOT DIAGNOSTICS: ' + JSON.stringify({
        viewport: viewport.name, diagnostics, pageErrors, failedFirstPartyScripts
      }, null, 2));
      throw error;
    }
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
    await frame.locator('#loginBack').click();
    await frame.locator('#home').waitFor({ state: 'visible', timeout: 10000 });
    await frame.locator('#openSignup').click();
    await frame.locator('#signup').waitFor({ state: 'visible', timeout: 10000 });
    report.viewports[report.viewports.length - 1].navigationSmoke = 'passed';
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
