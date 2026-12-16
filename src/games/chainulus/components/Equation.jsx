import { Fragment, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import {
  BRACKET_TOOLS,
  BRACKETED_POW_TOOLS,
  CANCEL_PLACING_KEY as UNSELECT_KEY,
  GROUP_SPAN_RANK,
  SAME_SPAN_ORDER,
  TOOL,
} from '../constants/tools.js'
import { OP_ID } from '../constants/operations.js'
import { VALUE_RANGE } from '../constants/equality.js'
import { VALUE_ROLL } from '../constants/motion.js'
import { ROOF_OVERHANG, STOP_EDGE } from '../constants/rangeMark.js'
import { collapseInto, expandToGoal, flipIn, rollValue, showError } from '../motion/levelMotion.js'
import { formatNumber, formatOperand, needsNegativeBrackets, numberSegments, powSegmentOf } from '../logic/equality.js'
import { canPlaceFact, canPlaceTool, factKey, hasFact, isInside, nestOrder, rangeEnds, rangeMinEnd, rangeStarts, rangesOf } from '../logic/tools.js'
import ChipPicker from './ChipPicker.jsx'
import FactMark from './FactMark.jsx'
import PowerBadge from './PowerBadge.jsx'
import RangeMark, { contentBox, markBoxes, rangeRoom } from './RangeMark.jsx'
import { REMOVE_CHIP_ATTR } from './RemoveChip.jsx'

/**
 * An element's box relative to `row`, from its layout position: transforms (a badge popping in, a pressed chip)
 * don't change it, so roofs fit the resting layout. `row` must be one of the element's offset parents.
 */
function layoutBox(el, row) {
  let left = 0
  let top = 0
  for (let node = el; node && node !== row; node = node.offsetParent) {
    left += node.offsetLeft
    top += node.offsetTop
  }
  return { left, right: left + el.offsetWidth, top, bottom: top + el.offsetHeight }
}

/** What the roofs need: each number's chip and power badge boxes, the row's font size and width. */
function measureRow(row, numberEls) {
  return {
    fontSize: parseFloat(getComputedStyle(row).fontSize),
    width: row.offsetWidth,
    boxes: numberEls.map((el) => {
      const pow = el.querySelector('.pow-btn')
      const fact = el.querySelector(':scope > .fact')
      const chip = el.querySelector(':scope > .chip')
      return {
        chip: layoutBox(chip, row),
        fact: fact ? layoutBox(fact, row) : null,
        pow: pow ? layoutBox(pow, row) : null,
      }
    }),
  }
}

const sameLayout = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** The class a number gets while a mark's end would land right after its chip, "!" or power badge (see STOP_EDGE). */
const DROP_CLASS = { [STOP_EDGE.CHIP]: 'is-drop', [STOP_EDGE.FACT]: 'is-drop-fact', [STOP_EDGE.POW]: 'is-drop-pow' }

/** What folds into the result on CONFIRM: everything between the current value and the result. */
const FOLDING_PARTS = '.op-chip, .num, .eq-eq, .roof-layer'

/**
 * The equation card: `current  op  number ...  =  result`, the reason when it can't be calculated, and CONFIRM.
 * Operators and numbers with several options are chips that open a picker. While a tool is being placed
 * (`placing`), the numbers it can go on become tap targets and the rest dims (a factorial can also go after a power
 * or a range: their badge or mark becomes a tap target too). A level's power sits at its number's top-right (a picker
 * if it offers several exponents); placed roots draw a roof over their numbers, placed parentheses and absolute values
 * a bracket on each side (see RangeMark). A factorial shows "!" after what it's on: the number (before its power,
 * 3!²), a range's mark, or brackets around a power and what it raises ((3²)!, ((2 + 3)²)!). A completed route shows
 * only that the target was reached.
 *
 * Motion: a changed result flips in, a new error's reason fades in, and the current value rolls when it changes
 * (Undo, Clear, another route). CONFIRM's sequence is run by the Level screen through `ref`:
 *   collapse()    folds the row into its result; resolves with { from, radius, fontSize, rowRect } for the travel
 *   expandGoal({ from, radius, value })  the solving step: the "Goal achieved" pill grows out of the result box
 *   currentBox()  the current value box, where the result lands
 *
 * Props:
 *   level      the level
 *   game       the level game (useLevelGame)
 *   placing    id of the tool being placed, or null
 *   onPlaced   called once the tool was put on a number
 *   onConfirm  CONFIRM was pressed
 *   ref        see "Motion" above
 */
export default function Equation({ level, game, placing, onPlaced, onConfirm, ref }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const operatorName = (symbol) => t(`operators.${OP_ID[symbol]}`)
  const { currentValue, selection, preview, completed, steps } = game
  const routeId = game.activeRoute.id
  const { tools } = selection
  const { fixed, powered } = game
  const hasError = 'error' in preview
  const numbers = numberSegments(level.equality)
  // A factorial on `target` (see factTargets in tools.js): { target, fixed } (the level's own, or the player's), or null
  const factOn = (target) => (hasFact(fixed, target) ? { target, fixed: true } : hasFact(tools, target) ? { target, fixed: false } : null)
  const rangeTarget = ({ tool, from, to }) => ({ tool, from, to })
  // The player's ranges and the level's fixed ones (marked `fixed`: shown only), with their factorials (their own,
  // or their last number's fixed one that they take: factOut)
  const ranges = [...rangesOf(fixed).map((range) => ({ ...range, fixed: true })), ...rangesOf(tools)].map((range) => ({
    ...range,
    fact: factOn(rangeTarget(range)) ?? (range.factOut ? factOn({ number: range.to }) : null),
  }))
  // A factorial after a power has brackets around the power and what it raises, (3²)!, ((2 + 3)²)!: drawn as a
  // range's parentheses (`group`, shown only), nested by GROUP_SPAN_RANK
  const group = (from, to, spanRank, fact) => ({ tool: TOOL.PAREN, from, to, group: true, spanRank, fixed: fact.fixed, fact })
  const rankOf = (range, offset) => SAME_SPAN_ORDER.indexOf(range.tool) + offset
  const groups = [
    // A root taking a power has brackets before it, (√9)² (BRACKETED_POW_TOOLS): they `wrap` the root, the power
    // badge comes after them
    ...ranges
      .filter((range) => range.powOut && BRACKETED_POW_TOOLS.includes(range.tool))
      .map((range) => ({
        tool: TOOL.PAREN,
        from: range.from,
        to: range.to,
        group: true,
        wraps: range,
        spanRank: rankOf(range, GROUP_SPAN_RANK.BEFORE_POW_OFFSET),
        fixed: range.fixed,
        fact: null,
      })),
    ...powered.flatMap((n) => {
      const fact = factOn({ number: n, afterPow: true })
      return fact ? [group(n, n, GROUP_SPAN_RANK.AROUND_NUMBER, fact)] : []
    }),
    ...ranges
      .filter((range) => range.powOut)
      .flatMap((range) => {
        const fact = factOn({ ...rangeTarget(range), afterPow: true })
        return fact ? [group(range.from, range.to, rankOf(range, GROUP_SPAN_RANK.AROUND_RANGE_OFFSET), fact)] : []
      }),
  ]
  // Every mark drawn over the numbers, each before the ones inside it
  const marks = [...ranges, ...groups].sort(nestOrder)
  // The basic guide points at the first number / operator the player can change
  const changeable = (segmentIndex) => level.equality[segmentIndex].options.length > 1
  const guideNumber = numbers.findIndex(changeable)
  const guideOperator = numbers.findIndex((segmentIndex) => changeable(segmentIndex - 1))
  const interactive = !completed && !placing

  const rowRef = useRef(null)
  const numberRefs = useRef([])
  const [layout, setLayout] = useState(null)
  const [dropTarget, setDropTarget] = useState(null)
  // The tool just put on a number, so only it animates in (not the ones already there when the page opens).
  const [justPlaced, setJustPlaced] = useState(null)
  const curRef = useRef(null)
  const resRef = useRef(null)
  const messageRef = useRef(null)
  const goalRef = useRef(null)
  const goalLabelRef = useRef(null)
  const resultText = hasError ? t('equation.unknown') : formatNumber(preview.value)

  useImperativeHandle(ref, () => ({
    async collapse() {
      const row = rowRef.current
      const result = resRef.current
      const measured = {
        from: result.getBoundingClientRect(),
        radius: getComputedStyle(result).borderRadius,
        fontSize: getComputedStyle(row).fontSize,
        rowRect: row.getBoundingClientRect(),
      }
      await collapseInto([...row.querySelectorAll(FOLDING_PARTS)], result)
      return measured
    },
    currentBox: () => curRef.current,
    expandGoal: (origin) =>
      expandToGoal({ ...origin, value: formatNumber(origin.value), pill: goalRef.current, label: goalLabelRef.current }),
  }))

  // What was shown last, to animate the differences.
  const shownRef = useRef({ routeId, steps: steps.length, value: currentValue, result: resultText, error: hasError })
  useLayoutEffect(() => {
    const before = shownRef.current
    shownRef.current = { routeId, steps: steps.length, value: currentValue, result: resultText, error: hasError }
    const sameRoute = before.routeId === routeId
    // A step added on this route is CONFIRM: its new value arrives with the travel instead of a roll.
    const stepAdded = sameRoute && steps.length > before.steps
    if (currentValue !== before.value && !stepAdded) {
      rollValue(curRef.current, formatNumber(before.value), sameRoute && steps.length < before.steps ? VALUE_ROLL.BACK : VALUE_ROLL.FORWARD)
    }
    // Same route and step: the player changed the equation.
    if (!sameRoute || steps.length !== before.steps || completed) return
    if (resultText !== before.result) flipIn(resRef.current?.firstElementChild)
    if (hasError && !before.error) showError(messageRef.current)
  }, [routeId, steps.length, currentValue, resultText, hasError, completed])

  // Roofs and parentheses are drawn from the chips' real positions: measure after every render (a picked option or
  // a placed tool moves things) and whenever the row resizes or the fonts finish loading.
  useLayoutEffect(() => {
    const row = rowRef.current
    if (!row || marks.length === 0) return
    const update = () => {
      const next = measureRow(row, numbers.map((_, n) => numberRefs.current[n]))
      setLayout((prev) => (prev && sameLayout(prev, next) ? prev : next))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(row)
    document.fonts?.ready.then(update)
    return () => observer.disconnect()
  })

  /** The range taking number n's power (see tools.js), or undefined: then the power is the number's own. */
  const powTakerAt = (n) => marks.find((range) => range.powOut && range.to === n)
  /**
   * Does `range`, ending on number `to`, go around that number's power badge? Not if it, a range around it or the
   * brackets that wrap it take the power.
   */
  const withEndPow = (range, to) => {
    const taker = powTakerAt(to)
    return !taker || (range !== taker && !isInside(range, taker) && range.wraps !== taker)
  }
  // Each mark's outer box, laid out from the inside out (see markBoxes)
  const boxes = layout ? markBoxes(marks, layout, (range) => withEndPow(range, range.to)) : null
  /** What `range`'s mark goes around over numbers `from`..`to` (its own, or where a drag would take it): the marks inside. */
  const contentOf = (range, from, to) =>
    contentBox(
      layout,
      from,
      to,
      marks.filter((other) => other !== range && !isInside(range, other) && from <= other.from && other.to <= to).map((other) => boxes.get(other)),
      withEndPow(range, to),
    )
  const rangeId = (range) => `${range.from}-${range.to}`
  const rangeKey = (range) => {
    if (range.wraps) return `wrap-${range.wraps.tool}-${range.wraps.fixed ? 'fixed-' : ''}${rangeId(range)}`
    if (range.group) return `group-${factKey(range.fact.target)}`
    if (range.fixed) return `fixed-${range.tool}-${rangeId(range)}`
    return `${range.tool}-${marks.filter((other) => !other.fixed && !other.group && other.tool === range.tool).indexOf(range)}`
  }

  // The tool mark the player tapped (a range by its tool and numbers, a factorial by its factKey): it turns red and
  // shows a Remove chip. Only while the equation is interactive, and only until the next change.
  const [selected, setSelected] = useState(null)
  const selectionKey = (tool, n) => `${tool}:${n}`
  const activeSelection = interactive ? selected : null
  const isSelected = (tool, n) => activeSelection === selectionKey(tool, n)

  // A new step, another route, or a tool being placed: nothing stays selected
  const [selectionScope, setSelectionScope] = useState({ routeId, steps: steps.length, placing })
  if (selectionScope.routeId !== routeId || selectionScope.steps !== steps.length || selectionScope.placing !== placing) {
    setSelectionScope({ routeId, steps: steps.length, placing })
    setSelected(null)
  }

  // Tapping anywhere but the Remove chip, Escape, or scrolling (the chip floats on the page) unselects
  useEffect(() => {
    if (!activeSelection) return
    const unselect = () => setSelected(null)
    const handlePointerDown = (e) => !e.target.closest(`[${REMOVE_CHIP_ATTR}]`) && unselect()
    const handleKeyDown = (e) => e.key === UNSELECT_KEY && unselect()
    document.addEventListener('pointerdown', handlePointerDown, true)
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('scroll', unselect, true)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('scroll', unselect, true)
    }
  }, [activeSelection])

  /** Removes a tool and forgets it was selected. */
  function removeTool(remove) {
    setSelected(null)
    setJustPlaced(null)
    remove()
  }

  function place(n) {
    if (placing === TOOL.FACT) {
      placeFact({ number: n })
      return
    }
    game.placeRange(placing, n)
    setJustPlaced({ tool: placing, n })
    onPlaced()
  }

  /** Puts the factorial being placed on `target` (see factTargets in tools.js). */
  function placeFact(target) {
    game.placeFact(target)
    setJustPlaced({ tool: TOOL.FACT, key: factKey(target) })
    onPlaced()
  }

  /**
   * What a range's end stop `end` ({ to, powOut, factOut }) lands right after (STOP_EDGE): the number if it takes
   * its "!", the "!" if it takes only the power, else whatever comes last: the power badge, the "!" or the number.
   */
  function stopEdge({ to, powOut, factOut }) {
    const hasFact = factOn({ number: to }) !== null
    if (factOut) return STOP_EDGE.CHIP
    if (powOut) return hasFact ? STOP_EDGE.FACT : STOP_EDGE.CHIP
    if (powered.includes(to)) return STOP_EDGE.POW
    return hasFact ? STOP_EDGE.FACT : STOP_EDGE.CHIP
  }

  /** A factorial being placed can go on `target` now. */
  const canPlaceFactOn = (target) => placing === TOOL.FACT && canPlaceFact(tools, target, numbers.length, fixed, powered)

  /** The "!" of factorial `fact` ({ target, fixed }: see factOn). */
  const factMark = ({ target, fixed: isFixed }) => (
    <FactMark
      selected={isSelected(TOOL.FACT, factKey(target))}
      onSelect={() => setSelected(selectionKey(TOOL.FACT, factKey(target)))}
      onRemove={() => removeTool(() => game.removeFact(target))}
      interactive={interactive && !isFixed}
      fixed={isFixed}
      animateIn={justPlaced?.tool === TOOL.FACT && justPlaced.key === factKey(target)}
    />
  )

  // Completed: just "Goal achieved". With no current value box here, the solving step's value doesn't fly in
  // (see travelToChain); the step still flies into History.
  if (completed) {
    return (
      <section className="eq-card" aria-label={t('equation.label')}>
        <div className="eq-row is-frozen">
          <span ref={goalRef} className="goal-reached">
            <span ref={goalLabelRef} className="goal-reached-label">
              <FontAwesomeIcon icon={ICONS.TARGET} /> {t('equation.goalReached')}
            </span>
          </span>
        </div>
        <div className="eq-foot">
          <p className="frozen-note">
            <FontAwesomeIcon icon={ICONS.FROZEN} /> {t('equation.frozen')}
          </p>
        </div>
      </section>
    )
  }

  const win = !hasError && preview.value === level.goal

  return (
    <section className="eq-card" aria-label={t('equation.label')}>
      {/* Scrolls sideways when the equation is wider than the card. A new row for each step: CONFIRM folds the old one away */}
      <div className="eq-scroll">
        <div key={steps.length} ref={rowRef} className="eq-row" role="group" aria-label={t('equation.label')}>
          <span
            ref={curRef}
            className={`eq-cur ${placing ? 'is-dim' : ''}`}
            aria-label={t('equation.current', { value: currentValue })}
            {...guideTarget(GUIDE_TARGET.CURRENT)}
          >
            <span>{formatNumber(currentValue)}</span>
          </span>

          {numbers.map((segmentIndex, n) => {
            const opSegment = level.equality[segmentIndex - 1]
            const opIndex = selection.options[segmentIndex - 1]
            const op = opSegment.options[opIndex]
            const numberSegment = level.equality[segmentIndex]
            const value = numberSegment.options[selection.options[segmentIndex]]
            const powIndex = powSegmentOf(level.equality, segmentIndex)
            const power = powIndex !== null
            const multi = numberSegment.options.length > 1
            // Its own "!", unless a range takes it (then that range draws it after its bracket)
            const fact = marks.some((range) => range.factOut && range.to === n) ? null : factOn({ number: n })
            // Room for the marks opening here (√ signs, brackets) and closing here (brackets, and a root's bar
            // reaching past the number inside another mark closing here); nested ones add up
            const opening = marks.filter((range) => range.from === n)
            const closing = marks.filter((range) => range.to === n)
            /** The room the marks of `marks` (all closing here) take after the number. */
            const closingRoom = (marks) =>
              rangeRoom(
                marks.filter((range) => BRACKET_TOOLS.includes(range.tool)).map((range) => range.tool),
                // Each mark but the innermost holds the next one
                Math.max(marks.length - 1, 0),
                // A root's bar reaches a little past the number inside another mark
                marks.filter((range) => range.tool === TOOL.ROOT && marks.some((other) => isInside(range, other))).length * ROOF_OVERHANG,
                // Their factorials' "!"
                marks.filter((range) => range.fact).length,
              )
            const roomStart = rangeRoom(
              opening.map((range) => range.tool),
              Math.max(opening.length - 1, 0),
            )
            const roomEnd = closingRoom(closing)
            // A range taking the power: the badge moves past its bracket (and the marks inside it)
            const taker = power ? powTakerAt(n) : undefined
            const powShift = taker
              ? closingRoom(closing.filter((range) => range === taker || isInside(range, taker) || range.wraps === taker))
              : null
            const roomStyle = {
              ...(roomStart && { '--range-room-start': roomStart }),
              ...(roomEnd && { '--range-room-end': roomEnd }),
              ...(powShift && { '--pow-shift': powShift }),
            }
            // A negative single number: in brackets after its operator, unless a range opens right before it (a
            // power taken by a range isn't the number's own)
            const bracketed = !multi && needsNegativeBrackets(opening.length > 0, power && !taker)
            const isTarget = placing && canPlaceTool(tools, placing, n, numbers.length, fixed, powered)
            // Placing a factorial: after the power too (the number's own, or the one the range taking it has)
            const powTarget = taker ? { ...rangeTarget(taker), afterPow: true } : { number: n, afterPow: true }
            const exponent = power ? level.equality[powIndex].options[selection.options[powIndex]] : null
            // One option: an outlined chip that can't be tapped (a picker has a background)
            const chipClass = `chip ${multi ? 'is-pick' : 'is-fixed'}`

            let chip
            if (placing) {
              chip = isTarget ? (
                <button
                  type="button"
                  className={chipClass}
                  onClick={() => place(n)}
                  aria-label={t(`tools.placeOn.${placing}`, { value })}
                >
                  <span>{formatOperand(value, bracketed)}</span>
                </button>
              ) : (
                <span className={chipClass}>
                  <span>{formatOperand(value, bracketed)}</span>
                </span>
              )
            } else if (multi) {
              chip = (
                <ChipPicker
                  options={numberSegment.options}
                  selectedIndex={selection.options[segmentIndex]}
                  renderOption={formatNumber}
                  onSelect={(index) => game.select(segmentIndex, index)}
                  label={t('equation.changeNumber', { value })}
                  listLabel={t('equation.numberList')}
                  guideId={n === guideNumber ? GUIDE_TARGET.NUMBER : undefined}
                  optionGuideId={n === guideNumber ? GUIDE_TARGET.numberOption : undefined}
                />
              )
            } else {
              chip = (
                <span className={chipClass}>
                  <span>{formatOperand(value, bracketed)}</span>
                </span>
              )
            }

            const numberClass = [
              'num',
              power && 'has-pow',
              placing && (isTarget ? 'is-target' : 'is-not-target'),
              // While dragging a mark's end: the item that would be its edge inside (see STOP_EDGE), one at a time
              dropTarget?.n === n && DROP_CLASS[dropTarget.edge],
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <Fragment key={n}>
                {opSegment.options.length === 1 ? (
                  <span className="chip is-fixed op-chip" aria-label={operatorName(op)}>
                    <span>{op}</span>
                  </span>
                ) : interactive ? (
                  <ChipPicker
                    className="op-chip"
                    guideId={n === guideOperator ? GUIDE_TARGET.OPERATOR : undefined}
                    optionGuideId={n === guideOperator ? GUIDE_TARGET.operatorOption : undefined}
                    options={opSegment.options}
                    selectedIndex={opIndex}
                    onSelect={(index) => game.select(segmentIndex - 1, index)}
                    label={t('equation.changeOperator', { name: operatorName(op) })}
                    listLabel={t('equation.operatorList')}
                    optionLabel={operatorName}
                  />
                ) : (
                  <span className="chip is-pick op-chip is-dim" aria-label={operatorName(op)}>
                    <span>{op}</span>
                  </span>
                )}
                <span ref={(el) => (numberRefs.current[n] = el)} className={numberClass} style={roomStyle}>
                  {chip}
                  {fact && factMark(fact)}
                  {power && (
                    <PowerBadge
                      exponents={level.equality[powIndex].options}
                      exponentIndex={selection.options[powIndex]}
                      onChange={(index) => game.select(powIndex, index)}
                      interactive={interactive}
                      onPlace={canPlaceFactOn(powTarget) ? () => placeFact(powTarget) : null}
                      placeLabel={t('tools.placeFactAfterPower', { value: exponent })}
                    />
                  )}
                </span>
              </Fragment>
            )
          })}

          <span className="eq-eq">=</span>
          <span
            ref={resRef}
            className={`eq-res ${hasError ? 'is-error' : ''} ${win ? 'is-win' : ''}`}
            aria-label={hasError ? t('equation.resultUnknown') : t('equation.result', { value: preview.value })}
          >
            <span>{resultText}</span>
          </span>

          {layout && marks.length > 0 && (
            <div className="roof-layer">
              {marks.map((range) => (
                <RangeMark
                  // By its place among its tool's ranges, not its numbers: moving a side keeps the same mark (and a
                  // handle's focus)
                  key={rangeKey(range)}
                  tool={range.tool}
                  rowRef={rowRef}
                  layout={layout}
                  from={range.from}
                  to={range.to}
                  contentOf={(from, to) => contentOf(range, from, to)}
                  starts={range.fixed || range.group ? [range.from] : rangeStarts(tools, range.tool, range.from, range.to, fixed)}
                  powOut={Boolean(range.powOut)}
                  factOut={Boolean(range.factOut)}
                  ends={(range.fixed || range.group
                    ? [{ to: range.to, powOut: Boolean(range.powOut), factOut: Boolean(range.factOut) }]
                    : rangeEnds(tools, range.tool, range.from, range.to, numbers.length, fixed, powered)
                  ).map((end) => ({ ...end, edge: stopEdge(end) }))}
                  onMoveStart={(from) => {
                    // Its first number changes: don't let it draw in again as if just placed there
                    setJustPlaced(null)
                    game.moveRangeStart(range.tool, range.from, range.to, from)
                  }}
                  onResize={(to) => game.resizeRange(range.tool, range.from, range.to, to)}
                  onDropTarget={setDropTarget}
                  selected={isSelected(range.tool, rangeId(range))}
                  onSelect={() => setSelected(selectionKey(range.tool, rangeId(range)))}
                  onRemove={() => removeTool(() => game.removeRange(range.tool, range.from, range.to))}
                  interactive={interactive && !range.fixed && !range.group}
                  fixed={range.fixed}
                  animateIn={
                    range.group
                      ? Boolean(range.fact) && justPlaced?.tool === TOOL.FACT && justPlaced.key === factKey(range.fact.target)
                      : !range.fixed && justPlaced?.tool === range.tool && justPlaced.n === range.from && range.to === rangeMinEnd(range.tool, range.from)
                  }
                  factMark={range.fact && factMark(range.fact)}
                  onPlace={!range.group && canPlaceFactOn(rangeTarget(range)) ? () => placeFact(rangeTarget(range)) : null}
                  placeLabel={t(`tools.placeFactAfter.${range.tool}`)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div ref={messageRef} className="eq-message" aria-live="polite">
        {hasError && (
          <p className="eq-error">
            <FontAwesomeIcon icon={ICONS.ERROR} /> {t(`equation.errors.${preview.error}`, VALUE_RANGE)}
          </p>
        )}
      </div>

      <div className="eq-foot">
        <button
          type="button"
          className="btn btn-primary btn-confirm"
          onClick={onConfirm}
          disabled={!game.canCalculate}
          {...guideTarget(GUIDE_TARGET.CONFIRM)}
        >
          <FontAwesomeIcon icon={ICONS.CONFIRM} /> {t('equation.confirm')}
        </button>
      </div>
    </section>
  )
}
