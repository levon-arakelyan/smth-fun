import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { animate } from '../../../shared/animate.js'
import { EASING, REDUCED_MOTION_QUERY } from '../../../shared/constants/motion.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { BRACKET_TOOLS, TOOL } from '../constants/tools.js'
import { isInside } from '../logic/tools.js'
import {
  BRACKET_BULGE_EM,
  BRACKET_GAP_EM,
  BRACKET_OVERSHOOT,
  BRACKET_STROKE,
  GRIP_BOUNCE,
  HANDLE,
  MARK_FACT_ROOM_EM,
  MARK_HIT_STROKE,
  MARK_NEST_GAP,
  PLACE_KEYS,
  RANGE_SETTLE,
  RANGE_TEXT,
  REMOVE_CHIP_ABOVE,
  REMOVE_KEYS,
  ROOF_DRAW,
  STOP_EDGE,
  ROOF_GAP_ABOVE,
  ROOF_GRIP_MAX_REACH,
  ROOF_GRIP_MIN_INSET,
  ROOF_GRIP_POWER_SHIFT,
  ROOF_HEIGHT,
  ROOF_KEYS,
  ROOF_REMOVE_REACH,
  ROOF_OVERHANG,
  ROOF_ROOM_EM,
  ROOF_SIGN_MID,
  ROOF_SIGN_POINTS,
  ROOF_SIGN_SIZE_EM,
  ROOF_TARGET_SHARE,
  ROOF_TIP_ABOVE,
  ROOF_TIP_EDGE,
  ROOF_TIP_INSET,
} from '../constants/rangeMark.js'
import RemoveChip from './RemoveChip.jsx'

/** What a stop keeps inside past its number, for screen readers (keys in chainulus.json; none: just the number). */
const EDGE_TEXT = { [STOP_EDGE.POW]: 'tools.withPower', [STOP_EDGE.FACT]: 'tools.withFact' }

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

/** Share 0..1 of the settle glide's way done at share `t` 0..1 of its time. */
const settleEase = (t) => 1 - (1 - t) ** RANGE_SETTLE.EASE_OUT_POWER

/** Right edge of number box `box`: its chip, or its factorial or power badge if those stick out further. */
const numberRight = (box) => Math.max(box.chip.right, box.fact?.right ?? 0, box.pow?.right ?? 0)

/**
 * What a mark over numbers `from`..`to` goes around: their chips (with power badges and factorials) and the outer
 * boxes of the marks inside it (`inner`). Without `withEndPow`, the last number's power badge stays outside: this
 * mark (or one around it) takes that power. { left, right, top (chips and marks), powTop (power badges too),
 * bottom, endPow (the last number's power badge is inside) }.
 */
export function contentBox(layout, from, to, inner, withEndPow = true) {
  const covered = layout.boxes.slice(from, to + 1)
  const last = layout.boxes[to]
  const powOf = (b) => (b === last && !withEndPow ? null : b.pow)
  const box = {
    left: layout.boxes[from].chip.left,
    right: withEndPow ? numberRight(last) : Math.max(last.chip.right, last.fact?.right ?? 0),
    top: Math.min(...covered.map((b) => b.chip.top)),
    powTop: Math.min(...covered.map((b) => Math.min(b.chip.top, powOf(b)?.top ?? Infinity))),
    bottom: Math.max(...covered.map((b) => b.chip.bottom)),
    endPow: withEndPow && Boolean(last.pow),
  }
  // A little apart from the marks inside
  for (const mark of inner) {
    box.left = Math.min(box.left, mark.left - MARK_NEST_GAP)
    box.right = Math.max(box.right, mark.right + MARK_NEST_GAP)
    box.top = Math.min(box.top, mark.top - MARK_NEST_GAP)
    box.powTop = Math.min(box.powTop, mark.top - MARK_NEST_GAP)
    box.bottom = Math.max(box.bottom, mark.bottom + MARK_NEST_GAP)
  }
  return box
}

