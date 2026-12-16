import { DEFAULT_LANGUAGE } from './constants/i18n.js'
import { LANGUAGE_PATH_SEPARATOR } from './constants/seo.js'
import { isAvailable } from './i18n.js'

/*
 * Every language has its own addresses, so search engines can find each one:
 *   English (the default)  /            /chainulus
 *   Armenian               /hy/         /hy/chainulus
 *   Russian                /ru/         /ru/chainulus
 * The app's routes and links are written without the language (/chainulus); these helpers add and strip it.
 * A language's home page ends with a slash (/hy/): static hosts serve it from hy/index.html.
 */

const SEPARATOR = LANGUAGE_PATH_SEPARATOR

/** "/hy/chainulus" -> { language: 'hy', path: '/chainulus' }; "/chainulus" -> { language: 'en', path: '/chainulus' }. */
export function splitLanguage(pathname) {
  const [, first, ...rest] = pathname.split(SEPARATOR)
  if (first === DEFAULT_LANGUAGE || !isAvailable(first)) return { language: DEFAULT_LANGUAGE, path: pathname }
  return { language: first, path: SEPARATOR + rest.join(SEPARATOR) }
}

/** "/chainulus" in Armenian -> "/hy/chainulus"; the home page "/" -> "/hy/". English paths stay as they are. */
export function localizePath(path, language) {
  if (language === DEFAULT_LANGUAGE) return path
  return path === SEPARATOR ? `${SEPARATOR}${language}${SEPARATOR}` : `${SEPARATOR}${language}${path}`
}
