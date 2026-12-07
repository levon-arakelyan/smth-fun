import { THEME } from '../theme.js'

// Texts used by the app shell and shared components.
export const MESSAGES = {
  MODAL_CLOSE: 'Close',
  CONFIRM: 'Confirm',
  CANCEL: 'Cancel',
  THEME_NAMES: {
    [THEME.SYSTEM]: 'System',
    [THEME.LIGHT]: 'Light',
    [THEME.DARK]: 'Dark',
  },
  /** One line under each theme option in the theme picker. */
  THEME_HINTS: {
    [THEME.SYSTEM]: 'Match your device',
    [THEME.LIGHT]: 'Always light',
    [THEME.DARK]: 'Always dark',
  },
  SETTINGS: 'Settings',
  THEME_TITLE: 'Theme',
}
