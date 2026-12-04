import { OP } from '../constants/operations.js'
import { EVAL_ERROR, PRECEDENCE } from '../constants/equality.js'

/** Exact division only: 8 ÷ 2 = 4, but 7 ÷ 2 and anything ÷ 0 are not allowed. */
function divide(a, b) {
  if (b === 0) return { error: EVAL_ERROR.DIV_ZERO }
  if (a % b !== 0) return { error: EVAL_ERROR.NOT_WHOLE }
  return { value: a / b }
}

/*
 * Every operator the game understands. To add one: add its symbol to constants/operations.js
 * and one line here.
 *   precedence  higher is calculated first (× ÷ before + −)
 *   apply(a, b) returns { value } or { error: EVAL_ERROR.* }
 *   tex         how the operator is written in LaTeX (for KaTeX formulas)
 */
export const OPERATIONS = {
  [OP.ADD]: { precedence: PRECEDENCE.LOW, apply: (a, b) => ({ value: a + b }), tex: '+' },
  [OP.SUB]: { precedence: PRECEDENCE.LOW, apply: (a, b) => ({ value: a - b }), tex: '-' },
  [OP.MUL]: { precedence: PRECEDENCE.HIGH, apply: (a, b) => ({ value: a * b }), tex: '\\times' },
  [OP.DIV]: { precedence: PRECEDENCE.HIGH, apply: divide, tex: '\\div' },
}

export const isKnownOp = (symbol) => Object.hasOwn(OPERATIONS, symbol)