/*
 * A mark's geometry, from the measured layout (see Equation), for numbers `from`..`to` around `content` (see
 * contentBox). `over` (optional, while dragging or gliding back) puts the mark's START or END side at an x instead:
 * { [HANDLE.*]: x }, plus `settled`: the share 0..1 of the glide done (the resting grip may sit a little apart from
 * its side's x).
 * Returns { path, handles: { start, end } (points), tipY (where a drag tip floats above), top: { x, y } (the
 * middle of the mark's top, where a Remove chip goes), rest: { start, end } (each side's x without `over`),
 * outer: { left, right, top, bottom } (the box it takes, for the marks around it) }.
 */

/** The √ roof: the sign before the first chip, then the bar to past the last number. Handles: the sign's top corner, the bar's end. */
function roofGeometry(layout, from, to, content, over = {}) {
  const { boxes, fontSize } = layout
  const start = boxes[from].chip
  const end = boxes[to]
  const size = fontSize * ROOF_SIGN_SIZE_EM
  const rest = { [HANDLE.START]: content.left, [HANDLE.END]: content.right + ROOF_OVERHANG }
  const x0 = (over[HANDLE.START] ?? rest[HANDLE.START]) - size
  const y = { [ROOF_HEIGHT.TOP]: content.powTop - ROOF_GAP_ABOVE, [ROOF_HEIGHT.BOTTOM]: start.bottom - ROOF_TIP_INSET }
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
      [HANDLE.END]: { x: right + (content.endPow ? ROOF_GRIP_POWER_SHIFT * (over[HANDLE.END] == null ? 1 : (over.settled ?? 0)) : 0), y: barY },
    },
    tipY: barY,
    top: { x: (x0 + right) / 2, y: barY },
    rest,
    outer: { left: x0, right, top: barY, bottom: content.bottom },
  }
}

/**
 * The brackets of `tool` (parentheses or absolute value): one before the first chip, one after the last number.
 * Handles: on each bracket's top end.
 */
const bracketGeometry = (tool) => (layout, from, to, content, over = {}) => {
  const { fontSize } = layout
  const top = content.top - BRACKET_OVERSHOOT
  const bottom = content.bottom + BRACKET_OVERSHOOT
  const mid = (top + bottom) / 2
  // A quadratic curve's middle bows out half as far as its control point (0: a straight bar)
  const bow = fontSize * BRACKET_BULGE_EM[tool] * 2
  // Centered on the line, so half the stroke sits on the inner side too
  const gap = fontSize * BRACKET_GAP_EM + BRACKET_STROKE / 2
  const rest = { [HANDLE.START]: content.left - gap, [HANDLE.END]: content.right + gap }
  const open = over[HANDLE.START] ?? rest[HANDLE.START]
  const close = over[HANDLE.END] ?? rest[HANDLE.END]
  const reach = bow / 2 + BRACKET_STROKE / 2
  return {
    path: `M${open},${top} Q${open - bow},${mid} ${open},${bottom} M${close},${top} Q${close + bow},${mid} ${close},${bottom}`,
    handles: { [HANDLE.START]: { x: open, y: top }, [HANDLE.END]: { x: close, y: top } },
    tipY: top,
    top: { x: (open + close) / 2, y: top },
    rest,
    outer: { left: open - reach, right: close + reach, top, bottom },
  }
}

const GEOMETRY = {
  [TOOL.ROOT]: roofGeometry,
  [TOOL.PAREN]: bracketGeometry(TOOL.PAREN),
  [TOOL.ABS]: bracketGeometry(TOOL.ABS),
}

/**
 * The outer box of every mark of `ranges` (ordered outer first, as rangesOf gives them), laid out from the inside
 * out: each goes around its numbers and the marks inside it (and its last number's power badge if
 * `withEndPow(range)`: see contentBox), and its factorial's "!" if it has one (`range.fact`). A Map: range →
 * { left, right, top, bottom }.
 */
