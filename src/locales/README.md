# Translations

Every text the player sees lives here, one folder per language:

```
src/locales/
  en/            English: the reference every other language is checked against, and the fallback
    common.json      settings menu, theme, modal buttons (shared by every page)
    landing.json     the hub / landing page
    chainulus.json   the Chainulus game
  ru/            Russian (same files, same keys)
  hy/            Armenian
```

The app finds the folders by itself: no code change is needed to add or remove a language.
After any change, run:

```
npm run i18n:check
```

It compares every language with English and lists what's missing, extra, empty or mistyped.

## Change a text

Open the file and edit the value. Keep the key (left side) as it is.

## Add a text

1. Add the key to `en/<file>.json`.
2. Add the same key to every other language.
3. Use it in code: `t('the.key')` (the component gets `t` from `useTranslation(NAMESPACES.…)`).

## Delete a text

Delete the key from every language (`npm run i18n:check` lists any you missed as "extra").

## Add a language

```
npm run i18n:add -- de
```

This creates `de/` as a copy of English, with the plural forms German needs.
Translate the texts, starting with `common.json`:

- `"language.name"`: the language's name in itself ("Deutsch"), as shown in the Language picker.
- `"language.flag"`: the country whose flag is shown next to it, as a lowercase two-letter code ("de").
  Put its picture in `src/shared/flags/<code>.svg` (without one, no flag is shown).
- `"language.locale"`: its locale for link previews, language and country joined by `_` ("de_DE").

Translate the `seo` texts with care: they are what search engines show for the page (title up to ~60 characters,
description up to ~155).

Then run `npm run i18n:check`.

The new language appears in Settings → Language, and is picked automatically for players whose device uses it.
It also gets its own addresses (`/de/`, `/de/chainulus`), listed in the sitemap at the next `npm run build`.

## Delete a language

Delete its folder. (English can't be deleted: it's the reference and the fallback.)

## Placeholders

`{{name}}` is replaced by a value from the code, e.g. `"Best {{best}} · min {{min}}"`.
Keep the same names in every language; you can move them anywhere in the sentence.

## Plurals

Texts that depend on a number have one key per form, chosen by `{{count}}`:

```json
"steps_one": "{{count}} step",
"steps_other": "{{count}} steps"
```

Each language has its own forms:

| Language | Forms                          | Example                                  |
| -------- | ------------------------------ | ---------------------------------------- |
| English  | `one`, `other`                 | 1 step, 5 steps                          |
| Armenian | `one`, `other`                 | 1 քայլ, 5 քայլ                           |
| Russian  | `one`, `few`, `many`, `other`  | 1 шаг, 3 шага, 5 шагов, 1.5 шага         |

`npm run i18n:check` tells you which forms a language is missing.
