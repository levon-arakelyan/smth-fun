import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import ErrorBoundary from './shared/components/ErrorBoundary.jsx'
import { initTheme } from './shared/theme.js'
import { initI18n } from './shared/i18n.js'
import { initSound } from './shared/sound.js'
import { APP_ROOT_ID } from './shared/constants/app.js'
import './styles.css'

// Before the first render, so the page never flashes the wrong theme or language.
initTheme()
initI18n()
// Starts on the player's first interaction (browsers block sound before it)
initSound()

createRoot(document.getElementById(APP_ROOT_ID)).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
