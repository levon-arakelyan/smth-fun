import { evaluate } from './equality.js'

/** Every possible choices list of an equality: one option from each segment (cartesian product). */
function allChoices(equality) {
  return equality.reduce(
    (combos, segment) => combos.flatMap((combo) => segment.options.map((option) => [...combo, option])),
    [[]],
  )
}

/**
 * Breadth-first search from `start`: the fewest steps needed to reach each value, up to `maxSteps`.
 * Returns a Map value → steps (start itself is 0 steps).
 */
export function fewestSteps(start, equality, maxSteps) {
  const combos = allChoices(equality)
  const steps = new Map([[start, 0]])
  let frontier = [start]

  for (let depth = 1; depth <= maxSteps && frontier.length > 0; depth++) {
    const next = []
    for (const value of frontier) {
      for (const choices of combos) {
        const result = evaluate(value, choices)
        if ('error' in result || steps.has(result.value)) continue
        steps.set(result.value, depth)
        next.push(result.value)
      }
    }
    frontier = next
  }
  return steps
}
