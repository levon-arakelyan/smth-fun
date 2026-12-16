import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import ErrorBoundary from './shared/components/ErrorBoundary.jsx'
import { initTheme } from './shared/theme.js'
import { bindDocumentLanguage, initI18n, preferredLanguage } from './shared/i18n.js'
import { localizePath, splitLanguage } from './shared/languagePath.js'
import { initSound } from './shared/sound.js'
import { APP_ROOT_ID } from './shared/constants/app.js'
import { DEFAULT_LANGUAGE } from './shared/constants/i18n.js'
import './styles.css'

/**
 * The language comes from the address. An address without one (English) takes a player whose pick (or device) is
 * another language to that page in their language, without reloading. Search engines have neither, so they stay.
 */
function startLanguage() {
  const { pathname, search, hash } = window.location
  const { language, path } = splitLanguage(pathname)
  if (language !== DEFAULT_LANGUAGE) return language
  const preferred = preferredLanguage()
  if (preferred !== DEFAULT_LANGUAGE) window.history.replaceState(window.history.state, '', localizePath(path, preferred) + search + hash)
  return preferred
}

// Before the first render, so the page never flashes the wrong theme or language.
initTheme()
initI18n(startLanguage())
bindDocumentLanguage()
// Starts on the player's first interaction (browsers block sound before it)
initSound()

// Not hydrateRoot: the prerendered page (scripts/seo/prerender.mjs) is for search engines and the first paint, and is
// replaced as a whole, since the player's saved progress and settings differ from it.
createRoot(document.getElementById(APP_ROOT_ID)).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
