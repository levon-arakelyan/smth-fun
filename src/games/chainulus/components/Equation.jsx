import { Fragment, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import { BRACKET_TOOLS, CANCEL_PLACING_KEY as UNSELECT_KEY, TOOL } from '../constants/tools.js'
import { OP_ID } from '../constants/operations.js'
import { VALUE_RANGE } from '../constants/equality.js'
import { VALUE_ROLL } from '../constants/motion.js'
import { collapseInto, expandToGoal, flipIn, rollValue, showError } from '../motion/levelMotion.js'
import { formatNumber, formatOperand, nextOpSegment, numberSegments, powSegmentOf } from '../logic/equality.js'
import {
  canPlaceTool,
  hasFact,
  rangeEndLimit,
  rangeMaxStart,
  rangeMinEnd,
  rangeStartLimit,
  rangesOf,
} from '../logic/tools.js'
import ChipPicker from './ChipPicker.jsx'
import FactMark from './FactMark.jsx'
import PowerBadge from './PowerBadge.jsx'
import RangeMark, { bracketRoom } from './RangeMark.jsx'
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
        // A picker chip has a background: brackets keep more space from it
        pick: chip.classList.contains('is-pick'),
        fact: fact ? layoutBox(fact, row) : null,
        pow: pow ? layoutBox(pow, row) : null,
      }
    }),
  }
}

const sameLayout = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** What folds into the result on CONFIRM: everything between the current value and the result. */
const FOLDING_PARTS = '.eq-op, .op-chip, .num, .eq-eq, .roof-layer'

/**
 * The equation card: `current  op  number ...  =  result`, the reason when it can't be calculated, and CONFIRM.
 * Operators and numbers with several options are chips that open a picker. While a tool is being placed
 * (`placing`), the numbers it can go on become tap targets and the rest dims. A placed factorial shows "!" after its number; a level's power sits at its number's
 * top-right (a picker if it offers several exponents); placed roots draw a roof over their numbers, placed parentheses and absolute values a bracket on each side (see RangeMark). A completed route shows only that the target was reached.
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
  const ranges = rangesOf(tools)
  const hasError = 'error' in preview
  const numbers = numberSegments(level.equality)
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
    if (!row || ranges.length === 0) return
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

  // The tool mark the player tapped (a range by its first number, a factorial by its number): it turns red and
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
    if (placing === TOOL.FACT) game.placeFact(n)
    else game.placeRange(placing, n)
    setJustPlaced({ tool: placing, n })
    onPlaced()
  }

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
            const fact = hasFact(tools, n)
            const startsRange = ranges.find((range) => range.from === n)
            // Room for the √ sign, or for a bracket (parentheses, absolute value) on each side
            const startsRoot = startsRange?.tool === TOOL.ROOT
            const startsBracket = startsRange && BRACKET_TOOLS.includes(startsRange.tool)
            const endsBracket = ranges.find((range) => BRACKET_TOOLS.includes(range.tool) && range.to === n)
            const isTarget = placing && canPlaceTool(tools, placing, n, numbers.length)
            const multi = numberSegment.options.length > 1
            // A bracket keeps more space from a picker chip (this number, or the operator beside it) or a power badge
            const isPickOp = (opSegmentIndex) => level.equality[opSegmentIndex]?.options.length > 1
            const bracketStyle = {
              ...(startsBracket && { '--bracket-room-start': bracketRoom(startsRange.tool, multi, isPickOp(segmentIndex - 1)) }),
              ...(endsBracket && { '--bracket-room-end': bracketRoom(endsBracket.tool, multi || power, isPickOp(nextOpSegment(level.equality, segmentIndex))) }),
            }

            let chip
            if (placing) {
              chip = isTarget ? (
                <button
                  type="button"
                  className={`chip ${multi ? 'is-pick' : ''}`}
                  onClick={() => place(n)}
                  aria-label={t(`tools.placeOn.${placing}`, { value })}
                >
                  <span>{formatOperand(value, !multi)}</span>
                </button>
              ) : (
                <span className={`chip ${multi ? 'is-pick' : ''}`}>
                  <span>{formatOperand(value, !multi)}</span>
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
                <span className="chip">
                  <span>{formatOperand(value, !multi)}</span>
                </span>
              )
            }

            const numberClass = [
              'num',
              startsRoot && 'is-root-start',
              startsBracket && 'is-bracket-start',
              endsBracket && 'is-bracket-end',
              power && 'has-pow',
              placing && (isTarget ? 'is-target' : 'is-not-target'),
              dropTarget === n && 'is-drop',
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <Fragment key={n}>
                {opSegment.options.length === 1 ? (
                  <span className="eq-op" aria-label={operatorName(op)}>
                    {op}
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
                <span ref={(el) => (numberRefs.current[n] = el)} className={numberClass} style={bracketStyle}>
                  {chip}
                  {fact && (
                    <FactMark
                      selected={isSelected(TOOL.FACT, n)}
                      onSelect={() => setSelected(selectionKey(TOOL.FACT, n))}
                      onRemove={() => removeTool(() => game.removeFact(n))}
                      interactive={interactive}
                      animateIn={justPlaced?.tool === TOOL.FACT && justPlaced.n === n}
                    />
                  )}
                  {power && (
                    <PowerBadge
                      exponents={level.equality[powIndex].options}
                      exponentIndex={selection.options[powIndex]}
                      onChange={(index) => game.select(powIndex, index)}
                      interactive={interactive}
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

          {layout && ranges.length > 0 && (
            <div className="roof-layer">
              {ranges.map((range, i) => (
                <RangeMark
                  // By its place, not its first number: moving its start keeps the same mark (and a handle's focus).
                  // Ranges never pass each other, so the places stay in order
                  key={`${range.tool}-${i}`}
                  tool={range.tool}
                  rowRef={rowRef}
                  layout={layout}
                  from={range.from}
                  to={range.to}
                  startLimit={rangeStartLimit(tools, range.from)}
                  maxStart={rangeMaxStart(range.tool, range.to)}
                  minEnd={rangeMinEnd(range.tool, range.from)}
                  limit={rangeEndLimit(tools, range.from, numbers.length)}
                  onMoveStart={(from) => {
                    // Its first number changes: don't let it draw in again as if just placed there
                    setJustPlaced(null)
                    game.moveRangeStart(range.tool, range.from, from)
                  }}
                  onResize={(to) => game.resizeRange(range.tool, range.from, to)}
                  onDropTarget={setDropTarget}
                  selected={isSelected(range.tool, range.from)}
                  onSelect={() => setSelected(selectionKey(range.tool, range.from))}
                  onRemove={() => removeTool(() => game.removeRange(range.tool, range.from))}
                  interactive={interactive}
                  animateIn={justPlaced?.tool === range.tool && justPlaced.n === range.from}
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
