import { SEGMENT } from '../constants/equality.js'
import {
  MAX_RANGE_DEPTH,
  FACT_TAKING_TOOLS,
  POW_TAKING_TOOLS,
  MIN_RANGE_SPAN,
  MIN_TOOL_USES,
  RANGE_PROBLEM,
  RANGE_TOOLS,
  SAME_SPAN_ORDER,
  FACT_AFTER_POW_KEY,
  TOOL,
  TOOL_LIST,
  TOOL_ORDER,
} from '../constants/tools.js'

/*
 * The tools the player put on the equation's numbers, as saved in a route's selection:
 *   { roots: [{ from, to }], parens: [{ from, to }], abs: [{ from, to }], facts: [{ number } or { tool, from, to }] }
 *   - numbers are counted 0, 1, 2... over the equation's number segments (the current value is never one)
 *   - roots, parentheses and absolute values are "ranges" (RANGE_TOOLS): each covers numbers `from`..`to` (both
 *     included), at least MIN_RANGE_SPAN of its tool. Ranges may nest (one inside another, at most MAX_RANGE_DEPTH
 *     deep) but never cross; different tools may cover the same numbers only in SAME_SPAN_ORDER (√|x|, (√x)). A range is known by its tool and both ends (two roots can start on the same number)
 *   - a factorial goes on a number ({ number }: 3!) or on a range ({ tool, from, to }: (2 + 3)!), at most one on
 *     each. With a power (the number's own, or the one a range takes), it comes first: 3!² = 36, (2 + 3)!²; with
 *     `afterPow: true` it comes after the power instead: (3²)!, ((2 + 3)²)!. See factTargets
 * A calculated step saves the tools it used ("applied" tools): the same lists.
 * Saved data from before a tool existed has no list for it: read it through listOf().
 *
 * Every tool has a number of uses per route (level `tools.<tool>.uses`, plus any bought: see shop.js). Each placed
 * item spends one when the step is calculated; undo and clear give them back (uses are counted from the route's steps).
 *
 * A level may also have fixed tools (`level.fixedTools`, the same shape: see fixedTools.js). They're never saved
 * with the player's tools nor counted as uses; calculating adds them (withFixed). The placing functions take them as
 * `fixed`: the player's tools may nest with them but never cross them.
 *
 * A range of POW_TAKING_TOOLS ending on a number with a power may take that power (`powOut: true`): it then
 * raises the whole range, (5 + 6)², instead of the number, (5 + 6²). At most one range per number takes it.
 * The same way it may take that number's fixed factorial (`factOut: true`: the level's own, num(2), fact()): (4 + 2)!
 * instead of (4 + 2!). On a number with a power it then takes the power too, (4 + 2)!², as the "!" comes before it.
 * A range can't take a power or factorial from inside a fixed range ending on the same number (that would change
 * what the level wrote).
 *
 * All functions are pure: they return a NEW object and never change the one passed in.
 */

export const NO_TOOLS = Object.fromEntries(TOOL_ORDER.map((id) => [TOOL_LIST[id], []]))

/**
 * A range's saved form: { from, to }, plus `powOut: true` if it takes its last number's power and `factOut: true`
 * if it takes its last number's fixed factorial.
 */
const savedRange = ({ from, to, powOut, factOut }) => ({ from, to, ...(powOut && { powOut: true }), ...(factOut && { factOut: true }) })

/** A list of ranges ({ tool, from, to, powOut? }) → the tools object's range lists: { roots, parens, abs }. */
export const rangeLists = (ranges) =>
  Object.fromEntries(RANGE_TOOLS.map((tool) => [TOOL_LIST[tool], ranges.filter((range) => range.tool === tool).map(savedRange)]))

/** The level's numbers (0, 1, 2...) that have a power (a pow segment right after them). */
export function poweredNumbers(level) {
  const numbers = level.equality.flatMap((segment, i) => (segment.type === SEGMENT.NUMBER ? [i] : []))
  return numbers.flatMap((segmentIndex, n) => (level.equality[segmentIndex + 1]?.type === SEGMENT.POW ? [n] : []))
}

