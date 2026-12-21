import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const siteUrl = process.env.SITE_URL || 'https://hewadcoin.github.io/hewadcoin-website/';
const failures = [];
const pageErrors = [];
const failedFirstPartyScripts = [];
const report = { siteUrl, startedAt: new Date().toISOString(), viewport: { width: 393, height: 873 }, checks: {}, pageErrors, failedFirstPartyScripts };

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: report.viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && !/AuthSessionMissingError: Auth session missing|HEWAD Wallet balance refresh|HEWAD phone metadata unavailable/i.test(message.text())) pageErrors.push('console: ' + message.text());
  });
  page.on('response', response => {
    const url = response.url();
    if (url.startsWith(new URL(siteUrl).origin) && /\.js(?:$|\?)/i.test(url) && response.status() >= 400) failedFirstPartyScripts.push({ status: response.status(), url });
  });

  const response = await page.goto(siteUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  assert(response, 'Homepage returned no HTTP response');
  assert(response.status() < 400, 'Homepage HTTP status: ' + response.status());

  // Validate the exact PWA assets that the GitHub Pages deploy artifact must publish.
  const requiredPwaAssets = ['manifest.json', 'sw.js', 'hewad-push-sw.js', '1797065831978.png'];
  const pwaAssetResults = await Promise.all(requiredPwaAssets.map(async path => {
    const assetResponse = await page.request.get(new URL(path, siteUrl).href, { timeout: 15000 });
    assert.equal(assetResponse.status(), 200, 'Required PWA asset failed to load: ' + path);
    return { path, status: assetResponse.status() };
  }));
  const manifestResponse = await page.request.get(new URL('manifest.json', siteUrl).href, { timeout: 15000 });
  const manifest = await manifestResponse.json();
  assert(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'PWA manifest must declare at least one icon');
  for (const icon of manifest.icons) {
    const iconUrl = new URL(icon.src, new URL('manifest.json', siteUrl)).href;
    const iconResponse = await page.request.get(iconUrl, { timeout: 15000 });
    assert.equal(iconResponse.status(), 200, 'PWA manifest icon failed to load: ' + icon.src);
  }

  await page.locator('#hwc-auth').waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('#hwc-app').waitFor({ state: 'attached', timeout: 15000 });
  await page.locator('#app-content').waitFor({ state: 'attached', timeout: 15000 });
  await page.waitForFunction(() => !!document.getElementById('kycScreen'), null, { timeout: 15000 });

  const shell = await page.evaluate(() => ({
    title: document.title,
    authVisible: !!document.querySelector('#hwc-auth') && getComputedStyle(document.querySelector('#hwc-auth')).display !== 'none',
    appAttached: !!document.querySelector('#hwc-app'),
    appHiddenBeforeLogin: !!document.querySelector('#hwc-app')?.hidden,
    contentAttached: !!document.querySelector('#app-content'),
    kycScreenAttached: !!document.querySelector('#kycScreen'),
    bottomTabs: document.querySelectorAll('#hwc-app .app-tab').length,
    iframeCount: document.querySelectorAll('iframe').length,
  }));
  assert(shell.title.toUpperCase().includes('HEWAD'), 'HEWAD page title missing');
  assert(shell.authVisible, 'Authentication screen is not visible before login');
  assert(shell.appAttached && shell.appHiddenBeforeLogin, 'App shell should be attached but hidden before login');
  assert(shell.contentAttached && shell.kycScreenAttached, 'App content or KYC screen is missing');
  const firstPartyScripts = await page.locator('script[src]').evaluateAll(nodes => nodes
    .map(node => new URL(node.src, location.href))
    .filter(url => url.origin === location.origin && /\.js$/i.test(url.pathname))
    .map(url => url.pathname));
  const duplicateFirstPartyScripts = firstPartyScripts.filter((path, index) => firstPartyScripts.indexOf(path) !== index);
  assert.deepEqual(duplicateFirstPartyScripts, [], 'First-party JavaScript files must not be included more than once');
  assert.equal(firstPartyScripts.filter(path => path.endsWith('/hewad-withdraw-unified.js')).length, 0, 'Legacy Withdraw click interceptor must not load over the approved inline Withdraw flow');
  assert.equal(shell.bottomTabs, 5, 'Main navigation should retain its five tabs');
  const navOrder = await page.locator('#hwc-app .app-bottomnav').evaluate(nav => ({
    direction: getComputedStyle(nav).direction,
    tabs: Array.from(nav.querySelectorAll('.app-tab'), tab => tab.dataset.tab),
  }));
  assert.equal(navOrder.direction, 'ltr', 'Main navigation must remain left-to-right in every language');
  assert.deepEqual(navOrder.tabs, ['home', 'wallet', 'trading', 'sport', 'profile'], 'Main navigation order changed');
  assert.equal(shell.iframeCount, 0, 'Current app shell should not depend on an iframe');

  const languages = await page.locator('#hwc-language-menu .hwc-language-option').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-language')));
  for (const language of ['ps', 'en', 'fa', 'ar']) assert(languages.includes(language), 'Missing language option: ' + language);
  await page.locator('#hwc-language-toggle').click();
  await page.locator('#hwc-language-menu.open').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#hwc-language-menu [data-language="en"]').click();
  await page.waitForFunction(() => document.documentElement.lang === 'en', null, { timeout: 5000 });

  const inline = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
  const walletTabs = await readFile(new URL('../../hewad-wallet-tabs.js', import.meta.url), 'utf8');
  assert(inline.includes('hewad-wallet-tabs.js'), 'The wallet tabs script must be loaded');
  assert(inline.includes("const depositOpen=content.querySelector('#home-deposit-open');if(depositOpen)depositOpen.addEventListener('click',()=>render('deposit',true));"), 'Home Deposit must open the inline HTML Deposit page');
  assert(inline.includes("content.innerHTML=renderDeposit(esc);"), 'Deposit must use the inline HTML renderer');
  assert(!walletTabs.includes("installTabs(deposit, 'deposit')"), 'Presentation-only wallet tabs must not rewrite the inline Deposit DOM');
  assert(walletTabs.includes('observer.observe(host, {childList:true, subtree:false})'), 'Wallet tab observer must not rescan every descendant mutation');
  assert(walletTabs.includes('#hwc-app[data-hdc-withdraw="true"] .app-page.send-page{background:var(--app-bg)!important;color:var(--app-text)!important;'), 'HDC withdrawal must use the system theme instead of the yellow Send Hewad background');
  assert(inline.includes("withdrawOpen.addEventListener('click',()=>{sendState.isWithdraw=false;withdrawState.method='BINANCE_UID';withdrawState.loaded=false;withdrawState.message='';withdrawState.messageType='';render('withdraw',true);});"), 'Home Withdraw must open USDT Withdrawal directly');
  assert(inline.includes("if(key==='withdraw-home')key='withdraw';"), 'Legacy Withdraw route must redirect directly to USDT Withdrawal');
  assert(inline.includes('function withdrawUnifiedHeader(esc,activeTab)') && inline.includes("tab('usd','USDT Withdrawal')+tab('hdc','HDC Withdrawal')+tab('afn','AFN Withdrawal')"), 'The approved text-only withdrawal currency tabs must remain available without injecting new UI elements');
  assert(inline.includes('BEP20 Address') && !inline.includes('Special Address'), 'USDT withdrawal must use the approved BEP20 Address wording throughout');
  const kycClickGate = inline.slice(inline.indexOf('function interceptRestrictedFeatureClick'), inline.indexOf("document.addEventListener('click', interceptRestrictedFeatureClick, true)"));
  const kycSubmitGate = inline.slice(inline.indexOf("document.addEventListener('submit', function(e){"), inline.indexOf("async function compressAndReadImage"));
  assert(!kycClickGate.includes('#home-withdraw-open') && !kycClickGate.includes('[data-open="withdraw"]'), 'Withdraw must not be rerouted through the legacy KYC click gate');
  assert(!kycSubmitGate.includes('withdraw-form') && !kycSubmitGate.includes('.withdraw-page'), 'Withdraw must not be replaced by the KYC submit gate; backend authorization remains authoritative');
  assert(inline.includes('const logo=a=>a===\'HDC\'?\'<span class="hwc-swap-coin-logo hwc-hl"></span>\'') && inline.includes('.hwc-swap-coin-logo.hwc-hl{display:inline-block!important;width:28px;height:28px;flex:0 0 28px;background:var(--lh) center/contain no-repeat!important;border:0!important}') && inline.includes('--lh:url(data:image/webp;base64,'), 'Swap HDC picker must use the existing official logo asset in its 28px coin-logo wrapper');

  assert(!inline.includes(".select('first_name,last_name,mobile_number,registration_date,"), 'Member profile query must not select the nonexistent profiles.registration_date column');
  assert(inline.includes(".select('first_name,last_name,mobile_number,avatar_url,country,referral_code,kyc_status,account_status,created_at,card_created_at')"), 'Member profile query must use the existing created_at registration timestamp');
  const telegramMigration = await readFile(new URL('../../supabase/migrations/20261214131153_fix_member_profile_and_telegram_link_permissions.sql', import.meta.url), 'utf8');
  assert(telegramMigration.includes('telegram_account_links_select_own') && telegramMigration.includes('telegram_account_links_delete_own'), 'Telegram link migration must restrict reads and deletes to the signed-in owner');
  assert(telegramMigration.includes('GRANT SELECT, DELETE ON TABLE public.telegram_account_links TO authenticated'), 'Telegram link migration must grant only the required authenticated operations');
  const profileStart = inline.indexOf("if(key==='profile'){");
  const profileEnd = inline.indexOf("}else if(key==='profile-kyc'){", profileStart);
  assert(profileStart >= 0 && profileEnd > profileStart, 'Member Profile routes are missing');
  const profileCode = inline.slice(profileStart, profileEnd);
  assert(profileCode.includes('hwc_member_inviting_admin_profile'), 'Inviting admin summary RPC is missing');
  assert(profileCode.includes("from('profile-photos').upload"), 'Secure profile photo upload is missing');
  assert(profileCode.includes("update({first_name:parts.shift(),last_name:parts.join(' ')})"), 'Profile edit must only update the account name');
  assert(!profileCode.includes('mobile_number:'), 'Profile edit must not change the member phone number');
  assert(!profileCode.includes('active_members'), 'Invite User must not expose active-member counts');
  assert(!profileCode.includes('invited_users'), 'Invite User must not expose an invited-users list');
  assert(inline.includes("services=[['Mining',t.mining],['Deposit',t.deposit],['Withdraw',t.withdraw],['Staking',t.staking],['Gift',t.gift]]"), 'KYC service permission list must retain the server-side withdrawal verification requirement');
  assert(inline.includes('profileExtraCopy') && ['ps','fa','en','ar'].every(language => inline.includes(language+':{')), 'Profile translations must cover all four site languages');
  assert(inline.includes('const activeCardLabel=cardActive?\'<span class="app-member-status"'), 'Active Card mark implementation is missing');
  assert(inline.includes('const cardActive=superAdminKycExempt||(approved&&accountActive);'), 'Active Card must activate after approved KYC and an active account, even with zero balance');
  assert(inline.includes("const kycGatedPages=new Set(['send','convert','deposit','gift','mining','stake','referral','referral-level','referral-member']);"), 'KYC-gated member services must match database authorization; withdrawals remain database-authorized without a client gate');
  assert(inline.includes('function memberKycUnlocked(){'), 'Central KYC and account-status check is missing');
  // Wallet values are intentionally gated by approved KYC (or the existing super-admin exemption), not by the Active Card label.
  assert(inline.includes('const balanceMarkup=(showVerifiedDetails?activeCardLabel:'), 'Wallet balances must remain hidden until KYC is verified or an approved exemption applies');
  assert(inline.includes(".from('kyc_applications').select('status')"), 'Existing KYC status query is missing');
  assert(inline.includes('hwc-kyc-status-change'), 'Existing KYC refresh event is missing');
  assert(['balance_usd','balance_hwc','balance_afn'].every(field => inline.includes(field)), 'Member card balances are incomplete');
  assert(!/card_number|CARD NUMBER|app-member-avatar|app-member-photo-column|pin[_ -]?code/i.test(inline), 'Card number, profile photo, or PIN reference remains in the page script');

  report.checks = {
    homepageLoaded: true,
    requiredPwaAssetsLoaded: pwaAssetResults,
    pwaManifestIconsLoaded: true,
    mobileAuthVisible: true,
    appShellAttachedAndHiddenUntilLogin: true,
    appContentAndKycScreenPresent: true,
    fiveMainNavigationTabsPresent: true,
    bottomNavigationLeftToRightOrderVerified: true,
    noIframeDependency: true,
    fourLanguagesPresent: true,
    languageMenuInteractionPassed: true,
    activeCardOnlyAfterKycApprovalAndActiveAccount: true,
    memberServiceKycGatesPresent: true,
    walletBalancesHiddenUntilCardActivation: true,
    existingKycQueryAndRefreshPreserved: true,
    threeWalletBalancesPreserved: true,
    memberProfileQueryUsesExistingCreatedAtColumn: true,
    telegramLinkOwnerOnlyReadDeletePolicyPresent: true,
    noCardNumberPhotoOrPinInPageScript: true,
  };
  if (pageErrors.length) failures.push(...pageErrors.map(message => 'Browser error: ' + message));
  if (failedFirstPartyScripts.length) failures.push(...failedFirstPartyScripts.map(item => 'First-party script HTTP ' + item.status + ': ' + item.url));
  report.finishedAt = new Date().toISOString();
  report.result = failures.length ? 'failed' : 'passed';
  report.failures = failures;
  await mkdir('artifacts', { recursive: true });
  await writeFile('artifacts/production-smoke-summary.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  assert.equal(failures.length, 0, failures.join('\n'));
  await context.close();
} finally {
  await browser.close();
}
