import { DEFAULT_OPTION_INDEX, EVAL_ERROR, SEGMENT, VALUE_RANGE } from '../constants/equality.js'
import { OPERATIONS, isKnownOp } from './operations.js'

/*
 * A level's `equality` is a list of segments: op, number, op, number, ...
 * The player's current value goes in front of it: `current op number op number ... = result`.
 * A "selection" is the chosen option index per segment; "choices" are the chosen values.
 */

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
  return errors
}

export const defaultSelection = (level) => level.equality.map(() => DEFAULT_OPTION_INDEX)

/** Keeps a saved selection only if it still fits the level (the level data may have changed). */
export function sanitizeSelection(level, selection) {
  const fits =
    Array.isArray(selection) &&
    selection.length === level.equality.length &&
    selection.every((index, i) => Number.isInteger(index) && index >= 0 && index < level.equality[i].options.length)
  return fits ? selection : defaultSelection(level)
}

/** Selection (option indices) → choices (the actual values). */
export const choicesFor = (level, selection) => level.equality.map((segment, i) => segment.options[selection[i]])

/**
 * Calculates `start choices[0] choices[1] ...` with normal precedence (× ÷ first, then + −, left to right).
 * Returns { value } or { error: EVAL_ERROR.* }.
 */
export function evaluate(start, choices) {
  // Flatten into [number, op, number, op, number, ...]
  const tokens = [start, ...choices]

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

  const value = tokens[0]
  if (value < VALUE_RANGE.min) return { error: EVAL_ERROR.TOO_SMALL }
  if (value > VALUE_RANGE.max) return { error: EVAL_ERROR.TOO_LARGE }
  return { value }
}

/** A saved step → "6 + 4 = 10" */
export const formatStep = (step) => `${[step.from, ...step.choices].join(' ')} = ${step.result}`

/** A saved step → LaTeX for KaTeX: "6 \times 4 = 24". Operators come from OPERATIONS[op].tex. */
export const stepToTex = (step) => {
  // choices alternate op, number, op, number...
  const parts = step.choices.map((choice, i) => (i % 2 === 0 ? OPERATIONS[choice]?.tex ?? choice : choice))
  return `${[step.from, ...parts].join(' ')} = ${step.result}`
}
