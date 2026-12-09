import { GUIDE_TARGET_ATTR } from '../constants/guide.js'

/**
 * Marks an element as something a guide step can point at. Spread it on the element:
 *   <button {...guideTarget('my-game.confirm')}>
 * With no id it adds nothing, so it can be passed along optionally.
 */
export const guideTarget = (id) => (id ? { [GUIDE_TARGET_ATTR]: id } : {})

/** A step's target: one id, or several (e.g. the same control in the wide and the small layout). */
const idsOf = (target) => (Array.isArray(target) ? target : [target])

/** CSS selector matching any of the target's elements. */
export const guideSelector = (target) =>
  idsOf(target)
    .map((id) => `[${GUIDE_TARGET_ATTR}="${CSS.escape(id)}"]`)
    .join(',')

/** Laid out on screen (not display: none, as the other layout's controls are). */
const isShown = (el) => {
  const rect = el.getBoundingClientRect()
  return rect.width > 0 || rect.height > 0
}

/** The first shown element marked with one of the target's ids (in their order), or null. */
export function findGuideTarget(target) {
  for (const id of idsOf(target)) {
    const shown = [...document.querySelectorAll(guideSelector(id))].find(isShown)
    if (shown) return shown
  }
  return null
}

/**
 * The box to highlight for a step: its target's first shown element, or with `all`, one box around every shown
 * element of all its ids (e.g. a group of options). Null if none is on screen.
 */
export function guideTargetRect(target, all = false) {
  if (!all) return findGuideTarget(target)?.getBoundingClientRect() ?? null
  const rects = [...document.querySelectorAll(guideSelector(target))].filter(isShown).map((el) => el.getBoundingClientRect())
  if (rects.length === 0) return null
  const left = Math.min(...rects.map((r) => r.left))
  const top = Math.min(...rects.map((r) => r.top))
  const right = Math.max(...rects.map((r) => r.right))
  const bottom = Math.max(...rects.map((r) => r.bottom))
  return { left, top, width: right - left, height: bottom - top }
}

/** Is any of the target's elements on screen? (For a step's `skip`.) */
export const isGuideTargetShown = (target) => findGuideTarget(target) !== null
