import { useSyncExternalStore } from 'react'
import { loadJSON, saveJSON } from './storage.js'
import { THEME_STORAGE_KEY } from './constants/storage.js'

/*
 * The theme: light or dark. Until the player picks one, it's DEFAULT_THEME.
 * It's set on <html data-theme="light|dark">, which the tokens in styles/tokens.css read.
 */

export const THEME = {
  LIGHT: 'light',
  DARK: 'dark',
}

/** Order the theme options are listed in. */
export const THEME_ORDER = [THEME.LIGHT, THEME.DARK]

/** The theme used until the player picks one. */
export const DEFAULT_THEME = THEME.DARK

const listeners = new Set()
const saved = loadJSON(THEME_STORAGE_KEY, null)
// The player's pick, or null for the default (older saves may hold a value that no longer exists).
let picked = THEME_ORDER.includes(saved) ? saved : null

const currentTheme = () => picked ?? DEFAULT_THEME

/** The browser bar's color (<meta name="theme-color"> in index.html) follows this token of the theme in use. */
const THEME_COLOR_TOKEN = '--bg'
const THEME_COLOR_META_SELECTOR = 'meta[name="theme-color"]'

// Read from the CSS rather than copied here, so the colors live only in styles/tokens.css.
function applyThemeColor() {
  const meta = document.querySelector(THEME_COLOR_META_SELECTOR)
  const color = getComputedStyle(document.documentElement).getPropertyValue(THEME_COLOR_TOKEN).trim()
  if (meta && color) meta.content = color
}

function applyTheme() {
  document.documentElement.dataset.theme = currentTheme()
  applyThemeColor()
  listeners.forEach((listener) => listener())
}

/** Call once before the first render, so the page never flashes the wrong theme. */
export function initTheme() {
  applyTheme()
}

export function setTheme(next) {
  picked = next
  saveJSON(THEME_STORAGE_KEY, next)
  applyTheme()
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The theme in use (THEME.*), kept in sync across components. */
export const useTheme = () => useSyncExternalStore(subscribe, currentTheme, currentTheme)
