import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import './PriceTag.css'

/** A purchase's price on its button: coin icon and the amount spent ("−30"). Decorative: the button's label says the price. */
export default function PriceTag({ price }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  return (
    <span className="price-tag" aria-hidden="true">
      <FontAwesomeIcon icon={ICONS.COINS} /> {t('coins.spent', { count: price })}
    </span>
  )
}
