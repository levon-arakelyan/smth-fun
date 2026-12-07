import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ICONS } from '../constants/icons.js'
import Modal from './Modal.jsx'

/**
 * A modal that lists options as large buttons; picking one applies it and closes the modal.
 * The current option is marked with a check and gets the focus when the modal opens.
 *
 * Props:
 *   open, onClose, title  as in Modal
 *   options               [{ value, label, hint?, icon? }]
 *   value                 the current option's value
 *   onChange              called with the picked value
 */
export default function ChoiceModal({ open, onClose, title, options, value, onChange }) {
  function pick(next) {
    onChange(next)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={title} className="modal-choice">
      <div className="choice-list">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              className="choice"
              aria-pressed={selected}
              data-autofocus={selected || undefined}
              onClick={() => pick(option.value)}
            >
              {option.icon && (
                <span className="choice-icon" aria-hidden="true">
                  <FontAwesomeIcon icon={option.icon} />
                </span>
              )}
              <span className="choice-text">
                {option.label}
                {option.hint && <small>{option.hint}</small>}
              </span>
              {selected && <FontAwesomeIcon icon={ICONS.CHECK} className="choice-check" />}
            </button>
          )
        })}
      </div>
    </Modal>
  )
}
