import { MAX_EVALUATIONS, SOLVER_GAVE_UP } from '../constants/solver.js'
import { RANGE_TOOLS, TOOL, TOOL_LIST, TOOL_ORDER } from '../constants/tools.js'
import { choicesFor, evaluate, numberSegments } from './equality.js'
import { NO_TOOLS, applyTools, rangeMinEnd, toolCounts } from './tools.js'

/*
 * Finds a shortest way to a level's goal, so the game can play its next step for the player (and so
 * scripts/chainulus/check-levels.mjs can check every level's `minSteps`).
 *
 * A state is the current value plus the tool uses left: { value, [toolId]: uses left }. A move is one CONFIRM: an
 * option for every segment plus the tools placed on the numbers. The search goes breadth first, so the first
 * time it reaches the goal it has done so in the fewest steps.
 *
 * Results:
 *   { steps, move }   steps = fewest steps to the goal from the state (≥ 1); move = the first of them, as a
 *                     route selection: { options: [option index per segment], tools: placed tools (tools.js) }
 *   null              the goal can't be reached from the state
 *   SOLVER_GAVE_UP    the level has too many possible moves to search (see MAX_EVALUATIONS)
 */

class GaveUp extends Error {}

/** Every list made by picking one item from each of `lists` (in order). */
function product(lists) {
  return lists.reduce((combos, list) => combos.flatMap((combo) => list.map((item) => [...combo, item])), [[]])
}

/**
 * Every way to put non-overlapping ranges (roots, parentheses) on numbers `from`..`count - 1`, at most
 * `max[tool]` of each range tool the level offers: lists of { tool, from, to }.
 */
function rangeSets(count, max, from = 0) {
  if (from >= count) return [[]]
  // Number `from` starts no range (go on with the next), or a range starts on it and ends on some `to`.
  const sets = rangeSets(count, max, from + 1)
  for (const tool of RANGE_TOOLS) {
    if (!(max[tool] > 0)) continue
    const fewer = { ...max, [tool]: max[tool] - 1 }
    for (let to = rangeMinEnd(tool, from); to < count; to++) {
      for (const rest of rangeSets(count, fewer, to + 1)) sets.push([{ tool, from, to }, ...rest])
    }
  }
  return sets
}

/** A list of ranges → the tools object's lists ({ roots, parens }). */
const rangeLists = (ranges) =>
  Object.fromEntries(
    RANGE_TOOLS.map((tool) => [TOOL_LIST[tool], ranges.filter((range) => range.tool === tool).map(({ from, to }) => ({ from, to }))]),
  )

/** Every way to raise at most `max` of numbers `from`..`count - 1` to one of `exponentCount` exponents. */
function powerSets(count, exponentCount, max, from = 0) {
  if (from >= count || max === 0) return [[]]
  const sets = powerSets(count, exponentCount, max, from + 1)
  for (let exponentIndex = 0; exponentIndex < exponentCount; exponentIndex++) {
    for (const rest of powerSets(count, exponentCount, max - 1, from + 1)) sets.push([{ number: from, exponentIndex }, ...rest])
  }
  return sets
}

/** Every move that needs at most `uses` of each tool, ready to calculate. Throws GaveUp if there are too many. */
function buildMoves(level, uses) {
  const optionCombos = product(level.equality.map((segment) => segment.options.map((_, i) => i)))
  const count = numberSegments(level.equality).length
  const rangeMax = Object.fromEntries(RANGE_TOOLS.map((tool) => [tool, level.tools?.[tool] ? uses[tool] : 0]))
  const ranges = rangeSets(count, rangeMax)
  const exponents = level.tools?.[TOOL.POWER]?.exponents ?? []
  const powers = exponents.length > 0 ? powerSets(count, exponents.length, uses[TOOL.POWER]) : [[]]
  if (optionCombos.length * ranges.length * powers.length > MAX_EVALUATIONS) throw new GaveUp()

  const toolSets = ranges.flatMap((r) => powers.map((p) => ({ ...rangeLists(r), powers: p })))
  return optionCombos.flatMap((options) => {
    const choices = choicesFor(level, { options })
    return toolSets.map((tools) => {
      const used = toolCounts(tools)
      return {
        options,
        choices,
        tools,
        used,
        applied: TOOL_ORDER.some((id) => used[id] > 0) ? applyTools(level, tools) : NO_TOOLS,
      }
    })
  })
}

/** A state's value and tool uses left, as a key. */
const stateKey = (state) => [state.value, ...TOOL_ORDER.map((id) => state[id])].join(':')

/**
 * The fewest steps from `value` to the level's goal, with `uses` ({ [toolId]: uses left }) tool uses left, and
 * the first move of such a way. See the results at the top of this file.
 */
export function findNextMove(level, value, uses) {
  try {
    return search(level, value, uses)
  } catch (error) {
    if (error instanceof GaveUp) return SOLVER_GAVE_UP
    throw error
  }
}

function search(level, value, uses) {
  const moves = buildMoves(level, uses)
  let evaluations = 0

  // What each value can become: the different results (with the tool uses they need), calculated once per value.
  const outcomesCache = new Map()
  function outcomes(from) {
    if (outcomesCache.has(from)) return outcomesCache.get(from)
    evaluations += moves.length
    if (evaluations > MAX_EVALUATIONS) throw new GaveUp()
    const seen = new Map()
    for (const move of moves) {
      const result = evaluate(from, level, move.choices, move.applied)
      if ('error' in result) continue
      // The outcome's tool counts are the uses it spends
      const outcome = { value: result.value, ...move.used, move }
      const key = stateKey(outcome)
      if (!seen.has(key)) seen.set(key, outcome)
    }
    const list = [...seen.values()]
    outcomesCache.set(from, list)
    return list
  }

  const start = { value, ...Object.fromEntries(TOOL_ORDER.map((id) => [id, uses[id] ?? 0])) }
  // state key → { parent key, the move that led here }
  const reached = new Map([[stateKey(start), null]])
  const queue = [start]
  for (let head = 0; head < queue.length; head++) {
    const state = queue[head]
    for (const outcome of outcomes(state.value)) {
      if (TOOL_ORDER.some((id) => outcome[id] > state[id])) continue
      const next = { value: outcome.value, ...Object.fromEntries(TOOL_ORDER.map((id) => [id, state[id] - outcome[id]])) }
      const key = stateKey(next)
      if (reached.has(key)) continue
      reached.set(key, { parent: stateKey(state), move: outcome.move })
      if (next.value === level.goal) return firstMove(reached, key)
      queue.push(next)
    }
  }
  return null
}

/** Walks back from the goal state to the start: the number of steps, and the first move. */
function firstMove(reached, goalKey) {
  let steps = 0
  let link = reached.get(goalKey)
  for (;;) {
    steps++
    const before = reached.get(link.parent)
    if (before === null) break
    link = before
  }
  return { steps, move: { options: link.move.options, tools: link.move.tools } }
}

/** The tool uses a level starts every route with (before any bought ones). */
export const levelUses = (level) => Object.fromEntries(TOOL_ORDER.map((id) => [id, level.tools?.[id]?.uses ?? 0]))
