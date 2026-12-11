/* HEWAD COIN — shared four-language runtime.
 * All new user-facing text must be registered in en, ps, fa and ar.
 */
(function (window, document) {
  'use strict';
  const LANGUAGES = ['en', 'ps', 'fa', 'ar'];
  const STORAGE_KEY = 'hwc-language';
  const DIR = { en: 'ltr', ps: 'rtl', fa: 'rtl', ar: 'rtl' };
  const dictionaries = {
    en: { language:'Language', notifications:'Notifications', changeTheme:'Change theme', home:'Home', wallet:'Wallet', convert:'Convert', support:'Support', profile:'Profile', back:'Back', close:'Close', cancel:'Cancel', confirm:'Confirm', save:'Save', loading:'Loading…', retry:'Try again', error:'Something went wrong.', siteTitle:'HEWAD COIN' },
    ps: { language:'ژبه', notifications:'خبرتیاوې', changeTheme:'بڼه بدله کړئ', home:'کور', wallet:'والټ', convert:'تبادله', support:'مرسته', profile:'پروفایل', back:'شاته', close:'بندول', cancel:'لغوه', confirm:'تایید', save:'ساتل', loading:'لوډېږي…', retry:'بیا هڅه', error:'یوه ستونزه رامنځته شوه.', siteTitle:'HEWAD COIN' },
    fa: { language:'زبان', notifications:'اعلان‌ها', changeTheme:'تغییر پوسته', home:'خانه', wallet:'کیف پول', convert:'تبدیل', support:'پشتیبانی', profile:'پروفایل', back:'بازگشت', close:'بستن', cancel:'لغو', confirm:'تأیید', save:'ذخیره', loading:'در حال بارگذاری…', retry:'تلاش دوباره', error:'مشکلی رخ داد.', siteTitle:'HEWAD COIN' },
    ar: { language:'اللغة', notifications:'الإشعارات', changeTheme:'تغيير المظهر', home:'الرئيسية', wallet:'المحفظة', convert:'تحويل', support:'الدعم', profile:'الملف الشخصي', back:'رجوع', close:'إغلاق', cancel:'إلغاء', confirm:'تأكيد', save:'حفظ', loading:'جارٍ التحميل…', retry:'حاول مرة أخرى', error:'حدث خطأ ما.', siteTitle:'HEWAD COIN' }
  };
  let current = 'en';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.includes(saved)) current = saved;
  } catch (_) {}
  const api = {
    languages: LANGUAGES.slice(),
    getLanguage: () => current,
    getDirection: () => DIR[current],
    t(key, fallback) {
      const value = dictionaries[current] && dictionaries[current][key];
      return value == null ? (fallback == null ? key : fallback) : value;
    },
    register(namespace, translations) {
      if (!namespace || !translations || typeof translations !== 'object') throw new TypeError('A namespace and locale dictionaries are required.');
      for (const lang of LANGUAGES) {
        if (!translations[lang] || typeof translations[lang] !== 'object') throw new Error('Missing ' + lang + ' translations for ' + namespace);
      }
      const referenceKeys = Object.keys(translations.en).sort().join('|');
      for (const lang of LANGUAGES.slice(1)) {
        if (Object.keys(translations[lang]).sort().join('|') !== referenceKeys) throw new Error('Translation keys differ for ' + namespace + ' (' + lang + ').');
      }
      api[namespace] = translations;
    },
    setLanguage(language) {
      if (!LANGUAGES.includes(language)) return false;
      current = language;
      try { window.localStorage.setItem(STORAGE_KEY, language); } catch (_) {}
      document.documentElement.lang = language;
      document.documentElement.dir = DIR[language];
      const auth = document.getElementById('hwc-auth');
      if (auth) auth.dir = DIR[language];
      const app = document.getElementById('hwc-app');
      if (app) app.dir = DIR[language];
      api.apply(document);
      window.dispatchEvent(new CustomEvent('hwc:language-change', { detail: { language, direction: DIR[language] } }));
      return true;
    },
    apply(root) {
      const scope = root && root.querySelectorAll ? root : document;
      const nodes = [];
      if (scope.nodeType === 1 && scope.hasAttribute('data-i18n')) nodes.push(scope);
      nodes.push(...scope.querySelectorAll('[data-i18n]'));
      for (const node of nodes) {
        const key = node.getAttribute('data-i18n');
        if (key) node.textContent = api.t(key, node.getAttribute('data-i18n-fallback') || key);
      }
      const placeholders = [];
      if (scope.nodeType === 1 && scope.hasAttribute('data-i18n-placeholder')) placeholders.push(scope);
      placeholders.push(...scope.querySelectorAll('[data-i18n-placeholder]'));
      for (const node of placeholders) {
        const key = node.getAttribute('data-i18n-placeholder');
        if (key) node.setAttribute('placeholder', api.t(key, node.getAttribute('data-i18n-fallback') || key));
      }
    }
  };
  window.HWC_I18N = api;
  document.documentElement.lang = current;
  document.documentElement.dir = DIR[current];
  const start = () => {
    api.apply(document);
    if (window.MutationObserver && document.body) {
      const observer = new MutationObserver(records => {
        for (const record of records) for (const node of record.addedNodes) {
          if (node.nodeType === 1) api.apply(node);
        }
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})(window, document);
