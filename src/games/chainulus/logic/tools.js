import { MIN_RANGE_SPAN, MIN_TOOL_USES, RANGE_TOOLS, TOOL, TOOL_LIST, TOOL_ORDER } from '../constants/tools.js'

/*
 * The tools the player put on the equation's numbers, as saved in a route's selection:
 *   { roots: [{ from, to }], parens: [{ from, to }], abs: [{ from, to }], facts: [{ number }] }
 *   - numbers are counted 0, 1, 2... over the equation's number segments (the current value is never one)
 *   - roots, parentheses and absolute values are "ranges" (RANGE_TOOLS): each covers numbers `from`..`to` (both
 *     included), at least MIN_RANGE_SPAN of its tool; no two ranges overlap, whatever their tool
 *   - a number has at most one factorial; with a power (a pow segment of the level) too, the factorial comes
 *     first: 3!² = 36
 * A calculated step saves the tools it used ("applied" tools): the same lists.
 * Saved data from before a tool existed has no list for it: read it through listOf().
 *
 * Every tool has a number of uses per route (level `tools.<tool>.uses`, plus any bought: see shop.js). Each placed
 * item spends one when the step is calculated; undo and clear give them back (uses are counted from the route's steps).
 *
 * All functions are pure: they return a NEW object and never change the one passed in.
 */

export const NO_TOOLS = Object.fromEntries(TOOL_ORDER.map((id) => [TOOL_LIST[id], []]))

/** A list of ranges ({ tool, from, to }) → the tools object's range lists, each as { from, to } only: { roots, parens, abs }. */
export const rangeLists = (ranges) =>
  Object.fromEntries(
    RANGE_TOOLS.map((tool) => [TOOL_LIST[tool], ranges.filter((range) => range.tool === tool).map(({ from, to }) => ({ from, to }))]),
  )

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

/** The nearest number the range starting at `from` can start on: right after the range before it, or the first number. */
export function rangeStartLimit(tools, from) {
  const before = rangesOf(tools).filter((range) => range.from < from).at(-1)
  return before ? before.to + 1 : 0
}

/** The furthest number a range of `tool` ending on `to` can start on: it still covers as few as it may. */
export const rangeMaxStart = (tool, to) => to - MIN_RANGE_SPAN[tool] + 1

/** Moves the start of `tool`'s range starting at `from` to `start` (kept between its start limit and its max start). */
export function moveRangeStart(tools, tool, from, start) {
  const range = listOf(tools, tool).find((r) => r.from === from)
  if (!range) return tools
  const newFrom = Math.min(Math.max(start, rangeStartLimit(tools, from)), rangeMaxStart(tool, range.to))
  const list = listOf(tools, tool)
    .map((r) => (r.from === from ? { ...r, from: newFrom } : r))
    .sort((a, b) => a.from - b.from)
  return { ...tools, [TOOL_LIST[tool]]: list }
}

export const removeRange = (tools, tool, from) => ({
  ...tools,
  [TOOL_LIST[tool]]: listOf(tools, tool).filter((range) => range.from !== from),
})

// ---------- Factorials ----------

export const hasFact = (tools, number) => listOf(tools, TOOL.FACT).some((fact) => fact.number === number)

export const canPlaceFact = (tools, number) => !hasFact(tools, number)

export function placeFact(tools, number) {
  if (!canPlaceFact(tools, number)) return tools
  return { ...tools, facts: [...listOf(tools, TOOL.FACT), { number }] }
}

export const removeFact = (tools, number) => ({ ...tools, facts: listOf(tools, TOOL.FACT).filter((f) => f.number !== number) })

/** Can tool `id` go on `number` now? */
export function canPlaceTool(tools, id, number, numberCount) {
  if (RANGE_TOOLS.includes(id)) return canPlaceRange(tools, id, number, numberCount)
  return canPlaceFact(tools, number)
}

// ---------- Saved data ----------

/** Placed tools → applied tools, for calculating and for the saved step: every tool's list, even an empty one. */
export const applyTools = (tools) => Object.fromEntries(TOOL_ORDER.map((id) => [TOOL_LIST[id], listOf(tools, id)]))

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

  // At most one factorial per number, and only if the level offers it
  const facts = level.tools?.[TOOL.FACT]
    ? listOf(tools, TOOL.FACT)
        .filter((f) => inRange(f?.number))
        .filter((f, i, list) => list.findIndex((other) => other.number === f.number) === i)
        .map(({ number }) => ({ number }))
    : []
  return { ...rangeLists(kept), facts }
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
  }
  return errors
}
