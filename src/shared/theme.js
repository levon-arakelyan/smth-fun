import { useSyncExternalStore } from 'react'
import { loadJSON, saveJSON } from './storage.js'
import { THEME_STORAGE_KEY } from './constants/storage.js'

/*
 * The theme: light or dark. Until the player picks one, it follows the device's setting (and its changes).
 * It's set on <html data-theme="light|dark">, which the tokens in styles/tokens.css read.
 */

export const THEME = {
  LIGHT: 'light',
  DARK: 'dark',
}

/** Order the theme options are listed in. */
export const THEME_ORDER = [THEME.LIGHT, THEME.DARK]

const DARK_QUERY = '(prefers-color-scheme: dark)'

const listeners = new Set()
const saved = loadJSON(THEME_STORAGE_KEY, null)
// The player's pick, or null to follow the device (older saves may hold a value that no longer exists).
let picked = THEME_ORDER.includes(saved) ? saved : null

const deviceTheme = () => (window.matchMedia(DARK_QUERY).matches ? THEME.DARK : THEME.LIGHT)
const currentTheme = () => picked ?? deviceTheme()

function applyTheme() {
  document.documentElement.dataset.theme = currentTheme()
  listeners.forEach((listener) => listener())
}

/** Call once before the first render, so the page never flashes the wrong theme. */
export function initTheme() {
  applyTheme()
  window.matchMedia(DARK_QUERY).addEventListener('change', applyTheme)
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
export const useTheme = () => useSyncExternalStore(subscribe, currentTheme)
