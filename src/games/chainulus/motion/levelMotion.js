// Level screen animations that work on the DOM directly (see Equation, History and Level).
// They all go through animate(), so reduced motion turns them into short fades or nothing.
import { animate, prefersReducedMotion } from '../../../shared/animate.js'
import { EASING } from '../../../shared/constants/motion.js'
import { COMPLETED_POP, CONFIRM_MOTION as M, ERROR_MESSAGE, GOAL_EXPAND, RESULT_FLIP, STEP_UNDO, VALUE_ROLL } from '../constants/motion.js'

const centerOf = (rect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })

/** A copy that floats above the page at `rect` (viewport coordinates) while it travels. */
function placeGhost(ghost, rect) {
  Object.assign(ghost.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` })
  document.body.appendChild(ghost)
  return ghost
}

/**
 * CONFIRM, part 1: `parts` (the operators, numbers, "=" and roofs) slide toward `result` while they shrink and
 * fade, and the result pulses. The parts stay hidden: the caller re-renders the row afterwards.
 */
export function collapseInto(parts, result) {
  const target = centerOf(result.getBoundingClientRect())
  const folds = parts.map((part) => {
    const pull = (target.x - centerOf(part.getBoundingClientRect()).x) * M.COLLAPSE_PULL
    return animate(part, [{ transform: 'none', opacity: 1 }, { transform: `translateX(${pull}px) scale(${M.COLLAPSE_SCALE})`, opacity: 0 }], {
      duration: M.COLLAPSE_DURATION,
      easing: EASING.IN_OUT,
      fill: 'forwards',
    })
  })
  const pulse = animate(result, [{ transform: 'scale(1)' }, { transform: `scale(${M.RESULT_PULSE_SCALE})` }, { transform: 'scale(1)' }], {
    duration: M.RESULT_PULSE_DURATION,
    easing: EASING.SPRING,
  })
  return Promise.all([...folds, pulse])
}

/**
 * CONFIRM, part 2 (after the step was added): the value travels on an arc from where the result was (`from`,
 * a rect, in the row's `fontSize`) into `currentBox`, while a copy of `stepEl` flies from the equation
 * (`rowRect`) to its place in History. Then the value snaps in and the step settles.
 */
export async function travelToChain({ value, from, fontSize, rowRect, currentBox, stepEl }) {
  if (prefersReducedMotion()) {
    if (stepEl) await animate(stepEl, [{ opacity: 0 }, { opacity: 1 }], { duration: M.STEP_FADE_DURATION })
    return
  }
  const currentValue = currentBox?.firstElementChild
  const flights = []
  const ghosts = []

  if (currentBox) {
    const to = currentBox.getBoundingClientRect()
    const ghost = document.createElement('div')
    ghost.className = 'travel-ghost is-value'
    ghost.textContent = value
    ghost.style.fontSize = fontSize
    ghosts.push(placeGhost(ghost, from))
    currentValue.style.opacity = '0'
    const start = centerOf(from)
    const end = centerOf(to)
    const dx = end.x - start.x
    const dy = end.y - start.y
    flights.push(
      animate(
        ghost,
        [
          { transform: 'none' },
          { transform: `translate(${dx / 2}px, ${dy / 2 - M.TRAVEL_ARC}px) scale(${M.TRAVEL_PEAK_SCALE})`, offset: 0.5 },
          { transform: `translate(${dx}px, ${dy}px) scale(${to.width / from.width})` },
        ],
        { duration: M.TRAVEL_DURATION, easing: EASING.OUT, fill: 'forwards' },
      ),
    )
  }

  if (stepEl) {
    const rect = stepEl.getBoundingClientRect()
    const ghost = placeGhost(stepEl.cloneNode(true), rect)
    ghost.classList.add('travel-ghost', 'is-step')
    ghosts.push(ghost)
    stepEl.style.opacity = '0'
    const start = centerOf(rowRect)
    const end = centerOf(rect)
    const sx = start.x - end.x
    const sy = start.y - end.y
    flights.push(
      animate(
        ghost,
        [
          { transform: `translate(${sx}px, ${sy}px) scale(${M.STEP_START_SCALE})`, opacity: 0 },
          {
            transform: `translate(${sx / 2}px, ${sy / 2 - M.STEP_MID_RISE}px) scale(${M.STEP_MID_SCALE})`,
            opacity: 1,
            offset: M.STEP_MID_AT,
          },
          { transform: 'none', opacity: 1 },
        ],
        { duration: M.STEP_DURATION, easing: EASING.OUT, fill: 'forwards' },
      ),
    )
  }

  await Promise.all(flights)
  ghosts.forEach((ghost) => ghost.remove())

  if (currentValue) {
    currentValue.style.opacity = ''
    animate(currentValue, [{ transform: `scale(${M.SNAP_SCALE})` }, { transform: 'none' }], { duration: M.SNAP_DURATION, easing: EASING.SPRING })
    animate(
      currentBox,
      [
        { boxShadow: '0 0 0 0 color-mix(in oklab, var(--accent) 60%, transparent)' },
        { boxShadow: `0 0 0 ${M.RING_SIZE}px transparent` },
      ],
      { duration: M.RING_DURATION, easing: EASING.OUT },
    )
  }
  if (stepEl) {
    stepEl.style.opacity = ''
    animate(stepEl, [{ transform: `scale(${M.STEP_POP_FROM})` }, { transform: `scale(${M.STEP_POP_PEAK})` }, { transform: 'none' }], {
      duration: M.STEP_POP_DURATION,
      easing: EASING.SPRING,
    })
  }
}

/**
 * The value in `box` rolls from `from` to the one it shows now: the old number slides out, the new one in.
 * `direction` is VALUE_ROLL.FORWARD (numbers move up) or VALUE_ROLL.BACK (down).
 */
export function rollValue(box, from, direction) {
  const current = box?.firstElementChild
  if (!current) return
  const old = document.createElement('span')
  old.className = 'eq-cur-old'
  old.setAttribute('aria-hidden', 'true')
  old.textContent = from
  box.appendChild(old)
  const shift = VALUE_ROLL.DISTANCE * direction
  const options = { duration: VALUE_ROLL.DURATION, easing: EASING.OUT }
  animate(old, [{ transform: 'none', opacity: 1 }, { transform: `translateY(${-shift}%)`, opacity: 0 }], { ...options, fill: 'forwards' }).then(() =>
    old.remove(),
  )
  animate(current, [{ transform: `translateY(${shift}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], options)
}

