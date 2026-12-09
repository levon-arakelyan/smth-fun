import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { animate } from '../../../shared/animate.js'
import { EASING } from '../../../shared/constants/motion.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { TOOL } from '../constants/tools.js'
import {
  GRIP_BOUNCE,
  PAREN_BULGE_EM,
  PAREN_GAP,
  PAREN_INSET_Y,
  RANGE_TEXT,
  ROOF_DRAW,
  ROOF_GAP_ABOVE,
  ROOF_GRIP_MAX_REACH,
  ROOF_GRIP_MIN_INSET,
  ROOF_GRIP_POWER_SHIFT,
  ROOF_HEIGHT,
  ROOF_KEYS,
  ROOF_NOWHERE,
  ROOF_OVERHANG,
  ROOF_SIGN_MID,
  ROOF_SIGN_POINTS,
  ROOF_SIGN_SIZE_EM,
  ROOF_TARGET_SHARE,
  ROOF_TIP_ABOVE,
  ROOF_TIP_EDGE,
  ROOF_TIP_INSET,
} from '../constants/rangeMark.js'

const clamp = (value, min, max) => Math.min(Math.max(value, min), max)

/** Right edge of number box `box`: its chip, or its power badge if that sticks out further. */
const numberRight = (box) => Math.max(box.chip.right, box.pow?.right ?? 0)

/**
 * Where the roof over numbers `from`..`to` goes, from the measured layout (see Equation): its path, its grip
 * (the bar's right end), where the drag tip floats above (`tipY`) and its remove button (on the bar's left end). `barEnd` (optional) overrides where the bar ends, while dragging.
 */
function roofGeometry(layout, from, to, barEnd) {
  const { boxes, fontSize } = layout
  const covered = boxes.slice(from, to + 1)
  const top = Math.min(...covered.map((box) => Math.min(box.chip.top, box.pow?.top ?? Infinity)))
  const start = boxes[from].chip
  const end = boxes[to]
  const size = fontSize * ROOF_SIGN_SIZE_EM
  const x0 = start.left - size
  const y = { [ROOF_HEIGHT.TOP]: top - ROOF_GAP_ABOVE, [ROOF_HEIGHT.BOTTOM]: start.bottom - ROOF_TIP_INSET }
  y[ROOF_HEIGHT.MID] = y[ROOF_HEIGHT.BOTTOM] - (y[ROOF_HEIGHT.BOTTOM] - y[ROOF_HEIGHT.TOP]) * ROOF_SIGN_MID
  const right = barEnd ?? numberRight(end) + ROOF_OVERHANG
  const corners = ROOF_SIGN_POINTS.map(([share, height, nudge]) => ({ x: x0 + share * size, y: y[height] + nudge }))
  // The bar (the roof itself) starts at the sign's top corner
  const roofStart = corners.at(-1)
  return {
    path: `M${corners.map((c) => `${c.x},${c.y}`).join(' L')} L${right},${y[ROOF_HEIGHT.TOP]}`,
    grip: { x: right + (end.pow && barEnd == null ? ROOF_GRIP_POWER_SHIFT : 0), y: y[ROOF_HEIGHT.TOP] },
    tipY: y[ROOF_HEIGHT.TOP],
    remove: { x: roofStart.x, y: roofStart.y },
  }
}

/**
 * Where the parentheses around numbers `from`..`to` go: "(" before the first chip, ")" after the last number,
 * the grip on the closing one's bottom end and the remove button on the opening one's top. `barEnd` (optional)
 * overrides where the closing one sits, while dragging.
 */
function parenGeometry(layout, from, to, barEnd) {
  const { boxes, fontSize } = layout
  const covered = boxes.slice(from, to + 1).map((box) => box.chip)
  const top = Math.min(...covered.map((chip) => chip.top)) + PAREN_INSET_Y
  const bottom = Math.max(...covered.map((chip) => chip.bottom)) - PAREN_INSET_Y
  const mid = (top + bottom) / 2
  // A quadratic curve's middle bows out half as far as its control point
  const bow = fontSize * PAREN_BULGE_EM * 2
  const open = boxes[from].chip.left - PAREN_GAP
  const close = barEnd ?? numberRight(boxes[to]) + PAREN_GAP
  return {
    path: `M${open},${top} Q${open - bow},${mid} ${open},${bottom} M${close},${top} Q${close + bow},${mid} ${close},${bottom}`,
    // The grip goes at the bottom, clear of a power badge at the last number's top-right
    grip: { x: close, y: bottom },
    tipY: top,
    remove: { x: open, y: top },
  }
}

const GEOMETRY = {
  [TOOL.ROOT]: roofGeometry,
  [TOOL.PAREN]: parenGeometry,
}

/**
 * The mark of one range tool (`tool`: a square root's roof or parentheses) over numbers `from`..`to`. Drag the
 * grip at its right end to the last number to cover: the mark follows, the number it would end on lights up, and
 * a tip explains it. Releasing far from the numbers changes nothing (the mark turns grey and dashed to say so).
 * With focus, the arrow keys move the end.
 *
 * Props:
 *   tool          TOOL.ROOT or TOOL.PAREN
 *   rowRef        the equation row (positions are relative to it)
 *   layout        { boxes: [{ chip, pow }] per number, fontSize, width } measured by Equation
 *   from, to      the covered numbers
 *   minEnd        the nearest number the end can be on
 *   limit         the furthest number the end can reach
 *   onResize      called with the new last number
 *   onRemove      removes the mark's tool
 *   onDropTarget  called with the number a release would end on (or null) while dragging
 *   interactive   false: shown only (completed route, or placing a tool)
 *   animateIn     it was just placed: draw it in
 */
