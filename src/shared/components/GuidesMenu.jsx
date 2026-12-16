import { useTranslation } from 'react-i18next'
import { ICONS } from '../constants/icons.js'
import Menu from './Menu.jsx'

/**
 * The "? Guides" dropdown for the top bar (just "?" on small screens): one item per guide of the screen.
 * Picking an item usually calls startGuide(id) (see shared/guide/guideStore.js).
 *
 * Props:
 *   items  [{ id, label, icon?, disabled?, onSelect }]
 */
export default function GuidesMenu({ items }) {
  const { t } = useTranslation()
  return <Menu icon={ICONS.GUIDES} iconFirst label={t('guide.menu')} items={items} />
}
