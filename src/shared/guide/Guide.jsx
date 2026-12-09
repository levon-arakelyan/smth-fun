import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../constants/i18n.js'
import { ADVANCE, GUIDE_DIRECTION, GUIDE_END_KEY, GUIDE_LAYOUT, GUIDE_MISSING_GRACE } from '../constants/guide.js'
import { POPOVER_KEEP_OPEN_ATTR } from '../constants/popover.js'
import { finishGuide } from './guideStore.js'
import { guideSelector, guideTargetRect } from './guideTarget.js'
import './Guide.css'

/**
 * An interactive guide: it dims the screen around one element at a time and explains it in a bubble. A step moves
 * on when the player presses Next, or when they click the highlighted element (so they learn by doing it). Nothing
 * is blocked: the dimmed layer lets clicks through, and every click still does what it does. A click outside the
 * highlight, or Escape, skips the guide; a click inside it that the step doesn't ask for skips it only if the
 * highlighted element then disappears (e.g. a dropdown option closed its list). Finishing or skipping saves the
 * guide as done.
 *
 * To add guides to a screen:
 *   1. mark the elements:  <button {...guideTarget('my-game.confirm')}>  (see guideTarget.js)
 *   2. write a builder that returns the guide, from the screen's state when it starts:
 *        { id, ns, values?, doneIds?, steps: [{ target, text, advance, delay?, backIfMissing?, skip? }] }
 *        id             unique, saved once done
 *        doneIds        optional: other guides it covers, saved as done with it
 *        ns             the translation namespace of the steps' texts
 *        values         fill the texts' {{placeholders}}
 *        target         the guideTarget id the step points at, or several ids: the first one on screen is used
 *                       (e.g. a control that's in a different place in the small layout)
 *        highlightAll   optional: highlight every element of the target's ids together, in one box
 *        text           translation key
 *        advance        ADVANCE.NEXT (button) or ADVANCE.CLICK (the player clicks the target)
 *        delay          optional: wait this long (ms) before showing the step (e.g. for an animation)
 *        backIfMissing  optional: if the target disappears (a popover closed), go back a step
 *        skip           optional: () => true to pass the step by (checked when the guide reaches it)
 *   3. pick the one to run: const id = useActiveGuide([{ id, auto }])  (see guideStore.js); a Guides menu
 *      (shared/components/GuidesMenu.jsx) calls startGuide(id)
 *   4. render it:          {id && <Guide key={`${id}:${useGuideRun()}`} build={builders[id]} />}
 *      (the run in the key makes a start from the menu restart a guide that's already running)
 *
 * Props:
 *   build       () => the guide, as above; called once, when it starts, so its steps don't change as the player
 *               follows them
 *   startDelay  optional: wait this long (ms) before the first step shows (e.g. PAGE_ENTER_DURATION, so the
 *               page has finished sliding in)
 */
export default function Guide({ build, startDelay = 0 }) {
  const [guide] = useState(build)
  return <Tour guide={guide} startDelay={startDelay} />
}

const clamp = (value, min, max) => Math.min(Math.max(value, min), Math.max(min, max))

/** Where the spotlight, the bubble and its arrow go for a target at `rect`. */
function measure(rect, bubble) {
  const { SPOT_PADDING, GAP, EDGE, ARROW_INSET } = GUIDE_LAYOUT
  const spot = {
    left: rect.left - SPOT_PADDING,
    top: rect.top - SPOT_PADDING,
    width: rect.width + SPOT_PADDING * 2,
    height: rect.height + SPOT_PADDING * 2,
  }
  const width = bubble?.offsetWidth ?? 0
  const height = bubble?.offsetHeight ?? 0
  const spotBottom = spot.top + spot.height
  const roomBelow = window.innerHeight - spotBottom - GAP - EDGE
  const roomAbove = spot.top - GAP - EDGE
  // Below when it fits there, else on the side with more room
  const below = height <= roomBelow || roomBelow >= roomAbove
  const top = clamp(below ? spotBottom + GAP : spot.top - GAP - height, EDGE, window.innerHeight - height - EDGE)
  const center = rect.left + rect.width / 2
  const left = clamp(center - width / 2, EDGE, window.innerWidth - width - EDGE)
  return { spot, below, top, left, arrowX: clamp(center - left, ARROW_INSET, width - ARROW_INSET) }
}