/** The numbers (0, 1, 2...) with a fixed factorial of their own, before any power: a range may take it (factOut). */
export const factedNumbers = (fixed) =>
  listOf(fixed, TOOL.FACT).flatMap((fact) => (!isRangeFact(fact) && !fact.afterPow ? [fact.number] : []))

/**
 * What a range of `tool` ending on number `n` can take from it, in the order its end stops are drawn (left to
 * right): { powOut, factOut }. Taking the factorial (a `facted` number: see factedNumbers) takes the power too.
 */
export function rangeTakes(tool, n, powered = [], facted = []) {
  const hasPow = powered.includes(n)
  return [
    ...(FACT_TAKING_TOOLS.includes(tool) && facted.includes(n) ? [{ powOut: hasPow, factOut: true }] : []),
    ...(POW_TAKING_TOOLS.includes(tool) && hasPow ? [{ powOut: true, factOut: false }] : []),
    { powOut: false, factOut: false },
  ]
}

/** The level's fixed tools (see fixedTools.js). */
export const fixedToolsOf = (level) => level.fixedTools ?? NO_TOOLS

/** The player's `tools` plus the level's fixed ones, for calculating and showing a step. */
export const withFixed = (level, tools) => mergeTools(fixedToolsOf(level), tools)

/** Both tools objects' items in one. */
const mergeTools = (a, b) => Object.fromEntries(TOOL_ORDER.map((id) => [TOOL_LIST[id], [...listOf(a, id), ...listOf(b, id)]]))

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

// ---------- Ranges (roots, parentheses, absolute values) ----------

const sameSpan = (a, b) => a.from === b.from && a.to === b.to
/** A range's place in SAME_SPAN_ORDER (or its own `spanRank`: the brackets of a factorial after a power, see GROUP_SPAN_RANK). */
const sameSpanRank = (range) => range.spanRank ?? SAME_SPAN_ORDER.indexOf(range.tool)

/** Outer ranges before the ones inside them: by first number, then the longest first, then SAME_SPAN_ORDER. */
export const nestOrder = (a, b) => a.from - b.from || b.to - a.to || sameSpanRank(a) - sameSpanRank(b)

/** Is range `inner` inside range `outer` (or under it, on the same numbers)? */
export const isInside = (inner, outer) =>
  inner !== outer &&
  outer.from <= inner.from &&
  inner.to <= outer.to &&
  (!sameSpan(inner, outer) || sameSpanRank(outer) < sameSpanRank(inner))

/** Every range, whatever its tool, with the tool it belongs to: [{ tool, from, to }], each before the ones inside it. */
export const rangesOf = (tools) =>
  RANGE_TOOLS.flatMap((tool) => listOf(tools, tool).map((range) => ({ tool, ...savedRange(range) }))).sort(nestOrder)

/** How many ranges of `ranges` hold `range`, plus itself: 1 = not nested. */
export const rangeDepth = (range, ranges) => 1 + ranges.filter((other) => isInside(range, other)).length

/** Why `ranges` ({ tool, from, to }) can't all be on the equation together (RANGE_PROBLEM.*), or null if they can. */
export function rangesProblem(ranges) {
  for (let i = 0; i < ranges.length; i++) {
    for (let j = i + 1; j < ranges.length; j++) {
      const [a, b] = [ranges[i], ranges[j]]
      const apart = a.to < b.from || b.to < a.from
      const nested = (a.from <= b.from && b.to <= a.to) || (b.from <= a.from && a.to <= b.to)
      if (!apart && !nested) return RANGE_PROBLEM.CROSS
      if (sameSpan(a, b) && (a.tool === b.tool || sameSpanRank(a) < 0 || sameSpanRank(b) < 0)) return RANGE_PROBLEM.SAME_SPAN
    }
  }
  if (ranges.some((range) => rangeDepth(range, ranges) > MAX_RANGE_DEPTH)) return RANGE_PROBLEM.TOO_DEEP
  if (ranges.some((range) => range.powOut && !POW_TAKING_TOOLS.includes(range.tool))) return RANGE_PROBLEM.POW_TOOL
  if (ranges.some((range) => range.factOut && !FACT_TAKING_TOOLS.includes(range.tool))) return RANGE_PROBLEM.FACT_TOOL
  const twice = (key) => {
    const list = ranges.filter((range) => range[key])
    return list.some((range, i) => list.findIndex((other) => other.to === range.to) !== i)
  }
  if (twice('powOut')) return RANGE_PROBLEM.POW_TWICE
  if (twice('factOut')) return RANGE_PROBLEM.FACT_TWICE
  return null
}

