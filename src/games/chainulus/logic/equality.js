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
import { BRACKETED_POW_TOOLS, FACT_SIGN, TOOL } from '../constants/tools.js'
import { NO_TOOLS, hasFact, isInside, rangesOf, sanitizeTools, validateTools, withFixed } from './tools.js'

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

/**
 * Returns a list of problems with the level's config (empty = valid). `sourceIndex` maps each segment to its index
 * in the equality as written (with fixed tool markers: see fixedTools.js), so messages point at the right one.
 */
export function validateLevel(level, sourceIndex = []) {
  const at = (i) => sourceIndex[i] ?? i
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
      errors.push(`segment ${at(i)} must be of type ${expected.join(' or ')}`)
      return
    }
    if (!Array.isArray(segment.options) || segment.options.length === 0) {
      errors.push(`segment ${at(i)} needs at least one option`)
      return
    }
    segment.options.forEach((option) => {
      const problem = OPTION_CHECK[segment.type](option)
      if (problem) errors.push(`segment ${at(i)}: ${problem}`)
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
 * The bases (current value, then the numbers) with their factorials (`fact` before the power, `factAfter` after
 * it) and own powers, and the operators between them. `bases[0]` is the current value; number n is `bases[n + 1]`,
 * and `ops[n]` sits right before it. A power taken by a range (`powOut`: see tools.js) isn't the number's own: it's
 * in `takenPowers[n]` instead; nor is a factorial taken by a range (`factOut`).
 */
function toTerms(start, equality, choices, tools) {
  const factTaken = new Set(rangesOf(tools).filter((range) => range.factOut).map((range) => range.to))
  const taken = new Set(rangesOf(tools).filter((range) => range.powOut).map((range) => range.to))
  const powerOf = (segmentIndex) => {
    const powIndex = powSegmentOf(equality, segmentIndex)
    return powIndex === null ? null : (choices[powIndex] ?? null)
  }
  const takenPowers = {}
  const numbers = numberSegments(equality).map((i, n) => {
    const power = powerOf(i)
    const term = { base: choices[i], fact: hasFact(tools, { number: n }) && !factTaken.has(n), factAfter: hasFact(tools, { number: n, afterPow: true }) }
    if (!taken.has(n)) return { ...term, power }
    takenPowers[n] = power
    return { ...term, power: null }
  })
  const bases = [{ base: start, fact: false, factAfter: false, power: null }, ...numbers]
  const ops = equality.flatMap((segment, i) => (segment.type === SEGMENT.OP ? [choices[i]] : []))
  return { bases, ops, takenPowers }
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

/** `value` to the `power` (null: none). */
function raise(value, power) {
  if (power === null) return { value }
  const result = value ** power
  // Too big to calculate exactly; such a number is far outside VALUE_RANGE anyway.
  return Number.isSafeInteger(result) ? { value: result } : { error: EVAL_ERROR.TOO_LARGE }
}

/** `value` with a factorial (`fact`), then raised to `power` (null: none), then with a factorial again (`factAfter`). */
function factAndRaise(value, fact, power, factAfter) {
  const factored = fact ? factorial(value) : { value }
  if ('error' in factored) return factored
  const raised = raise(factored.value, power)
  if ('error' in raised) return raised
  return factAfter ? factorial(raised.value) : raised
}

/** A base's value: its factorial first, then its power (3!² = 36), then its factorial after the power ((3²)! = 9!). */
const termValue = ({ base, fact, power, factAfter }) => factAndRaise(base, fact, power, factAfter)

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
 * Calculates terms `first`..`last` of `values` (with `ops[k]` between terms k and k + 1), each range of `ranges`
 * (ordered outer first: see rangesOf) as one term. A range's own inside is calculated the same way, so ranges inside
 * it come first; then its factorial, the power it takes and its factorial after that power (`tools`, see
 * toTerms for `takenPowers`). Returns { value } or { error }.
 */
function calculateSpan(values, ops, first, last, ranges, takenPowers, tools) {
  const items = []
  const starts = []
  for (let k = first; k <= last; ) {
    // Number n is term n + 1. The outermost range starting here, if any, is one item.
    const outer = ranges.find((range) => range.from + 1 === k)
    starts.push(k)
    if (!outer) {
      items.push(values[k])
      k++
      continue
    }
    const end = outer.to + 1
    const inside = ranges.filter((range) => isInside(range, outer))
    const inner = calculateSpan(values, ops, k, end, inside, takenPowers, tools)
    if ('error' in inner) return inner
    const applied = RANGE_APPLY[outer.tool](inner.value)
    if ('error' in applied) return applied
    // Its factorial, and the last number's power if it takes it: (5 + 6)!², ((5 + 6)²)!
    const range = { tool: outer.tool, from: outer.from, to: outer.to }
    const grouped = factAndRaise(
      applied.value,
      // Its own factorial, or its last number's that it takes: (4 + 2)!
      hasFact(tools, range) || Boolean(outer.factOut),
      outer.powOut ? takenPowers[outer.to] : null,
      hasFact(tools, { ...range, afterPow: true }),
    )
    if ('error' in grouped) return grouped
    items.push(grouped.value)
    k = end + 1
  }
  // The operator before each item but the first
  return calculateFlat(items, starts.slice(1).map((k) => ops[k - 1]))
}

/**
 * Calculates `start choices...` with the applied `tools` (see tools.js) and the level's fixed ones.
 * Order: factorials, then powers (then factorials after them), then each range's expression (root, parentheses,
 * absolute value; inner ranges first; then its own factorials and power), then everything with normal precedence.
 * Returns { value } or { error: EVAL_ERROR.* }.
 */
export function evaluate(start, level, choices, playerTools = NO_TOOLS) {
  const tools = withFixed(level, playerTools)
  const { bases, ops, takenPowers } = toTerms(start, level.equality, choices, tools)

  const values = []
  for (const term of bases) {
    const result = termValue(term)
    if ('error' in result) return result
    values.push(result.value)
  }

  const result = calculateSpan(values, ops, 0, values.length - 1, rangesOf(tools), takenPowers, tools)
  if ('error' in result) return result
  if (result.value < VALUE_RANGE.min) return { error: EVAL_ERROR.TOO_SMALL }
  if (result.value > VALUE_RANGE.max) return { error: EVAL_ERROR.TOO_LARGE }
  // 0 × −3 gives −0 in JavaScript; keep it a plain 0.
  return { value: result.value + 0 }
}

const bracketNegative = (value, { open, close }) => (value < 0 ? `${open}${value}${close}` : `${value}`)

/**
 * Does a negative number need brackets? After an operator it does ("6 − (−3)"), and under a power ("(−3)²"); not
 * when a range opens right before it ("6 − |−3|"), whose bracket or root already sets it apart.
 */
export const needsNegativeBrackets = (startsRange, hasPower) => hasPower || !startsRange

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

/** Grouping brackets in LaTeX, for a factorial with a power: "(2!)^{2}", "(3^{2})!". */
const GROUP_TEX = RANGE_TEX[TOOL.PAREN]

/**
 * How `range` opens and closes in LaTeX, with its factorials and the power it takes (`power`):
 * "\left(5 + 6\right)!", "\left(\left(5 + 6\right)!\right)^{2}" (the factorial first), "\left(\left(5 + 6\right)^{2}\right)!".
 * A root taking a power is in brackets before it (see BRACKETED_POW_TOOLS): "\left(\sqrt{9}\right)^{2}".
 * { from, to, open, close }.
 */
function rangeTex(range, tools, power) {
  const on = { tool: range.tool, from: range.from, to: range.to }
  const fact = hasFact(tools, on) || Boolean(range.factOut)
  const factAfter = hasFact(tools, { ...on, afterPow: true })
  const groupBeforePow = range.powOut && (fact || BRACKETED_POW_TOOLS.includes(range.tool))
  const { open, close } = RANGE_TEX[range.tool]
  return {
    from: range.from,
    to: range.to,
    open: `${factAfter ? GROUP_TEX.open : ''}${groupBeforePow ? GROUP_TEX.open : ''}${open}`,
    close: [
      close,
      fact ? FACT_SIGN : '',
      groupBeforePow ? GROUP_TEX.close : '',
      range.powOut ? `^{${power}}` : '',
      factAfter ? `${GROUP_TEX.close}${FACT_SIGN}` : '',
    ].join(''),
  }
}

/** The left side of a saved step of `level`, as LaTeX for KaTeX: "6 \times 4^{2}", "2 + \sqrt{7 + 9}", "2 \times \left(3 + 4\right)". */
export function stepExpressionTex(step, level) {
  const tools = withFixed(level, step.tools ?? NO_TOOLS)
  const { bases, ops, takenPowers } = toTerms(step.from, level.equality, step.choices, tools)
  // Outer first, so ranges opening on a number open outer first and close inner first (a range taking the number's
  // power with it: "\left(5 + 6\right)^{2}"). Factorials: see rangeTex
  const ranges = rangesOf(tools).map((range) => rangeTex(range, tools, takenPowers[range.to]))
  const opensAt = (n) => ranges.filter((range) => range.from === n).map((range) => range.open)
  const closesAt = (n) =>
    ranges
      .filter((range) => range.to === n)
      .reverse()
      .map((range) => range.close)

  const parts = bases.map(({ base, fact, factAfter, power }, i) => {
    // The current value (i = 0) never follows an operator nor carries a tool, so it needs no brackets.
    if (i === 0) return `${base}`
    const n = i - 1
    const opens = opensAt(n)
    const number = needsNegativeBrackets(opens.length > 0, power !== null) ? bracketNegative(base, NEGATIVE_BRACKETS_TEX) : `${base}`
    const shown = `${number}${fact ? FACT_SIGN : ''}`
    // A factorial is calculated before its power: "(2!)²", not "2!²"
    const powered = fact && power !== null ? `${NEGATIVE_BRACKETS_TEX.open}${shown}${NEGATIVE_BRACKETS_TEX.close}` : shown
    const raised = power === null ? shown : `${powered}^{${power}}`
    // A factorial after the power: "(3^{2})!"
    const term = factAfter ? `${GROUP_TEX.open}${raised}${GROUP_TEX.close}${FACT_SIGN}` : raised
    const op = OPERATIONS[ops[n]]?.tex ?? ops[n]
    return `${op} ${opens.join('')}${term}${closesAt(n).join('')}`
  })
  return parts.join(' ')
}

/** A saved step of `level` → LaTeX for KaTeX: "6 \times 4^{2} = 96", "2 + \sqrt{7 + 9} = 6". */
export const stepToTex = (step, level) => `${stepExpressionTex(step, level)} = ${step.result}`
