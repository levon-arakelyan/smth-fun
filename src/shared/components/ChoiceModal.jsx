import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ICONS } from '../constants/icons.js'
import Modal from './Modal.jsx'

/**
 * A modal that lists options as large buttons; picking one applies it at once and leaves the modal open (so the
 * player sees the result and can change their mind); × or Esc closes it.
 * The current option is marked with a check and gets the focus when the modal opens.
 *
 * Props:
 *   open, onClose, title  as in Modal
 *   options               [{ value, label, hint?, icon?, image?, lang? }]
 *                           (`image`: a picture URL, e.g. a flag, shown in place of an icon; `lang`: the label's
 *                           language, if not the page's)
 *   value                 the current option's value
 *   onChange              called with the picked value
 */
export default function ChoiceModal({ open, onClose, title, options, value, onChange }) {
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
              onClick={() => onChange(option.value)}
            >
              {option.image && <img src={option.image} alt="" className="flag choice-flag" />}
              {option.icon && (
                <span className="choice-icon" aria-hidden="true">
                  <FontAwesomeIcon icon={option.icon} />
                </span>
              )}
              <span className="choice-text" lang={option.lang}>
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
