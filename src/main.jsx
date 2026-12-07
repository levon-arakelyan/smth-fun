import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import { initTheme } from './shared/theme.js'
import { APP_ROOT_ID } from './shared/constants/app.js'
import './styles.css'

// Before the first render, so the page never flashes the wrong theme.
initTheme()

createRoot(document.getElementById(APP_ROOT_ID)).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
