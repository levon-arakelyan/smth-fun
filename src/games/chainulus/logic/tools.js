import { DEFAULT_OPTION_INDEX } from '../constants/equality.js'
import { MIN_POWER, MIN_RANGE_SPAN, MIN_TOOL_USES, RANGE_TOOLS, TOOL, TOOL_LIST, TOOL_ORDER } from '../constants/tools.js'

/*
 * The tools the player put on the equation's numbers, as saved in a route's selection:
 *   { roots: [{ from, to }], parens: [{ from, to }], powers: [{ number, exponentIndex }] }
 *   - numbers are counted 0, 1, 2... over the equation's number segments (the current value is never one)
 *   - roots and parentheses are "ranges": each covers numbers `from`..`to` (both included), at least
 *     MIN_RANGE_SPAN of its tool; no two ranges overlap, whatever their tool
 *   - a number has at most one power; `exponentIndex` points into the level's `tools.power.exponents`
 * A calculated step saves the tools it used with the actual exponents ("applied" tools):
 *   { roots: [{ from, to }], parens: [{ from, to }], powers: [{ number, exponent }] }
 * Saved data from before parentheses has no `parens`: read it through listOf().
 *
 * Every tool has a number of uses per route (level `tools.<tool>.uses`, plus any bought: see shop.js). Each placed
 * item spends one when the step is calculated; undo and clear give them back (uses are counted from the route's steps).
 *
 * All functions are pure: they return a NEW object and never change the one passed in.
 */

export const NO_TOOLS = { roots: [], parens: [], powers: [] }

/** Tool ids the level offers, in toolbox order. */
export const levelToolIds = (level) => TOOL_ORDER.filter((id) => level.tools?.[id])

/** The placed (or applied) items of tool `id`. */
export const listOf = (tools, id) => tools?.[TOOL_LIST[id]] ?? []

/** How many of tool `id` a tools object holds (placed or applied). */
const countOf = (tools, id) => listOf(tools, id).length

/** How many of each tool a tools object holds: { [toolId]: count }. */
export const toolCounts = (tools) => Object.fromEntries(TOOL_ORDER.map((id) => [id, countOf(tools, id)]))

/**
 * Uses of `id` left on the route: the level's uses plus `extra` (bought for every route of the level), minus the
 * calculated steps' and the currently placed ones.
 */
export function usesLeft(level, steps, placed, id, extra = 0) {
  const total = (level.tools?.[id]?.uses ?? 0) + extra
  const spent = steps.reduce((sum, step) => sum + countOf(step.tools ?? NO_TOOLS, id), 0)
  return total - spent - countOf(placed, id)
}

// ---------- Ranges (roots, parentheses) ----------

/** Every range, whatever its tool, with the tool it belongs to: [{ tool, from, to }], ordered by `from`. */
export const rangesOf = (tools) =>
  RANGE_TOOLS.flatMap((tool) => listOf(tools, tool).map(({ from, to }) => ({ tool, from, to }))).sort((a, b) => a.from - b.from)

const rangeAt = (tools, number) => rangesOf(tools).find((range) => range.from <= number && number <= range.to)

/** The last number a new range of `tool` starting on `from` covers at first: as few as it may cover. */
export const rangeMinEnd = (tool, from) => from + MIN_RANGE_SPAN[tool] - 1

/** A new range of `tool` can start on `number` if the numbers it covers at first are free of other ranges. */
export function canPlaceRange(tools, tool, number, numberCount) {
  const end = rangeMinEnd(tool, number)
  if (end >= numberCount) return false
  for (let n = number; n <= end; n++) if (rangeAt(tools, n)) return false
  return true
}

/** Puts a range of `tool` on as few numbers as it may cover, from `number` (the player then drags its end). */
export function placeRange(tools, tool, number, numberCount) {
  if (!canPlaceRange(tools, tool, number, numberCount)) return tools
  const list = [...listOf(tools, tool), { from: number, to: rangeMinEnd(tool, number) }].sort((a, b) => a.from - b.from)
  return { ...tools, [TOOL_LIST[tool]]: list }
}

/** The furthest number the range starting at `from` can reach: right before the next range, or the last number. */
export function rangeEndLimit(tools, from, numberCount) {
  const next = rangesOf(tools).find((range) => range.from > from)
  return next ? next.from - 1 : numberCount - 1
}

/** Moves the end of `tool`'s range starting at `from` to `to` (kept between its smallest end and its limit). */
export function resizeRange(tools, tool, from, to, numberCount) {
  const end = Math.min(Math.max(to, rangeMinEnd(tool, from)), rangeEndLimit(tools, from, numberCount))
  return { ...tools, [TOOL_LIST[tool]]: listOf(tools, tool).map((range) => (range.from === from ? { ...range, to: end } : range)) }
}

export const removeRange = (tools, tool, from) => ({
  ...tools,
  [TOOL_LIST[tool]]: listOf(tools, tool).filter((range) => range.from !== from),
})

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

/** Can tool `id` go on `number` now? */
export const canPlaceTool = (tools, id, number, numberCount) =>
  RANGE_TOOLS.includes(id) ? canPlaceRange(tools, id, number, numberCount) : canPlacePower(tools, number)

// ---------- Saved data ----------

/** Placed tools → applied tools (actual exponents), for calculating and for the saved step. */
export const applyTools = (level, tools) => ({
  roots: listOf(tools, TOOL.ROOT),
  parens: listOf(tools, TOOL.PAREN),
  powers: tools.powers.map(({ number, exponentIndex }) => ({ number, exponent: level.tools.power.exponents[exponentIndex] })),
})

/** Keeps only the saved tools that still fit the level (the level data may have changed). */
export function sanitizeTools(level, tools, numberCount) {
  const inRange = (n) => Number.isInteger(n) && n >= 0 && n < numberCount

  // Ranges of the tools the level offers, each long enough; then drop any that overlaps the one before it.
  const ranges = RANGE_TOOLS.filter((tool) => level.tools?.[tool] && Array.isArray(tools?.[TOOL_LIST[tool]]))
    .flatMap((tool) =>
      listOf(tools, tool)
        .filter((r) => inRange(r?.from) && inRange(r?.to) && r.to >= rangeMinEnd(tool, r.from))
        .map(({ from, to }) => ({ tool, from, to })),
    )
    .sort((a, b) => a.from - b.from)
  const kept = ranges.filter((range, i) => i === 0 || ranges[i - 1].to < range.from)
  const rangeList = (tool) => kept.filter((range) => range.tool === tool).map(({ from, to }) => ({ from, to }))

  let powers = []
  const exponents = level.tools?.[TOOL.POWER]?.exponents ?? []
  if (Array.isArray(tools?.powers)) {
    powers = tools.powers
      .filter((p) => inRange(p?.number) && Number.isInteger(p.exponentIndex) && p.exponentIndex >= 0 && p.exponentIndex < exponents.length)
      .filter((p, i, list) => list.findIndex((other) => other.number === p.number) === i)
      .map(({ number, exponentIndex }) => ({ number, exponentIndex }))
  }
  return { roots: rangeList(TOOL.ROOT), parens: rangeList(TOOL.PAREN), powers }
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
