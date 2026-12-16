import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ICONS } from '../constants/icons.js'
import { THEME_ORDER, setTheme, useTheme } from '../theme.js'
import { LANGUAGES, useLanguage } from '../i18n.js'
import { useSwitchLanguage } from '../router.jsx'
import { useSoundSettings } from '../sound.js'
import ChoiceModal from './ChoiceModal.jsx'
import Menu from './Menu.jsx'
import SoundsModal from './SoundsModal.jsx'

/** The pickers the menu's items open. */
const PICKER = {
  THEME: 'theme',
  LANGUAGE: 'language',
  SOUNDS: 'sounds',
}

/**
 * The settings gear for the top bar: a menu whose items (language, theme, sounds) each open a modal.
 *
 * Props:
 *   items  optional extra items a game adds after them (e.g. "Replay tutorial"), as Menu's items:
 *          [{ id, label, icon?, value?, onSelect }]
 */
export default function SettingsMenu({ items: extraItems = [] }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const language = useLanguage()
  const switchLanguage = useSwitchLanguage()
  const sound = useSoundSettings()
  const [picker, setPicker] = useState(null)
  const closePicker = () => setPicker(null)

  const themeOptions = THEME_ORDER.map((value) => ({
    value,
    label: t(`theme.${value}`),
    hint: t(`theme.hints.${value}`),
    icon: ICONS.THEME[value],
  }))
  // Each language in its own name, so a player can find theirs whatever language is shown now.
  const languageOptions = LANGUAGES.map(({ code, name, flag }) => ({ value: code, label: name, image: flag, lang: code }))
  const current = LANGUAGES.find(({ code }) => code === language)

  const items = [
    {
      id: PICKER.LANGUAGE,
      label: t('settings.language'),
      icon: ICONS.LANGUAGE,
      value: current?.name,
      onSelect: () => setPicker(PICKER.LANGUAGE),
    },
    {
      id: PICKER.THEME,
      label: t('settings.theme'),
      icon: ICONS.THEME[theme],
      value: t(`theme.${theme}`),
      onSelect: () => setPicker(PICKER.THEME),
    },
    {
      id: PICKER.SOUNDS,
      label: t('settings.sounds'),
      icon: sound.on ? ICONS.SOUNDS : ICONS.SOUNDS_OFF,
      value: sound.on ? t('sound.on') : t('sound.off'),
      onSelect: () => setPicker(PICKER.SOUNDS),
    },
    ...extraItems,
  ]

  return (
    <>
      <Menu icon={ICONS.SETTINGS} iconFirst label={t('settings.button')} items={items} />
      <ChoiceModal
        open={picker === PICKER.THEME}
        onClose={closePicker}
        title={t('settings.theme')}
        options={themeOptions}
        value={theme}
        onChange={setTheme}
      />
      <ChoiceModal
        open={picker === PICKER.LANGUAGE}
        onClose={closePicker}
        title={t('settings.language')}
        options={languageOptions}
        value={language}
        onChange={switchLanguage}
      />
      <SoundsModal open={picker === PICKER.SOUNDS} onClose={closePicker} />
    </>
  )
}
