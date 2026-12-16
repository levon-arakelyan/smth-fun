import { MARKER, SEGMENT } from '../constants/equality.js'
import { MAX_RANGE_DEPTH, MIN_RANGE_SPAN, RANGE_PROBLEM, RANGE_TOOLS, SAME_SPAN_ORDER } from '../constants/tools.js'
import { NO_TOOLS, rangeLists, rangesProblem } from './tools.js'

/*
 * Fixed tools: tools the level itself puts on the equation's numbers, written as markers between its segments
 * (parenStart() ... parenEnd(), fact(): see constants/equality.js and data/worlds.js). They're always there, the
 * player can't move or remove them, and they spend no uses.
 *
 * readFixedTools() runs once per level when the game loads: it takes the markers out of `equality` (so every
 * segment index, and the saved selections that use them, stay as without markers) and turns them into a tools
 * object, the same shape as placed tools (see tools.js): the level's `fixedTools`.
 *
 * Open ranges are kept on a stack, so ranges nest (each ...End() closes the last range opened) and can't cross.
 *
 * A pow right after an ...End() still belongs to the number before it (so `equality` stays op, number, pow...),
 * but the range just closed takes it (`powOut`): absEnd(), pow(2) → |...|², rootEnd(), pow(2) → (√...)².
 *
 * A fact() goes on what comes right before it: a number (num(3), fact() → 3!), a range (absEnd(), fact() → |...|!),
 * or a power: after it (num(3), pow(2), fact() → (3²)!; absEnd(), pow(2), fact() → (|...|²)!). Before a power it
 * comes first: num(3), fact(), pow(2) → 3!², absEnd(), fact(), pow(2) → |...|!².
 */

/** How far along what follows a number or ...End() is: nothing yet, a fact(), a pow, a fact() after the pow. */
const TAIL = { BASE: 'base', FACT: 'fact', POW: 'pow', POW_FACT: 'powFact' }

const isMarker = (item) => Object.values(MARKER).includes(item?.type)

/** The nearest segment (not a marker) before / after item `i` of the written equality. */
const segmentBefore = (written, i) => written.slice(0, i).findLast((item) => !isMarker(item))
const segmentAfter = (written, i) => written.slice(i + 1).find((item) => !isMarker(item))

const startName = (tool) => `${tool}Start()`
const endName = (tool) => `${tool}End()`

/** What's wrong with the fixed ranges together (see rangesProblem in tools.js). */
const PROBLEM_TEXT = {
  [RANGE_PROBLEM.CROSS]: 'fixed ranges cross each other',
  [RANGE_PROBLEM.SAME_SPAN]: `only ${SAME_SPAN_ORDER.map((tool) => `${tool}Start()`).join(' then ')} may cover the same numbers`,
  [RANGE_PROBLEM.TOO_DEEP]: `fixed ranges are nested more than ${MAX_RANGE_DEPTH} deep`,
  [RANGE_PROBLEM.POW_TOOL]: 'this range can\'t be followed by a pow',
  [RANGE_PROBLEM.FACT_TOOL]: 'this range can\'t take a fact()',
  [RANGE_PROBLEM.POW_TWICE]: 'a number can have only one pow',
  [RANGE_PROBLEM.FACT_TWICE]: "only one range can take a number's fact()",
}

/**
 * The level's written `equality` → { equality (without markers), sourceIndex (each segment's index in the written
 * one, for error messages), fixedTools, errors }.
 */
