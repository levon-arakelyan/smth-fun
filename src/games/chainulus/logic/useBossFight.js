import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import {
  ANSWER_OUTCOME,
  BOSS_COUNTDOWN_FROM,
  BOSS_COUNTDOWN_GO_MS,
  BOSS_COUNTDOWN_STEP_MS,
  BOSS_FEEDBACK_MS,
  BOSS_HEARTS,
  BOSS_HP,
  BOSS_TICK_MS,
  FIGHT_STATUS,
} from '../constants/boss.js'
import { MS_PER_SECOND } from '../constants/game.js'
import { generateQuestion, phaseAt } from './boss.js'
import { bossLossCoins, bossStakes } from './progress.js'
import { useProgress } from './ProgressContext.jsx'
import { getWorlds } from './worlds.js'

/*
 * The boss fight's state:
 *   READY      before the fight (and after one, to fight again)
 *   COUNTDOWN  3, 2, 1, "Fight!" (`count` 0): nothing is at stake yet, and a hidden page goes back to READY
 *   ANSWERING  an equation is up and its time runs: answer, or it times out
 *   FEEDBACK   the right answer shows for a moment, then the next equation (or the end)
 *   WON, LOST  the fight is over
 * `deadline` is when the current equation (ANSWERING) or the feedback (FEEDBACK) ends, in performance.now() time.
 * While `paused`, time stands still: `remaining` keeps what was left, and the deadline moves on when it resumes.
 */
const { READY, COUNTDOWN, ANSWERING, FEEDBACK, WON, LOST } = FIGHT_STATUS

const ACTION = {
  COUNT: 'count',
  START: 'start',
  ANSWER: 'answer',
  TIMEOUT: 'timeout',
  ADVANCE: 'advance',
  PAUSE: 'pause',
  RESUME: 'resume',
  RESET: 'reset',
}

const INITIAL = {
  status: READY,
  /** The countdown number showing (COUNTDOWN); 0 is "Fight!". */
  count: 0,
  hp: BOSS_HP,
  hearts: BOSS_HEARTS,
  /** Equations asked so far (the current one included). */
  asked: 0,
  question: null,
  /** The phase of the equation up: it changes with the next equation, not when the hit lands. */
  phase: phaseAt(BOSS_HP),
  seconds: 0,
  deadline: 0,
  remaining: 0,
  /** Time that was left on the equation when it ended (ms): the timer stays there while the feedback shows. */
  answeredLeft: 0,
  paused: false,
  picked: null,
  outcome: null,
  stakes: null,
}

const isRunning = (status) => status === ANSWERING || status === FEEDBACK

/**
 * The next equation, for the boss at `hp`: its phase's, with its phase's time. It starts from the previous equation's
 * result (`previous`), so the equations make a chain; the first one starts from a random number.
 */
const nextEquation = (hp, now, previous = null) => {
  const phase = phaseAt(hp)
  const { seconds } = phase
  const question = generateQuestion(phase, Math.random, previous?.result)
  return { phase, question, seconds, deadline: now + seconds * MS_PER_SECOND }
}

/** The equation ended (`outcome`, the answer `picked`, if any): show the feedback. */
const endEquation = (state, now, outcome, picked) => ({
  ...state,
  status: FEEDBACK,
  outcome,
  picked,
  answeredLeft: Math.max(0, state.deadline - now),
  hp: outcome === ANSWER_OUTCOME.HIT ? state.hp - 1 : state.hp,
  hearts: outcome === ANSWER_OUTCOME.HIT ? state.hearts : state.hearts - 1,
  deadline: now + BOSS_FEEDBACK_MS,
})

function reducer(state, action) {
  const { now } = action
  switch (action.type) {
    case ACTION.COUNT:
      if (state.status === READY) return { ...INITIAL, status: COUNTDOWN, count: BOSS_COUNTDOWN_FROM }
      if (state.status !== COUNTDOWN || state.count === 0) return state
      return { ...state, count: state.count - 1 }
    case ACTION.START:
      return { ...INITIAL, status: ANSWERING, stakes: action.stakes, asked: 1, ...nextEquation(BOSS_HP, now) }
    case ACTION.ANSWER: {
      if (state.status !== ANSWERING || state.paused) return state
      const hit = action.index === state.question.rightIndex
      return endEquation(state, now, hit ? ANSWER_OUTCOME.HIT : ANSWER_OUTCOME.WRONG, action.index)
    }
    case ACTION.TIMEOUT:
      if (state.status !== ANSWERING || state.paused || now < state.deadline) return state
      return endEquation(state, now, ANSWER_OUTCOME.TIMEOUT, null)
    case ACTION.ADVANCE:
      if (state.status !== FEEDBACK || state.paused || now < state.deadline) return state
      if (state.hp === 0) return { ...state, status: WON }
      if (state.hearts === 0) return { ...state, status: LOST }
      return {
        ...state,
        status: ANSWERING,
        picked: null,
        outcome: null,
        asked: state.asked + 1,
        ...nextEquation(state.hp, now, state.question),
      }
    case ACTION.PAUSE:
      // Nothing is at stake during the countdown: leaving the page just calls it off
      if (state.status === COUNTDOWN) return INITIAL
      if (!isRunning(state.status) || state.paused) return state
      return { ...state, paused: true, remaining: Math.max(0, state.deadline - now) }
    case ACTION.RESUME:
      if (!state.paused) return state
      return { ...state, paused: false, deadline: now + state.remaining }
    case ACTION.RESET:
      return INITIAL
    default:
      return state
  }
}

