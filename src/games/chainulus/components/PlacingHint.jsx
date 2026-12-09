import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'

/** What to tap next while placing a tool (`placing`: its id), with a Cancel button. */
export default function PlacingHint({ placing, onCancel }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  return (
    <div className="placing-hint" role="status">
      <FontAwesomeIcon icon={ICONS.PLACE_HINT} className="placing-hint-hand" />
      <span>{t(`tools.placeHint.${placing}`)}</span>
      <button type="button" className="btn btn-sm" onClick={onCancel}>
        {t('tools.cancel')}
      </button>
    </div>
  )
}
