import { FIRST_STEPS } from '../data/firstSteps.generated.js'
import { FINGERPRINT_HASH } from '../constants/firstSteps.js'
import { sanitizeSelection } from './equality.js'

/*
 * The "First step" help: the first step of a shortest way to a level's goal. The game never searches for it: the
 * level check (`npm run chainulus:check`, scripts/chainulus/check-levels.mjs) finds it and writes it to
 * data/firstSteps.generated.js, with the fingerprint of the level's data at the time. A level changed since then
 * has no first step until the check runs again.
 */

/** A short fingerprint of everything that decides a level's solutions: its start, goal, equality and tools. */
export function levelFingerprint(level) {
  const text = JSON.stringify([level.start, level.goal, level.equality, level.fixedTools, level.tools ?? null])
  let hash = FINGERPRINT_HASH.OFFSET
  for (const char of text) {
    hash = Math.imul(hash ^ char.codePointAt(0), FINGERPRINT_HASH.PRIME) >>> 0
  }
  return hash.toString(FINGERPRINT_HASH.RADIX)
}

/** The level's first step, as a route selection ({ options, tools }), or null if it has none for this level data. */
export function firstStepOf(level) {
  const saved = FIRST_STEPS[level.id]
  if (!saved || saved.fingerprint !== levelFingerprint(level)) return null
  return sanitizeSelection(level, saved.move)
}
