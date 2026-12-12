import {
  BOSS_ANSWER_COUNT,
  BOSS_MAX_TRIES,
  BOSS_PHASES,
  FACT_BASE_RANGE,
  FALLBACK_OPS,
  FILLED_GAP_CLASS,
  GAP_KIND,
  GAP_END_TEX,
  GAP_TEX,
  NUMBER_DISTRACTOR_OFFSETS,
  opGapTex,
  POW_ANSWERS,
  POW_BASE_RANGE,
  SHAPE_SEPARATOR,
  SHAPE_TOKEN,
} from '../constants/boss.js'
import { NEGATIVE_BRACKETS_TEX, SEGMENT, VALUE_RANGE, absEnd, absStart, fact, num, op, parenEnd, parenStart, pow, rootEnd, rootStart } from '../constants/equality.js'
import { evaluate, formatNumber, stepExpressionTex } from './equality.js'
import { readFixedTools } from './fixedTools.js'
import { OPERATIONS } from './operations.js'

/*
 * The boss fight's equations (see constants/boss.js). Pure functions; `random` is a function like Math.random, so
 * tests can pass their own.
 *
 * An equation is built like a level's step: a first number (`start`), then a level-like `equality` with one option
 * per segment and fixed tools, calculated with evaluate(). Its gap is one of its segments (an operator, a number, a
 * power), never the first number: that's the previous equation's result, which the player already has.
 * The equations make a chain: each one starts from the previous one's result. A phase's shapes can't always go on
 * from any number, so its `fallbackShape` (built with FALLBACK_OPS) is there to keep the chain going.
 */

/** The phase the fight is in, with the boss at `hp`. */
export const phaseAt = (hp) => BOSS_PHASES.findLast((phase) => hp <= phase.fromHp) ?? BOSS_PHASES[0]

/** The shortest and longest time an equation gets, over the phases (for the rules). */
export const secondsRange = () => {
  const seconds = BOSS_PHASES.map((phase) => phase.seconds)
  return { min: Math.min(...seconds), max: Math.max(...seconds) }
}

const randomInt = (random, { min, max }) => min + Math.floor(random() * (max - min + 1))

const pick = (random, list) => list[Math.floor(random() * list.length)]

/** One of `entries` ({ weight }), each picked in proportion to its weight. */
function pickWeighted(random, entries) {
  let roll = random() * entries.reduce((sum, entry) => sum + entry.weight, 0)
  return entries.find((entry) => (roll -= entry.weight) < 0) ?? entries[entries.length - 1]
}

/** The range a number is drawn from: a small one under a power or a factorial (the token after it). */
function numberRange(phase, next) {
  if (next === SHAPE_TOKEN.POW) return POW_BASE_RANGE
  if (next === SHAPE_TOKEN.FACT) return FACT_BASE_RANGE
  return phase.numbers
}

