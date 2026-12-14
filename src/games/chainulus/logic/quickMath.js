import { OP } from '../constants/operations.js'
import {
  QUICK_MATH_ANSWER_COUNT,
  QUICK_MATH_KINDS,
  QUICK_MATH_MIN_PART,
  QUICK_MATH_WRONG_OFFSETS,
} from '../constants/quickMath.js'
import { pick, randomInt, shuffle } from './random.js'

/** The two numbers of a question of `kind` and its answer: { a, b, right }. */
function makeNumbers({ op, total, factors }, random) {
  if (op === OP.MUL) {
    const a = randomInt(random, factors)
    const b = randomInt(random, factors)
    return { a, b, right: a * b }
  }
  const whole = randomInt(random, total)
  const part = randomInt(random, { min: QUICK_MATH_MIN_PART, max: whole - QUICK_MATH_MIN_PART })
  const rest = whole - part
  return op === OP.ADD ? { a: part, b: rest, right: whole } : { a: whole, b: part, right: rest }
}

/** A simple question: { text: "7 + 8", answers: [numbers], rightIndex }. */
export function makeQuickQuestion(random = Math.random) {
  const kind = pick(random, QUICK_MATH_KINDS)
  const { a, b, right } = makeNumbers(kind, random)
  const wrong = QUICK_MATH_WRONG_OFFSETS.map((offset) => right + offset).filter((value) => value >= 0)
  const answers = shuffle(random, [right, ...shuffle(random, wrong).slice(0, QUICK_MATH_ANSWER_COUNT - 1)])
  return { text: `${a} ${kind.op} ${b}`, answers, rightIndex: answers.indexOf(right) }
}
