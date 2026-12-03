/* HEWAD COIN — dashboard header controls only.
   Keeps existing language/theme state and reads notifications from the existing
   public.notifications table under the signed-in user's RLS policies. */
(function () {
  'use strict';
  if (window.__HEWAD_HEADER_CONTROLS_V1) return;
  window.__HEWAD_HEADER_CONTROLS_V1 = true;

  var $ = function (id) { return document.getElementById(id); };
  var actions = document.querySelector('#dashboard .dash-top-actions');
  var language = $('dashboardLanguageSelect');
  if (!actions || !language) return;

  var langs = [
    { value: 'ps', flag: '🇦🇫', name: 'پښتو' },
    { value: 'fa', flag: '🇮🇷', name: 'دری' },
    { value: 'en', flag: '🇬🇧', name: 'English' },
    { value: 'ar', flag: '🇸🇦', name: 'العربية' }
  ];

  var css = document.createElement('style');
  css.id = 'hewad-header-controls-v1-style';
  css.textContent = [
    '#dashboard .dash-top-actions select#dashboardLanguageSelect{display:none!important;visibility:hidden!important;width:0!important;min-width:0!important;max-width:0!important;padding:0!important;border:0!important;opacity:0!important;pointer-events:none!important}',
    'body:has(#dashboard.active) #home .language-wrap{display:none!important}',
    '.hwc-header-language{position:relative;flex:0 0 38px;width:38px;height:38px}',
    '.hwc-header-language-trigger{width:38px;height:38px;min-width:38px;padding:0;border-radius:50%;display:grid;place-items:center;border:1px solid #70500f;background:#17130b;color:#f5c743;font-size:21px;line-height:1;cursor:pointer}',
    '.hwc-header-language-menu{position:absolute;top:45px;right:0;z-index:10020;min-width:180px;width:max-content;padding:5px;border:1px solid #80601d;border-radius:12px;background:#17130b;box-shadow:0 12px 30px #0009;display:none}',
    '.hwc-header-language.open .hwc-header-language-menu{display:grid;gap:3px}',
    '.hwc-header-language-option{display:flex;align-items:center;white-space:nowrap;width:100%;min-height:38px;padding:7px 12px;border:0;border-radius:8px;background:transparent;color:#f7e7bd;text-align:start;font-size:13px;cursor:pointer}',
    '.hwc-header-language-option:hover,.hwc-header-language-option[aria-selected="true"]{background:#493716;color:#ffe08a}',
    'body.theme-light .hwc-header-language-trigger{background:#fff;color:#8b6819;border-color:#d8c28b}',
    'body.theme-light .hwc-header-language-menu{background:#fff;border-color:#d8c28b}',
    'body.theme-light .hwc-header-language-option{color:#322817}',
    'body.theme-light .hwc-header-language-option:hover,body.theme-light .hwc-header-language-option[aria-selected="true"]{background:#f5e9c8;color:#76530b}',
    '#hwcHeaderNotifications{position:relative;display:grid;place-items:center;font-size:20px!important}',
    '#hwcHeaderNotifications .hwc-notification-count{position:absolute;top:-5px;right:-5px;min-width:17px;height:17px;padding:0 3px;border-radius:12px;background:#ef4c58;color:#fff;border:1px solid #17130b;font:800 10px/17px Arial,sans-serif;text-align:center;box-sizing:border-box}',
    '#hwcHeaderNotifications .hwc-notification-count[hidden]{display:none}',
    '#hwcHeaderNotifications:focus-visible,#hwcHeaderThemeToggle:focus-visible,.hwc-header-language-trigger:focus-visible{outline:2px solid #e8b936;outline-offset:3px}',
    '#hwcHeaderNotifications,#hwcHeaderThemeToggle{width:38px;height:38px;min-width:38px;flex:0 0 38px;padding:0;border-radius:50%}',
    '#hwcNotificationsPanel{position:fixed;inset:0;z-index:10010;display:none;align-items:flex-start;justify-content:center;padding:8vh 12px 20px;box-sizing:border-box}',
    '#hwcNotificationsPanel.open{display:flex}',
    '.hwc-notifications-backdrop{position:absolute;inset:0;background:#000b;backdrop-filter:blur(3px)}',
    '.hwc-notifications-dialog{position:relative;width:min(100%,520px);max-height:84vh;overflow:auto;border:1px solid #80601d;border-radius:16px;background:#14120e;color:#f8edcf;box-shadow:0 18px 55px #000a;padding:15px}',
    '.hwc-notifications-head{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #493b20;padding-bottom:12px;margin-bottom:10px}',
    '.hwc-notifications-head h2{margin:0;color:#f3ce69;font-size:18px}',
    '.hwc-notifications-head button{width:32px;height:32px;border:0;border-radius:50%;background:#302719;color:#fff;font-size:22px}',
    '.hwc-notifications-summary{font-size:12px;color:#c6b88e;margin:0 0 8px}',
    '.hwc-notification-item{padding:12px 2px;border-bottom:1px solid #393329}',
    '.hwc-notification-item.unread{border-left:3px solid #e8bd4b;padding-left:9px}',
    '.hwc-notification-item strong{display:block;color:#f4d57d;font-size:14px;margin-bottom:5px}',
    '.hwc-notification-item p{margin:0;color:#e5dfcf;font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}',
    '.hwc-notification-item time{display:block;color:#9e9787;font-size:10px;margin-top:6px}',
    '.hwc-notifications-empty,.hwc-notifications-error{padding:24px 8px;text-align:center;color:#bdb39b;font-size:13px}',
    'body.theme-light .hwc-notifications-dialog{background:#fff;color:#29200d;border-color:#d8c28b}',
    'body.theme-light .hwc-notifications-head{border-color:#e6dfce}',
    'body.theme-light .hwc-notifications-summary,body.theme-light .hwc-notification-item p{color:#5d5547}',
    'body.theme-light .hwc-notification-item{border-color:#ece6da}',
    'body.theme-light .hwc-notification-item time{color:#82796b}',
    '@media(max-width:420px){.dash-top-actions{gap:6px!important}.hwc-header-language-menu{right:-2px}}'
  ].join('');
  document.head.appendChild(css);

  /* Hide the duplicate home-page selector while the dashboard is visible.
     The dashboard's single flag button remains the only visible language control. */
  function hideNativeLanguageControls() {
    var dashboard = document.getElementById('dashboard');
    var homeLanguageWrap = document.querySelector('#home .language-wrap');
    var dashboardVisible = !!(dashboard && dashboard.classList.contains('active'));
    /* The login/home selector must stay available on the welcome screen, but
       it must never appear alongside the dashboard's flag-only language button. */
    if (homeLanguageWrap) {
      var wantedDisplay = dashboardVisible ? 'none' : '';
      if (homeLanguageWrap.style.getPropertyValue('display') !== wantedDisplay) {
        if (wantedDisplay) homeLanguageWrap.style.setProperty('display', wantedDisplay, 'important');
        else homeLanguageWrap.style.removeProperty('display');
      }
      var wantedHidden = dashboardVisible ? 'true' : 'false';
      if (homeLanguageWrap.getAttribute('aria-hidden') !== wantedHidden) homeLanguageWrap.setAttribute('aria-hidden', wantedHidden);
    }
    if (!dashboard) return;
    /* Hide every legacy/native language control anywhere in the dashboard,
       not just controls placed in the top action row. Keep our custom flag menu. */
    dashboard.querySelectorAll('select, .hwc-language-switch, .language-select, .language-wrap, [data-language-selector], [id*="languageSelect" i]').forEach(function (node) {
      if (node.closest('.hwc-header-language')) return;
      node.hidden = true;
      node.setAttribute('aria-hidden', 'true');
      node.setAttribute('tabindex', '-1');
      node.style.setProperty('display', 'none', 'important');
      node.style.setProperty('visibility', 'hidden', 'important');
      node.style.setProperty('width', '0', 'important');
      node.style.setProperty('height', '0', 'important');
      node.style.setProperty('opacity', '0', 'important');
      node.style.setProperty('pointer-events', 'none', 'important');
    });
    var triggers = dashboard.querySelectorAll('.hwc-header-language');
    triggers.forEach(function (node, index) { if (index > 0) node.remove(); });
  }
  hideNativeLanguageControls();
  var languageControlsObserver = new MutationObserver(hideNativeLanguageControls);
  languageControlsObserver.observe(document.body, { childList: true, subtree: true });
  var dashboardStateObserver = new MutationObserver(hideNativeLanguageControls);
  var dashboardNode = document.getElementById('dashboard');
  var homeNode = document.getElementById('home');
  if (dashboardNode) dashboardStateObserver.observe(dashboardNode, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  if (homeNode) dashboardStateObserver.observe(homeNode, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
  /* Keep the original select and its existing change handler as the source of truth. */
  language.style.setProperty('position', 'absolute', 'important');
  language.style.setProperty('width', '1px', 'important');
  language.style.setProperty('height', '1px', 'important');
  language.style.setProperty('opacity', '0', 'important');
  language.style.setProperty('pointer-events', 'none', 'important');
  language.setAttribute('tabindex', '-1');
  language.setAttribute('aria-hidden', 'true');
  language.hidden = true;
  language.style.setProperty('display', 'none', 'important');
  language.setAttribute('aria-hidden', 'true');
  language.classList.add('hwc-native-language-hidden');
  /* The dashboard keeps one language control only: the flag dropdown. */
  actions.querySelectorAll('button[aria-label="Menu"], button#hwcLogout').forEach(function (button) { button.remove(); });

  var langWrap = document.createElement('div');
  langWrap.className = 'hwc-header-language';
  langWrap.innerHTML = '<button type="button" class="hwc-header-language-trigger" id="hwcHeaderLanguageTrigger" aria-label="Change language" aria-haspopup="true" aria-expanded="false"></button><div class="hwc-header-language-menu" id="hwcHeaderLanguageMenu" role="menu"></div>';
  actions.insertBefore(langWrap, language);
  var langButton = $('hwcHeaderLanguageTrigger');
  var langMenu = $('hwcHeaderLanguageMenu');
  langMenu.style.cssText = 'display:none;position:absolute;top:45px;right:0;z-index:10020;min-width:180px;width:max-content;padding:5px;border:1px solid #80601d;border-radius:12px;background:#17130b;box-shadow:0 12px 30px #0009;gap:3px;';

  function renderLanguage() {
    var selected = langs.find(function (item) { return item.value === language.value; }) || langs[2];
    langButton.textContent = selected.flag;
    langButton.title = selected.name;
    langButton.setAttribute('aria-label', 'Language: ' + selected.name);
    langMenu.innerHTML = '';
    langs.forEach(function (item) {
      var option = document.createElement('button');
      option.type = 'button';
      option.className = 'hwc-header-language-option';
      option.setAttribute('role', 'menuitemradio');
      option.setAttribute('aria-checked', item.value === selected.value ? 'true' : 'false');
      option.setAttribute('aria-selected', item.value === selected.value ? 'true' : 'false');
      option.textContent = item.flag + '  ' + item.name;
      option.style.cssText = 'display:block;width:100%;min-height:38px;display:flex;align-items:center;white-space:nowrap;width:100%;min-height:38px;padding:7px 12px;border:0;border-radius:8px;background:transparent;color:#f7e7bd;text-align:start;font-size:13px;cursor:pointer;';
      option.addEventListener('click', function () {
        language.value = item.value;
        language.dispatchEvent(new Event('change', { bubbles: true }));
        renderLanguage();
        closeLanguageMenu();
      });
      langMenu.appendChild(option);
    });
  }
  function closeLanguageMenu() {
    langWrap.classList.remove('open');
    langMenu.style.display = 'none';
    langButton.setAttribute('aria-expanded', 'false');
  }
  langButton.addEventListener('click', function (event) {
    event.stopPropagation();
    var open = !langWrap.classList.contains('open');
    langWrap.classList.toggle('open', open);
    langMenu.style.display = open ? 'grid' : 'none';
    langButton.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', function (event) {
    if (!langWrap.contains(event.target)) closeLanguageMenu();
  });
  document.addEventListener('hewad-language-changed', renderLanguage);
  language.addEventListener('change', renderLanguage);
  renderLanguage();

  /* Reuse the existing 38px theme button; only ensure it sits directly after the bell. */
  var bell = actions.querySelector('button[aria-label="Notifications"]');
  var theme = $('hwcThemeButton');
  if (bell) {
    bell.id = 'hwcHeaderNotifications';
    bell.innerHTML = '<span aria-hidden="true">🔔</span><span class="hwc-notification-count" id="hwcNotificationCount" hidden></span>';
    bell.setAttribute('aria-label', 'Notifications');
    bell.title = 'Notifications';
    if (theme && bell.nextElementSibling !== theme) actions.insertBefore(theme, bell.nextSibling);
  }

  var panel = document.createElement('div');
  panel.id = 'hwcNotificationsPanel';
  panel.innerHTML = '<div class="hwc-notifications-backdrop" data-close-notifications></div><section class="hwc-notifications-dialog" role="dialog" aria-modal="true" aria-labelledby="hwcNotificationsTitle"><header class="hwc-notifications-head"><h2 id="hwcNotificationsTitle">Notifications</h2><button type="button" aria-label="Close notifications" data-close-notifications>×</button></header><p class="hwc-notifications-summary" id="hwcNotificationsSummary">Loading notifications…</p><div id="hwcNotificationsList"><div class="hwc-notifications-empty">Loading…</div></div></section>';
  document.body.appendChild(panel);

  var strings = {
    en: { title: 'Notifications', loading: 'Loading notifications…', total: 'Total notifications: {total} · Unread: {unread}', empty: 'You have no notifications.', error: 'Notifications could not be loaded. Please try again.' },
    ps: { title: 'خبرتیاوې', loading: 'خبرتیاوې لوډ کېږي…', total: 'ټولې خبرتیاوې: {total} · نه‌لوستل شوې: {unread}', empty: 'تاسو هېڅ خبرتیا نه لرئ.', error: 'خبرتیاوې نه شوې لوډ کېدای. بیا هڅه وکړئ.' },
    fa: { title: 'اعلان‌ها', loading: 'در حال بارگذاری اعلان‌ها…', total: 'مجموع اعلان‌ها: {total} · خوانده‌نشده: {unread}', empty: 'هیچ اعلانی ندارید.', error: 'بارگذاری اعلان‌ها ناموفق بود. دوباره تلاش کنید.' },
    ar: { title: 'الإشعارات', loading: 'جارٍ تحميل الإشعارات…', total: 'إجمالي الإشعارات: {total} · غير المقروءة: {unread}', empty: 'ليس لديك إشعارات.', error: 'تعذر تحميل الإشعارات. حاول مرة أخرى.' }
  };
  function words() { return strings[language.value] || strings.en; }
  var cachedRows = [];
  var loading = false;
  var db = typeof hwcSupabase !== 'undefined' ? hwcSupabase : null;
  function userId() {
    var current = typeof hwcCurrentUser !== 'undefined' ? hwcCurrentUser : null;
    return current && current.id ? current.id : null;
  }
  function updateCount(rows) {
    var count = rows.filter(function (row) { return !row.is_read; }).length;
    var badge = $('hwcNotificationCount');
    if (!badge) return;
    badge.textContent = count > 99 ? '99+' : String(count);
    badge.hidden = count < 1;
    bell.setAttribute('aria-label', 'Notifications' + (count ? ', ' + count + ' unread' : ''));
  }
  function formatDate(value) {
    try { return new Date(value).toLocaleString(); } catch (_) { return ''; }
  }
  function renderRows(rows) {
    var w = words();
    $('hwcNotificationsTitle').textContent = w.title;
    var unread = rows.filter(function (row) { return !row.is_read; }).length;
    $('hwcNotificationsSummary').textContent = w.total.replace('{total}', rows.length).replace('{unread}', unread);
    var list = $('hwcNotificationsList');
    if (!rows.length) {
      list.innerHTML = '<div class="hwc-notifications-empty"></div>';
      list.firstElementChild.textContent = w.empty;
      return;
    }
    list.innerHTML = '';
    rows.forEach(function (row) {
      var item = document.createElement('article');
      item.className = 'hwc-notification-item' + (row.is_read ? '' : ' unread');
      var title = document.createElement('strong');
      title.textContent = row.title || w.title;
      var body = document.createElement('p');
      body.textContent = row.body || '';
      var date = document.createElement('time');
      date.dateTime = row.created_at || '';
      date.textContent = formatDate(row.created_at);
      item.appendChild(title); item.appendChild(body); item.appendChild(date);
      list.appendChild(item);
    });
  }
  async function loadNotifications(markRead) {
    if (loading) return;
    if (!db || typeof db.from !== 'function' || !userId()) {
      $('hwcNotificationsSummary').textContent = words().error;
      $('hwcNotificationsList').innerHTML = '<div class="hwc-notifications-error"></div>';
      $('hwcNotificationsList').firstElementChild.textContent = words().error;
      return;
    }
    loading = true;
    $('hwcNotificationsSummary').textContent = words().loading;
    $('hwcNotificationsList').innerHTML = '<div class="hwc-notifications-empty"></div>';
    $('hwcNotificationsList').firstElementChild.textContent = words().loading;
    try {
      var result = await db.from('notifications')
        .select('id,user_id,title,body,notification_type,is_read,created_at')
        .eq('user_id', userId())
        .order('created_at', { ascending: false })
        .limit(50);
      if (result.error) throw result.error;
      cachedRows = result.data || [];
      updateCount(cachedRows);
      if (markRead) {
        var unreadIds = cachedRows.filter(function (row) { return !row.is_read; }).map(function (row) { return row.id; });
        if (unreadIds.length) {
          var update = await db.from('notifications').update({ is_read: true }).in('id', unreadIds).eq('user_id', userId());
          if (update.error) console.warn('Could not mark notifications as read:', update.error);
          else cachedRows = cachedRows.map(function (row) { row.is_read = true; return row; });
          updateCount(cachedRows);
        }
      }
      renderRows(cachedRows);
    } catch (error) {
      console.error('HEWAD notifications:', error);
      $('hwcNotificationsSummary').textContent = words().error;
      $('hwcNotificationsList').innerHTML = '<div class="hwc-notifications-error"></div>';
      $('hwcNotificationsList').firstElementChild.textContent = words().error;
    } finally { loading = false; }
  }

  bell.addEventListener('click', function () {
    panel.classList.add('open');
    loadNotifications(true);
  });
  panel.addEventListener('click', function (event) {
    if (event.target && event.target.hasAttribute('data-close-notifications')) panel.classList.remove('open');
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') { panel.classList.remove('open'); closeLanguageMenu(); }
  });
  document.addEventListener('hewad-language-changed', function () {
    if (panel.classList.contains('open') && cachedRows) renderRows(cachedRows);
  });

  async function refreshBadge() {
    if (!db || typeof db.from !== 'function' || !userId()) return;
    try {
      var result = await db.from('notifications').select('id,is_read').eq('user_id', userId()).eq('is_read', false).limit(100);
      if (!result.error) updateCount(result.data || []);
    } catch (error) { console.warn('HEWAD notification count unavailable:', error); }
  }
  refreshBadge();
  if (db && db.auth && typeof db.auth.onAuthStateChange === 'function') {
    db.auth.onAuthStateChange(function () { window.setTimeout(refreshBadge, 0); });
  }
  window.addEventListener('hewad-profile-loaded', refreshBadge);
  window.setInterval(refreshBadge, 60000);
})();