/** `list` in random order (a new array). */
function shuffle(random, list) {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** The written equality (segments and markers, as in data/worlds.js) for the shape's tokens after its first number. */
function writeShape(tokens, phase, ops, random) {
  const make = {
    [SHAPE_TOKEN.NUMBER]: (next) => num(randomInt(random, numberRange(phase, next))),
    [SHAPE_TOKEN.OP]: () => op(pick(random, ops)),
    [SHAPE_TOKEN.POW]: () => pow(pick(random, phase.powers)),
    [SHAPE_TOKEN.FACT]: fact,
    [SHAPE_TOKEN.PAREN_START]: parenStart,
    [SHAPE_TOKEN.PAREN_END]: parenEnd,
    [SHAPE_TOKEN.ROOT_START]: rootStart,
    [SHAPE_TOKEN.ROOT_END]: rootEnd,
    [SHAPE_TOKEN.ABS_START]: absStart,
    [SHAPE_TOKEN.ABS_END]: absEnd,
  }
  return tokens.map((token, i) => {
    if (!make[token]) throw new Error(`[Chainulus] Unknown boss shape token "${token}"`)
    return make[token](tokens[i + 1])
  })
}

/** A random equation of `shape` with operators from `ops`, from `start` (random if not given): { start, level, choices }. */
function buildEquation(shape, phase, ops, start, random) {
  const [first, ...rest] = shape.split(SHAPE_SEPARATOR)
  if (first !== SHAPE_TOKEN.NUMBER) throw new Error(`[Chainulus] A boss shape must start with a number: "${shape}"`)
  const { equality, fixedTools, errors } = readFixedTools(writeShape(rest, phase, ops, random))
  if (errors.length > 0) throw new Error(`[Chainulus] Boss shape "${shape}" is invalid:\n- ${errors.join('\n- ')}`)
  const level = { equality, fixedTools }
  return { start: start ?? randomInt(random, phase.numbers), level, choices: equality.map((segment) => segment.options[0]) }
}

/** Where the equation's gaps of `kind` can go: segment indices. */
function gapSlots(equation, kind) {
  const segmentsOf = (type) => equation.level.equality.flatMap((segment, i) => (segment.type === type ? [i] : []))
  if (kind === GAP_KIND.NUMBER) return segmentsOf(SEGMENT.NUMBER)
  if (kind === GAP_KIND.OP) return segmentsOf(SEGMENT.OP)
  return segmentsOf(SEGMENT.POW)
}

/** The equation with `value` in the gap's place: { start, choices }. */
function fill(equation, slot, value) {
  return { start: equation.start, choices: equation.choices.map((choice, i) => (i === slot ? value : choice)) }
}

/** What's in the gap's place now. */
const valueAt = (equation, slot) => equation.choices[slot]

/** Does `value` in the gap make the equation come out at `result`? */
function fits(equation, slot, value, result) {
  const { start, choices } = fill(equation, slot, value)
  const evaluated = evaluate(start, equation.level, choices)
  return !('error' in evaluated) && evaluated.value === result
}

/** Every answer the gap could offer besides the right one (each one wrong, but maybe impossible to calculate). */
function wrongAnswers(kind, right, phase) {
  if (kind === GAP_KIND.OP) return phase.ops.filter((symbol) => symbol !== right)
  if (kind === GAP_KIND.POW) return POW_ANSWERS.filter((power) => power !== right)
  const near = [...NUMBER_DISTRACTOR_OFFSETS.map((offset) => right + offset), -right]
  // Within the phase's numbers too: a −6 among numbers that are all 0–20 would give itself away
  const min = Math.max(VALUE_RANGE.min, Math.min(phase.numbers.min, right))
  const max = Math.min(VALUE_RANGE.max, Math.max(phase.numbers.max, right))
  return [...new Set(near)].filter((value) => value !== right && value >= min && value <= max)
}

/** An answer as LaTeX. */
function answerTex(kind, value) {
  if (kind === GAP_KIND.OP) return OPERATIONS[value].tex
  // A power shows as its number alone, like any number
  return formatNumber(value)
}

/** The right answer in the gap's place, as LaTeX for stepExpressionTex, marked by FILLED_GAP_CLASS. */
function filledTex(kind, value) {
  let tex = answerTex(kind, value)
  // An operator is a plain symbol inside its tile: KaTeX takes ∥ for a relation and would add its spacing inside the
  // tile, pushing the symbol left (the \mathbin around the tile gives the operator spacing outside it)
  if (kind === GAP_KIND.OP) tex = `\\mathord{${tex}}`
  // A negative number (always after an operator: the gap is never the first number) keeps its brackets: "6 − (−3)"
  if (kind === GAP_KIND.NUMBER && value < 0) tex = `${NEGATIVE_BRACKETS_TEX.open}${tex}${NEGATIVE_BRACKETS_TEX.close}`
  const marked = `\\htmlClass{${FILLED_GAP_CLASS}}{${tex}}${GAP_END_TEX}`
  return kind === GAP_KIND.OP ? opGapTex(marked) : marked
}

/** The equation's left side as LaTeX, with `tex` in the gap's place. */
function leftTex(equation, slot, tex) {
  const { start, choices } = fill(equation, slot, tex)
  return stepExpressionTex({ from: start, choices }, equation.level)
}

/**
 * A question from one of `shapes` ([{ shape, weight }], picked by weight; operators from `ops`), from `start` if given,
 * or null if none was found in BOSS_MAX_TRIES.
 */
function tryQuestion(phase, shapes, ops, start, random) {
  for (let tries = 0; tries < BOSS_MAX_TRIES; tries++) {
    const equation = buildEquation(pickWeighted(random, shapes).shape, phase, ops, start, random)
    const evaluated = evaluate(equation.start, equation.level, equation.choices)
    if ('error' in evaluated) continue
    const result = evaluated.value
    if (result < phase.results.min || result > phase.results.max) continue

    const kinds = phase.gaps.filter((kind) => gapSlots(equation, kind).length > 0)
    if (kinds.length === 0) continue
    const kind = pick(random, kinds)
    const slot = pick(random, gapSlots(equation, kind))
    const right = valueAt(equation, slot)
    // Wrong answers must really be wrong: none of them may also fit the gap
    const wrong = wrongAnswers(kind, right, phase).filter((value) => !fits(equation, slot, value, result))
    if (wrong.length < BOSS_ANSWER_COUNT - 1) continue

    const values = shuffle(random, [right, ...shuffle(random, wrong).slice(0, BOSS_ANSWER_COUNT - 1)])
    return {
      tex: `${leftTex(equation, slot, kind === GAP_KIND.OP ? opGapTex(GAP_TEX) : GAP_TEX)} = ${result}`,
      solvedTex: `${leftTex(equation, slot, filledTex(kind, right))} = ${result}`,
      answers: values.map((value) => ({ value, tex: answerTex(kind, value) })),
      rightIndex: values.indexOf(right),
      result,
    }
  }
  return null
}

/**
 * A random equation for `phase`, starting from `start` (the previous equation's result; random for the first one),
 * with a gap and BOSS_ANSWER_COUNT answers, exactly one of them right. The gap is never on the start.
 *   { tex          the equation as LaTeX, the gap drawn as a tile: "7 \times ? + 3 = 31"
 *     solvedTex    the same with the right answer in the gap (marked by FILLED_GAP_CLASS)
 *     answers      [{ value, tex }]
 *     rightIndex   which answer is right
 *     result       what it comes out at: the next equation's start }
 */
export function generateQuestion(phase, random = Math.random, start = undefined) {
  const question =
    tryQuestion(phase, phase.shapes, phase.ops, start, random) ??
    tryQuestion(phase, [{ shape: phase.fallbackShape, weight: 1 }], FALLBACK_OPS, start, random)
  if (!question) throw new Error(`[Chainulus] No boss equation found for phase "${phase.id}" from ${start}`)
  return question
}
