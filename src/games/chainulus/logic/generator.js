import { SEGMENT } from '../constants/equality.js'
import { MAX_ATTEMPTS_PER_LEVEL } from '../constants/generator.js'
import { fewestSteps } from './solver.js'

/** All integers from `from` to `to`, both included: range(2, 5) → [2, 3, 4, 5] */
export const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

const pick = (list, rng) => list[Math.floor(rng() * list.length)]

/** A copy of `list` in random order (Fisher–Yates shuffle). */
function shuffle(list, rng) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

/** `count` different items from `list`, in random order. */
const sample = (list, count, rng) => shuffle(list, rng).slice(0, count)

const divides = (a, b) => b % a === 0

/** Whether `a` and `b` break the divider rule (numbers in `exceptions` never do). */
const conflict = (a, b, exceptions) =>
  !exceptions.includes(a) && !exceptions.includes(b) && (divides(a, b) || divides(b, a))

/** `count` random numbers from `list` where none divides another (except `exceptions`), or null if too few could be picked. */
function sampleNonDividing(list, count, exceptions, rng) {
  const picked = []
  for (const n of shuffle(list, rng)) {
    if (picked.length === count) break
    if (picked.some((p) => conflict(p, n, exceptions))) continue
    picked.push(n)
  }
  return picked.length === count ? picked : null
}

/**
 * One equality segment drawn from its config, or null if it can't be drawn.
 * Number options never divide each other (except `exceptions`) and are shown in ascending order.
 */
function drawSegment({ type, allowedChoicesCount, allowedChoices }, exceptions, rng) {
  if (type !== SEGMENT.NUMBER) return { type, options: sample(allowedChoices, allowedChoicesCount, rng) }

  const options = sampleNonDividing(allowedChoices, allowedChoicesCount, exceptions, rng)
  return options && { type, options: options.sort((a, b) => a - b) }
}

/** One random level that fits the params, or null if none was found. `taken` holds keys of levels already made. */
function generateLevel({ equationConfig, starts, goals, minSteps, difficulty }, rng, taken) {
  for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_LEVEL; attempt++) {
    const equality = equationConfig.map((config) => drawSegment(config, difficulty.dividerRuleExceptions, rng))
    if (equality.includes(null)) continue
    const start = pick(starts, rng)
    const steps = fewestSteps(start, equality, minSteps.max)

    const reachable = goals.filter((goal) => goal !== start && steps.has(goal) && steps.get(goal) >= minSteps.min)
    if (reachable.length === 0) continue

    const goal = pick(reachable, rng)
    const key = JSON.stringify([start, goal, equality])
    if (taken.has(key)) continue
    taken.add(key)

    return { start, goal, equality, minSteps: steps.get(goal), difficulty }
  }
  return null
}

/**
 * `count` random levels for worlds.js.
 *   equationConfig  one entry per segment (op, number, op, number...):
 *                   { type: SEGMENT.*, allowedChoicesCount, allowedChoices }
 *                   → `allowedChoicesCount` different options drawn from `allowedChoices`
 *   starts, goals   the start / goal is one of these
 *   minSteps        { min, max }: allowed range of the level's fewest steps
 *   difficulty      one of DIFFICULTY.*
 * A level that can't be made after MAX_ATTEMPTS_PER_LEVEL draws is skipped (and logged).
 */
export function generateLevels(params, rng = Math.random) {
  const levels = []
  const taken = new Set()

  for (let i = 0; i < params.count; i++) {
    const level = generateLevel(params, rng, taken)
    if (level) levels.push(level)
    else console.error(`[Chainulus] Couldn't generate a ${params.difficulty.id} level, check its params:`, params)
  }
  return levels
}
