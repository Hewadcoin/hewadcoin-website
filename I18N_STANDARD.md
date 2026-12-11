# HEWAD COIN — mandatory four-language development standard

Every user-facing addition or modification must be complete in all four supported locales before it can be merged or released.

## Supported locales
- `en`: English, LTR
- `ps`: Pashto, RTL
- `fa`: Dari, RTL
- `ar`: Arabic, RTL

## Non-negotiable requirements
1. Translate every visible or audible user-facing string: page and modal titles, section labels, buttons, form labels, placeholders, helper text, validation, errors, empty/loading/success states, notifications, confirmations, tooltips, accessibility names, and document titles.
2. Every feature must register one complete dictionary with `HWC_I18N.register(namespace, { en, ps, fa, ar })`. Registration rejects missing locales, mismatched keys, and empty translations.
3. Use `HWC_I18N.t(key)` or the feature's locale dictionary for rendered text. Static elements use `data-i18n`, placeholders use `data-i18n-placeholder`, and accessible labels use `data-i18n-aria`.
4. Use complete translated sentences and interpolation templates; do not concatenate sentence fragments or expose raw backend/technical errors as user-facing copy.
5. Change locale only through `HWC_I18N.setLanguage(locale)`. Never clear or overwrite `hwc-language` during logout, login, refresh, or navigation.
6. Locale selection must persist across refresh, logout/login, and internal navigation. Apply `lang` and `dir` to the document and active app; English is LTR and Pashto/Dari/Arabic are RTL.
7. Translate UI presentation only. Never translate database values, IDs, enum values, API parameters, currency codes, stored business data, or protocol strings.
8. Do not change authentication, KYC decision rules, wallet balances, financial calculations, Supabase schemas/RPCs, or security behavior as part of localization.
9. Before release, test all four locales on every changed screen, including mobile layout, keyboard/input direction, validation, loading, empty, success and failure states.

## Release gate
A feature is not ready to merge if any locale is missing, any translation key differs, any new user-facing string is hard-coded outside its dictionary, or any locale fails its screen-level test. New functionality must include its translations in the same change set.
