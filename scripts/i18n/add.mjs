// npm run i18n:add -- <code>   e.g.  npm run i18n:add -- de
// Starts a new language: copies every English file into src/locales/<code>/, with the plural forms that language
// needs (filled with the English text). Then translate the texts, set "language.name", and run npm run i18n:check.
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_LANGUAGE, LOCALES_DIR, PLURAL_OTHER, namespaceFiles, pluralForms, pluralParts, readJSON, writeJSON } from './shared.mjs'

const [code] = process.argv.slice(2)
if (!code) {
  console.error('Give the language code, e.g.: npm run i18n:add -- de')
  process.exit(1)
}
const [language] = Intl.getCanonicalLocales(code)
if (existsSync(join(LOCALES_DIR, language))) {
  console.error(`src/locales/${language} already exists.`)
  process.exit(1)
}

/** A copy of an English file, its plural texts given this language's forms. */
function convert(node) {
  const out = {}
  for (const [key, value] of Object.entries(node)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      out[key] = convert(value)
      continue
    }
    const { base, form } = pluralParts(key)
    if (!form) {
      out[key] = value
    } else if (form === PLURAL_OTHER) {
      for (const needed of pluralForms(language)) out[`${base}_${needed}`] = value
    }
  }
  return out
}

mkdirSync(join(LOCALES_DIR, language))
for (const file of namespaceFiles(DEFAULT_LANGUAGE)) writeJSON(language, file, convert(readJSON(DEFAULT_LANGUAGE, file)))
console.log(`Created src/locales/${language}/ from English. Translate its texts (start with "language.name", and set "language.flag" to its country code and add src/shared/flags/<code>.svg), then run npm run i18n:check.`)
