# HEWAD COIN — four-language standard

This is a release requirement for every new or changed user-facing feature.

## Supported locales
- `en`: English, left-to-right
- `ps`: Pashto, right-to-left
- `fa`: Dari, right-to-left
- `ar`: Arabic, right-to-left

## Required implementation
1. Every visible string must have a reviewed translation in all four locales: headings, labels, buttons, placeholders, helper text, validation, loading/empty/success/error states, notifications, accessibility labels, tooltips and document titles.
2. Do not concatenate translated sentence fragments. Translate complete sentences and interpolation templates.
3. Use `window.HWC_I18N` for shared locale state. Use `HWC_I18N.setLanguage(code)` to change locale; do not write a separate language preference key.
4. Persist the selected locale under `hwc-language`. It must survive refresh, logout/login and internal navigation. Never reset it during authentication.
5. On language change, re-render the active feature and update `lang` and `dir`. Arabic, Pashto and Dari must use RTL; English must use LTR.
6. Register feature dictionaries with `HWC_I18N.register(namespace, {en, ps, fa, ar})`. Registration must fail if any locale is missing.
7. For static DOM labels use `data-i18n`; for placeholders use `data-i18n-placeholder`. Never use machine translation as a substitute for reviewed text.
8. Keep IDs, database values, currency codes, API parameters and stored business data language-neutral. Translate only their presentation.
9. Do not change authentication, KYC decision rules, financial calculations, database schemas or RPC behavior as part of localization.

## Review checklist
- [ ] All four locale dictionaries contain the same keys.
- [ ] No user-facing text is hard-coded in a new feature.
- [ ] Language change updates the current page without requiring logout.
- [ ] Selected language survives refresh and a new authenticated session.
- [ ] RTL/LTR layout, input alignment, icons and navigation are checked.
- [ ] Validation, network failure, loading, empty and success states are translated.
- [ ] Screen-reader labels and document title are translated.
