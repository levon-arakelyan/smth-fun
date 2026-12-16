// Translations setup (see shared/i18n.js and src/locales/README.md).

/** Used when the device's language isn't one we have, and for any text a language is missing. */
export const DEFAULT_LANGUAGE = 'en'

/** One JSON file per namespace in each language folder: src/locales/<language>/<namespace>.json */
export const NAMESPACES = {
  /** The app shell and shared components (settings, modals). */
  COMMON: 'common',
  LANDING: 'landing',
  CHAINULUS: 'chainulus',
}

/** Where each language's common.json gives its own name, as shown in the language picker. */
export const LANGUAGE_NAME_KEY = 'language.name'

/** Where each language's common.json gives the country code of its flag (e.g. "gb"): shared/flags/<code>.svg. */
export const LANGUAGE_FLAG_KEY = 'language.flag'

/** Where each language's common.json gives its locale for link previews (og:locale, e.g. "en_US"). */
export const LANGUAGE_LOCALE_KEY = 'language.locale'
