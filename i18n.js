/* HEWAD COIN shared localization runtime. Required locales: en, ps, fa, ar. */
(function (window, document) {
  'use strict';
  const LOCALES = Object.freeze(['en', 'ps', 'fa', 'ar']);
  const DIRECTIONS = Object.freeze({ en: 'ltr', ps: 'rtl', fa: 'rtl', ar: 'rtl' });
  const STORAGE_KEY = 'hwc-language';
  const core = {
    language: { en:'Language', ps:'ژبه', fa:'زبان', ar:'اللغة' },
    notifications: { en:'Notifications', ps:'خبرتیاوې', fa:'اعلان‌ها', ar:'الإشعارات' },
    mainNavigation: { en:'Main navigation', ps:'اصلي لارښود', fa:'پیمایش اصلی', ar:'التنقل الرئيسي' },
    theme: { en:'Change theme', ps:'بڼه بدله کړئ', fa:'تغییر پوسته', ar:'تغيير المظهر' },
    home: { en:'Home', ps:'کور', fa:'خانه', ar:'الرئيسية' },
    wallet: { en:'Wallet', ps:'والټ', fa:'کیف پول', ar:'المحفظة' },
    convert: { en:'Convert', ps:'تبادله', fa:'تبدیل', ar:'تحويل' },
    support: { en:'Support', ps:'مرسته', fa:'پشتیبانی', ar:'الدعم' },
    profile: { en:'Profile', ps:'پروفایل', fa:'پروفایل', ar:'الملف الشخصي' },
    back: { en:'Back', ps:'شاته', fa:'بازگشت', ar:'رجوع' },
    close: { en:'Close', ps:'بندول', fa:'بستن', ar:'إغلاق' },
    cancel: { en:'Cancel', ps:'لغوه', fa:'لغو', ar:'إلغاء' },
    confirm: { en:'Confirm', ps:'تایید', fa:'تأیید', ar:'تأكيد' },
    save: { en:'Save', ps:'ساتل', fa:'ذخیره', ar:'حفظ' },
    loading: { en:'Loading…', ps:'لوډېږي…', fa:'در حال بارگذاری…', ar:'جارٍ التحميل…' },
    retry: { en:'Try again', ps:'بیا هڅه وکړئ', fa:'دوباره تلاش کنید', ar:'حاول مرة أخرى' },
    error: { en:'Something went wrong.', ps:'یوه ستونزه رامنځته شوه.', fa:'مشکلی رخ داد.', ar:'حدث خطأ ما.' },
    siteTitle: { en:'HEWAD COIN', ps:'HEWAD COIN', fa:'HEWAD COIN', ar:'HEWAD COIN' }
  };
  const namespaces = Object.create(null);
  let current = 'en';
  try { const saved = window.localStorage.getItem(STORAGE_KEY); if (LOCALES.includes(saved)) current = saved; } catch (_) {}
  function assertLocaleSet(messages, namespace) {
    if (!messages || typeof messages !== 'object') throw new TypeError('Translations are required for ' + namespace);
    const expected = Object.keys(messages.en || {}).sort().join('|');
    if (!messages.en || !expected) throw new Error('English translation keys are required for ' + namespace);
    for (const locale of LOCALES) {
      if (!messages[locale] || typeof messages[locale] !== 'object') throw new Error('Missing ' + locale + ' translations for ' + namespace);
      if (Object.keys(messages[locale]).sort().join('|') !== expected) throw new Error('Translation keys differ for ' + namespace + ' (' + locale + ')');
      for (const key of Object.keys(messages.en)) {
        if (typeof messages[locale][key] !== 'string' || !messages[locale][key].trim()) throw new Error('Empty translation: ' + namespace + '.' + locale + '.' + key);
      }
    }
  }
  function translate(key, fallback) {
    const value = core[key] && core[key][current];
    if (value != null) return value;
    for (const namespace of Object.keys(namespaces)) {
      const entry = namespaces[namespace][current];
      if (entry && entry[key] != null) return entry[key];
    }
    return fallback == null ? key : fallback;
  }
  const api = {
    locales: LOCALES.slice(),
    getLanguage: () => current,
    getDirection: () => DIRECTIONS[current],
    t: translate,
    register(namespace, messages) {
      if (!/^[a-z][a-z0-9_-]*$/i.test(String(namespace || ''))) throw new Error('Invalid translation namespace');
      assertLocaleSet(messages, namespace);
      namespaces[namespace] = messages;
      return true;
    },
    setLanguage(locale) {
      if (!LOCALES.includes(locale)) return false;
      current = locale;
      try { window.localStorage.setItem(STORAGE_KEY, locale); } catch (_) {}
      document.documentElement.lang = locale;
      document.documentElement.dir = DIRECTIONS[locale];
      const auth = document.getElementById('hwc-auth'); if (auth) auth.dir = DIRECTIONS[locale];
      const app = document.getElementById('hwc-app'); if (app) app.dir = DIRECTIONS[locale];
      api.apply(document);
      window.dispatchEvent(new CustomEvent('hwc:language-change', { detail: { language: locale, direction: DIRECTIONS[locale] } }));
      return true;
    },
    apply(root) {
      const scope = root && root.querySelectorAll ? root : document;
      const nodes = [];
      if (scope.nodeType === 1 && scope.hasAttribute('data-i18n')) nodes.push(scope);
      nodes.push(...scope.querySelectorAll('[data-i18n]'));
      for (const node of nodes) {
        const key = node.getAttribute('data-i18n');
        node.textContent = translate(key, node.getAttribute('data-i18n-fallback') || key);
      }
      const placeholders = [];
      if (scope.nodeType === 1 && scope.hasAttribute('data-i18n-placeholder')) placeholders.push(scope);
      placeholders.push(...scope.querySelectorAll('[data-i18n-placeholder]'));
      for (const node of placeholders) {
        const key = node.getAttribute('data-i18n-placeholder');
        node.setAttribute('placeholder', translate(key, node.getAttribute('data-i18n-fallback') || key));
      }
      const labels = [];
      if (scope.nodeType === 1 && scope.hasAttribute('data-i18n-aria')) labels.push(scope);
      labels.push(...scope.querySelectorAll('[data-i18n-aria]'));
      for (const node of labels) {
        const key = node.getAttribute('data-i18n-aria');
        node.setAttribute('aria-label', translate(key, node.getAttribute('data-i18n-fallback') || key));
      }
    },
    validate() {
      for (const [namespace, messages] of Object.entries(namespaces)) assertLocaleSet(messages, namespace);
      return { locales: LOCALES.slice(), namespaces: Object.keys(namespaces) };
    }
  };
  window.HWC_I18N = api;
  document.documentElement.lang = current;
  document.documentElement.dir = DIRECTIONS[current];
  const start = () => {
    api.apply(document);
    if (window.MutationObserver && document.body) {
      const observer = new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) api.apply(node);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})(window, document);
