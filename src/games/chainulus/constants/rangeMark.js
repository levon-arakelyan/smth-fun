// Drawing and dragging of the marks of range tools over the numbers they cover (see components/RangeMark.jsx):
// the square root's "roof" and the parentheses. Both are dragged by the same grip, so the ROOF_* drag and
// motion values below apply to both. Sizes are in px unless they say otherwise.
import { TOOL } from './tools.js'

/** Texts of each range tool's mark (keys in chainulus.json). */
export const RANGE_TEXT = {
  [TOOL.ROOT]: { remove: 'tools.removeRoot', resize: 'tools.resizeRoot', end: 'tools.rootEnd' },
  [TOOL.PAREN]: { remove: 'tools.removeParen', resize: 'tools.resizeParen', end: 'tools.parenEnd' },
}

// ---------- Parentheses ----------

/** Each bracket sits this far outside its chip (the closing one: outside the last chip's power badge, if any). */
export const PAREN_GAP = 2

/** How far each bracket's middle bows out from its ends, in em of the equation's font size. */
export const PAREN_BULGE_EM = 0.16

/** The brackets' ends sit this far inside the chips' top and bottom. */
export const PAREN_INSET_Y = 4

// ---------- Square root ----------

/** Height (and width) of the √ sign, in em of the equation's font size. */
export const ROOF_SIGN_SIZE_EM = 0.6

/** The bar sits this far above the highest covered chip (or power badge). */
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

/** While dragging, the grip follows the pointer, but stays between the first chip + this and the last chip + this. */
export const ROOF_GRIP_MIN_INSET = 10
export const ROOF_GRIP_MAX_REACH = 66

/** A chip becomes the drop target once the pointer is past this share of its width. */
export const ROOF_TARGET_SHARE = 0.35

/** Released this far away from the numbers (above / below the row, before / after the chips), nothing changes. */
export const ROOF_NOWHERE = { Y: 56, BEFORE: 40, AFTER: 86 }

/** Keys that move the roof's end by one number while its grip has focus. */
export const ROOF_KEYS = {
  SHORTER: 'ArrowLeft',
  LONGER: 'ArrowRight',
}

/** A new roof draws itself in, then its grip and remove button pop in. */
export const ROOF_DRAW = {
  DURATION: 420,
  HANDLES_DELAY: 320,
  HANDLES_DURATION: 320,
  HANDLES_START_SCALE: 0.3,
}

/** On release, the grip's knob gives a little bounce. */
export const GRIP_BOUNCE = { DURATION: 260, SCALE: 1.4 }
