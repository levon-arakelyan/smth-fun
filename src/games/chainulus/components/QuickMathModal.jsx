import { useEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import Modal from '../../../shared/components/Modal.jsx'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { PERCENT } from '../constants/game.js'
import { ICONS } from '../constants/icons.js'
import {
  QUICK_MATH_ANSWER_KEYS,
  QUICK_MATH_SECONDS,
  QUICK_MATH_STAKES,
  QUICK_MATH_STATUS,
  QUICK_MATH_UNKNOWN,
  QUICK_MATH_URGENT_SHARE,
} from '../constants/quickMath.js'
import { useQuickMath } from '../logic/useQuickMath.js'
import './QuickMathModal.css'

const { READY, RIGHT } = QUICK_MATH_STATUS

/**
 * Quick math: the rules and a Start button, then a question with its timer and answers (tap one, or press its
 * number), then how it went and the next question. It can't be closed while a question is up.
 *
 * Props: open, onClose
 */
export default function QuickMathModal({ open, onClose }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const { status, question, picked, asking, left, affordable, timeLeft, coins, start, answer, reset } = useQuickMath()
  const questionRef = useRef(null)
  const nextRef = useRef(null)
  // Opens on the rules (the last result stays while it fades out)
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) reset()
  }

  const ready = status === READY
  const ended = !asking && !ready
  const won = status === RIGHT
  const timeShare = timeLeft / QUICK_MATH_SECONDS
  const coinsText = (count) => t('coins.amount', { count })
  // Too few coins: Start stays, turned off; after a question there's only Close
  const canGoOn = left > 0 && (affordable || ready)
  const leftText = () => {
    if (left === 0) return t('quickMath.noneLeft')
    if (!affordable) return t('quickMath.needCoins', { coins: coinsText(QUICK_MATH_STAKES.LOSE) })
    return t('quickMath.left', { count: left })
  }

  useEffect(() => {
    if (!asking) return
    // The button just pressed is off now: keep the focus in the dialog
    questionRef.current.focus()
    const handleKey = (e) => {
      const index = QUICK_MATH_ANSWER_KEYS.indexOf(e.key)
      if (index >= 0 && !e.repeat) answer(index)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [asking, answer])

  useEffect(() => {
    if (ended) nextRef.current.focus()
  }, [ended])

  return (
    <Modal
      open={open}
      onClose={() => !asking && onClose()}
      title={t('quickMath.title')}
      icon={ICONS.QUICK_MATH}
      className={`modal-quick-math ${asking ? 'is-asking' : ''}`}
    >
      {ready ? (
        <>
          <p className="quick-math-rules">{t('quickMath.rules', { count: QUICK_MATH_SECONDS })}</p>
          <div className="quick-math-stakes">
            <span className="quick-math-chip is-won">{t('quickMath.stakeWin', { coins: coinsText(QUICK_MATH_STAKES.WIN) })}</span>
            <span className="quick-math-chip is-lost">{t('quickMath.stakeLose', { coins: coinsText(QUICK_MATH_STAKES.LOSE) })}</span>
          </div>
        </>
      ) : (
        <>
          <p className="quick-math-question" ref={questionRef} tabIndex={-1}>
            {question.text} = {ended ? question.answers[question.rightIndex] : QUICK_MATH_UNKNOWN}
          </p>
          <div className={`quick-math-timer ${timeShare <= QUICK_MATH_URGENT_SHARE ? 'is-urgent' : ''}`} aria-hidden="true">
            <div className="quick-math-timer-bar" style={{ width: `${timeShare * PERCENT}%` }} />
          </div>
          <div className="quick-math-answers">
            {question.answers.map((value, i) => {
              const state = !ended ? '' : i === question.rightIndex ? 'is-right' : i === picked ? 'is-wrong' : 'is-dim'
              return (
                <button key={value} type="button" className={`quick-math-answer ${state}`} disabled={!asking} onClick={() => answer(i)} data-no-click-sound>
                  {value}
                </button>
              )
            })}
          </div>
          {/* Keeps its room while the question is up, so nothing moves when it ends */}
          <p className={`quick-math-outcome ${won ? 'is-won' : 'is-lost'}`} aria-live="polite">
            {ended && t(`quickMath.outcome.${status}`)}
            {ended && coins > 0 && (
              <span className={`quick-math-chip ${won ? 'is-won' : 'is-lost'}`}>
                <FontAwesomeIcon icon={ICONS.COINS} /> {t(won ? 'quickMath.won' : 'quickMath.lost', { coins: coinsText(coins) })}
              </span>
            )}
          </p>
        </>
      )}

      <div className="modal-actions">
        {canGoOn ? (
          <button ref={nextRef} type="button" className="btn btn-primary" onClick={start} disabled={asking || !affordable} data-autofocus={affordable || undefined}>
            {t(ready ? 'quickMath.start' : 'quickMath.next')}
          </button>
        ) : (
          <button ref={nextRef} type="button" className="btn" onClick={onClose} disabled={asking} data-autofocus>
            {t('quickMath.close')}
          </button>
        )}
      </div>
      <p className="quick-math-left">{leftText()}</p>
    </Modal>
  )
}
