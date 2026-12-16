import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import App from './App.jsx'
import { DEFAULT_LANGUAGE } from './shared/constants/i18n.js'
import { SITE_URL } from './shared/constants/seo.js'
import { LANGUAGES, initI18n, showLanguage } from './shared/i18n.js'
import { localizePath } from './shared/languagePath.js'
import { indexablePaths, pageHead, renderHead } from './shared/seo.js'
import { DEFAULT_THEME } from './shared/theme.js'

/*
 * Used at build time only, by scripts/seo/prerender.mjs: renders pages to HTML for search engines (which then don't
 * have to run the app to read them) and for a faster first paint. Built with `vite build --ssr`, so it resolves the
 * same texts, routes and assets as the app.
 */

initI18n(DEFAULT_LANGUAGE)

/** A page as HTML: { body, head, language }. `path` is without the language ("/chainulus"). */
export function renderPage(path, language) {
  showLanguage(language)
  const url = localizePath(path, language)
  const body = renderToString(
    <StaticRouter location={url}>
      <App />
    </StaticRouter>,
  )
  return { body, head: renderHead(pageHead(path, language)), url }
}

export { DEFAULT_LANGUAGE, DEFAULT_THEME, LANGUAGES, SITE_URL, indexablePaths, localizePath, pageHead, renderHead }
