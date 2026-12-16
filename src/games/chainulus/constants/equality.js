import { TOOL } from './tools.js'

// Building blocks of a level's equality: `current value  op  number [pow]  op  number [pow] ...`

/** Segment types in a level's `equality` array. A `pow` raises the number right before it. */
export const SEGMENT = {
  OP: 'op',
  NUMBER: 'number',
  POW: 'pow',
}

/**
 * Markers that put a fixed tool on the equation's numbers, written between its segments in the level data (see
 * data/worlds.js). They're read once when the game loads (logic/fixedTools.js) and taken out of `equality`.
 */
export const MARKER = {
  RANGE_START: 'rangeStart',
  RANGE_END: 'rangeEnd',
  FACT: 'fact',
}

/** Which segment types may come next: at the start, then after each type. */
export const EQUALITY_START = 'start'
export const NEXT_SEGMENTS = {
  [EQUALITY_START]: [SEGMENT.OP],
  [SEGMENT.OP]: [SEGMENT.NUMBER],
  [SEGMENT.NUMBER]: [SEGMENT.OP, SEGMENT.POW],
  [SEGMENT.POW]: [SEGMENT.OP],
}

/** Segment types an equality may end with. */
export const LAST_SEGMENTS = [SEGMENT.NUMBER, SEGMENT.POW]

/** Smallest allowed exponent: a negative one would give fractions. */
export const MIN_POWER = 0

/** Option picked by default in every segment (the first one). */
export const DEFAULT_OPTION_INDEX = 0

/** Every result must be a whole number inside this range. */
export const VALUE_RANGE = { min: -999, max: 999 }

/** Brackets around a negative number that follows an operator: "6 − (−3)", "(−3)²". */
export const NEGATIVE_BRACKETS = { open: '(', close: ')' }

/** The same brackets in LaTeX (for KaTeX), sized to what they hold. */
export const NEGATIVE_BRACKETS_TEX = { open: '\\left(', close: '\\right)' }

/** Why an equation can't be calculated. Texts: "equation.errors.<id>" in src/locales/<language>/chainulus.json. */
export const EVAL_ERROR = {
  NOT_WHOLE: 'notWhole',
  DIV_ZERO: 'divZero',
  TOO_SMALL: 'tooSmall',
  TOO_LARGE: 'tooLarge',
  NOT_SQUARE: 'notSquare',
  NEGATIVE_ROOT: 'negativeRoot',
  NEGATIVE_CONCAT: 'negativeConcat',
  NEGATIVE_FACTORIAL: 'negativeFactorial',
}

/** Operator precedence: higher is calculated first (∥ before × ÷, and those before + −). */
export const PRECEDENCE = {
  LOW: 1,
  HIGH: 2,
  TOP: 3,
}

/** Shorthand for level data: op(OP.ADD, OP.MUL) → { type: 'op', options: ['+', '×'] } */
export const op = (...options) => ({ type: SEGMENT.OP, options })

/** Shorthand for level data: num(3, 4) → { type: 'number', options: [3, 4] } */
export const num = (...options) => ({ type: SEGMENT.NUMBER, options })

/** Shorthand for level data: pow(2, 3) → { type: 'pow', options: [2, 3] }, the exponents of the number before it. */
export const pow = (...options) => ({ type: SEGMENT.POW, options })

/** Level data marker: a fixed range of `tool` starts at the next number. */
const rangeStart = (tool) => () => ({ type: MARKER.RANGE_START, tool })

/** Level data marker: the fixed range of `tool` ends at the number before (after its power, if any). */
const rangeEnd = (tool) => () => ({ type: MARKER.RANGE_END, tool })

/** Level data markers: parenStart(), num(1, 2), op(MUL), num(5), parenEnd() → a fixed "(1 × 5)". */
export const parenStart = rangeStart(TOOL.PAREN)
export const parenEnd = rangeEnd(TOOL.PAREN)
export const rootStart = rangeStart(TOOL.ROOT)
export const rootEnd = rangeEnd(TOOL.ROOT)
export const absStart = rangeStart(TOOL.ABS)
export const absEnd = rangeEnd(TOOL.ABS)

/** Level data marker: a fixed factorial on the number right before it (before that number's pow): num(3), fact(), pow(2). */
export const fact = () => ({ type: MARKER.FACT })
