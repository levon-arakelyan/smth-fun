// Runs after `vite build` (see "build" in package.json): makes the built site readable by search engines.
//   node scripts/seo/prerender.mjs <folder of the `vite build --ssr` output>
//
// Writes into dist/:
//   - every listed page in every language as ready HTML (index.html, chainulus.html, hy/index.html, hy/chainulus.html…)
//   - 404.html: the app with no page in it, for every other address. Static hosts send it with a 404 status, and the
//     app then shows the page anyway (a level, the boss fight) or goes to the home page.
//   - sitemap.xml and robots.txt
// Then deletes the --ssr output.
//
// Hosts must serve /chainulus from chainulus.html (Netlify, Cloudflare Pages and GitHub Pages do by themselves;
// Vercel and Firebase need "cleanUrls": true) and send 404.html for unknown addresses.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const DIST_DIR = resolve('dist')
const TEMPLATE_FILE = 'index.html'
const NOT_FOUND_FILE = '404.html'
const SITEMAP_FILE = 'sitemap.xml'
const ROBOTS_FILE = 'robots.txt'
const SSR_ENTRY_FILE = 'entry-server.js'

/** Where index.html takes the head tags and the page (see index.html). */
const HEAD_PLACEHOLDER = '<!--app-head-->'
const BODY_PLACEHOLDER = '<!--app-html-->'
const HTML_TAG = /<html[^>]*>/

/** Any path for the 404 page's texts: one no page has (it gets the home page's texts, and isn't listed). */
const NOT_FOUND_PATH = '/404'

const INDEX_FILE = 'index.html'
const HTML_EXTENSION = '.html'
const PATH_SEPARATOR = '/'

const SITEMAP_NAMESPACE = 'http://www.sitemaps.org/schemas/sitemap/0.9'
const XHTML_NAMESPACE = 'http://www.w3.org/1999/xhtml'
const HREFLANG_FALLBACK = 'x-default'

const ssrDir = process.argv[2]
if (!ssrDir) {
  console.error('Give the folder of the `vite build --ssr` output, e.g.: node scripts/seo/prerender.mjs node_modules/.prerender')
  process.exit(1)
}

const ssr = await import(pathToFileURL(resolve(ssrDir, SSR_ENTRY_FILE)).href)
const { DEFAULT_LANGUAGE, DEFAULT_THEME, LANGUAGES, SITE_URL, indexablePaths, localizePath, pageHead, renderHead, renderPage } = ssr

if (!SITE_URL) {
  console.error('VITE_SITE_URL is empty in .env: canonical links, the sitemap and link previews need the site address.')
  process.exit(1)
}

const template = readFileSync(join(DIST_DIR, TEMPLATE_FILE), 'utf8')

/** The page's file: "/" -> index.html, "/hy/" -> hy/index.html, "/hy/chainulus" -> hy/chainulus.html. */
const fileOf = (url) => (url.endsWith(PATH_SEPARATOR) ? url + INDEX_FILE : url + HTML_EXTENSION).slice(PATH_SEPARATOR.length)

function fillTemplate({ language, head, body }) {
  return template
    .replace(HTML_TAG, `<html lang="${language}" data-theme="${DEFAULT_THEME}">`)
    .replace(HEAD_PLACEHOLDER, head)
    .replace(BODY_PLACEHOLDER, body)
}

function write(file, content) {
  const target = join(DIST_DIR, file)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, content)
  console.log(`  ${file}`)
}

console.log('Prerendering:')
for (const path of indexablePaths()) {
  for (const { code } of LANGUAGES) {
    const { body, head, url } = renderPage(path, code)
    write(fileOf(url), fillTemplate({ language: code, head, body }))
  }
}

write(
  NOT_FOUND_FILE,
  fillTemplate({ language: DEFAULT_LANGUAGE, head: renderHead(pageHead(NOT_FOUND_PATH, DEFAULT_LANGUAGE)), body: '' }),
)

// Every listed page in every language, each naming its versions in the other languages.
const absolute = (path, code) => SITE_URL + localizePath(path, code)
const alternate = (hreflang, href) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`
const entries = indexablePaths().flatMap((path) => {
  const alternates = [
    ...LANGUAGES.map(({ code }) => alternate(code, absolute(path, code))),
    alternate(HREFLANG_FALLBACK, absolute(path, DEFAULT_LANGUAGE)),
  ].join('\n')
  return LANGUAGES.map(({ code }) => `  <url>\n    <loc>${absolute(path, code)}</loc>\n${alternates}\n  </url>`)
})
write(
  SITEMAP_FILE,
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="${SITEMAP_NAMESPACE}" xmlns:xhtml="${XHTML_NAMESPACE}">\n${entries.join('\n')}\n</urlset>\n`,
)

write(ROBOTS_FILE, `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/${SITEMAP_FILE}\n`)

rmSync(resolve(ssrDir), { recursive: true, force: true })
