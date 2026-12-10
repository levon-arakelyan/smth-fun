import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { animate } from '../../../shared/animate.js'
import { EASING, REDUCED_MOTION_QUERY } from '../../../shared/constants/motion.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { BRACKET_TOOLS, TOOL } from '../constants/tools.js'
import {
  BRACKET_BULGE_EM,
  BRACKET_GAP_EM,
  BRACKET_OVERSHOOT,
  BRACKET_STROKE,
  GRIP_BOUNCE,
  HANDLE,
  MARK_HIT_STROKE,
  RANGE_SETTLE,
  RANGE_TEXT,
  REMOVE_CHIP_ABOVE,
  REMOVE_KEYS,
  ROOF_DRAW,
  ROOF_GAP_ABOVE,
  ROOF_GRIP_MAX_REACH,
  ROOF_GRIP_MIN_INSET,
  ROOF_GRIP_POWER_SHIFT,
  ROOF_HEIGHT,
  ROOF_KEYS,
  ROOF_REMOVE_REACH,
  ROOF_OVERHANG,
  ROOF_SIGN_MID,
  ROOF_SIGN_POINTS,
  ROOF_SIGN_SIZE_EM,
  ROOF_TARGET_SHARE,
  ROOF_TIP_ABOVE,
  ROOF_TIP_EDGE,
  ROOF_TIP_INSET,
} from '../constants/rangeMark.js'
import RemoveChip from './RemoveChip.jsx'

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

/** Share 0..1 of the settle glide's way done at share `t` 0..1 of its time. */
const settleEase = (t) => 1 - (1 - t) ** RANGE_SETTLE.EASE_OUT_POWER

/** Right edge of number box `box`: its chip, or its factorial or power badge if those stick out further. */
const numberRight = (box) => Math.max(box.chip.right, box.fact?.right ?? 0, box.pow?.right ?? 0)

/*
 * A mark's geometry, from the measured layout (see Equation), for numbers `from`..`to`. `over` (optional,
 * while dragging or gliding back) puts the mark's START or END side at an x instead: { [HANDLE.*]: x }, plus
 * `settled`: the share 0..1 of the glide done (the resting grip may sit a little apart from its side's x).
 * Returns { path, handles: { start, end } (points), tipY (where a drag tip floats above), top: { x, y } (the
 * middle of the mark's top, where a Remove chip goes), rest: { start, end } (each side's x without `over`) }.
 */

/** The √ roof: the sign before the first chip, then the bar to past the last number. Handles: the sign's top corner, the bar's end. */
function roofGeometry(layout, from, to, over = {}) {
  const { boxes, fontSize } = layout
  const covered = boxes.slice(from, to + 1)
  const top = Math.min(...covered.map((box) => Math.min(box.chip.top, box.pow?.top ?? Infinity)))
  const start = boxes[from].chip
  const end = boxes[to]
  const size = fontSize * ROOF_SIGN_SIZE_EM
  const rest = { [HANDLE.START]: start.left, [HANDLE.END]: numberRight(end) + ROOF_OVERHANG }
  const x0 = (over[HANDLE.START] ?? rest[HANDLE.START]) - size
  const y = { [ROOF_HEIGHT.TOP]: top - ROOF_GAP_ABOVE, [ROOF_HEIGHT.BOTTOM]: start.bottom - ROOF_TIP_INSET }
  y[ROOF_HEIGHT.MID] = y[ROOF_HEIGHT.BOTTOM] - (y[ROOF_HEIGHT.BOTTOM] - y[ROOF_HEIGHT.TOP]) * ROOF_SIGN_MID
  const right = over[HANDLE.END] ?? rest[HANDLE.END]
  const corners = ROOF_SIGN_POINTS.map(([share, height, nudge]) => ({ x: x0 + share * size, y: y[height] + nudge }))
  // The bar (the roof itself) starts at the sign's top corner
  const roofStart = corners.at(-1)
  const barY = y[ROOF_HEIGHT.TOP]
  return {
    path: `M${corners.map((c) => `${c.x},${c.y}`).join(' L')} L${right},${barY}`,
    handles: {
      [HANDLE.START]: { x: roofStart.x, y: roofStart.y },
      // Past a power badge at rest (or on the way there)
      [HANDLE.END]: { x: right + (end.pow ? ROOF_GRIP_POWER_SHIFT * (over[HANDLE.END] == null ? 1 : (over.settled ?? 0)) : 0), y: barY },
    },
    tipY: barY,
    top: { x: (x0 + right) / 2, y: barY },
    rest,
  }
}