const sameBox = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function Tour({ guide, startDelay }) {
  const { t } = useTranslation(guide.ns)
  const { t: tc } = useTranslation(NAMESPACES.COMMON)
  const { steps } = guide
  const [index, setIndex] = useState(0)
  // The step whose delay has passed (a step shows only once it has).
  const [readyIndex, setReadyIndex] = useState(-1)
  // Where things go (see measure), or null while the target isn't on screen.
  const [box, setBox] = useState(null)
  const bubbleRef = useRef(null)
  const step = steps[index]
  const isLast = index === steps.length - 1
  // The counter leaves out steps that are passed by (e.g. ones only the small layout needs)
  const counted = steps.filter((s) => s === step || !s.skip?.())
  const end = () => finishGuide(guide.id, guide.doneIds)

  /** Moves one step in `direction`, passing steps whose `skip` says so; past the end, the guide ends. */
  function move(direction) {
    let next = index + direction
    while (steps[next]?.skip?.()) next += direction
    if (next >= steps.length) end()
    else setIndex(Math.max(next, 0))
  }

  useEffect(() => {
    const delay = (step.delay ?? 0) + (index === 0 ? startDelay : 0)
    const timer = setTimeout(() => setReadyIndex(index), delay)
    return () => clearTimeout(timer)
  }, [index, step, startDelay])

  // The latest move / end / shown spotlight, for the listeners below.
  const moveRef = useRef(move)
  const endRef = useRef(end)
  const spotRef = useRef(null)
  // This step's target was clicked without that being what the step asks: if it then disappears, the guide ends.
  const touchedRef = useRef(false)
  const visible = readyIndex === index && box !== null
  useEffect(() => {
    moveRef.current = move
    endRef.current = end
    spotRef.current = visible ? box.spot : null
  })

  // Clicks while a step shows (seen before the page handles them, which it still does):
  //   on the bubble: its own buttons
  //   on the target of an ADVANCE.CLICK step: moves on
  //   elsewhere in the spotlight: nothing yet, but if the target then disappears (a dropdown closed), it ends
  //   anywhere else: ends the guide
  // Escape ends it too.
  useEffect(() => {
    touchedRef.current = false
    const selector = guideSelector(step.target)
    const handleClick = (e) => {
      const spot = spotRef.current
      if (!spot || bubbleRef.current?.contains(e.target)) return
      if (step.advance === ADVANCE.CLICK && e.target.closest?.(selector)) {
        moveRef.current(GUIDE_DIRECTION.FORWARD)
        return
      }
      // A keyboard "click" has no position: it's inside if it's on the target
      const byPointer = e.detail > 0
      const inside = byPointer
        ? e.clientX >= spot.left && e.clientX <= spot.left + spot.width && e.clientY >= spot.top && e.clientY <= spot.top + spot.height
        : Boolean(e.target.closest?.(selector))
      if (inside) touchedRef.current = true
      else endRef.current()
    }
    const handleKey = (e) => {
      if (e.key === GUIDE_END_KEY) endRef.current()
    }
    document.addEventListener('click', handleClick, true)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('click', handleClick, true)
      document.removeEventListener('keydown', handleKey)
    }
  }, [step])

  // Follow the target every frame: layouts shift, rows re-render, popovers open and close.
  useLayoutEffect(() => {
    let frame
    let missingSince = null
    const tick = (now) => {
      const rect = guideTargetRect(step.target, step.highlightAll)
      if (!rect) {
        missingSince ??= now
        const gone = now - missingSince > GUIDE_MISSING_GRACE
        if (gone && touchedRef.current) {
          endRef.current()
          return
        }
        if (gone && step.backIfMissing && index > 0) {
          moveRef.current(GUIDE_DIRECTION.BACK)
          return
        }
        setBox(null)
      } else {
        missingSince = null
        const next = measure(rect, bubbleRef.current)
        setBox((prev) => (prev && sameBox(prev, next) ? prev : next))
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [step, index])

  return createPortal(
    // Taps on the bubble leave open popovers open: a step may be explaining one
    <div className="guide" {...{ [POPOVER_KEEP_OPEN_ATTR]: '' }}>
      <div
        className={`guide-spot ${visible ? 'is-on' : ''}`}
        style={box ? { ...box.spot, borderRadius: GUIDE_LAYOUT.SPOT_RADIUS } : undefined}
        aria-hidden="true"
      />
      {/* Rendered while hidden too, so its size can be measured before it shows */}
      <div
        key={index}
        ref={bubbleRef}
        className={`guide-bubble ${box?.below === false ? 'is-above' : 'is-below'}`}
        role="dialog"
        aria-label={tc('guide.label')}
        style={visible ? { left: box.left, top: box.top, '--guide-arrow-x': `${box.arrowX}px` } : { visibility: 'hidden' }}
      >
        <p className="guide-text" aria-live="polite">
          {t(step.text, guide.values)}
        </p>
        <div className="guide-foot">
          <span className="guide-count">{tc('guide.progress', { current: counted.indexOf(step) + 1, total: counted.length })}</span>
          {!isLast && (
            <button type="button" className="btn btn-sm btn-ghost" onClick={end}>
              {tc('guide.skip')}
            </button>
          )}
          {step.advance === ADVANCE.NEXT && (
            <button type="button" className="btn btn-sm btn-primary" onClick={() => move(GUIDE_DIRECTION.FORWARD)}>
              {isLast ? tc('guide.done') : tc('guide.next')}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )
}
