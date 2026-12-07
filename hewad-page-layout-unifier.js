/* HEWAD COIN — global page spacing only.
   No page-level Home/Back controls are created here. Native mobile Back is
   handled centrally by hewad-global-back-navigation.js. */
(function () {
  'use strict';
  if (window.__HWC_PAGE_LAYOUT_UNIFIER__) return;
  var doc = document;
  var dashboard = doc.getElementById('dashboard');
  if (!dashboard) return;
  window.__HWC_PAGE_LAYOUT_UNIFIER__ = true;

  var style = doc.createElement('style');
  style.id = 'hwc-page-layout-unifier-style';
  style.textContent = [
    '#dashboard .dash-shell{padding-top:0!important;row-gap:6px!important}',
    '#dashboard .dash-top{position:relative!important;top:auto!important;margin:0 0 6px!important;z-index:1200!important}',
    '#dashboard .dash-subpage.active,#dashboard #modulePage.active,#dashboard #walletPage.active,#dashboard #supportPage.active,#dashboard #profilePage.active,#dashboard #adminPanel.active{margin-top:0!important;padding-top:4px!important;scroll-margin-top:8px!important}',
    '#dashboard #modulePage.active{padding-left:0!important;padding-right:0!important}',
    '#dashboard .dash-subpage.active>:first-child,#dashboard #modulePage.active>:first-child{margin-top:0!important}',
    '#dashboard .dash-subpage.active h1:first-child,#dashboard .dash-subpage.active h2:first-child,#dashboard .dash-subpage.active h3:first-child,#dashboard #modulePage.active h1:first-child,#dashboard #modulePage.active h2:first-child,#dashboard #modulePage.active h3:first-child{margin-top:0!important}',
    '#dashboard .dash-subpage.active .dash-back-home,#dashboard #modulePage.active .dash-back-home,#dashboard .hwc-page-home-button{display:none!important}',
    '#dashboard .dash-shell{scroll-padding-top:8px!important}',
    '@media(max-width:560px){#dashboard .dash-shell{padding-top:0!important}#dashboard .dash-top{margin-bottom:4px!important}#dashboard .dash-subpage.active,#dashboard #modulePage.active,#dashboard #walletPage.active,#dashboard #supportPage.active,#dashboard #profilePage.active,#dashboard #adminPanel.active{padding-top:2px!important}}'
  ].join('');
  doc.head.appendChild(style);
  console.info('HEWAD COIN global compact page spacing initialized.');
})();