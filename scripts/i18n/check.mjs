// npm run i18n:check — compares every language with English (see src/locales/README.md).
// Reports missing or extra files and texts, empty texts, missing plural forms, and {{placeholders}} that differ.
// Exits with an error if anything is wrong, so it can run before a release.
import {
  COUNT_PLACEHOLDER,
  DEFAULT_LANGUAGE,
  PLURAL_OTHER,
  flatten,
  languageDirs,
  namespaceFiles,
  placeholders,
  pluralForms,
  pluralParts,
  readJSON,
} from './shared.mjs'

/** { base: { forms: Set, texts: { form|null: text } } } for a file's texts. */
function group(texts) {
  const groups = {}
  for (const [key, text] of Object.entries(texts)) {
    const { base, form } = pluralParts(key)
    groups[base] ??= { forms: new Set(), texts: {} }
    if (form) groups[base].forms.add(form)
    groups[base].texts[form] = text
  }
  return groups
}

const problems = []
const report = (language, file, message) => problems.push(`${language}/${file}: ${message}`)

function checkFile(language, file, reference) {
  const own = group(flatten(readJSON(language, file)))
  const needed = pluralForms(language)

  for (const [base, ref] of Object.entries(reference)) {
    const entry = own[base]
    if (!entry) {
      report(language, file, `missing "${base}"`)
      continue
    }
    const plural = ref.forms.size > 0
    if (plural) {
      const missing = needed.filter((form) => !entry.forms.has(form))
      if (missing.length) report(language, file, `"${base}" needs plural forms: ${missing.map((f) => `${base}_${f}`).join(', ')}`)
      const unused = [...entry.forms].filter((form) => !needed.includes(form))
      if (unused.length) report(language, file, `"${base}" has forms this language doesn't use: ${unused.join(', ')}`)
    } else if (entry.forms.size > 0) {
      report(language, file, `"${base}" has plural forms, English doesn't`)
    }
    // A plural form may leave out its number ("a coin"), so {{count}} isn't compared there.
    const compared = (text) => placeholders(text).filter((name) => !plural || name !== COUNT_PLACEHOLDER)
    const expected = compared(plural ? ref.texts[PLURAL_OTHER] : ref.texts[null]).join(', ')
    for (const [form, text] of Object.entries(entry.texts)) {
      const key = plural ? `${base}_${form}` : base
      if (String(text).trim() === '') report(language, file, `"${key}" is empty`)
      const found = compared(text).join(', ')
      if (found !== expected) report(language, file, `"${key}" has placeholders {${found}}, English has {${expected}}`)
    }
  }
  for (const base of Object.keys(own)) {
    if (!reference[base]) report(language, file, `extra "${base}" (not in English: remove it, or add it to English)`)
  }
}

const referenceFiles = namespaceFiles(DEFAULT_LANGUAGE)
for (const language of languageDirs()) {
  for (const file of referenceFiles) {
    if (!namespaceFiles(language).includes(file)) {
      report(language, file, 'file missing')
      continue
    }
    checkFile(language, file, group(flatten(readJSON(DEFAULT_LANGUAGE, file))))
  }
  for (const file of namespaceFiles(language)) {
    if (!referenceFiles.includes(file)) report(language, file, 'extra file (English has none)')
  }
}

if (problems.length) {
  console.error(`Translations: ${problems.length} problem(s)\n- ${problems.join('\n- ')}`)
  process.exit(1)
}
console.log(`Translations OK: ${languageDirs().join(', ')}`)