/**
 * The boss fight for the boss screen. Starting runs the countdown; its end marks the fight as in progress (a reload then loses it), and its end
 * is saved with its coins: winning, losing, fleeing or leaving the screen mid-fight (a loss).
 * The fight pauses when the page is hidden (another tab, minimized, the phone's home screen) and goes on only when
 * the player resumes it.
 */
export function useBossFight() {
  const { progress, beginBossFight, endBossFight } = useProgress()
  const [state, dispatch] = useReducer(reducer, INITIAL)
  const [now, setNow] = useState(() => performance.now())
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  })

  // The clock: ends the equation when its time is up, and the feedback when it has shown long enough.
  const ticking = isRunning(state.status) && !state.paused
  useEffect(() => {
    if (!ticking) return
    const timer = setInterval(() => {
      const time = performance.now()
      setNow(time)
      const { status, deadline } = stateRef.current
      if (time < deadline) return
      if (status === ANSWERING) dispatch({ type: ACTION.TIMEOUT, now: time })
      if (status === FEEDBACK) dispatch({ type: ACTION.ADVANCE, now: time })
    }, BOSS_TICK_MS)
    return () => clearInterval(timer)
  }, [ticking])

  // Hidden page: pause.
  useEffect(() => {
    const handleVisibility = () => document.hidden && dispatch({ type: ACTION.PAUSE, now: performance.now() })
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  // The fight is over: save it.
  useEffect(() => {
    if (state.status === WON || state.status === LOST) endBossFight(state.status === WON)
  }, [state.status, endBossFight])

  // Leaving the screen mid-fight loses it.
  useEffect(() => () => isRunning(stateRef.current.status) && endBossFight(false), [endBossFight])

  // The fight itself starts once the countdown is over: only then is it in progress (a reload then loses it).
  const begin = useCallback(() => {
    const stakes = { win: bossStakes(progress).WIN, lose: bossLossCoins(progress, getWorlds()) }
    beginBossFight()
    const time = performance.now()
    setNow(time)
    dispatch({ type: ACTION.START, now: time, stakes })
  }, [progress, beginBossFight])

  // The countdown: each number for a step, then "Fight!" for a moment, then the fight.
  const { status, count } = state
  useEffect(() => {
    if (status !== COUNTDOWN) return
    const timer = setTimeout(
      () => (count > 0 ? dispatch({ type: ACTION.COUNT }) : begin()),
      count > 0 ? BOSS_COUNTDOWN_STEP_MS : BOSS_COUNTDOWN_GO_MS,
    )
    return () => clearTimeout(timer)
  }, [status, count, begin])

  /** Starts the countdown to the fight. */
  const start = useCallback(() => dispatch({ type: ACTION.COUNT }), [])

  const answer = useCallback((index) => dispatch({ type: ACTION.ANSWER, index, now: performance.now() }), [])

  const pause = useCallback(() => dispatch({ type: ACTION.PAUSE, now: performance.now() }), [])

  const resume = useCallback(() => {
    const time = performance.now()
    setNow(time)
    dispatch({ type: ACTION.RESUME, now: time })
  }, [])

  const reset = useCallback(() => dispatch({ type: ACTION.RESET }), [])

  /** Gives up the fight in progress: lost. */
  const flee = useCallback(() => {
    if (isRunning(stateRef.current.status)) endBossFight(false)
    dispatch({ type: ACTION.RESET })
  }, [endBossFight])

  const left = state.paused ? state.remaining : Math.max(0, state.deadline - now)
  return {
    ...state,
    running: isRunning(state.status),
    /** Seconds left on the equation (while answering; during the feedback, what was left when it ended). */
    timeLeft: (state.status === ANSWERING ? left : state.status === FEEDBACK ? state.answeredLeft : 0) / MS_PER_SECOND,
    start,
    answer,
    pause,
    resume,
    reset,
    flee,
  }
}
