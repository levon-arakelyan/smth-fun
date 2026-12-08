// Helpers for the translation scripts (see src/locales/README.md).
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export { DEFAULT_LANGUAGE } from '../../src/shared/constants/i18n.js'

export const LOCALES_DIR = fileURLToPath(new URL('../../src/locales/', import.meta.url))
const JSON_INDENT = 2

/** Plural endings i18next uses, e.g. "steps_one", "steps_few". */
const PLURAL_SUFFIX = /_(zero|one|two|few|many|other)$/
/** The fallback form every language has. */
export const PLURAL_OTHER = 'other'
/** The number a plural text is chosen by. */
export const COUNT_PLACEHOLDER = 'count'

export const languageDirs = () =>
  readdirSync(LOCALES_DIR).filter((name) => statSync(join(LOCALES_DIR, name)).isDirectory())

export const namespaceFiles = (language) =>
  existsSync(join(LOCALES_DIR, language)) ? readdirSync(join(LOCALES_DIR, language)).filter((file) => file.endsWith('.json')) : []

export const readJSON = (language, file) => JSON.parse(readFileSync(join(LOCALES_DIR, language, file), 'utf8'))

export const writeJSON = (language, file, data) =>
  writeFileSync(join(LOCALES_DIR, language, file), `${JSON.stringify(data, null, JSON_INDENT)}\n`)

/** { "a.b.c": "text" } for every text in a nested JSON object (array items get their index). */
export function flatten(node, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object') flatten(value, path, out)
    else out[path] = value
  }
  return out
}

/** "routes.steps_few" → { base: "routes.steps", form: "few" }; other keys → { base: key, form: null }. */
export function pluralParts(key) {
  const match = key.match(PLURAL_SUFFIX)
  return match ? { base: key.slice(0, -match[0].length), form: match[1] } : { base: key, form: null }
}

/** The plural forms a language needs (from the browser's own rules), e.g. ru → one, few, many, other. */
export const pluralForms = (language) => new Intl.PluralRules(language).resolvedOptions().pluralCategories

/** The {{placeholders}} in a text, sorted. */
export const placeholders = (text) => [...String(text).matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort()
