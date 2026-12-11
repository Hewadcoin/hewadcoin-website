/* HEWAD COIN — Sentry browser monitoring.
 * Safe, non-blocking loader for the outer shell and embedded application.
 * This file intentionally avoids collecting account/profile/payment data.
 */
(function () {
  'use strict';

  if (window.__HWC_SENTRY_BOOTSTRAPPED__) return;
  window.__HWC_SENTRY_BOOTSTRAPPED__ = true;

  var DSN = 'https://0e95a81fe181d72f0e176564a878ba27@o4512487663337472.ingest.de.sentry.io/4512581048467536';
  var RELEASE = 'hewadcoin-website@2026.12.11';
  var earlyErrors = [];
  var MAX_EARLY_ERRORS = 30;
  var initialized = false;

  function queueError(error, context) {
    if (!error) return;
    if (earlyErrors.length >= MAX_EARLY_ERRORS) earlyErrors.shift();
    earlyErrors.push({ error: error, context: context || {} });
  }

  window.addEventListener('error', function (event) {
    if (event && event.error) {
      queueError(event.error, {
        mechanism: 'onerror',
        filename: event.filename || undefined,
        lineno: event.lineno || undefined,
        colno: event.colno || undefined
      });
    } else if (event && event.target && /^(SCRIPT|LINK|IFRAME)$/.test(event.target.tagName || '')) {
      var target = event.target;
      queueError(new Error('Failed to load ' + (target.tagName || 'resource') + ' resource'), {
        mechanism: 'resource-load'
      });
    }
  }, true);

  window.addEventListener('unhandledrejection', function (event) {
    var reason = event && event.reason;
    queueError(reason instanceof Error ? reason : new Error(String(reason || 'Unhandled promise rejection')), {
      mechanism: 'unhandledrejection'
    });
  });

  function sanitizeEvent(event) {
    if (!event) return event;
    if (event.request) {
      if (event.request.url) {
        try {
          var url = new URL(event.request.url);
          event.request.url = url.origin + url.pathname;
        } catch (_) {
          event.request.url = String(event.request.url).split('?')[0].split('#')[0];
        }
      }
      if (event.request.headers) {
        delete event.request.headers.Authorization;
        delete event.request.headers.authorization;
        delete event.request.headers.Cookie;
        delete event.request.headers.cookie;
      }
      delete event.request.cookies;
      delete event.request.data;
    }
    if (event.user) {
      delete event.user.email;
      delete event.user.username;
      delete event.user.ip_address;
      delete event.user.id;
    }
    if (Array.isArray(event.breadcrumbs)) {
      event.breadcrumbs.forEach(function (crumb) {
        if (!crumb || !crumb.data) return;
        if (crumb.data.url) {
          try {
            var crumbUrl = new URL(crumb.data.url, location.href);
            crumb.data.url = crumbUrl.origin + crumbUrl.pathname;
          } catch (_) {
            crumb.data.url = String(crumb.data.url).split('?')[0].split('#')[0];
          }
        }
        delete crumb.data.request_body;
        delete crumb.data.response_body;
      });
    }
    return event;
  }

  function sanitizeBreadcrumb(crumb) {
    if (!crumb || !crumb.data) return crumb;
    if (crumb.data.url) {
      try {
        var url = new URL(crumb.data.url, location.href);
        crumb.data.url = url.origin + url.pathname;
      } catch (_) {
        crumb.data.url = String(crumb.data.url).split('?')[0].split('#')[0];
      }
    }
    delete crumb.data.request_body;
    delete crumb.data.response_body;
    return crumb;
  }

  function initialize() {
    if (initialized || !window.Sentry || typeof window.Sentry.init !== 'function') return;
    initialized = true;

    window.Sentry.init({
      dsn: DSN,
      release: RELEASE,
      environment: /(^|\.)hewadcoin\.github\.io$/.test(location.hostname) ? 'production' : 'development',
      sendDefaultPii: false,
      integrations: [window.Sentry.browserTracingIntegration()],
      tracesSampleRate: 0.05,
      tracePropagationTargets: [/^https:\/\/hewadcoin\.github\.io\//],
      beforeSend: sanitizeEvent,
      beforeBreadcrumb: sanitizeBreadcrumb
    });

    earlyErrors.splice(0).forEach(function (item) {
      try {
        window.Sentry.withScope(function (scope) {
          scope.setContext('early_error', item.context);
          window.Sentry.captureException(item.error);
        });
      } catch (_) {}
    });
  }

  function loadSentrySdk() {
    if (window.__HWC_SENTRY_SDK_REQUESTED__) return;
    window.__HWC_SENTRY_SDK_REQUESTED__ = true;

    var sdk = document.createElement('script');
    sdk.src = 'https://browser.sentry-cdn.com/11.24.0/bundle.tracing.min.js';
    sdk.async = true;
    sdk.crossOrigin = 'anonymous';
    sdk.onload = initialize;
    sdk.onerror = function () {
      window.__HWC_SENTRY_LOAD_FAILED__ = true;
    };
    (document.head || document.documentElement).appendChild(sdk);
  }

  /*
   * Do not let the optional Sentry CDN request delay the embedded app's
   * window load event. The outer shell uses that event to finish its startup
   * gate. Early errors are already buffered above and are sent after the SDK
   * loads, so monitoring remains available without blocking app startup.
   */
  if (document.readyState === 'complete') {
    loadSentrySdk();
  } else {
    window.addEventListener('load', loadSentrySdk, { once: true });
  }
})();
