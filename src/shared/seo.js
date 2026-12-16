import { DEFAULT_LANGUAGE, NAMESPACES } from './constants/i18n.js'
import { ROUTES } from './constants/routes.js'
import {
  HEAD_TAG_MARK,
  HREFLANG_FALLBACK,
  OPEN_GRAPH_TYPE,
  PREVIEW_IMAGE,
  ROBOTS,
  SITE_NAME,
  SITE_URL,
  STRUCTURED_DATA,
  TWITTER_CARD,
} from './constants/seo.js'
import { LANGUAGES, fixedT } from './i18n.js'
import { localizePath } from './languagePath.js'
import { GAMES } from '../games/index.js'

/*
 * What search engines and link previews read about a page: its title, description, address (canonical), the same page
 * in the other languages (hreflang), whether to list it, and the preview. One description for both places it is used:
 * the prerendered HTML (renderHead, scripts/seo/prerender.mjs) and the running app (applyHead, on every page change).
 */

/** The home page's texts (landing.json "seo"), with structured data about the game. */
function homePage(t) {
  return { title: t('seo.title'), description: t('seo.description'), indexable: true, structuredData: true }
}

/**
 * What a path (without its language) is: { title, description?, indexable, structuredData? }. A game describes its
 * own pages (see games/<game>/index.jsx `seo`); an unknown path gets the home page's texts and is not listed.
 */
function describePage(path, language) {
  const landingT = fixedT(language, NAMESPACES.LANDING)
  if (path === ROUTES.HOME) return homePage(landingT)
  for (const game of GAMES) {
    if (path !== game.basePath && !path.startsWith(`${game.basePath}/`)) continue
    const page = game.seo(path.slice(game.basePath.length), fixedT(language, game.namespace))
    if (page) return { description: landingT('seo.description'), ...page }
  }
  return { ...homePage(landingT), indexable: false, structuredData: false }
}

const absolute = (path) => SITE_URL + path

/** The game as schema.org structured data, in the page's language. */
function structuredData(page, url, language) {
  return {
    '@context': STRUCTURED_DATA.CONTEXT,
    '@graph': [
      { '@type': STRUCTURED_DATA.WEBSITE_TYPE, name: SITE_NAME, url: absolute(ROUTES.HOME), inLanguage: language },
      {
        '@type': STRUCTURED_DATA.GAME_TYPE,
        name: SITE_NAME,
        url,
        description: page.description,
        inLanguage: language,
        image: absolute(PREVIEW_IMAGE.PATH),
        applicationCategory: STRUCTURED_DATA.APPLICATION_CATEGORY,
        gamePlatform: STRUCTURED_DATA.GAME_PLATFORM,
        operatingSystem: STRUCTURED_DATA.OPERATING_SYSTEM,
        offers: {
          '@type': STRUCTURED_DATA.OFFER_TYPE,
          price: STRUCTURED_DATA.PRICE,
          priceCurrency: STRUCTURED_DATA.PRICE_CURRENCY,
        },
      },
    ],
  }
}

/**
 * The head of a page: { language, title, tags }, `tags` as [{ tag, attrs, text? }].
 * `path` is without the language ("/chainulus"), `language` the code shown.
 */
export function pageHead(path, language) {
  const page = describePage(path, language)
  const url = absolute(localizePath(path, language))
  const own = LANGUAGES.find(({ code }) => code === language)
  const meta = (attrs) => ({ tag: 'meta', attrs })
  const link = (attrs) => ({ tag: 'link', attrs })

  const tags = [
    meta({ name: 'description', content: page.description }),
    meta({ name: 'robots', content: page.indexable ? ROBOTS.INDEX : ROBOTS.NOINDEX }),
    meta({ property: 'og:type', content: OPEN_GRAPH_TYPE }),
    meta({ property: 'og:site_name', content: SITE_NAME }),
    meta({ property: 'og:title', content: page.title }),
    meta({ property: 'og:description', content: page.description }),
    meta({ property: 'og:url', content: url }),
    meta({ property: 'og:image', content: absolute(PREVIEW_IMAGE.PATH) }),
    meta({ property: 'og:image:width', content: String(PREVIEW_IMAGE.WIDTH) }),
    meta({ property: 'og:image:height', content: String(PREVIEW_IMAGE.HEIGHT) }),
    meta({ name: 'twitter:card', content: TWITTER_CARD }),
    meta({ name: 'twitter:title', content: page.title }),
    meta({ name: 'twitter:description', content: page.description }),
  ]
  if (own?.locale) tags.push(meta({ property: 'og:locale', content: own.locale }))
  for (const other of LANGUAGES) {
    if (other.code !== language && other.locale) tags.push(meta({ property: 'og:locale:alternate', content: other.locale }))
  }

  // Only listed pages name their address and their versions in the other languages.
  if (page.indexable) {
    tags.push(link({ rel: 'canonical', href: url }))
    for (const { code } of LANGUAGES) {
      tags.push(link({ rel: 'alternate', hreflang: code, href: absolute(localizePath(path, code)) }))
    }
    tags.push(link({ rel: 'alternate', hreflang: HREFLANG_FALLBACK, href: absolute(localizePath(path, DEFAULT_LANGUAGE)) }))
  }
  if (page.structuredData) {
    tags.push({ tag: 'script', attrs: { type: 'application/ld+json' }, text: JSON.stringify(structuredData(page, url, language)) })
  }

  return { language, title: page.title, tags }
}

/** The paths (without language) search engines should list: the home page and each game's own (see sitemap.xml). */
export const indexablePaths = () => [ROUTES.HOME, ...GAMES.flatMap((game) => game.indexedPaths)]

/** Browser: puts a page's head in place of the previous page's (or the prerendered one). */
export function applyHead({ title, tags }) {
  document.title = title
  document.head.querySelectorAll(`[${HEAD_TAG_MARK}]`).forEach((el) => el.remove())
  for (const { tag, attrs, text } of tags) {
    const el = document.createElement(tag)
    Object.entries(attrs).forEach(([name, value]) => el.setAttribute(name, value))
    el.setAttribute(HEAD_TAG_MARK, '')
    if (text) el.textContent = text
    document.head.appendChild(el)
  }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const escapeHtml = (value) => String(value).replace(/[&<>"]/g, (ch) => ESCAPES[ch])
// Inside <script>, only "</script" could end it early.
const escapeScript = (text) => text.replace(/</g, '\\u003c')

/** Prerendering: a page's head as HTML. */
export function renderHead({ title, tags }) {
  const lines = [`<title>${escapeHtml(title)}</title>`]
  for (const { tag, attrs, text } of tags) {
    const attrText = Object.entries(attrs)
      .map(([name, value]) => `${name}="${escapeHtml(value)}"`)
      .join(' ')
    const open = `<${tag} ${attrText} ${HEAD_TAG_MARK}>`
    lines.push(tag === 'script' ? `${open}${escapeScript(text)}</script>` : open)
  }
  return lines.join('\n    ')
}