/**
 * Can the player's `tools` and the `fixed` ones be on the equation together? A player's range may not take a power
 * or factorial out of a fixed range ending on the same number.
 */
export function toolsFit(tools, fixed) {
  if (rangesProblem(rangesOf(mergeTools(fixed, tools))) !== null) return false
  const fixedRanges = rangesOf(fixed)
  return rangesOf(tools)
    .filter((range) => range.powOut || range.factOut)
    .every((taker) => !fixedRanges.some((inner) => inner.to === taker.to && isInside(inner, taker)))
}

/**
 * `tools` with tool's range `from`..`to` replaced by `range` (null: removed), each tool's list kept in order. The
 * range's factorials follow it (removed with it; one after its power only while it still takes the power), and a
 * range now taking a number's power takes it from that number's factorial after the power too.
 */
function replaceRange(tools, tool, from, to, range) {
  const others = listOf(tools, tool).filter((r) => r.from !== from || r.to !== to)
  const list = (range ? [...others, savedRange(range)] : others).sort((a, b) => a.from - b.from || b.to - a.to)
  const facts = listOf(tools, TOOL.FACT).flatMap((fact) => {
    if (range?.powOut && !isRangeFact(fact) && fact.afterPow && fact.number === range.to) return []
    if (!isRangeFact(fact) || fact.tool !== tool || fact.from !== from || fact.to !== to) return [fact]
    // Taking the number's fixed factorial, it has one already: no factorial of the player's before the power
    if (!range || (fact.afterPow && !range.powOut) || (!fact.afterPow && range.factOut)) return []
    return [savedFact({ ...fact, from: range.from, to: range.to })]
  })
  return { ...tools, [TOOL_LIST[tool]]: list, [TOOL_LIST[TOOL.FACT]]: facts }
}

/** What tool's range `from`..`to` takes from its last number now: { powOut, factOut } (see rangeTakes). */
function takenBy(tools, tool, from, to) {
  const range = listOf(tools, tool).find((r) => r.from === from && r.to === to)
  return { powOut: Boolean(range?.powOut), factOut: Boolean(range?.factOut) }
}

/** The last number a new range of `tool` starting on `from` covers at first: as few as it may cover. */
export const rangeMinEnd = (tool, from) => from + MIN_RANGE_SPAN[tool] - 1

/** The furthest number a range of `tool` ending on `to` can start on: it still covers as few as it may. */
export const rangeMaxStart = (tool, to) => to - MIN_RANGE_SPAN[tool] + 1

/** A new range of `tool` can start on `number` if, covering as few numbers as it may, it crosses no other range (fixed ones too). */
export function canPlaceRange(tools, tool, number, numberCount, fixed = NO_TOOLS) {
  const end = rangeMinEnd(tool, number)
  if (end >= numberCount) return false
  return toolsFit(replaceRange(tools, tool, null, null, { from: number, to: end }), fixed)
}

/** Puts a range of `tool` on as few numbers as it may cover, from `number` (the player then drags its end). */
export function placeRange(tools, tool, number, numberCount, fixed = NO_TOOLS) {
  if (!canPlaceRange(tools, tool, number, numberCount, fixed)) return tools
  return replaceRange(tools, tool, null, null, { from: number, to: rangeMinEnd(tool, number) })
}

/**
 * Every place tool's range `from`..`to` can end on, in order: { to, powOut, factOut }. On a number with a power
 * (`powered`: see poweredNumbers) or a fixed factorial, a range of POW_TAKING_TOOLS (FACT_TAKING_TOOLS) has more than one, in the order
 * they're drawn (see rangeTakes): taking the factorial (the bracket right after the number: (4 + 2)!), taking the
 * power (the bracket before the badge: (2 + 3)²), and taking nothing (the bracket after the badge). Places where it
 * would cross another range are left out, so there may be gaps.
 */
