import { DEFAULT_OPTION_INDEX } from '../constants/equality.js'
import { MIN_POWER, MIN_TOOL_USES, TOOL, TOOL_ORDER } from '../constants/tools.js'

/*
 * The tools the player put on the equation's numbers, as saved in a route's selection:
 *   { roots: [{ from, to }], powers: [{ number, exponentIndex }] }
 *   - numbers are counted 0, 1, 2... over the equation's number segments (the current value is never one)
 *   - a root covers numbers `from`..`to` (both included); roots never overlap
 *   - a number has at most one power; `exponentIndex` points into the level's `tools.power.exponents`
 * A calculated step saves the tools it used with the actual exponents ("applied" tools):
 *   { roots: [{ from, to }], powers: [{ number, exponent }] }
 *
 * Every tool has a number of uses per route (level `tools.<tool>.uses`, plus any bought: see shop.js). Each placed root / power spends one
 * when the step is calculated; undo and clear give them back (uses are counted from the route's steps).
 *
 * All functions are pure: they return a NEW object and never change the one passed in.
 */

export const NO_TOOLS = { roots: [], powers: [] }

/** Tool ids the level offers, in toolbox order. */
export const levelToolIds = (level) => TOOL_ORDER.filter((id) => level.tools?.[id])

/** How many of `tool` a tools object holds (placed or applied). */
const countOf = (tools, id) => (id === TOOL.ROOT ? tools.roots.length : tools.powers.length)

/**
 * Uses of `id` left on the route: the level's uses plus `extra` (bought for every route of the level), minus the
 * calculated steps' and the currently placed ones.
 */
export function usesLeft(level, steps, placed, id, extra = 0) {
  const total = (level.tools?.[id]?.uses ?? 0) + extra
  const spent = steps.reduce((sum, step) => sum + countOf(step.tools ?? NO_TOOLS, id), 0)
  return total - spent - countOf(placed, id)
}

// ---------- Roots ----------

const rootAt = (tools, number) => tools.roots.find((root) => root.from <= number && number <= root.to)

/** A new root can start on a number that isn't under another root. */
export const canPlaceRoot = (tools, number) => !rootAt(tools, number)

/** Puts a root over just `number` (the player then drags its end to the last number). */
export function placeRoot(tools, number) {
  if (!canPlaceRoot(tools, number)) return tools
  const roots = [...tools.roots, { from: number, to: number }].sort((a, b) => a.from - b.from)
  return { ...tools, roots }
}

/** The furthest number the root starting at `from` can reach: right before the next root, or the last number. */
export function rootEndLimit(tools, from, numberCount) {
  const next = tools.roots.find((root) => root.from > from)
  return next ? next.from - 1 : numberCount - 1
}

/** Moves the end of the root starting at `from` to `to` (kept between `from` and its limit). */
export function resizeRoot(tools, from, to, numberCount) {
  const end = Math.min(Math.max(to, from), rootEndLimit(tools, from, numberCount))
  return { ...tools, roots: tools.roots.map((root) => (root.from === from ? { ...root, to: end } : root)) }
}

export const removeRoot = (tools, from) => ({ ...tools, roots: tools.roots.filter((root) => root.from !== from) })

// ---------- Powers ----------

export const powerOf = (tools, number) => tools.powers.find((power) => power.number === number) ?? null

export const canPlacePower = (tools, number) => !powerOf(tools, number)

export function placePower(tools, number) {
  if (!canPlacePower(tools, number)) return tools
  return { ...tools, powers: [...tools.powers, { number, exponentIndex: DEFAULT_OPTION_INDEX }] }
}

export const setPowerExponent = (tools, number, exponentIndex) => ({
  ...tools,
  powers: tools.powers.map((power) => (power.number === number ? { ...power, exponentIndex } : power)),
})

export const removePower = (tools, number) => ({ ...tools, powers: tools.powers.filter((p) => p.number !== number) })

// ---------- Saved data ----------

/** Placed tools → applied tools (actual exponents), for calculating and for the saved step. */
export const applyTools = (level, tools) => ({
  roots: tools.roots,
  powers: tools.powers.map(({ number, exponentIndex }) => ({ number, exponent: level.tools.power.exponents[exponentIndex] })),
})

/** Keeps only the saved tools that still fit the level (the level data may have changed). */
export function sanitizeTools(level, tools, numberCount) {
  const inRange = (n) => Number.isInteger(n) && n >= 0 && n < numberCount

  let roots = []
  if (level.tools?.[TOOL.ROOT] && Array.isArray(tools?.roots)) {
    const sorted = tools.roots.filter((r) => inRange(r?.from) && inRange(r?.to) && r.from <= r.to).sort((a, b) => a.from - b.from)
    // Drop any root that overlaps the one before it.
    roots = sorted.filter((root, i) => i === 0 || sorted[i - 1].to < root.from).map(({ from, to }) => ({ from, to }))
  }

  let powers = []
  const exponents = level.tools?.[TOOL.POWER]?.exponents ?? []
  if (Array.isArray(tools?.powers)) {
    powers = tools.powers
      .filter((p) => inRange(p?.number) && Number.isInteger(p.exponentIndex) && p.exponentIndex >= 0 && p.exponentIndex < exponents.length)
      .filter((p, i, list) => list.findIndex((other) => other.number === p.number) === i)
      .map(({ number, exponentIndex }) => ({ number, exponentIndex }))
  }
  return { roots, powers }
}

/** Problems with a level's `tools` config (empty = valid). */
export function validateTools(tools) {
  if (tools == null) return []
  const errors = []
  for (const [id, config] of Object.entries(tools)) {
    if (!TOOL_ORDER.includes(id)) {
      errors.push(`unknown tool "${id}"`)
      continue
    }
    if (!Number.isInteger(config?.uses) || config.uses < MIN_TOOL_USES) {
      errors.push(`\`tools.${id}.uses\` must be an integer of at least ${MIN_TOOL_USES}`)
    }
    if (id === TOOL.POWER) {
      const exponents = config?.exponents
      if (!Array.isArray(exponents) || exponents.length === 0) errors.push('`tools.power.exponents` needs at least one exponent')
      else if (!exponents.every((e) => Number.isInteger(e) && e >= MIN_POWER)) {
        errors.push(`\`tools.power.exponents\` must be integers of at least ${MIN_POWER}`)
      }
    }
  }
  return errors
}
