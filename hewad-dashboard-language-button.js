/* HEWAD COIN — dashboard language button only.
   Reuses the existing homepage language select and its change handler.
   Does not modify notifications, theme, navigation, wallet, or other modules. */
(function () {
  'use strict';
  if (window.__HEWAD_DASHBOARD_LANGUAGE_BUTTON__) return;
  var select = document.getElementById('languageSelect');
  var actions = document.querySelector('#dashboard .dash-top-actions');
  if (!select || !actions) return;
  window.__HEWAD_DASHBOARD_LANGUAGE_BUTTON__ = true;

  var languages = [
    { value: 'ps', name: 'پښتو' },
    { value: 'fa', name: 'دری' },
    { value: 'en', name: 'English' },
    { value: 'ar', name: 'العربية' }
  ];
  var style = document.createElement('style');
  style.id = 'hewad-dashboard-language-button-style';
  style.textContent = [
    'body:has(#dashboard.active)>.language-wrap{display:none!important}',
    '#dashboard .dash-top-actions>button[aria-label="Menu"],#dashboard .dash-top-actions>button[aria-label="Log out"]{display:none!important}',
    '.hwc-dashboard-language{position:relative;flex:0 0 40px;width:40px;height:40px}',
    '.hwc-dashboard-language-trigger{width:40px;height:40px;min-width:40px;padding:0;border-radius:13px;display:grid;place-items:center;border:1px solid rgba(220,177,73,.48);background:linear-gradient(145deg,#252016,#111216);color:#f5c743;font-size:21px;line-height:1;cursor:pointer;box-shadow:inset 0 1px 0 rgba(255,255,255,.09),0 4px 12px rgba(0,0,0,.28)}',
    '#dashboard .dash-top-actions .hwc-dashboard-language-trigger{width:40px!important;height:40px!important;min-width:40px!important;border-radius:13px!important;padding:0!important}',
    '.hwc-dashboard-language-menu{position:absolute;top:45px;right:0;z-index:10020;min-width:160px;padding:5px;border:1px solid #80601d;border-radius:12px;background:#17130b;box-shadow:0 12px 30px #0009;display:none}',
    '.hwc-dashboard-language.open .hwc-dashboard-language-menu{display:grid;grid-template-columns:1fr;grid-auto-flow:row;align-items:stretch;gap:4px}',
    '.hwc-dashboard-language-option{display:flex;align-items:center;justify-content:flex-start;box-sizing:border-box;white-space:nowrap;width:100%;min-height:42px;padding:9px 12px;border:0;border-radius:8px;background:transparent;color:#f7e7bd;text-align:start;font-size:13px;line-height:1.35;cursor:pointer}',
    '.hwc-dashboard-language-option:hover,.hwc-dashboard-language-option[aria-selected="true"]{background:#493716;color:#ffe08a}',
    'body.theme-light .hwc-dashboard-language-trigger{background:linear-gradient(145deg,#fff,#f3f4f6);color:#8b6819;border-color:#e3d4ac;box-shadow:0 3px 10px rgba(20,24,32,.08)}',
    'body.theme-light .hwc-dashboard-language-menu{background:#fff;border-color:#d8c28b}',
    'body.theme-light .hwc-dashboard-language-option{color:#322817}',
    'body.theme-light .hwc-dashboard-language-option:hover,body.theme-light .hwc-dashboard-language-option[aria-selected="true"]{background:#f5e9c8;color:#76530b}',
    '@media(max-width:420px){.dash-top-actions{gap:6px!important}.hwc-dashboard-language-menu{right:-2px}}'
  ].join('');
  document.head.appendChild(style);

  var wrap = document.createElement('div');
  wrap.className = 'hwc-dashboard-language';
  wrap.innerHTML = '<button type="button" class="hwc-dashboard-language-trigger" aria-label="Change language" aria-haspopup="true" aria-expanded="false"></button><div class="hwc-dashboard-language-menu" role="menu"></div>';
  var bell = actions.querySelector('button[aria-label="Notifications"]');
  actions.insertBefore(wrap, bell || actions.firstChild);
  var trigger = wrap.querySelector('button');
  var menu = wrap.querySelector('.hwc-dashboard-language-menu');

  function closeMenu() {
    wrap.classList.remove('open');
    trigger.setAttribute('aria-expanded', 'false');
  }
  function render() {
    var current = languages.find(function (item) { return item.value === select.value; }) || languages[2];
    trigger.textContent = '🌐';
    trigger.title = 'Change language';
    trigger.setAttribute('aria-label', 'Change language');
    menu.innerHTML = '';
    languages.forEach(function (item) {
      var option = document.createElement('button');
      option.type = 'button';
      option.className = 'hwc-dashboard-language-option';
      option.setAttribute('role', 'menuitemradio');
      option.setAttribute('aria-selected', item.value === current.value ? 'true' : 'false');
      option.lang = item.value;
      option.dir = item.value === 'en' ? 'ltr' : 'rtl';
      option.textContent = item.name;
      option.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();

        /* Keep the hidden source selector in sync, even if an older cached
           homepage omitted a language option. */
        var sourceOption = Array.prototype.find.call(select.options, function (entry) {
          return entry.value === item.value;
        });
        if (!sourceOption) {
          sourceOption = document.createElement('option');
          sourceOption.value = item.value;
          sourceOption.textContent = item.name;
          select.appendChild(sourceOption);
        }

        select.value = item.value;
        if (select.value !== item.value) return;

        /* Run the same change pipeline as the homepage selector. */
        select.dispatchEvent(new Event('change', { bubbles: true }));
        if (document.documentElement.lang !== item.value &&
            typeof window.setHewadLanguage === 'function') {
          window.setHewadLanguage(item.value);
        }
        render();
        closeMenu();
      });
      menu.appendChild(option);
    });
  }
  trigger.addEventListener('click', function (event) {
    event.stopPropagation();
    var open = !wrap.classList.contains('open');
    wrap.classList.toggle('open', open);
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('click', function (event) {
    if (!wrap.contains(event.target)) closeMenu();
  });
  select.addEventListener('change', render);
  document.addEventListener('hewad-language-changed', render);
  render();
})();
