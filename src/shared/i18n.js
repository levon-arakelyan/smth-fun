import i18n from 'i18next'
import { initReactI18next, useTranslation } from 'react-i18next'
import { loadJSON, saveJSON } from './storage.js'
import { LANGUAGE_STORAGE_KEY } from './constants/storage.js'
import { DEFAULT_LANGUAGE, LANGUAGE_FLAG_KEY, LANGUAGE_LOCALE_KEY, LANGUAGE_NAME_KEY, NAMESPACES } from './constants/i18n.js'

/*
 * Translations, with i18next. Texts live in src/locales/<language>/<namespace>.json (see src/locales/README.md):
 * every folder there is a language, found automatically. Components read texts with
 *   const { t } = useTranslation(NAMESPACES.X)   →   t('some.key', { values })
 * and re-render when the language changes.
 *
 * The language in use is the one in the page's URL (see shared/languagePath.js), so search engines can find every
 * language at its own address. The player's pick, or else the device's language, only decides where a visit to an
 * address without a language goes (see main.jsx).
 */

// Every locales/<language>/<namespace>.json, bundled with the app.
const files = import.meta.glob('../locales/*/*.json', { eager: true, import: 'default' })
const FILE_PATH = /locales\/([^/]+)\/([^/]+)\.json$/

const resources = {}
for (const [path, texts] of Object.entries(files)) {
  const [, language, namespace] = path.match(FILE_PATH)
  resources[language] = { ...resources[language], [namespace]: texts }
}

// Every flag picture's URL, by its path (bundled with the app too).
const flagUrls = import.meta.glob('./flags/*.svg', { eager: true, query: '?url', import: 'default' })

/** A text from a language's own common.json, by its dotted key. */
const ownText = (code, key) => key.split('.').reduce((node, part) => node?.[part], resources[code][NAMESPACES.COMMON])

/** A language's flag picture, if its common.json names a country we have the flag of. */
const ownFlag = (code) => flagUrls[`./flags/${ownText(code, LANGUAGE_FLAG_KEY)}.svg`] ?? null

/**
 * The languages we have, as [{ code, name, flag, locale }] (`name` in the language itself, e.g. "Русский"; `flag` a
 * picture URL or null; `locale` for link previews, e.g. "ru_RU"): the default one first, the others by their own name (which puts them in script order: Latin, then
 * Cyrillic, then Armenian).
 */
export const LANGUAGES = Object.keys(resources)
  .map((code) => ({
    code,
    name: ownText(code, LANGUAGE_NAME_KEY) ?? code,
    flag: ownFlag(code),
    locale: ownText(code, LANGUAGE_LOCALE_KEY) ?? null,
  }))
  .sort((a, b) => (a.code === DEFAULT_LANGUAGE ? -1 : b.code === DEFAULT_LANGUAGE ? 1 : a.name < b.name ? -1 : 1))

export const isAvailable = (code) => Boolean(resources[code])

/** The device's first preferred language that we have ("ru-RU" counts as "ru"), or the default. */
function deviceLanguage() {
  const preferred = navigator.languages?.length ? navigator.languages : [navigator.language]
  const codes = preferred.filter(Boolean).map((tag) => tag.toLowerCase().split('-')[0])
  return codes.find(isAvailable) ?? DEFAULT_LANGUAGE
}

/** The player's pick, or else the device's language if we have it, or else the default. Browser only. */
export function preferredLanguage() {
  const saved = loadJSON(LANGUAGE_STORAGE_KEY, null)
  return isAvailable(saved) ? saved : deviceLanguage()
}

/** Call once before the first render, with the language to show (also when prerendering, see entry-server.jsx). */
export function initI18n(language) {
  i18n.use(initReactI18next).init({
    resources,
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    ns: Object.values(NAMESPACES),
    defaultNS: NAMESPACES.COMMON,
    // All texts are bundled, so everything is ready before the first render.
    initAsync: false,
    // React already escapes what it renders.
    interpolation: { escapeValue: false },
    // An empty text counts as missing (falls back to English) rather than showing nothing.
    returnEmptyString: false,
    // During development, say which texts are missing.
    saveMissing: import.meta.env.DEV,
    missingKeyHandler: (languages, namespace, key) => console.warn(`Missing translation: ${namespace}:${key} (${languages.join(', ')})`),
  })
}

/** Browser only: screen readers, hyphenation and fonts follow the page's language. */
export function bindDocumentLanguage() {
  document.documentElement.lang = i18n.resolvedLanguage
  i18n.on('languageChanged', () => {
    document.documentElement.lang = i18n.resolvedLanguage
  })
}

/** Shows `code` now. The address has to follow: the player's pick goes through useSwitchLanguage (shared/router.jsx). */
export const showLanguage = (code) => i18n.changeLanguage(code)

/** Remembers the player's pick, for their next visit to an address without a language. */
export const saveLanguage = (code) => saveJSON(LANGUAGE_STORAGE_KEY, code)

/** A text in a given language, whatever language is shown (page titles of every language, when prerendering). */
export const fixedT = (code, namespace) => i18n.getFixedT(code, namespace)

/** The language in use (its code), kept in sync across components. */
export const useLanguage = () => useTranslation().i18n.resolvedLanguage
