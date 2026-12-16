import Modal from './Modal.jsx'
import { useTranslation } from 'react-i18next'

/**
 * A yes/no question in the shared modal (replaces window.confirm).
 *
 * Props:
 *   open, title, message
 *   icon                        optional Font Awesome icon before the title
 *   danger                      the confirm action destroys something (red button)
 *   confirmLabel / cancelLabel  optional button texts
 *   onConfirm                   called when the player confirms (the caller closes the modal)
 *   onCancel                    called on Cancel, ×, backdrop click or Escape
 */
export default function ConfirmModal({
  open,
  title,
  message,
  icon,
  danger = false,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation()
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      icon={icon}
      label={message}
      className={`modal-confirm ${danger ? 'is-danger' : ''}`}
    >
      <p className="confirm-message">{message}</p>
      <div className="modal-actions">
        <button type="button" className="btn" onClick={onCancel}>
          {cancelLabel ?? t('modal.cancel')}
        </button>
        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} data-autofocus>
          {confirmLabel ?? t('modal.confirm')}
        </button>
      </div>
    </Modal>
  )
}
