import { useState } from 'react'
import { ICONS } from '../constants/icons.js'
import { MESSAGES } from '../constants/messages.js'
import { THEME_ORDER, setTheme, useThemeChoice } from '../theme.js'
import ChoiceModal from './ChoiceModal.jsx'
import Menu from './Menu.jsx'

const THEME_OPTIONS = THEME_ORDER.map((theme) => ({
  value: theme,
  label: MESSAGES.THEME_NAMES[theme],
  hint: MESSAGES.THEME_HINTS[theme],
  icon: ICONS.THEME[theme],
}))

/** The settings gear for the top bar: a menu whose items open a picker modal (just the theme, for now). */
export default function SettingsMenu() {
  const theme = useThemeChoice()
  const [themeOpen, setThemeOpen] = useState(false)

  const items = [
    {
      id: 'theme',
      label: MESSAGES.THEME_TITLE,
      icon: ICONS.THEME[theme],
      value: MESSAGES.THEME_NAMES[theme],
      onSelect: () => setThemeOpen(true),
    },
  ]

  return (
    <>
      <Menu icon={ICONS.SETTINGS} label={MESSAGES.SETTINGS} items={items} />
      <ChoiceModal
        open={themeOpen}
        onClose={() => setThemeOpen(false)}
        title={MESSAGES.THEME_TITLE}
        options={THEME_OPTIONS}
        value={theme}
        onChange={setTheme}
      />
    </>
  )
}
