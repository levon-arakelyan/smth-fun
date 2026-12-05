import Modal from './Modal.jsx'
import { MESSAGES } from '../constants/messages.js'

/**
 * A yes/no question in the shared modal (replaces window.confirm).
 *
 * Props:
 *   open, message
 *   title                       optional heading in the header row (next to ×)
 *   confirmLabel / cancelLabel  optional button texts
 *   onConfirm                   called when the player confirms (the caller closes the modal)
 *   onCancel                    called on Cancel, ×, backdrop click or Escape
 */
export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = MESSAGES.CONFIRM,
  cancelLabel = MESSAGES.CANCEL,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} label={title ?? message}>
      <p className="confirm-message">{message}</p>
      <div className="confirm-actions">
        <button type="button" className="btn" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className="btn btn-filled" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
