import { MESSAGES } from '../constants/messages.js'
import OptionPicker from './OptionPicker.jsx'

/**
 * The main equation: `current  op  number ...  =  preview`, with the reason shown if it can't be calculated.
 * `children` (e.g. the Confirm button) are shown at the bottom of the box.
 */
export default function Equation({ level, currentValue, selection, preview, onSelect, disabled, children }) {
  const hasError = 'error' in preview

  return (
    <div className="equation-box">
      <div className="equation">
        {/* `key` replays the pop animation whenever the value changes */}
        <span key={currentValue} className="eq-current">
          {currentValue}
        </span>
        {level.equality.map((segment, i) => (
          <OptionPicker
            key={i}
            segment={segment}
            selectedIndex={selection[i]}
            onSelect={(optionIndex) => onSelect(i, optionIndex)}
            disabled={disabled}
          />
        ))}
        <span className="eq-equals">=</span>
        <span className={`eq-result ${hasError ? 'is-error' : ''}`}>
          {hasError ? MESSAGES.UNKNOWN_RESULT : preview.value}
        </span>
      </div>
      {hasError && (
        <p className="eq-error" role="alert">
          {MESSAGES.EVAL_ERRORS[preview.error]}
        </p>
      )}
      {children && <div className="equation-actions">{children}</div>}
    </div>
  )
}
