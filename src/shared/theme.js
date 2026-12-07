import { useSyncExternalStore } from 'react'
import { loadJSON, saveJSON } from './storage.js'
import { THEME_STORAGE_KEY } from './constants/storage.js'

/*
 * The player's theme choice: follow the system, or force light / dark.
 * The resolved theme is set on <html data-theme="light|dark">, which the tokens in styles/tokens.css read.
 */

export const THEME = {
  SYSTEM: 'system',
  LIGHT: 'light',
  DARK: 'dark',
}

/** Order the theme options are listed in. */
export const THEME_ORDER = [THEME.SYSTEM, THEME.LIGHT, THEME.DARK]

const DARK_QUERY = '(prefers-color-scheme: dark)'

const listeners = new Set()
const saved = loadJSON(THEME_STORAGE_KEY, THEME.SYSTEM)
let choice = THEME_ORDER.includes(saved) ? saved : THEME.SYSTEM

function applyTheme() {
  const systemDark = window.matchMedia(DARK_QUERY).matches
  const resolved = choice === THEME.SYSTEM ? (systemDark ? THEME.DARK : THEME.LIGHT) : choice
  document.documentElement.dataset.theme = resolved
}

/** Call once before the first render, so the page never flashes the wrong theme. */
export function initTheme() {
  applyTheme()
  window.matchMedia(DARK_QUERY).addEventListener('change', applyTheme)
}

export function setTheme(next) {
  choice = next
  saveJSON(THEME_STORAGE_KEY, next)
  applyTheme()
  listeners.forEach((listener) => listener())
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The player's theme choice (THEME.*), kept in sync across components. */
export const useThemeChoice = () => useSyncExternalStore(subscribe, () => choice)