/**
 * The brackets of `tool` (parentheses or absolute value): one before the first chip, one after the last number.
 * Handles: on each bracket's top end.
 */
const bracketGeometry = (tool) => (layout, from, to, over = {}) => {
  const { boxes, fontSize } = layout
  const covered = boxes.slice(from, to + 1).map((box) => box.chip)
  const top = Math.min(...covered.map((chip) => chip.top)) - BRACKET_OVERSHOOT
  const bottom = Math.max(...covered.map((chip) => chip.bottom)) + BRACKET_OVERSHOOT
  const mid = (top + bottom) / 2
  // A quadratic curve's middle bows out half as far as its control point (0: a straight bar)
  const bow = fontSize * BRACKET_BULGE_EM[tool] * 2
  // Centered on the line, so half the stroke sits on the inner side too
  const gap = (pick) => fontSize * BRACKET_GAP_EM[pick ? 'PICK' : 'PLAIN'] + BRACKET_STROKE / 2
  const first = boxes[from]
  const last = boxes[to]
  const rest = { [HANDLE.START]: first.chip.left - gap(first.pick), [HANDLE.END]: numberRight(last) + gap(last.pick || last.pow) }
  const open = over[HANDLE.START] ?? rest[HANDLE.START]
  const close = over[HANDLE.END] ?? rest[HANDLE.END]
  return {
    path: `M${open},${top} Q${open - bow},${mid} ${open},${bottom} M${close},${top} Q${close + bow},${mid} ${close},${bottom}`,
    handles: { [HANDLE.START]: { x: open, y: top }, [HANDLE.END]: { x: close, y: top } },
    tipY: top,
    top: { x: (open + close) / 2, y: top },
    rest,
  }
}

const GEOMETRY = {
  [TOOL.ROOT]: roofGeometry,
  [TOOL.PAREN]: bracketGeometry(TOOL.PAREN),
  [TOOL.ABS]: bracketGeometry(TOOL.ABS),
}

/**
 * The room (a CSS length) a number leaves on one side for a bracket of `tool`: the gap to the number inside,
 * the bracket itself and the gap to the operator outside. `pickInside` / `pickOutside`: that neighbour is a
 * picker chip or a power badge, which gets more space (BRACKET_GAP_EM).
 */
export function bracketRoom(tool, pickInside, pickOutside) {
  const gap = (pick) => BRACKET_GAP_EM[pick ? 'PICK' : 'PLAIN']
  return `calc(${gap(pickInside) + BRACKET_BULGE_EM[tool] + gap(pickOutside)}em + ${BRACKET_STROKE}px)`
}

/**
 * The mark of one range tool (`tool`: a square root's roof, parentheses or absolute-value bars) over numbers
 * `from`..`to`, with a drag handle on each side: the START handle moves the first number covered, the END handle
 * the last. While dragging, the mark follows, the number it would reach lights up, and a tip explains it; on
 * release it glides to that number (or back). Releasing far from the numbers removes the tool (the mark turns red
 * to say so). With focus, the
 * arrow keys move a handle by one number, and Delete / Backspace removes the tool.
 *
 * Tapping the mark selects it: it turns red, its handles hide, and a Remove chip floats above it.
 *
 * Props:
 *   tool          one of RANGE_TOOLS
 *   rowRef        the equation row (positions are relative to it)
 *   layout        { boxes: [{ chip, pick, fact, pow }] per number, fontSize, width } measured by Equation
 *   from, to      the covered numbers
 *   startLimit    the furthest left the start can go
 *   maxStart      the furthest right the start can go
 *   minEnd        the furthest left the end can go
 *   limit         the furthest right the end can go
 *   onMoveStart   called with the new first number
 *   onResize      called with the new last number
 *   onDropTarget  called with the number a release would reach (or null) while dragging
 *   selected      it's selected: red, with a Remove chip
 *   onSelect      the mark was tapped
 *   onRemove      removes the tool
 *   interactive   false: shown only (completed route, or placing a tool)
 *   animateIn     it was just placed: draw it in
 */