export default function RangeMark({ tool, rowRef, layout, from, to, minEnd, limit, onResize, onRemove, onDropTarget, interactive, animateIn }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const texts = RANGE_TEXT[tool]
  const pathRef = useRef(null)
  const gripRef = useRef(null)
  const removeRef = useRef(null)
  // While dragging: { target, x, nowhere, rowLeft, rowTop } (the row's place on screen, for the tip).
  const [drag, setDrag] = useState(null)

  useEffect(() => {
    if (!animateIn) return
    const path = pathRef.current
    const length = path.getTotalLength()
    animate(path, [{ strokeDasharray: `0 ${length}` }, { strokeDasharray: `${length} 0` }], { duration: ROOF_DRAW.DURATION, easing: EASING.OUT })
    ;[gripRef.current, removeRef.current].forEach((el) =>
      animate(el, [{ opacity: 0, scale: ROOF_DRAW.HANDLES_START_SCALE }, { opacity: 1, scale: 1 }], {
        duration: ROOF_DRAW.HANDLES_DURATION,
        delay: ROOF_DRAW.HANDLES_DELAY,
        easing: EASING.SPRING,
        fill: 'backwards',
      }),
    )
  }, [animateIn])

  const shownEnd = drag ? Math.max(drag.target, to) : to
  const geometry = GEOMETRY[tool](layout, from, shownEnd, drag?.x)

  function dragTo(clientX, clientY) {
    const row = rowRef.current.getBoundingClientRect()
    const x = clientX - row.left
    const y = clientY - row.top
    const chips = layout.boxes.slice(from, limit + 1).map((box) => box.chip)
    const firstLeft = chips[0].left
    const lastRight = chips.at(-1).right
    const nowhere =
      y < -ROOF_NOWHERE.Y || y > row.height + ROOF_NOWHERE.Y || x < firstLeft - ROOF_NOWHERE.BEFORE || x > lastRight + ROOF_NOWHERE.AFTER
    let target = minEnd
    chips.forEach((chip, i) => {
      if (from + i > minEnd && x >= chip.left + (chip.right - chip.left) * ROOF_TARGET_SHARE) target = from + i
    })
    setDrag({
      target,
      nowhere,
      x: clamp(x, layout.boxes[minEnd].chip.left + ROOF_GRIP_MIN_INSET, lastRight + ROOF_GRIP_MAX_REACH),
      rowLeft: row.left,
      rowTop: row.top,
    })
    onDropTarget(nowhere ? null : target)
  }

  function handlePointerDown(e) {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragTo(e.clientX, e.clientY)
  }

  function finishDrag(apply) {
    if (apply && drag && !drag.nowhere && drag.target !== to) onResize(drag.target)
    setDrag(null)
    onDropTarget(null)
    if (apply) {
      animate(gripRef.current?.firstElementChild, [{ transform: `scale(${GRIP_BOUNCE.SCALE})` }, { transform: 'scale(1)' }], {
        duration: GRIP_BOUNCE.DURATION,
        easing: EASING.SPRING,
      })
    }
  }

  function handleKeyDown(e) {
    const direction = { [ROOF_KEYS.SHORTER]: -1, [ROOF_KEYS.LONGER]: 1 }[e.key]
    if (!direction) return
    e.preventDefault()
    onResize(to + direction)
  }

  const state = drag ? `is-dragging ${drag.nowhere ? 'is-nowhere' : ''}` : ''

  return (
    <>
      <svg className="roof-svg" aria-hidden="true">
        <path ref={pathRef} className={`roof-path ${drag?.nowhere ? 'is-nowhere' : ''}`} d={geometry.path} />
      </svg>
      {interactive && (
        <>
          <button
            ref={removeRef}
            type="button"
            className="root-x"
            style={{ left: geometry.remove.x, top: geometry.remove.y }}
            onClick={onRemove}
            aria-label={t(texts.remove)}
            title={t(texts.remove)}
          >
            <FontAwesomeIcon icon={ICONS.REMOVE_TOOL} />
          </button>
          <button
            ref={gripRef}
            type="button"
            className={`grip ${state}`}
            style={{ left: geometry.grip.x, top: geometry.grip.y }}
            role="slider"
            aria-label={t(texts.resize)}
            aria-valuemin={minEnd + 1}
            aria-valuemax={limit + 1}
            aria-valuenow={to + 1}
            aria-valuetext={t(texts.end, { no: to + 1 })}
            onPointerDown={handlePointerDown}
            onPointerMove={(e) => drag && dragTo(e.clientX, e.clientY)}
            onPointerUp={() => finishDrag(true)}
            onPointerCancel={() => finishDrag(false)}
            onKeyDown={handleKeyDown}
          >
            <span className="grip-knob">
              <FontAwesomeIcon icon={ICONS.ROOF_GRIP} />
            </span>
          </button>
          {/* On the page, not in the row: the equation's sideways scroll would clip it above the card */}
          {drag &&
            createPortal(
              <span
                className="grip-tip"
                style={{
                  left: clamp(drag.rowLeft + geometry.grip.x, ROOF_TIP_EDGE, window.innerWidth - ROOF_TIP_EDGE),
                  top: drag.rowTop + geometry.tipY - ROOF_TIP_ABOVE,
                }}
              >
                {drag.nowhere ? t('tools.resizeNowhere') : t(texts.resize)}
              </span>,
              document.body,
            )}
        </>
      )}
    </>
  )
}
