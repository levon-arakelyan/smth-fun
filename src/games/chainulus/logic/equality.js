import {
  DEFAULT_OPTION_INDEX,
  EVAL_ERROR,
  NEGATIVE_BRACKETS,
  NEGATIVE_BRACKETS_TEX,
  SEGMENT,
  VALUE_RANGE,
} from '../constants/equality.js'
import { OP } from '../constants/operations.js'
import { OPERATIONS, isKnownOp } from './operations.js'
import { TOOL } from '../constants/tools.js'
import { NO_TOOLS, rangesOf, sanitizeTools, validateTools } from './tools.js'

/*
 * A level's `equality` is a list of segments: op, number, op, number, ...
 * The player's current value goes in front of it: `current op number op number ... = result`.
 * A "selection" is what the player picked: { options: [option index per segment], tools } (tools: see tools.js).
 * "choices" are the chosen values, one per segment.
 */

/** Indices (in `equality`) of the number segments: number 0, 1, 2... of the tools. */
export const numberSegments = (equality) =>
  equality.flatMap((segment, i) => (segment.type === SEGMENT.NUMBER ? [i] : []))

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
  if (segments.length % 2 !== 0) errors.push('`equality` must end with a number segment')

  segments.forEach((segment, i) => {
    // Even positions are operators, odd positions are numbers.
    const expected = i % 2 === 0 ? SEGMENT.OP : SEGMENT.NUMBER
    if (segment?.type !== expected) {
      errors.push(`segment ${i} must be of type "${expected}"`)
      return
    }
    if (!Array.isArray(segment.options) || segment.options.length === 0) {
      errors.push(`segment ${i} needs at least one option`)
      return
    }
    segment.options.forEach((option) => {
      if (expected === SEGMENT.OP && !isKnownOp(option)) errors.push(`segment ${i}: unknown operator "${option}"`)
      if (expected === SEGMENT.NUMBER && !Number.isInteger(option)) errors.push(`segment ${i}: "${option}" is not an integer`)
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
 * The bases (current value, then the numbers) with their powers, and the operators between them.
 * `bases[0]` is the current value; number n is `bases[n + 1]`, and `ops[n]` sits right before it.
 */
function toTerms(start, equality, choices, tools) {
  const numbers = numberSegments(equality).map((i) => choices[i])
  const powers = new Map(tools.powers.map((p) => [p.number, p.exponent]))
  const bases = [
    { base: start, power: null },
    ...numbers.map((base, n) => ({ base, power: powers.get(n) ?? null })),
  ]
  const ops = equality.flatMap((segment, i) => (segment.type === SEGMENT.OP ? [choices[i]] : []))
  return { bases, ops }
}

function termValue({ base, power }) {
  if (power === null) return { value: base }
  const value = base ** power
  // Too big to calculate exactly; such a number is far outside VALUE_RANGE anyway.
  return Number.isSafeInteger(value) ? { value } : { error: EVAL_ERROR.TOO_LARGE }
}

function squareRoot(value) {
  if (value < 0) return { error: EVAL_ERROR.NEGATIVE_ROOT }
  const root = Math.round(Math.sqrt(value))
  return root * root === value ? { value: root } : { error: EVAL_ERROR.NOT_SQUARE }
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
 * Order: powers, then each root's and parentheses' expression, then everything with normal precedence.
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
    // Parentheses only group; a root also takes the square root of what it groups.
    const grouped = tool === TOOL.ROOT ? squareRoot(inner.value) : inner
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
}

/** The left side of a saved step of `level`, as LaTeX for KaTeX: "6 \times 4^{2}", "2 + \sqrt{7 + 9}", "2 \times \left(3 + 4\right)". */
export function stepExpressionTex(step, level) {
  const tools = step.tools ?? NO_TOOLS
  const { bases, ops } = toTerms(step.from, level.equality, step.choices, tools)
  const ranges = rangesOf(tools)
  const opens = new Map(ranges.map((range) => [range.from, RANGE_TEX[range.tool].open]))
  const closes = new Map(ranges.map((range) => [range.to, RANGE_TEX[range.tool].close]))

  const parts = bases.map(({ base, power }, i) => {
    // The current value (i = 0) never follows an operator nor carries a power, so it needs no brackets.
    if (i === 0) return `${base}`
    const shown = bracketNegative(base, NEGATIVE_BRACKETS_TEX)
    const term = power === null ? shown : `${shown}^{${power}}`
    const n = i - 1
    const op = OPERATIONS[ops[n]]?.tex ?? ops[n]
    return `${op} ${opens.get(n) ?? ''}${term}${closes.get(n) ?? ''}`
  })
  return parts.join(' ')
}

/** A saved step of `level` → LaTeX for KaTeX: "6 \times 4^{2} = 96", "2 + \sqrt{7 + 9} = 6". */
export const stepToTex = (step, level) => `${stepExpressionTex(step, level)} = ${step.result}`
