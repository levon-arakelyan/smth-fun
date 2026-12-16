import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import ToolInfoModal from './ToolInfoModal.jsx'

/**
 * What to tap next while placing a tool (`placing`: its id), with an info button (the tool's math, in a modal) and a
 * cancel (×) button. Closing the explanation keeps the tool being placed.
 */
export default function PlacingHint({ placing, onCancel }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const [infoOpen, setInfoOpen] = useState(false)
  return (
    <div className="placing-hint" role="status">
      <FontAwesomeIcon icon={ICONS.PLACE_HINT} className="placing-hint-hand" />
      <span>{t(`tools.placeHint.${placing}`)}</span>
      <button
        type="button"
        className="btn btn-sm icon-btn placing-hint-btn"
        onClick={() => setInfoOpen(true)}
        aria-label={t('tools.info.button', { name: t(`tools.names.${placing}`) })}
        aria-haspopup="dialog"
      >
        <FontAwesomeIcon icon={ICONS.TOOL_INFO} />
      </button>
      <button type="button" className="btn btn-sm icon-btn placing-hint-btn" onClick={onCancel} aria-label={t('tools.cancel')}>
        <FontAwesomeIcon icon={ICONS.CANCEL} />
      </button>
      <ToolInfoModal tool={placing} open={infoOpen} onClose={() => setInfoOpen(false)} />
    </div>
  )
}
