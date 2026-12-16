// Search engines and link previews (see shared/seo.js and scripts/seo/prerender.mjs).

/** The site's address without a slash at the end, from .env (VITE_SITE_URL). */
export const SITE_URL = import.meta.env.VITE_SITE_URL

/** The site's name in link previews (og:site_name) and structured data. */
export const SITE_NAME = 'Chainulus'

/** Separates the parts of a URL path; a language's addresses start with "/<code>/" (see shared/languagePath.js). */
export const LANGUAGE_PATH_SEPARATOR = '/'

/** The picture shown when a link to the site is shared (in public/). */
export const PREVIEW_IMAGE = {
  PATH: '/preview.png',
  WIDTH: 1200,
  HEIGHT: 630,
}

/** What search engines may do with a page: list it, or only follow its links (levels, the boss fight, unknown pages). */
export const ROBOTS = {
  INDEX: 'index, follow',
  NOINDEX: 'noindex, follow',
}

/** The hreflang of the page shown to searchers whose language the site doesn't have. */
export const HREFLANG_FALLBACK = 'x-default'

/** Marks the head tags the app manages, so a page change replaces them (and prerendered ones) instead of adding more. */
export const HEAD_TAG_MARK = 'data-seo'

/** Link previews. */
export const OPEN_GRAPH_TYPE = 'website'
export const TWITTER_CARD = 'summary_large_image'

/** Structured data about the game (https://schema.org), on the home page. */
export const STRUCTURED_DATA = {
  CONTEXT: 'https://schema.org',
  WEBSITE_TYPE: 'WebSite',
  GAME_TYPE: ['VideoGame', 'WebApplication'],
  APPLICATION_CATEGORY: 'GameApplication',
  GAME_PLATFORM: 'Web browser',
  OPERATING_SYSTEM: 'Any',
  OFFER_TYPE: 'Offer',
  /** Free to play. */
  PRICE: '0',
  PRICE_CURRENCY: 'USD',
}
