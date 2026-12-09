import { useImperativeHandle, useLayoutEffect, useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import MathFormula from '../../../shared/components/MathFormula.jsx'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import { STEP_RESULT_CLASS } from '../constants/game.js'
import { stepExpressionTex } from '../logic/equality.js'
import { slideOutStep } from '../motion/levelMotion.js'

/** A step as TeX, its result marked so the history can show it bold and colored. */
const stepTex = (step, level) => `${stepExpressionTex(step, level)} = \\htmlClass{${STEP_RESULT_CLASS}}{\\mathbf{${step.result}}}`

/** Two chain links, one of them dashed and moving: "nothing chained yet". */
function EmptyChain() {
  return (
    <svg className="history-empty-art" viewBox="0 0 64 40" aria-hidden="true">
      <path d="M26 8 H16 a12 12 0 0 0 0 24 H26" />
      <path className="is-ghost" d="M38 8 H48 a12 12 0 0 1 0 24 H38" />
    </svg>
  )
}

/**
 * The route's steps, filling the rest of the screen: header (title + step count), the steps (1, 2 or 3 per row
 * by width; the newest one highlighted, gold if it reached the target), and Clear / Undo at the bottom.
 *
 * Through `ref`, the Level screen animates the steps:
 *   lastStep()      the newest step's element (CONFIRM! flies a copy of it in)
 *   slideOutLast()  Undo: slides the newest step out; resolves when done
 */
export default function History({ level, steps, canUndo, canClear, onUndo, onClear, ref }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const listRef = useRef(null)

  useImperativeHandle(ref, () => ({
    lastStep: () => listRef.current?.lastElementChild ?? null,
    slideOutLast: () => slideOutStep(listRef.current?.lastElementChild),
  }))

  // Keep the newest step in view. Right away (not smoothly), so CONFIRM!'s step lands where the step really is.
  useLayoutEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [steps.length])

  const lastIndex = steps.length - 1

  return (
    <section className="history" aria-label={t('history.title')} {...guideTarget(GUIDE_TARGET.HISTORY)}>
      <header className="history-head">
        <h2>
          <FontAwesomeIcon icon={ICONS.HISTORY} /> {t('history.title')}
        </h2>
        <span className="history-count">{t('history.steps', { count: steps.length })}</span>
      </header>

      {steps.length === 0 ? (
        <div className="history-empty">
          <EmptyChain />
          {t('history.empty', { confirm: t('equation.confirm') })}
        </div>
      ) : (
        <ol className="history-list" ref={listRef}>
          {steps.map((step, i) => {
            const state = i === lastIndex ? (step.result === level.goal ? 'is-goal' : 'is-last') : ''
            return (
              <li key={i} className={`step ${state}`}>
                {i > 0 && <FontAwesomeIcon icon={ICONS.STEP_LINK} className="step-link" aria-hidden="true" />}
                <span className="step-no">{i + 1}</span>
                <MathFormula className="step-math" tex={stepTex(step, level)} allowClasses />
              </li>
            )
          })}
        </ol>
      )}

      <footer className="history-foot">
        <button type="button" className="btn btn-sm" onClick={onClear} disabled={!canClear}>
          <FontAwesomeIcon icon={ICONS.CLEAR} /> {t('history.clear')}
        </button>
        <button type="button" className="btn btn-sm" onClick={onUndo} disabled={!canUndo}>
          <FontAwesomeIcon icon={ICONS.UNDO} /> {t('history.undo')}
        </button>
      </footer>
    </section>
  )
}
