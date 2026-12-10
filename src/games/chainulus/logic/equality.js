import {
  DEFAULT_OPTION_INDEX,
  EQUALITY_START,
  EVAL_ERROR,
  LAST_SEGMENTS,
  MIN_POWER,
  NEXT_SEGMENTS,
  NEGATIVE_BRACKETS,
  NEGATIVE_BRACKETS_TEX,
  SEGMENT,
  VALUE_RANGE,
} from '../constants/equality.js'
import { OP } from '../constants/operations.js'
import { OPERATIONS, isKnownOp } from './operations.js'
import { FACT_SIGN, TOOL } from '../constants/tools.js'
import { NO_TOOLS, listOf, rangesOf, sanitizeTools, validateTools } from './tools.js'

/*
 * A level's `equality` is a list of segments: op, number, op, number, ... A number may be followed by a pow
 * segment: its exponents (the power of that number).
 * The player's current value goes in front of it: `current op number op number ... = result`.
 * A "selection" is what the player picked: { options: [option index per segment], tools } (tools: see tools.js).
 * "choices" are the chosen values, one per segment.
 */

/** Indices (in `equality`) of the number segments: number 0, 1, 2... of the tools. */
export const numberSegments = (equality) =>
  equality.flatMap((segment, i) => (segment.type === SEGMENT.NUMBER ? [i] : []))

/** Index of the pow segment raising the number at `segmentIndex`, or null if it has none. */
export const powSegmentOf = (equality, segmentIndex) =>
  equality[segmentIndex + 1]?.type === SEGMENT.POW ? segmentIndex + 1 : null

/** Index of the operator right after the number at `segmentIndex` (past its pow), or null if it's the last number. */
export function nextOpSegment(equality, segmentIndex) {
  const after = (powSegmentOf(equality, segmentIndex) ?? segmentIndex) + 1
  return after < equality.length ? after : null
}

/** Is option `option` valid in a segment of `type`? */
const OPTION_CHECK = {
  [SEGMENT.OP]: (option) => (isKnownOp(option) ? null : `unknown operator "${option}"`),
  [SEGMENT.NUMBER]: (option) => (Number.isInteger(option) ? null : `"${option}" is not an integer`),
  [SEGMENT.POW]: (option) =>
    Number.isInteger(option) && option >= MIN_POWER ? null : `exponent "${option}" must be an integer of at least ${MIN_POWER}`,
}

/** Returns a list of problems with the level's config (empty = valid). */
export function validateLevel(level) {
  const errors = []
  const segments = level.equality

  if (!Number.isInteger(level.start)) errors.push('`start` must be an integer')
  if (!Number.isInteger(level.goal)) errors.push('`goal` must be an integer')
  if (!Array.isArray(segments) || segments.length === 0) {
    errors.push('`equality` must be a non-empty array')
    return errors
  }
  if (!LAST_SEGMENTS.includes(segments.at(-1)?.type)) errors.push(`\`equality\` must end with a segment of type ${LAST_SEGMENTS.join(' or ')}`)

  segments.forEach((segment, i) => {
    const expected = NEXT_SEGMENTS[i === 0 ? EQUALITY_START : segments[i - 1]?.type] ?? []
    if (!expected.includes(segment?.type)) {
      errors.push(`segment ${i} must be of type ${expected.join(' or ')}`)
      return
    }
    if (!Array.isArray(segment.options) || segment.options.length === 0) {
      errors.push(`segment ${i} needs at least one option`)
      return
    }
    segment.options.forEach((option) => {
      const problem = OPTION_CHECK[segment.type](option)
      if (problem) errors.push(`segment ${i}: ${problem}`)
    })
  })
  return [...errors, ...validateTools(level.tools)]
}

export const defaultSelection = (level) => ({
  options: level.equality.map(() => DEFAULT_OPTION_INDEX),
  tools: NO_TOOLS,
})

