import { useEffect, useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import MathFormula from '../../../shared/components/MathFormula.jsx'
import { stepToTex } from '../logic/equality.js'

/**
 * Bordered history panel that fills the rest of the page:
 * header (title + step count), scrollable steps (up to 3 per row), and a fixed footer with Restart / Undo.
 */
export default function History({ steps, canUndo, canRestart, onUndo, onRestart }) {
  const listRef = useRef(null)

  // Keep the newest step in view after each Calculate.
  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
  }, [steps.length])

  return (
    <section className="history">
      <header className="history-header">
        <h2 className="history-title">{MESSAGES.HISTORY_TITLE}</h2>
        <span className="step-counter">{MESSAGES.STEPS(steps.length)}</span>
      </header>

      <div className="history-scroll" ref={listRef}>
        {steps.length === 0 ? (
          <p className="history-empty muted">{MESSAGES.HISTORY_EMPTY}</p>
        ) : (
          <ol className="history-list">
            {steps.map((step, i) => (
              <li key={i} className="history-step">
                <span className="history-no">{i + 1}</span> <MathFormula tex={stepToTex(step)} />
              </li>
            ))}
          </ol>
        )}
      </div>

      <footer className="history-footer">
        <button type="button" className="btn btn-small" onClick={onRestart} disabled={!canRestart}>
          <FontAwesomeIcon icon={ICONS.RESTART} /> {MESSAGES.RESTART}
        </button>
        <button type="button" className="btn btn-small" onClick={onUndo} disabled={!canUndo}>
          <FontAwesomeIcon icon={ICONS.UNDO} /> {MESSAGES.UNDO}
        </button>
      </footer>
    </section>
  )
}