/** The result flips in (it changed). */
export function flipIn(el) {
  return animate(
    el,
    [{ opacity: 0, transform: `translateY(${RESULT_FLIP.OFFSET}%) rotateX(${RESULT_FLIP.ANGLE}deg)` }, { opacity: 1, transform: 'none' }],
    { duration: RESULT_FLIP.DURATION, easing: EASING.OUT },
  )
}

/** The result became "?": the reason (`message`) fades in. */
export function showError(message) {
  animate(message, [{ opacity: 0, transform: `translateY(${ERROR_MESSAGE.OFFSET}px)` }, { opacity: 1, transform: 'none' }], {
    duration: ERROR_MESSAGE.DURATION,
  })
}

/** Undo: the step slides out. It stays hidden: the caller removes it right after. */
export const slideOutStep = (stepEl) =>
  animate(stepEl, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${STEP_UNDO.OFFSET}px) scale(${STEP_UNDO.END_SCALE})` }], {
    duration: STEP_UNDO.DURATION,
    easing: EASING.IN_OUT,
    fill: 'forwards',
  })

/** The "Completed" badge pops in (`scale` and `rotate`, so the `transform` that centers it is kept). */
export const popBadge = (el) =>
  animate(
    el,
    [
      { scale: 0, rotate: `${COMPLETED_POP.START_ROTATE}deg`, opacity: 0 },
      { scale: COMPLETED_POP.PEAK_SCALE, rotate: '0deg', opacity: 1 },
      { scale: 1, rotate: '0deg', opacity: 1 },
    ],
    { duration: COMPLETED_POP.DURATION, easing: EASING.SPRING },
  )

/**
 * The solving CONFIRM: the "Goal achieved" `pill` (already rendered in place) starts as the result box it
 * replaces (`from`, its viewport rect, with `radius` and showing `value`), glides to its own spot while it widens,
 * the number fading out and `label` fading in, then pops.
 */
export async function expandToGoal({ pill, label, from, radius, value }) {
  if (!pill) return
  if (prefersReducedMotion()) return
  const to = pill.getBoundingClientRect()
  const start = centerOf(from)
  const end = centerOf(to)
  const shift = `translate(${start.x - end.x}px, ${start.y - end.y}px)`
  const endRadius = `${to.height / 2}px`

  const number = document.createElement('span')
  number.className = 'goal-reached-value'
  number.setAttribute('aria-hidden', 'true')
  number.textContent = value
  pill.appendChild(number)

  const timing = { duration: GOAL_EXPAND.DURATION, easing: EASING.IN_OUT }
  const box = animate(
    pill,
    [
      { width: `${from.width}px`, height: `${from.height}px`, borderRadius: radius, transform: shift },
      { width: `${to.width}px`, height: `${to.height}px`, borderRadius: endRadius, transform: 'none' },
    ],
    timing,
  )
  const numberOut = animate(
    number,
    [{ opacity: 1 }, { opacity: 0, offset: GOAL_EXPAND.VALUE_OUT_AT }, { opacity: 0 }],
    { ...timing, fill: 'forwards' },
  )
  const labelIn = animate(label, [{ opacity: 0 }, { opacity: 0, offset: GOAL_EXPAND.LABEL_IN_FROM }, { opacity: 1 }], timing)
  await Promise.all([box, numberOut, labelIn])
  number.remove()

  await animate(pill, [{ scale: 1 }, { scale: GOAL_EXPAND.POP_SCALE }, { scale: 1 }], {
    duration: GOAL_EXPAND.POP_DURATION,
    easing: EASING.SPRING,
  })
}