/** Keeps a saved selection only if it still fits the level (the level data may have changed). */
export function sanitizeSelection(level, selection) {
  const options = selection?.options
  const optionsFit =
    Array.isArray(options) &&
    options.length === level.equality.length &&
    options.every((index, i) => Number.isInteger(index) && index >= 0 && index < level.equality[i].options.length)

  return {
    options: optionsFit ? options : defaultSelection(level).options,
    tools: sanitizeTools(level, selection?.tools, numberSegments(level.equality).length),
  }
}

/** Selection (option indices) → choices (the actual values). */
export const choicesFor = (level, selection) => level.equality.map((segment, i) => segment.options[selection.options[i]])

/**
 * The bases (current value, then the numbers) with their factorials and powers, and the operators between them.
 * `bases[0]` is the current value; number n is `bases[n + 1]`, and `ops[n]` sits right before it.
 */
function toTerms(start, equality, choices, tools) {
  const facts = new Set(listOf(tools, TOOL.FACT).map((f) => f.number))
  const powerOf = (segmentIndex) => {
    const powIndex = powSegmentOf(equality, segmentIndex)
    return powIndex === null ? null : (choices[powIndex] ?? null)
  }
  const bases = [
    { base: start, fact: false, power: null },
    ...numberSegments(equality).map((i, n) => ({ base: choices[i], fact: facts.has(n), power: powerOf(i) })),
  ]
  const ops = equality.flatMap((segment, i) => (segment.type === SEGMENT.OP ? [choices[i]] : []))
  return { bases, ops }
}

/** n! = 1 × 2 × ... × n (0! = 1). Stops as soon as the value is too big to hold exactly. */
function factorial(n) {
  if (n < 0) return { error: EVAL_ERROR.NEGATIVE_FACTORIAL }
  let value = 1
  for (let i = 2; i <= n; i++) {
    value *= i
    if (!Number.isSafeInteger(value)) return { error: EVAL_ERROR.TOO_LARGE }
  }
  return { value }
}

/** A base's value: its factorial first, then its power (3!² = 36). */
function termValue({ base, fact, power }) {
  const factored = fact ? factorial(base) : { value: base }
  if ('error' in factored || power === null) return factored
  const value = factored.value ** power
  // Too big to calculate exactly; such a number is far outside VALUE_RANGE anyway.
  return Number.isSafeInteger(value) ? { value } : { error: EVAL_ERROR.TOO_LARGE }
}

function squareRoot(value) {
  if (value < 0) return { error: EVAL_ERROR.NEGATIVE_ROOT }
  const root = Math.round(Math.sqrt(value))
  return root * root === value ? { value: root } : { error: EVAL_ERROR.NOT_SQUARE }
}

/** What each range tool does to the value of the numbers it groups: { value } or { error }. */
const RANGE_APPLY = {
  [TOOL.ROOT]: squareRoot,
  [TOOL.PAREN]: (value) => ({ value }),
  [TOOL.ABS]: (value) => ({ value: Math.abs(value) }),
}

/** `values[0] ops[0] values[1] ...` with normal precedence (× ÷ first, then + −, left to right). */
function calculateFlat(values, ops) {
  // Flatten into [number, op, number, op, number, ...]
  const tokens = values.flatMap((value, i) => (i === 0 ? [value] : [ops[i - 1], value]))

  // Repeatedly apply the highest-precedence operator, leftmost first.
  while (tokens.length > 1) {
    let opIndex = 1
    for (let i = 3; i < tokens.length; i += 2) {
      if (OPERATIONS[tokens[i]].precedence > OPERATIONS[tokens[opIndex]].precedence) opIndex = i
    }
    const result = OPERATIONS[tokens[opIndex]].apply(tokens[opIndex - 1], tokens[opIndex + 1])
    if ('error' in result) return result
    tokens.splice(opIndex - 1, 3, result.value)
  }
  return { value: tokens[0] }
}

/**
 * Calculates `start choices...` with the applied `tools` (see tools.js).
 * Order: factorials, then powers, then each range's expression (root, parentheses, absolute value), then everything with normal precedence.
 * Returns { value } or { error: EVAL_ERROR.* }.
 */
