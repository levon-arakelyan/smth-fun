import { useCallback, useEffect, useRef, useState } from 'react'
import { SOUND_EFFECTS } from '../../../shared/constants/audio.js'
import { playSound } from '../../../shared/sound.js'
import { MS_PER_SECOND } from '../constants/game.js'
import { QUICK_MATH_SECONDS, QUICK_MATH_STAKES, QUICK_MATH_STATUS } from '../constants/quickMath.js'
import { canAffordQuickMath, coinsBalance, quickMathLeft, quickMathLossCoins } from './progress.js'
import { makeQuickQuestion } from './quickMath.js'
import { useProgress } from './ProgressContext.jsx'
import { getWorlds } from './worlds.js'

const { READY, ASKING, RIGHT, WRONG, TIMEOUT } = QUICK_MATH_STATUS

const INITIAL = { status: READY, question: null, picked: null, deadline: 0, loss: 0 }

/**
 * Quick math questions (see constants/quickMath.js). Starting one uses up one of the day's questions and marks it as
 * in progress: a reload, or leaving the page before it's answered, then counts as a wrong answer. The time keeps
 * running while the page is hidden.
 */
export function useQuickMath() {
  const { progress, beginQuickMath, endQuickMath } = useProgress()
  const [state, setState] = useState(INITIAL)
  const [now, setNow] = useState(() => performance.now())
  const left = quickMathLeft(progress)
  const affordable = canAffordQuickMath(coinsBalance(progress, getWorlds()))
  const { status, deadline, question } = state
  const asking = status === ASKING

  const start = useCallback(() => {
    if (left === 0 || !affordable || asking) return
    beginQuickMath()
    const time = performance.now()
    setNow(time)
    setState({
      ...INITIAL,
      status: ASKING,
      question: makeQuickQuestion(),
      deadline: time + QUICK_MATH_SECONDS * MS_PER_SECOND,
      loss: quickMathLossCoins(progress, getWorlds()),
    })
  }, [left, affordable, asking, progress, beginQuickMath])

  const finish = useCallback(
    (result, picked = null) => {
      endQuickMath(result === RIGHT)
      playSound(result === RIGHT ? SOUND_EFFECTS.CORRECT : SOUND_EFFECTS.WRONG)
      setNow(performance.now())
      setState((s) => ({ ...s, status: result, picked }))
    },
    [endQuickMath],
  )

  const answer = useCallback(
    (index) => {
      if (!asking) return
      // Too late, even if the timer hasn't noticed yet
      if (performance.now() >= deadline) finish(TIMEOUT)
      else finish(index === question.rightIndex ? RIGHT : WRONG, index)
    },
    [asking, deadline, question, finish],
  )

  // The clock, while a question is up: every frame, so the timer bar moves smoothly
  useEffect(() => {
    if (!asking) return
    let frame = 0
    const tick = () => {
      const time = performance.now()
      if (time >= deadline) {
        finish(TIMEOUT)
        return
      }
      setNow(time)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [asking, deadline, finish])

  // Leaving the page mid-question loses it
  const askingRef = useRef(asking)
  useEffect(() => {
    askingRef.current = asking
  }, [asking])
  useEffect(() => () => askingRef.current && endQuickMath(false), [endQuickMath])

  const reset = useCallback(() => setState(INITIAL), [])

  return {
    ...state,
    asking,
    /** Questions left today. */
    left,
    /** Whether the player has enough coins to take a question. */
    affordable,
    /** Seconds left to answer (once it ended, what was left). */
    timeLeft: Math.max(0, deadline - now) / MS_PER_SECOND,
    /** Coins the finished question won or lost. */
    coins: status === RIGHT ? QUICK_MATH_STAKES.WIN : state.loss,
    start,
    answer,
    reset,
  }
}