export function markBoxes(ranges, layout, withEndPow) {
  const boxes = new Map()
  for (const range of [...ranges].reverse()) {
    const inner = ranges.filter((other) => isInside(other, range)).map((other) => boxes.get(other))
    const content = contentBox(layout, range.from, range.to, inner, withEndPow(range))
    const outer = GEOMETRY[range.tool](layout, range.from, range.to, content).outer
    // Its factorial's "!" after it
    boxes.set(range, range.fact ? { ...outer, right: outer.right + layout.fontSize * MARK_FACT_ROOM_EM } : outer)
  }
  return boxes
}

/**
 * The room (a CSS length, or null for none) a number leaves on one side for the marks of `tools` that open (or close)
 * there (nested ones, each around the next): a √ sign's room before it, and for each bracket the gap to what's inside,
 * the bracket and the gap to what's outside. `nested` marks there hold another mark there: MARK_NEST_GAP each.
 * `extraPx` adds that many px (a root's bar reaching past a number inside another mark), `facts` the room of that
 * many factorials' "!" after the marks.
 */
export function rangeRoom(tools, nested = 0, extraPx = 0, facts = 0) {
  if (tools.length === 0 && nested === 0 && extraPx === 0 && facts === 0) return null
  const em =
    tools.reduce((sum, tool) => sum + (tool === TOOL.ROOT ? ROOF_ROOM_EM : 2 * BRACKET_GAP_EM + BRACKET_BULGE_EM[tool]), 0) +
    facts * MARK_FACT_ROOM_EM
  const px = tools.filter((tool) => BRACKET_TOOLS.includes(tool)).length * BRACKET_STROKE + nested * MARK_NEST_GAP + extraPx
  return `calc(${em}em + ${px}px)`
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
 *   layout        { boxes: [{ chip, fact, pow }] per number, fontSize, width } measured by Equation
 *   from, to      the covered numbers
 *   contentOf     (from, to) → what the mark goes around over those numbers (see contentBox): its numbers and
 *                 the marks inside it
 *   powOut        it takes its last number's power: the end sits before that number's power badge
 *   factOut       it takes its last number's fixed factorial: the end sits right after that number
 *   starts        the numbers the start can go on, in order (there may be gaps: ranges can't cross)
 *   ends          where the end can go, in order: { to, powOut, factOut, edge } (on a number with a power or a
 *                 fixed factorial, a bracket's end can stop before or after them, taking them or not; `edge`:
 *                 what it lands right after, STOP_EDGE.*)
 *   onMoveStart   called with the new first number
 *   onResize      called with the new end: { to, powOut, factOut }
 *   onDropTarget  called while dragging with the stop a release would reach, { n, edge } (see STOP_EDGE), or null
 *   selected      it's selected: red, with a Remove chip
 *   onSelect      the mark was tapped
 *   onRemove      removes the tool
 *   interactive   false: shown only (completed route, placing a tool, or a fixed range)
 *   fixed         the level's own range (see logic/fixedTools.js): drawn like the equation's fixed parts
 *   animateIn     it was just placed: draw it in
 *   factMark      its factorial's "!" (a FactMark), drawn right after it; it follows the mark while dragging
 *   onPlace       a factorial is being placed and can go on this range: the mark becomes a tap target that calls it
 *   placeLabel    the tap target's label
 */
export default function RangeMark({
  tool,
  rowRef,
  layout,
  from,
  to,
  contentOf,
  powOut = false,
  factOut = false,
  starts,
  ends,
  onMoveStart,
  onResize,
  onDropTarget,
  selected,
  onSelect,
  onRemove,
  interactive,
  fixed = false,
  animateIn,
  factMark = null,
  onPlace = null,
  placeLabel,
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

  // Each handle's stops: { n (the number), out (taking its power: the badge moves past the bracket), factOut
  // (taking its fixed factorial), edge (STOP_EDGE: what it lands next to) }; `index` is the current one
  const side = (current, stops, move, tip, valueText) => ({
    stops,
    index: stops.findIndex((stop) => stop.n === current.n && stop.out === current.out && stop.factOut === current.factOut),
    move,
    tip,
    valueText,
  })
  const sides = {
    [HANDLE.START]: side(
      { n: from, out: false, factOut: false },
      starts.map((n) => ({ n, out: false, factOut: false, edge: STOP_EDGE.CHIP })),
      (stop) => onMoveStart(stop.n),
      texts.resizeStart,
      'tools.rangeStart',
    ),
    [HANDLE.END]: side(
      { n: to, out: powOut, factOut },
      ends.map((end) => ({ n: end.to, out: end.powOut, factOut: end.factOut, edge: end.edge })),
      (stop) => onResize({ to: stop.n, powOut: stop.out, factOut: stop.factOut }),
      texts.resize,
      texts.end,
    ),
  }

  /** The box a stop lands next to (see STOP_EDGE). A "!" this mark takes now isn't in the row: where it would be. */
  function edgeBox(stop) {
    const box = layout.boxes[stop.n]
    if (stop.edge === STOP_EDGE.POW && box.pow) return box.pow
    if (stop.edge !== STOP_EDGE.FACT) return box.chip
    return box.fact ?? { left: box.chip.right, right: box.chip.right + layout.fontSize * MARK_FACT_ROOM_EM }
  }

  /** A stop's place for screen readers: its number, and what it keeps inside past the number. */
  const stopText = (stop, valueText) => {
    const place = t(valueText, { no: stop.n + 1 })
    return EDGE_TEXT[stop.edge] ? t(EDGE_TEXT[stop.edge], { place }) : place
  }

  const shownFrom = drag?.side === HANDLE.START ? Math.min(sides[HANDLE.START].stops[drag.target].n, from) : from
  const shownTo = drag?.side === HANDLE.END ? Math.max(sides[HANDLE.END].stops[drag.target].n, to) : to
  // Gliding after a release: from where it was let go to where it rests now (the layout may still be shifting)
  let over = {}
  if (drag) over = { [drag.side]: drag.x }
  else if (settle) {
    const restX = GEOMETRY[tool](layout, from, to, contentOf(from, to)).rest[settle.side]
    const done = settleEase(settle.t)
    over = { [settle.side]: settle.fromX + (restX - settle.fromX) * done, settled: done }
  }
  const geometry = GEOMETRY[tool](layout, shownFrom, shownTo, contentOf(shownFrom, shownTo), over)

  function dragTo(side, clientX, clientY) {
    const { stops } = sides[side]
    const min = stops[0].n
    const max = stops.at(-1).n
    const isEnd = side === HANDLE.END
    const row = rowRef.current.getBoundingClientRect()
    const x = clientX - row.left
    const y = clientY - row.top
    // The numbers the drag can reach: from the far side's limit to this handle's furthest place
    const reach = layout.boxes.slice(isEnd ? from : min, (isEnd ? max : to) + 1)
    const firstLeft = reach[0].chip.left
    const lastRight = isEnd ? numberRight(reach.at(-1)) : reach.at(-1).chip.right
    const [reachLeft, reachRight] = isEnd
      ? [ROOF_REMOVE_REACH.BEFORE, ROOF_REMOVE_REACH.AFTER]
      : [ROOF_REMOVE_REACH.AFTER, ROOF_REMOVE_REACH.BEFORE]
    // Out of reach of the numbers: a release removes the tool
    const removing =
      y < -ROOF_REMOVE_REACH.Y || y > row.height + ROOF_REMOVE_REACH.Y || x < firstLeft - reachLeft || x > lastRight + reachRight

    // The stop a release would reach, whichever way the pointer moves: the furthest one it is past (a share into what
    // it lands next to: see STOP_EDGE). That item lights up and stays the mark's edge inside: the END lands right after
    // it (the number, its "!" or its power), the START right before it (always a number: a "!" or power belongs to the
    // number before it)
    let target = isEnd ? 0 : stops.length - 1
    stops.forEach((stop, i) => {
      const anchor = edgeBox(stop)
      const width = anchor.right - anchor.left
      if (isEnd && x >= anchor.left + width * ROOF_TARGET_SHARE) target = i
      if (!isEnd && x <= anchor.right - width * ROOF_TARGET_SHARE) target = Math.min(target, i)
    })
    const shownX = isEnd
      ? clamp(x, layout.boxes[min].chip.left + ROOF_GRIP_MIN_INSET, lastRight + ROOF_GRIP_MAX_REACH)
      : clamp(x, firstLeft - ROOF_GRIP_MAX_REACH, layout.boxes[max].chip.right - ROOF_GRIP_MIN_INSET)
    setDrag({ side, target, removing, x: shownX, rowLeft: row.left, rowTop: row.top })
    onDropTarget(removing ? null : { n: stops[target].n, edge: stops[target].edge })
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
    const { stops, index, move } = sides[drag.side]
    if (drag.target !== index) move(stops[drag.target])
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
    // The next stop that way
    const { stops, index, move } = sides[side]
    const next = stops[index + direction]
    if (next) move(next)
  }

  // Both handles turn red when a release would remove the tool; only the dragged one grows
  const handleState = (side) => [drag?.side === side && 'is-dragging', drag?.removing && 'is-removing'].filter(Boolean).join(' ')
  const strokeStyle = BRACKET_TOOLS.includes(tool) ? { strokeWidth: BRACKET_STROKE } : undefined
  const showHandles = interactive && !selected
  const endChip = layout.boxes[shownTo].chip
  // A taken "!" (factOut) doesn't follow the dragged end: it stays after the resting bracket while a release would
  // keep taking it, else it shows by its number again (lit up if the end would land right after it). A range's own
  // "!" moves with its end
  const dragStop = drag?.side === HANDLE.END && !drag.removing ? sides[HANDLE.END].stops[drag.target] : null
  let factLeft = geometry.outer.right
  if (factOut && drag?.side === HANDLE.END) {
    const keeps = dragStop?.factOut && dragStop.n === to
    factLeft = keeps ? GEOMETRY[tool](layout, from, to, contentOf(from, to)).outer.right : layout.boxes[to].chip.right
  }
  const factLit = dragStop?.edge === STOP_EDGE.FACT && dragStop.n === to

  return (
    <>
      <svg className="roof-svg" aria-hidden={onPlace ? undefined : 'true'}>
        <path
          ref={pathRef}
          className={`roof-path ${drag?.removing ? 'is-removing' : ''} ${selected ? 'is-selected' : ''} ${fixed ? 'is-fixed' : ''} ${onPlace ? 'is-place-target' : ''}`}
          d={geometry.path}
          style={strokeStyle}
        />
        {/* A wide invisible line over the mark: tapping it selects the tool */}
        {interactive && !drag && <path className="roof-hit" d={geometry.path} style={{ strokeWidth: MARK_HIT_STROKE }} onClick={onSelect} />}
        {/* Placing a factorial: tapping the mark puts it on the range */}
        {onPlace && (
          <path
            className="roof-hit"
            d={geometry.path}
            style={{ strokeWidth: MARK_HIT_STROKE }}
            role="button"
            tabIndex={0}
            aria-label={placeLabel}
            onClick={onPlace}
            onKeyDown={(e) => {
              if (!PLACE_KEYS.includes(e.key)) return
              e.preventDefault()
              onPlace()
            }}
          />
        )}
      </svg>
      {factMark && (
        <span className={`mark-fact ${factLit ? 'is-drop' : ''}`} style={{ left: factLeft, top: (endChip.top + endChip.bottom) / 2 }}>
          {factMark}
        </span>
      )}
      {showHandles &&
        Object.entries(sides).map(([side, { stops, index, tip, valueText }]) => (
          <button
            key={side}
            ref={(el) => (handleRefs.current[side] = el)}
            type="button"
            className={`grip ${handleState(side)}`}
            style={{ left: geometry.handles[side].x, top: geometry.handles[side].y }}
            role="slider"
            aria-label={t(tip)}
            aria-valuemin={1}
            aria-valuemax={stops.length}
            aria-valuenow={index + 1}
            aria-valuetext={stopText(stops[index], valueText)}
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