export function evaluate(start, level, choices, tools = NO_TOOLS) {
  const { bases, ops } = toTerms(start, level.equality, choices, tools)

  const values = []
  for (const term of bases) {
    const result = termValue(term)
    if ('error' in result) return result
    values.push(result.value)
  }

  // Right to left, so the positions of the ranges still to do don't shift.
  const ranges = rangesOf(tools).reverse()
  for (const { tool, from, to } of ranges) {
    // Number n is values[n + 1]; ops[n] sits right before it, so the ops inside are ops[from + 1..to].
    const first = from + 1
    const count = to - from + 1
    const inner = calculateFlat(values.slice(first, first + count), ops.slice(first, first + count - 1))
    if ('error' in inner) return inner
    const grouped = RANGE_APPLY[tool](inner.value)
    if ('error' in grouped) return grouped
    values.splice(first, count, grouped.value)
    ops.splice(first, count - 1)
  }

  const result = calculateFlat(values, ops)
  if ('error' in result) return result
  if (result.value < VALUE_RANGE.min) return { error: EVAL_ERROR.TOO_SMALL }
  if (result.value > VALUE_RANGE.max) return { error: EVAL_ERROR.TOO_LARGE }
  // 0 × −3 gives −0 in JavaScript; keep it a plain 0.
  return { value: result.value + 0 }
}

const bracketNegative = (value, { open, close }) => (value < 0 ? `${open}${value}${close}` : `${value}`)

/** A number as shown in the equation: negative ones with the minus operator's sign ("−3"). */
export const formatNumber = (value) => (value < 0 ? `${OP.SUB}${-value}` : `${value}`)

/**
 * A number that follows an operator, as shown in the equation. With `bracketed`, a negative one is put in
 * brackets ("(−3)"); a picker chip leaves them out, since its options don't all need them.
 */
export const formatOperand = (value, bracketed) => {
  const shown = formatNumber(value)
  return bracketed && value < 0 ? `${NEGATIVE_BRACKETS.open}${shown}${NEGATIVE_BRACKETS.close}` : shown
}

/** How a range tool opens and closes in LaTeX. */
const RANGE_TEX = {
  [TOOL.ROOT]: { open: '\\sqrt{', close: '}' },
  [TOOL.PAREN]: { open: '\\left(', close: '\\right)' },
  [TOOL.ABS]: { open: '\\left|', close: '\\right|' },
}

/** The left side of a saved step of `level`, as LaTeX for KaTeX: "6 \times 4^{2}", "2 + \sqrt{7 + 9}", "2 \times \left(3 + 4\right)". */
export function stepExpressionTex(step, level) {
  const tools = step.tools ?? NO_TOOLS
  const { bases, ops } = toTerms(step.from, level.equality, step.choices, tools)
  const ranges = rangesOf(tools)
  const opens = new Map(ranges.map((range) => [range.from, RANGE_TEX[range.tool].open]))
  const closes = new Map(ranges.map((range) => [range.to, RANGE_TEX[range.tool].close]))

  const parts = bases.map(({ base, fact, power }, i) => {
    // The current value (i = 0) never follows an operator nor carries a tool, so it needs no brackets.
    if (i === 0) return `${base}`
    const shown = `${bracketNegative(base, NEGATIVE_BRACKETS_TEX)}${fact ? FACT_SIGN : ''}`
    const term = power === null ? shown : `${shown}^{${power}}`
    const n = i - 1
    const op = OPERATIONS[ops[n]]?.tex ?? ops[n]
    return `${op} ${opens.get(n) ?? ''}${term}${closes.get(n) ?? ''}`
  })
  return parts.join(' ')
}

/** A saved step of `level` → LaTeX for KaTeX: "6 \times 4^{2} = 96", "2 + \sqrt{7 + 9} = 6". */
export const stepToTex = (step, level) => `${stepExpressionTex(step, level)} = ${step.result}`