export function readFixedTools(written) {
  if (!Array.isArray(written)) return { equality: written, sourceIndex: [], fixedTools: NO_TOOLS, errors: [] }

  const equality = []
  const sourceIndex = []
  const errors = []
  const ranges = []
  const facts = []
  // Open ranges: { tool, at (item index), from (the number it starts on) }
  const open = []
  // Number segments read so far: the next number is number `numbers`
  let numbers = 0
  // What the items after a number or ...End() go on: { number } or { range } (null: nothing, after an operator or
  // ...Start()), and how far along it is: TAIL.* (a fact() or pow() may follow only in that order)
  let tail = null

  written.forEach((item, i) => {
    const where = `segment ${i}`
    if (item?.type === MARKER.RANGE_START) {
      tail = null
      if (!RANGE_TOOLS.includes(item.tool)) return errors.push(`${where}: unknown tool "${item.tool}"`)
      if (segmentAfter(written, i)?.type !== SEGMENT.NUMBER) errors.push(`${where}: ${startName(item.tool)} must come right before a number`)
      open.push({ tool: item.tool, at: i, from: numbers })
      return
    }

    if (item?.type === MARKER.RANGE_END) {
      tail = null
      if (!RANGE_TOOLS.includes(item.tool)) return errors.push(`${where}: unknown tool "${item.tool}"`)
      const start = open.pop()
      if (!start) return errors.push(`${where}: ${endName(item.tool)} has no ${startName(item.tool)} before it`)
      if (start.tool !== item.tool) return errors.push(`${where}: ${endName(item.tool)} closes ${startName(start.tool)} (segment ${start.at})`)
      const before = segmentBefore(written, i)?.type
      if (before !== SEGMENT.NUMBER && before !== SEGMENT.POW) return errors.push(`${where}: ${endName(item.tool)} must come after a number`)
      const to = numbers - 1
      const span = to - start.from + 1
      if (span < MIN_RANGE_SPAN[item.tool]) {
        return errors.push(`${where}: ${startName(item.tool)} ... ${endName(item.tool)} must cover at least ${MIN_RANGE_SPAN[item.tool]} numbers`)
      }
      // On the same numbers as the range just closed inside it: only in SAME_SPAN_ORDER (√|x|, not |√x|)
      const inner = ranges.at(-1)
      if (inner && inner.from === start.from && inner.to === to && SAME_SPAN_ORDER.indexOf(item.tool) > SAME_SPAN_ORDER.indexOf(inner.tool)) {
        return errors.push(`${where}: ${startName(item.tool)} around ${startName(inner.tool)} on the same numbers changes nothing`)
      }
      const range = { tool: item.tool, from: start.from, to }
      ranges.push(range)
      tail = { range, stage: TAIL.BASE }
      return
    }

    // A pow after an ...End() (and maybe its fact()): that range takes it (it's still the number's pow segment, kept below)
    if (item?.type === SEGMENT.POW && tail?.range) {
      if (segmentBefore(written, i)?.type === SEGMENT.POW) errors.push(`${where}: a number can have only one pow`)
      else tail.range.powOut = true
    }

    if (item?.type === MARKER.FACT) {
      if (!tail) return errors.push(`${where}: fact() must come right after a number, a pow or an ...End()`)
      if (tail.stage === TAIL.FACT || tail.stage === TAIL.POW_FACT) return errors.push(`${where}: only one fact() can go there`)
      const afterPow = tail.stage === TAIL.POW
      const on = tail.range ? { tool: tail.range.tool, from: tail.range.from, to: tail.range.to } : { number: tail.number }
      facts.push(afterPow ? { ...on, afterPow: true } : on)
      tail.stage = afterPow ? TAIL.POW_FACT : TAIL.FACT
      return
    }

    // A segment: kept (validateLevel checks it)
    if (item?.type === SEGMENT.NUMBER) tail = { number: numbers, stage: TAIL.BASE }
    else if (item?.type === SEGMENT.POW) {
      if (tail) tail.stage = TAIL.POW
    } else tail = null
    if (item?.type === SEGMENT.NUMBER) numbers++
    equality.push(item)
    sourceIndex.push(i)
  })

  open.forEach((start) => errors.push(`segment ${start.at}: ${startName(start.tool)} has no ${endName(start.tool)} after it`))
  const problem = rangesProblem(ranges)
  if (problem) errors.push(PROBLEM_TEXT[problem])
  return { equality, sourceIndex, fixedTools: { ...rangeLists(ranges), facts }, errors }
}