export default function RangeMark({
  tool,
  rowRef,
  layout,
  from,
  to,
  startLimit,
  maxStart,
  minEnd,
  limit,
  onMoveStart,
  onResize,
  onDropTarget,
  selected,
  onSelect,
  onRemove,
  interactive,
  animateIn,
}) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const texts = RANGE_TEXT[tool]
  const pathRef = useRef(null)
  const handleRefs = useRef({})
  // While dragging: { side (HANDLE.*), target, x, removing, rowLeft, rowTop } (the row's place on screen, for the tip).
  const [drag, setDrag] = useState(null)
  // After a release: { side, fromX (where it was let go), t (share 0..1 of the glide's time) }
  const [settle, setSettle] = useState(null)
  const settling = settle !== null

  useEffect(() => {
    if (!settling) return
    let frame
    const begin = performance.now()
    const step = (now) => {
      const t = (now - begin) / RANGE_SETTLE.DURATION
      if (t >= 1) {
        setSettle(null)
        return
      }
      setSettle((s) => s && { ...s, t })
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [settling])

  useEffect(() => {
    if (!animateIn) return
    const path = pathRef.current
    const length = path.getTotalLength()
    animate(path, [{ strokeDasharray: `0 ${length}` }, { strokeDasharray: `${length} 0` }], { duration: ROOF_DRAW.DURATION, easing: EASING.OUT })
    Object.values(handleRefs.current).forEach((el) =>
      animate(el, [{ opacity: 0, scale: ROOF_DRAW.HANDLES_START_SCALE }, { opacity: 1, scale: 1 }], {
        duration: ROOF_DRAW.HANDLES_DURATION,
        delay: ROOF_DRAW.HANDLES_DELAY,
        easing: EASING.SPRING,
        fill: 'backwards',
      }),
    )
  }, [animateIn])

  // Each handle: the number it's on, its range, and what moving it does
  const sides = {
    [HANDLE.START]: { value: from, min: startLimit, max: maxStart, move: onMoveStart, tip: texts.resizeStart, valueText: 'tools.rangeStart' },
    [HANDLE.END]: { value: to, min: minEnd, max: limit, move: onResize, tip: texts.resize, valueText: texts.end },
  }

  const shownFrom = drag?.side === HANDLE.START ? Math.min(drag.target, from) : from
  const shownTo = drag?.side === HANDLE.END ? Math.max(drag.target, to) : to
  // Gliding after a release: from where it was let go to where it rests now (the layout may still be shifting)
  let over = {}
  if (drag) over = { [drag.side]: drag.x }
  else if (settle) {
    const restX = GEOMETRY[tool](layout, from, to).rest[settle.side]
    const done = settleEase(settle.t)
    over = { [settle.side]: settle.fromX + (restX - settle.fromX) * done, settled: done }
  }
  const geometry = GEOMETRY[tool](layout, shownFrom, shownTo, over)

  function dragTo(side, clientX, clientY) {
    const { min, max } = sides[side]
    const isEnd = side === HANDLE.END
    const row = rowRef.current.getBoundingClientRect()
    const x = clientX - row.left
    const y = clientY - row.top
    // The numbers the drag can reach: from the far side's limit to this handle's furthest place
    const chips = layout.boxes.slice(isEnd ? from : min, (isEnd ? max : to) + 1).map((box) => box.chip)
    const firstLeft = chips[0].left
    const lastRight = chips.at(-1).right
    const [reachLeft, reachRight] = isEnd
      ? [ROOF_REMOVE_REACH.BEFORE, ROOF_REMOVE_REACH.AFTER]
      : [ROOF_REMOVE_REACH.AFTER, ROOF_REMOVE_REACH.BEFORE]
    // Out of reach of the numbers: a release removes the tool
    const removing =
      y < -ROOF_REMOVE_REACH.Y || y > row.height + ROOF_REMOVE_REACH.Y || x < firstLeft - reachLeft || x > lastRight + reachRight

    // The number a release would reach: the furthest one the pointer is past (a share into its chip)
    let target = isEnd ? min : max
    for (let n = min; n <= max; n++) {
      const chip = layout.boxes[n].chip
      const width = chip.right - chip.left
      if (isEnd && x >= chip.left + width * ROOF_TARGET_SHARE) target = n
      if (!isEnd && x <= chip.right - width * ROOF_TARGET_SHARE) target = Math.min(target, n)
    }
    const shownX = isEnd
      ? clamp(x, layout.boxes[min].chip.left + ROOF_GRIP_MIN_INSET, lastRight + ROOF_GRIP_MAX_REACH)
      : clamp(x, firstLeft - ROOF_GRIP_MAX_REACH, layout.boxes[max].chip.right - ROOF_GRIP_MIN_INSET)
    setDrag({ side, target, removing, x: shownX, rowLeft: row.left, rowTop: row.top })
    onDropTarget(removing ? null : target)
  }

  function handlePointerDown(side, e) {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setSettle(null)
    dragTo(side, e.clientX, e.clientY)
  }

  function finishDrag(apply) {
    setDrag(null)
    onDropTarget(null)
    if (!drag) return
    // Released out of reach: the tool goes (and its handles with it)
    if (apply && drag.removing) {
      onRemove()
      return
    }
    if (!window.matchMedia(REDUCED_MOTION_QUERY).matches) setSettle({ side: drag.side, fromX: drag.x, t: 0 })
    if (!apply) return
    if (drag.target !== sides[drag.side].value) sides[drag.side].move(drag.target)
    animate(handleRefs.current[drag.side]?.firstElementChild, [{ transform: `scale(${GRIP_BOUNCE.SCALE})` }, { transform: 'scale(1)' }], {
      duration: GRIP_BOUNCE.DURATION,
      easing: EASING.SPRING,
    })
  }

  function handleKeyDown(side, e) {
    if (REMOVE_KEYS.includes(e.key)) {
      e.preventDefault()
      onRemove()
      return
    }
    const direction = { [ROOF_KEYS.SHORTER]: -1, [ROOF_KEYS.LONGER]: 1 }[e.key]
    if (!direction) return
    e.preventDefault()
    sides[side].move(sides[side].value + direction)
  }

  // Both handles turn red when a release would remove the tool; only the dragged one grows
  const handleState = (side) => [drag?.side === side && 'is-dragging', drag?.removing && 'is-removing'].filter(Boolean).join(' ')
  const strokeStyle = BRACKET_TOOLS.includes(tool) ? { strokeWidth: BRACKET_STROKE } : undefined
  const showHandles = interactive && !selected

  return (
    <>
      <svg className="roof-svg" aria-hidden="true">
        <path
          ref={pathRef}
          className={`roof-path ${drag?.removing ? 'is-removing' : ''} ${selected ? 'is-selected' : ''}`}
          d={geometry.path}
          style={strokeStyle}
        />
        {/* A wide invisible line over the mark: tapping it selects the tool */}
        {interactive && !drag && <path className="roof-hit" d={geometry.path} style={{ strokeWidth: MARK_HIT_STROKE }} onClick={onSelect} />}
      </svg>
      {showHandles &&
        Object.entries(sides).map(([side, { value, min, max, tip, valueText }]) => (
          <button
            key={side}
            ref={(el) => (handleRefs.current[side] = el)}
            type="button"
            className={`grip ${handleState(side)}`}
            style={{ left: geometry.handles[side].x, top: geometry.handles[side].y }}
            role="slider"
            aria-label={t(tip)}
            aria-valuemin={min + 1}
            aria-valuemax={max + 1}
            aria-valuenow={value + 1}
            aria-valuetext={t(valueText, { no: value + 1 })}
            onPointerDown={(e) => handlePointerDown(side, e)}
            onPointerMove={(e) => drag?.side === side && dragTo(side, e.clientX, e.clientY)}
            onPointerUp={() => finishDrag(true)}
            onPointerCancel={() => finishDrag(false)}
            onKeyDown={(e) => handleKeyDown(side, e)}
          >
            <span className="grip-knob">
              <FontAwesomeIcon icon={ICONS.ROOF_GRIP} />
            </span>
          </button>
        ))}
      {/* On the page, not in the row: the equation's sideways scroll would clip it above the card */}
      {drag &&
        createPortal(
          <span
            className="grip-tip"
            style={{
              left: clamp(drag.rowLeft + geometry.handles[drag.side].x, ROOF_TIP_EDGE, window.innerWidth - ROOF_TIP_EDGE),
              top: drag.rowTop + geometry.tipY - ROOF_TIP_ABOVE,
            }}
          >
            {drag.removing ? t(texts.releaseRemove) : t(sides[drag.side].tip)}
          </span>,
          document.body,
        )}
      {interactive && selected && (
        <RemoveChip
          label={t(texts.remove)}
          onRemove={onRemove}
          at={(() => {
            const row = rowRef.current.getBoundingClientRect()
            return { x: row.left + geometry.top.x, y: row.top + geometry.top.y - REMOVE_CHIP_ABOVE }
          })()}
        />
      )}
    </>
  )
}
