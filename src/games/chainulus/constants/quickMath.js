import { OP } from './operations.js'

// Quick math: the coins badge opens it. One simple question with a few seconds to answer it wins or loses coins.
// Texts: "quickMath.*" in src/locales/<language>/chainulus.json. The logic is in logic/quickMath.js,
// logic/useQuickMath.js and logic/progress.js.

/** Questions a player can take each day (their device's local day). */
export const QUICK_MATH_PER_DAY = 5

/** Time to answer (seconds). */
export const QUICK_MATH_SECONDS = 1

/** Coins a right answer wins, and a wrong or late one loses (never more than the player has). */
export const QUICK_MATH_STAKES = { WIN: 10, LOSE: 5 }

/** Answers to pick from (one of them right), and the keys that pick them, in order (desktop). */
export const QUICK_MATH_ANSWER_COUNT = 4
export const QUICK_MATH_ANSWER_KEYS = ['1', '2', '3', '4']

/**
 * The questions: each kind is as likely as the others.
 *   + and −: the biggest number in it (the sum, or the number taken from) is in `total`, the other ones are at least 1
 *   ×: both numbers are in `factors`
 */
export const QUICK_MATH_KINDS = [
  { op: OP.ADD, total: { min: 5, max: 20 } },
  { op: OP.SUB, total: { min: 5, max: 20 } },
  { op: OP.MUL, factors: { min: 2, max: 5 } },
]

/** The smallest number added or taken away. */
export const QUICK_MATH_MIN_PART = 1

/** How far the wrong answers are from the right one (those below 0 are left out). */
export const QUICK_MATH_WRONG_OFFSETS = [-3, -2, -1, 1, 2, 3]

/** Timer at or below this share of its time: shown as urgent. */
export const QUICK_MATH_URGENT_SHARE = 0.34

/** Stands for the answer in the question. */
export const QUICK_MATH_UNKNOWN = '?'

/** Where a question is: before it, being answered, and how it ended. */
export const QUICK_MATH_STATUS = {
  READY: 'ready',
  ASKING: 'asking',
  RIGHT: 'right',
  WRONG: 'wrong',
  TIMEOUT: 'timeout',
}
