// Drawing and dragging of the marks of range tools over the numbers they cover (see components/RangeMark.jsx):
// the square root's "roof", and the brackets of parentheses and absolute values. All are dragged by the same grip,
// so the ROOF_* drag and motion values below apply to all. Sizes are in px unless they say otherwise.
import { TOOL } from './tools.js'

/**
 * Texts of each range tool's mark (keys in chainulus.json): its remove label, and for each handle (START: the
 * first number, END: the last) the drag tip and the handle's value.
 */
export const RANGE_TEXT = {
  [TOOL.ROOT]: { remove: 'tools.removeRoot', releaseRemove: 'tools.releaseRemoveRoot', resizeStart: 'tools.resizeStartRoot', resize: 'tools.resizeRoot', end: 'tools.rootEnd' },
  [TOOL.PAREN]: { remove: 'tools.removeParen', releaseRemove: 'tools.releaseRemoveParen', resizeStart: 'tools.resizeStartParen', resize: 'tools.resizeParen', end: 'tools.parenEnd' },
  [TOOL.ABS]: { remove: 'tools.removeAbs', releaseRemove: 'tools.releaseRemoveAbs', resizeStart: 'tools.resizeStartAbs', resize: 'tools.resizeAbs', end: 'tools.absEnd' },
}

/**
 * What a handle's stop lands next to, inside the mark (it lights up while dragging): the number's chip, its "!" or
 * its power badge. The END lands right after it, the START right before it (always a chip).
 */
export const STOP_EDGE = { CHIP: 'chip', FACT: 'fact', POW: 'pow' }

/** A range mark's two drag handles: on its first number's side and on its last number's side. */
export const HANDLE = { START: 'start', END: 'end' }

/** Tapping a mark selects it; this wide invisible line around it makes the thin strokes easy to tap. */
export const MARK_HIT_STROKE = 22

/** A selected tool's Remove chip floats this far above the tool's mark. */
export const REMOVE_CHIP_ABOVE = 8

/** Keys on a focused mark that puts a factorial on it (while placing one), as tapping it does. */
export const PLACE_KEYS = ['Enter', ' ']

/** Keys on a focused handle that remove its tool (as tapping it and then Remove does). */
export const REMOVE_KEYS = ['Delete', 'Backspace']

// ---------- Brackets (parentheses, absolute value) ----------

/**
 * Space between a bracket and its neighbours (the chip or mark inside, the operator or mark outside), in em of the
 * equation's font size. Equation leaves this room around the numbers (see rangeRoom in RangeMark.jsx), RangeMark
 * draws inside it.
 */
export const BRACKET_GAP_EM = 0.18

/**
 * How far each bracket's middle bows out from its ends, in em of the equation's font size: parentheses curve,
 * the absolute value's bars are straight.
 */
export const BRACKET_BULGE_EM = {
  [TOOL.PAREN]: 0.22,
  [TOOL.ABS]: 0,
}

/**
 * Room a factorial's "!" takes after a mark (a range's bracket or roof, or the brackets of (3²)!), in em of the
 * equation's font size: the space before it and the sign itself (see .fact in Level.css).
 */
export const MARK_FACT_ROOM_EM = 0.43

/** Space (px) between a mark and a mark right inside it (√|x|, (√x + 1)), on every side. */
export const MARK_NEST_GAP = 4

/** The brackets' line thickness (the root's roof keeps its own, in CSS). */
export const BRACKET_STROKE = 3.2

/** The brackets reach this far above and below the chips they hold, so they read bigger than the numbers. */
export const BRACKET_OVERSHOOT = 3

// ---------- Square root ----------

/** Height (and width) of the √ sign, in em of the equation's font size. */
export const ROOF_SIGN_SIZE_EM = 0.6

/** Room a root's first number leaves before it for the √ sign, in em of the equation's font size. */
export const ROOF_ROOM_EM = 0.62

/** The bar sits this far above the highest covered chip (or power badge, or mark inside it). */
export const ROOF_GAP_ABOVE = 5

/** The sign's bottom tip ends this far above the bottom of the first covered chip. */
export const ROOF_TIP_INSET = 7

/** The bar reaches this far past the last covered chip (or its power badge). */
export const ROOF_OVERHANG = 3

/** With a power badge on the last covered number, the grip moves this much further right. */
export const ROOF_GRIP_POWER_SHIFT = 7

/** Where the sign's short left stroke sits, as a share of the way from its bottom tip up to the bar. */
export const ROOF_SIGN_MID = 0.42

/**
 * The √ sign's corners, from left to right: [x as a share of the sign's size, the height it sits at, a small
 * y nudge in px]. Heights: MID (the short stroke), BOTTOM (the tip), TOP (the bar). The bar then runs right.
 */
export const ROOF_HEIGHT = { MID: 'mid', BOTTOM: 'bottom', TOP: 'top' }
export const ROOF_SIGN_POINTS = [
  [0, ROOF_HEIGHT.MID, 2],
  [0.24, ROOF_HEIGHT.MID, -2],
  [0.55, ROOF_HEIGHT.BOTTOM, 0],
  [1, ROOF_HEIGHT.TOP, 0],
]

/** While dragging, the tip floats this far above the bar, and its center stays this far from the screen's sides. */
export const ROOF_TIP_ABOVE = 16
export const ROOF_TIP_EDGE = 104

/**
 * While dragging, a handle follows the pointer, but stays this far inside the nearest number it may be on, and
 * at most this far beyond the furthest one (the end handle: right of it; the start handle: left of it).
 */
export const ROOF_GRIP_MIN_INSET = 10
export const ROOF_GRIP_MAX_REACH = 66

/** A chip becomes the drop target once the pointer is past this share of its width. */
export const ROOF_TARGET_SHARE = 0.35

/**
 * Released this far away from the numbers (above / below the row, before / after the chips), a handle removes its tool.
 * BEFORE is on the side the handle comes from, AFTER on the side it reaches out to.
 */
export const ROOF_REMOVE_REACH = { Y: 56, BEFORE: 40, AFTER: 86 }

/** Keys that move a handle by one number (left / right) while it has focus. */
export const ROOF_KEYS = {
  SHORTER: 'ArrowLeft',
  LONGER: 'ArrowRight',
}

/** A new mark draws itself in, then its two handles pop in. */
export const ROOF_DRAW = {
  DURATION: 420,
  HANDLES_DELAY: 320,
  HANDLES_DURATION: 320,
  HANDLES_START_SCALE: 0.3,
}

/**
 * On release, the dragged side glides from where it was let go to its number (or back to where it was): this long
 * (ms), easing out with this power (the higher, the sooner it slows down).
 */
export const RANGE_SETTLE = { DURATION: 120, EASE_OUT_POWER: 3 }

/** On release, the grip's knob gives a little bounce. */
export const GRIP_BOUNCE = { DURATION: 260, SCALE: 1.4 }
