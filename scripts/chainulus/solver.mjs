// The shortest-way search, for building levels (not part of the game): check-levels.mjs uses it to check every
// level's `minSteps` and to write each level's first step (data/firstSteps.generated.js, the "First step" help).

/**
 * The most equations one search may calculate. A level with many numbers and tools has a huge number of
 * possible moves; past this the search gives up (returns SOLVER_GAVE_UP).
 */
export const MAX_EVALUATIONS = 800000

/** Returned when the search was too big to finish (see MAX_EVALUATIONS). */
export const SOLVER_GAVE_UP = 'gaveUp'

import { RANGE_TOOLS, TOOL, TOOL_ORDER } from '../../src/games/chainulus/constants/tools.js'
import { choicesFor, evaluate, numberSegments } from '../../src/games/chainulus/logic/equality.js'
import {
  NO_TOOLS,
  applyTools,
  factedNumbers,
  fixedToolsOf,
  openFactTargets,
  poweredNumbers,
  rangeLists,
  rangeMinEnd,
  rangeTakes,
  savedFact,
  toolCounts,
  toolsFit,
} from '../../src/games/chainulus/logic/tools.js'

/*
 * Finds a shortest way to a level's goal.
 *
 * A state is the current value plus the tool uses left: { value, [toolId]: uses left }. A move is one CONFIRM: an
 * option for every segment (operators, numbers, exponents) plus the tools placed on the numbers (nested with the level's
 * fixed tools at most, never crossing them; calculating adds those). The search goes breadth first, so the first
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

/** Every way to pick at most `max` items of `items` (keeping their order). */
function subsets(items, max, from = 0) {
  if (max === 0 || from >= items.length) return [[]]
  const without = subsets(items, max, from + 1)
  const withIt = subsets(items, max - 1, from + 1).map((rest) => [items[from], ...rest])
  return [...without, ...withIt]
}

/**
 * Every way to put ranges (roots, parentheses, absolute values) on the `count` numbers, at most `max[tool]` of each
 * range tool the level offers, that may be there together with the `fixed` ranges (nested, never crossing): lists
 * of { tool, from, to, powOut?, factOut? }. A range ending on a `powered` number may also take its power, and on a
 * number with a fixed factorial that factorial (see rangeTakes).
 */
function rangeSets(count, max, fixed, powered) {
  const facted = factedNumbers(fixed)
  const perTool = RANGE_TOOLS.map((tool) => {
    const spans = []
    for (let from = 0; from < count; from++) {
      for (let to = rangeMinEnd(tool, from); to < count; to++) {
        rangeTakes(tool, to, powered, facted).forEach((takes) => spans.push({ tool, from, to, ...takes }))
      }
    }
    return subsets(spans, max[tool] ?? 0)
  })
  // Too many to even list: stop before building them
  if (perTool.reduce((total, sets) => total * sets.length, 1) > MAX_EVALUATIONS) throw new GaveUp()
  return product(perTool)
    .map((sets) => sets.flat())
    .filter((ranges) => toolsFit(rangeLists(ranges), fixed))
}

/** Every move that needs at most `uses` of each tool, ready to calculate. Throws GaveUp if there are too many. */
function buildMoves(level, uses) {
  const optionCombos = product(level.equality.map((segment) => segment.options.map((_, i) => i)))
  const count = numberSegments(level.equality).length
  const fixed = fixedToolsOf(level)
  const powered = poweredNumbers(level)
  const rangeMax = Object.fromEntries(RANGE_TOOLS.map((tool) => [tool, level.tools?.[tool] ? uses[tool] : 0]))
  const ranges = rangeSets(count, rangeMax, fixed, powered)

  // With each set of ranges, every way to put factorials on what's there (numbers, powers, ranges: see factTargets)
  const toolSets = []
  for (const set of ranges) {
    const rangeTools = rangeLists(set)
    const facts = level.tools?.[TOOL.FACT] ? subsets(openFactTargets(rangeTools, count, fixed, powered), uses[TOOL.FACT]) : [[]]
    if (optionCombos.length * (toolSets.length + facts.length) > MAX_EVALUATIONS) throw new GaveUp()
    facts.forEach((list) => toolSets.push({ ...rangeTools, facts: list.map(savedFact) }))
  }
  return optionCombos.flatMap((options) => {
    const choices = choicesFor(level, { options })
    return toolSets.map((tools) => {
      const used = toolCounts(tools)
      return {
        options,
        choices,
        tools,
        used,
        applied: TOOL_ORDER.some((id) => used[id] > 0) ? applyTools(tools) : NO_TOOLS,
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