export function rangeEnds(tools, tool, from, to, numberCount, fixed = NO_TOOLS, powered = []) {
  const current = { to, ...takenBy(tools, tool, from, to) }
  const facted = factedNumbers(fixed)
  const ends = []
  for (let end = rangeMinEnd(tool, from); end < numberCount; end++) {
    for (const takes of rangeTakes(tool, end, powered, facted)) {
      const isCurrent = end === current.to && takes.powOut === current.powOut && takes.factOut === current.factOut
      if (isCurrent || toolsFit(replaceRange(tools, tool, from, to, { from, to: end, ...takes }), fixed)) ends.push({ to: end, ...takes })
    }
  }
  return ends
}

/** Every number tool's range `from`..`to` can start on (crossing no other range: there may be gaps), in order. */
export function rangeStarts(tools, tool, from, to, fixed = NO_TOOLS) {
  const starts = []
  const takes = takenBy(tools, tool, from, to)
  for (let start = 0; start <= rangeMaxStart(tool, to); start++) {
    if (start === from || toolsFit(replaceRange(tools, tool, from, to, { from: start, to, ...takes }), fixed)) starts.push(start)
  }
  return starts
}

/** Moves the end of tool's range `from`..`to` to `end` ({ to, powOut, factOut }), if it may end there (see rangeEnds). */
export function resizeRange(tools, tool, from, to, end, numberCount, fixed = NO_TOOLS, powered = []) {
  const ends = rangeEnds(tools, tool, from, to, numberCount, fixed, powered)
  const same = (e) => e.to === end.to && e.powOut === Boolean(end.powOut) && e.factOut === Boolean(end.factOut)
  if (!ends.some(same)) return tools
  return replaceRange(tools, tool, from, to, { from, to: end.to, powOut: end.powOut, factOut: end.factOut })
}

/** Moves the start of tool's range `from`..`to` to `newFrom`, if it may start there (see rangeStarts). */
export function moveRangeStart(tools, tool, from, to, newFrom, fixed = NO_TOOLS) {
  if (!rangeStarts(tools, tool, from, to, fixed).includes(newFrom)) return tools
  return replaceRange(tools, tool, from, to, { from: newFrom, to, ...takenBy(tools, tool, from, to) })
}

export const removeRange = (tools, tool, from, to) => replaceRange(tools, tool, from, to, null)

// ---------- Factorials ----------

/** Is factorial (or target) `fact` on a range ({ tool, from, to }), not on a number ({ number })? */
export const isRangeFact = (fact) => fact.tool !== undefined

/** A factorial's saved form: { number } or { tool, from, to }, plus `afterPow: true` if it comes after the power. */
export function savedFact(fact) {
  const on = isRangeFact(fact) ? { tool: fact.tool, from: fact.from, to: fact.to } : { number: fact.number }
  return fact.afterPow ? { ...on, afterPow: true } : on
}

/** What a factorial (or target) is on, as a key: two factorials with the same key are on the same thing. */
export const factKey = (fact) =>
  `${isRangeFact(fact) ? `${fact.tool}:${fact.from}-${fact.to}` : fact.number}${fact.afterPow ? FACT_AFTER_POW_KEY : ''}`

const sameFact = (a, b) => factKey(a) === factKey(b)

/** Does `tools` hold a factorial on `target` (see factTargets)? */
export const hasFact = (tools, target) => listOf(tools, TOOL.FACT).some((fact) => sameFact(fact, target))

/**
 * Everything a factorial could go on, with the player's `tools` and the `fixed` ones on the equation: each number
 * ({ number }) and, if it has a power of its own (`powered`, not taken by a range), after that power
 * ({ number, afterPow: true }); each range ({ tool, from, to }) and, if it takes a power, after that power.
 */
export function factTargets(tools, numberCount, fixed = NO_TOOLS, powered = []) {
  const ranges = rangesOf(mergeTools(fixed, tools))
  const taken = new Set(ranges.filter((range) => range.powOut).map((range) => range.to))
  const onNumbers = Array.from({ length: numberCount }, (_, number) => [
    { number },
    ...(powered.includes(number) && !taken.has(number) ? [{ number, afterPow: true }] : []),
  ])
  // A range taking its number's fixed factorial has one before its power already
  const onRanges = ranges.map(({ tool, from, to, powOut, factOut }) => [
    ...(factOut ? [] : [{ tool, from, to }]),
    ...(powOut ? [{ tool, from, to, afterPow: true }] : []),
  ])
  return [...onNumbers, ...onRanges].flat()
}

