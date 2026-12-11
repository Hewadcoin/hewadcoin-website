import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const [runtime, index, kyc] = await Promise.all([
  readFile('i18n.js', 'utf8'),
  readFile('index.html', 'utf8'),
  readFile('hewad-kyc-four-step.js', 'utf8')
]);

new vm.Script(runtime, { filename: 'i18n.js' });
new vm.Script(kyc, { filename: 'hewad-kyc-four-step.js' });
const inlineScripts = [...index.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attrs]) => !/\bsrc\s*=/.test(attrs))
  .map(([, , code], index) => ({ index, code }));
assert(inlineScripts.length > 0, 'No inline application scripts were found');
for (const item of inlineScripts) new vm.Script(item.code, { filename: 'index-inline-' + item.index + '.js' });

assert.match(index, /<head>[\s\S]*?<script src="i18n\.js"><\/script>/i, 'Shared localization runtime must load before application code');
assert.match(index, /HWC_I18N\.setLanguage\(lang\)/, 'The language selector must use the shared locale manager');
assert.match(index, /hwc:language-change/, 'The app shell must react to language changes');
assert.match(kyc, /HWC_I18N\.register\('kyc'/, 'KYC must register its four-language dictionary');

const dictStart = kyc.indexOf('const KYC_LOCALE_DICTIONARY = ') + 'const KYC_LOCALE_DICTIONARY = '.length;
const dictEnd = kyc.indexOf(';\n  const KYC_PASHTO_KEYS', dictStart);
assert(dictStart >= 0 && dictEnd > dictStart, 'KYC locale dictionary could not be located');
let kycDictionary = JSON.parse(kyc.slice(dictStart, dictEnd));
const assignmentStart = kyc.indexOf('Object.assign(KYC_LOCALE_DICTIONARY.en');
const assignmentEnd = kyc.indexOf("if (window.HWC_I18N) window.HWC_I18N.register('kyc'", assignmentStart);
assert(assignmentStart >= 0 && assignmentEnd > assignmentStart, 'KYC locale extension dictionaries are missing');
const localeExtensions = kyc.slice(assignmentStart, assignmentEnd);
const localeSandbox = { KYC_LOCALE_DICTIONARY: kycDictionary, KYC_PASHTO_KEYS: {} };
vm.runInNewContext(localeExtensions, localeSandbox);
kycDictionary = localeSandbox.KYC_LOCALE_DICTIONARY;
const locales = ['en', 'ps', 'fa', 'ar'];
const referenceKeys = Object.keys(kycDictionary.en).sort().join('|');
for (const locale of locales) {
  assert(kycDictionary[locale], 'Missing KYC locale: ' + locale);
  assert.equal(Object.keys(kycDictionary[locale]).sort().join('|'), referenceKeys, 'KYC translation keys differ for ' + locale);
  for (const [key, value] of Object.entries(kycDictionary[locale])) assert.equal(typeof value, 'string', 'Invalid KYC translation ' + locale + '.' + key);
}

function boot(savedLanguage) {
  const store = new Map(savedLanguage ? [['hwc-language', savedLanguage]] : []);
  const document = {
    readyState: 'complete',
    documentElement: { lang: '', dir: '' },
    body: { querySelectorAll: () => [] },
    querySelectorAll: () => [],
    getElementById: () => null
  };
  const events = [];
  const window = {
    localStorage: { getItem: key => store.get(key) || null, setItem: (key, value) => store.set(key, value) },
    dispatchEvent: event => events.push(event),
    MutationObserver: null
  };
  const sandbox = { window, document, CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init.detail; } } };
  vm.runInNewContext(runtime, sandbox, { filename: 'i18n-runtime-test.js' });
  return { api: window.HWC_I18N, document, store, events };
}
const initial = boot('fa');
assert.equal(initial.api.getLanguage(), 'fa', 'Saved language must be restored');
assert.equal(initial.document.documentElement.dir, 'rtl', 'Dari must use RTL');
assert.equal(initial.api.setLanguage('en'), true);
assert.equal(initial.document.documentElement.dir, 'ltr', 'English must use LTR');
assert.equal(initial.store.get('hwc-language'), 'en', 'Language choice must persist');
assert.equal(initial.events.at(-1).type, 'hwc:language-change');

const good = { en: { hello: 'Hello' }, ps: { hello: 'سلام' }, fa: { hello: 'سلام' }, ar: { hello: 'مرحبا' } };
initial.api.register('kyc', kycDictionary);
initial.api.register('test', good);
assert.equal(initial.api.t('hello'), 'Hello');
assert.throws(() => initial.api.register('missing', { en: { a: 'A' } }), /Missing ps translations/);
assert.throws(() => initial.api.register('mismatch', { en: { a: 'A' }, ps: { b: 'B' }, fa: { a: 'الف' }, ar: { a: 'أ' } }), /Translation keys differ/);
console.log('Four-language validation passed: syntax, KYC dictionary parity, persistence, direction and registration guard.');
