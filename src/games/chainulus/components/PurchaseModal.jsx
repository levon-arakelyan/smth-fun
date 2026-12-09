import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import Modal from '../../../shared/components/Modal.jsx'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { PRICE } from '../constants/shop.js'
import './PurchaseModal.css'

/**
 * Asks before spending coins: what the purchase does and its price.
 *
 * Props:
 *   request    { kind: PURCHASE.*, icon, message, affordable } to ask about, or null (closed)
 *   onConfirm  the player buys (the caller closes it)
 *   onCancel   Cancel, ×, backdrop click or Escape
 */
export default function PurchaseModal({ request, onConfirm, onCancel }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const { t: tCommon } = useTranslation()
  // Keeps showing the last request while the modal fades out.
  const [shown, setShown] = useState(request)
  if (request && request !== shown) setShown(request)
  if (!shown) return null
  const price = PRICE[shown.kind]

  return (
    <Modal open={request !== null} onClose={onCancel} title={t(`shop.${shown.kind}.title`)} icon={shown.icon} label={shown.message} className="modal-confirm modal-purchase">
      <p className="confirm-message">{shown.message}</p>
      {!shown.affordable && <p className="purchase-short">{t('shop.notEnough')}</p>}
      <div className="modal-actions">
        <button type="button" className="btn" onClick={onCancel}>
          {tCommon('modal.cancel')}
        </button>
        <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={!shown.affordable} data-autofocus>
          <FontAwesomeIcon icon={ICONS.COINS} /> {t('shop.buy', { price: t('coins.amount', { count: price }) })}
        </button>
      </div>
    </Modal>
  )
}