/** The targets (see factTargets) with no factorial yet, the player's or a fixed one. */
export const openFactTargets = (tools, numberCount, fixed = NO_TOOLS, powered = []) =>
  factTargets(tools, numberCount, fixed, powered).filter((target) => !hasFact(tools, target) && !hasFact(fixed, target))

export const canPlaceFact = (tools, target, numberCount, fixed = NO_TOOLS, powered = []) =>
  openFactTargets(tools, numberCount, fixed, powered).some((open) => sameFact(open, target))

export function placeFact(tools, target, numberCount, fixed = NO_TOOLS, powered = []) {
  if (!canPlaceFact(tools, target, numberCount, fixed, powered)) return tools
  return { ...tools, facts: [...listOf(tools, TOOL.FACT), savedFact(target)] }
}

export const removeFact = (tools, target) => ({ ...tools, facts: listOf(tools, TOOL.FACT).filter((fact) => !sameFact(fact, target)) })

/** Can range tool `id` start on `number` now, or can a factorial go on `number` itself? */
export function canPlaceTool(tools, id, number, numberCount, fixed = NO_TOOLS, powered = []) {
  if (RANGE_TOOLS.includes(id)) return canPlaceRange(tools, id, number, numberCount, fixed)
  return canPlaceFact(tools, { number }, numberCount, fixed, powered)
}

/** How many places tool `id` could go on now: numbers a range can start on, or open factorial targets. */
export function placesFor(tools, id, numberCount, fixed = NO_TOOLS, powered = []) {
  if (id === TOOL.FACT) return openFactTargets(tools, numberCount, fixed, powered).length
  return Array.from({ length: numberCount }, (_, n) => n).filter((n) => canPlaceRange(tools, id, n, numberCount, fixed)).length
}

// ---------- Saved data ----------

/** Placed tools → applied tools, for calculating and for the saved step: every tool's list, even an empty one. */
export const applyTools = (tools) => Object.fromEntries(TOOL_ORDER.map((id) => [TOOL_LIST[id], listOf(tools, id)]))

/** Keeps only the saved tools that still fit the level (the level data may have changed), and none crossing its fixed ones. */
export function sanitizeTools(level, tools, numberCount) {
  const inRange = (n) => Number.isInteger(n) && n >= 0 && n < numberCount
  const fixed = fixedToolsOf(level)
  const powered = poweredNumbers(level)
  const facted = factedNumbers(fixed)

  // Ranges of the tools the level offers, each long enough; then each one that still fits with the ones kept before it.
  const ranges = RANGE_TOOLS.filter((tool) => level.tools?.[tool] && Array.isArray(tools?.[TOOL_LIST[tool]]))
    .flatMap((tool) =>
      listOf(tools, tool)
        .filter((r) => inRange(r?.from) && inRange(r?.to) && r.to >= rangeMinEnd(tool, r.from))
        // Taking only what's there to take (see rangeTakes)
        .map(({ from, to, powOut, factOut }) => {
          const takes = { powOut: powOut === true, factOut: factOut === true }
          const valid = rangeTakes(tool, to, powered, facted).some((t) => t.powOut === takes.powOut && t.factOut === takes.factOut)
          return { tool, from, to, ...(valid ? takes : { powOut: false, factOut: false }) }
        }),
    )
    .sort(nestOrder)
  const kept = ranges.reduce((list, range) => (toolsFit(rangeLists([...list, range]), fixed) ? [...list, range] : list), [])

  // Factorials on what's still there (see factTargets), one on each, and only if the level offers them
  const open = openFactTargets(rangeLists(kept), numberCount, fixed, powered)
  const facts = level.tools?.[TOOL.FACT]
    ? listOf(tools, TOOL.FACT)
        .filter((fact) => fact && typeof fact === 'object' && open.some((target) => sameFact(target, fact)))
        .filter((fact, i, list) => list.findIndex((other) => sameFact(other, fact)) === i)
        .map(savedFact)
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
