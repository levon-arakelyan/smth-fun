// Building blocks of a level's equality: `current value  op  number  op  number ...`

/** Segment types in a level's `equality` array. */
export const SEGMENT = {
  OP: 'op',
  NUMBER: 'number',
}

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
}

/** Operator precedence: higher is calculated first (× ÷ before + −). */
export const PRECEDENCE = {
  LOW: 1,
  HIGH: 2,
}

/** Shorthand for level data: op(OP.ADD, OP.MUL) → { type: 'op', options: ['+', '×'] } */
export const op = (...options) => ({ type: SEGMENT.OP, options })

/** Shorthand for level data: num(3, 4) → { type: 'number', options: [3, 4] } */
export const num = (...options) => ({ type: SEGMENT.NUMBER, options })
