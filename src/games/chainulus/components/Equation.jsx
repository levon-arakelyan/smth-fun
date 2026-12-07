import { Fragment, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { TOOL } from '../constants/tools.js'
import { VALUE_ROLL } from '../constants/motion.js'
import { collapseInto, flipIn, rollValue, shakeError } from '../motion/levelMotion.js'
import { numberSegments } from '../logic/equality.js'
import { canPlacePower, canPlaceRoot, powerOf, rootEndLimit } from '../logic/tools.js'
import ChipPicker from './ChipPicker.jsx'
import PowerBadge from './PowerBadge.jsx'
import RootRoof from './RootRoof.jsx'

const CAN_PLACE = {
  [TOOL.ROOT]: canPlaceRoot,
  [TOOL.POWER]: canPlacePower,
}

const PLACE_LABEL = {
  [TOOL.ROOT]: MESSAGES.PLACE_ROOT_ON,
  [TOOL.POWER]: MESSAGES.PLACE_POWER_ON,
}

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
      return { chip: layoutBox(el.querySelector(':scope > .chip'), row), pow: pow ? layoutBox(pow, row) : null }
    }),
  }
}

const sameLayout = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** What folds into the result on CONFIRM!: everything between the current value and the result. */
const FOLDING_PARTS = '.eq-op, .op-chip, .num, .eq-eq, .roof-layer'

/**
 * The equation card: `current  op  number ...  =  result`, the reason when it can't be calculated, and CONFIRM!.
 * Operators and numbers with several options are chips that open a picker. While a tool is being placed
 * (`placing`), the numbers it can go on become tap targets and the rest dims. Placed powers sit at their number's
 * top-right; placed roots draw a roof over their numbers. A completed route shows only that the target was reached.
 *
 * Motion: a changed result flips in, a new error shakes the row, and the current value rolls when it changes
 * (Undo, Clear, another route). CONFIRM!'s sequence is run by the Level screen through `ref`:
 *   collapse()    folds the row into its result; resolves with { from, fontSize, rowRect } for the travel
 *   currentBox()  the current value box, where the result lands
 *
 * Props:
 *   level      the level
 *   game       the level game (useLevelGame)
 *   placing    id of the tool being placed, or null
 *   onPlaced   called once the tool was put on a number
 *   onConfirm  CONFIRM! was pressed
 *   ref        see "Motion" above
 */
export default function Equation({ level, game, placing, onPlaced, onConfirm, ref }) {
  const { currentValue, selection, preview, completed, steps } = game
  const routeId = game.activeRoute.id
  const { tools } = selection
  const hasError = 'error' in preview
  const numbers = numberSegments(level.equality)
  const exponents = level.tools?.[TOOL.POWER]?.exponents ?? []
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
  const resultText = hasError ? MESSAGES.UNKNOWN_RESULT : String(preview.value)

  useImperativeHandle(ref, () => ({
    async collapse() {
      const row = rowRef.current
      const result = resRef.current
      const measured = { from: result.getBoundingClientRect(), fontSize: getComputedStyle(row).fontSize, rowRect: row.getBoundingClientRect() }
      await collapseInto([...row.querySelectorAll(FOLDING_PARTS)], result)
      return measured
    },
    currentBox: () => curRef.current,
  }))

  // What was shown last, to animate the differences.
  const shownRef = useRef({ routeId, steps: steps.length, value: currentValue, result: resultText, error: hasError })
  useLayoutEffect(() => {
    const before = shownRef.current
    shownRef.current = { routeId, steps: steps.length, value: currentValue, result: resultText, error: hasError }
    const sameRoute = before.routeId === routeId
    // A step added on this route is CONFIRM!: its new value arrives with the travel instead of a roll.
    const stepAdded = sameRoute && steps.length > before.steps
    if (currentValue !== before.value && !stepAdded) {
      rollValue(curRef.current, before.value, sameRoute && steps.length < before.steps ? VALUE_ROLL.BACK : VALUE_ROLL.FORWARD)
    }
    // Same route and step: the player changed the equation.
    if (!sameRoute || steps.length !== before.steps || completed) return
    if (resultText !== before.result) flipIn(resRef.current?.firstElementChild)
    if (hasError && !before.error) shakeError(rowRef.current, messageRef.current)
  }, [routeId, steps.length, currentValue, resultText, hasError, completed])

  // Roofs are drawn from the chips' real positions: measure after every render (a picked option or a placed tool
  // moves things) and whenever the row resizes or the fonts finish loading.
  useLayoutEffect(() => {
    const row = rowRef.current
    if (!row || tools.roots.length === 0) return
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

  function place(n) {
    if (placing === TOOL.ROOT) game.placeRoot(n)
    if (placing === TOOL.POWER) game.placePower(n)
    setJustPlaced({ tool: placing, n })
    onPlaced()
  }

  if (completed) {
    return (
      <section className="eq-card" aria-label={MESSAGES.EQUATION_LABEL}>
        <div className="eq-row is-frozen" role="group" aria-label={MESSAGES.TARGET_REACHED_LABEL}>
          <span ref={curRef} className="eq-cur" aria-label={MESSAGES.CURRENT_VALUE_LABEL(currentValue)}>
            <span>{currentValue}</span>
          </span>
          <span className="eq-eq">=</span>
          <span className="goal-reached">
            <FontAwesomeIcon icon={ICONS.TARGET} /> {MESSAGES.TARGET_REACHED}
          </span>
        </div>
        <div className="eq-foot">
          <p className="frozen-note">
            <FontAwesomeIcon icon={ICONS.FROZEN} /> {MESSAGES.ROUTE_FROZEN}
          </p>
        </div>
      </section>
    )
  }

  const win = !hasError && preview.value === level.goal

  return (
    <section className="eq-card" aria-label={MESSAGES.EQUATION_LABEL}>
      {/* A new row for each step: CONFIRM! folds the old one away */}
      <div key={steps.length} ref={rowRef} className="eq-row" role="group" aria-label={MESSAGES.EQUATION_LABEL}>
        <span ref={curRef} className={`eq-cur ${placing ? 'is-dim' : ''}`} aria-label={MESSAGES.CURRENT_VALUE_LABEL(currentValue)}>
          <span>{currentValue}</span>
        </span>

        {numbers.map((segmentIndex, n) => {
          const opSegment = level.equality[segmentIndex - 1]
          const opIndex = selection.options[segmentIndex - 1]
          const op = opSegment.options[opIndex]
          const numberSegment = level.equality[segmentIndex]
          const value = numberSegment.options[selection.options[segmentIndex]]
          const power = powerOf(tools, n)
          const startsRoot = tools.roots.some((root) => root.from === n)
          const isTarget = placing && CAN_PLACE[placing](tools, n)
          const multi = numberSegment.options.length > 1

          let chip
          if (placing) {
            chip = isTarget ? (
              <button type="button" className={`chip ${multi ? 'is-pick' : ''}`} onClick={() => place(n)} aria-label={PLACE_LABEL[placing](value)}>
                <span>{value}</span>
              </button>
            ) : (
              <span className={`chip ${multi ? 'is-pick' : ''}`}>
                <span>{value}</span>
              </span>
            )
          } else if (multi) {
            chip = (
              <ChipPicker
                options={numberSegment.options}
                selectedIndex={selection.options[segmentIndex]}
                onSelect={(index) => game.select(segmentIndex, index)}
                label={MESSAGES.CHANGE_NUMBER(value)}
                listLabel={MESSAGES.NUMBER_LIST}
              />
            )
          } else {
            chip = (
              <span className="chip">
                <span>{value}</span>
              </span>
            )
          }

          const numberClass = [
            'num',
            startsRoot && 'is-root-start',
            power && 'has-pow',
            placing && (isTarget ? 'is-target' : 'is-not-target'),
            dropTarget === n && 'is-drop',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <Fragment key={n}>
              {opSegment.options.length === 1 ? (
                <span className="eq-op" aria-label={MESSAGES.OPERATOR_NAMES[op]}>
                  {op}
                </span>
              ) : interactive ? (
                <ChipPicker
                  className="op-chip"
                  options={opSegment.options}
                  selectedIndex={opIndex}
                  onSelect={(index) => game.select(segmentIndex - 1, index)}
                  label={MESSAGES.CHANGE_OPERATOR(MESSAGES.OPERATOR_NAMES[op])}
                  listLabel={MESSAGES.OPERATOR_LIST}
                  optionLabel={(symbol) => MESSAGES.OPERATOR_NAMES[symbol]}
                />
              ) : (
                <span className="chip is-pick op-chip is-dim" aria-label={MESSAGES.OPERATOR_NAMES[op]}>
                  <span>{op}</span>
                </span>
              )}
              <span ref={(el) => (numberRefs.current[n] = el)} className={numberClass}>
                {chip}
                {power && (
                  <PowerBadge
                    exponents={exponents}
                    exponentIndex={power.exponentIndex}
                    onChange={(index) => game.setPowerExponent(n, index)}
                    onRemove={() => game.removePower(n)}
                    interactive={interactive}
                    animateIn={justPlaced?.tool === TOOL.POWER && justPlaced.n === n}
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
          aria-label={hasError ? MESSAGES.RESULT_UNKNOWN_LABEL : MESSAGES.RESULT_LABEL(preview.value)}
        >
          <span>{resultText}</span>
        </span>

        {layout && tools.roots.length > 0 && (
          <div className="roof-layer">
            {tools.roots.map((root) => (
              <RootRoof
                key={root.from}
                rowRef={rowRef}
                layout={layout}
                from={root.from}
                to={root.to}
                limit={rootEndLimit(tools, root.from, numbers.length)}
                onResize={(to) => game.resizeRoot(root.from, to)}
                onRemove={() => game.removeRoot(root.from)}
                onDropTarget={setDropTarget}
                interactive={interactive}
                animateIn={justPlaced?.tool === TOOL.ROOT && justPlaced.n === root.from}
              />
            ))}
          </div>
        )}
      </div>

      <div ref={messageRef} className="eq-message" aria-live="polite">
        {hasError && (
          <p className="eq-error">
            <FontAwesomeIcon icon={ICONS.ERROR} /> {MESSAGES.EVAL_ERRORS[preview.error]}
          </p>
        )}
      </div>

      <div className="eq-foot">
        <button type="button" className="btn btn-primary btn-confirm" onClick={onConfirm} disabled={!game.canCalculate}>
          <FontAwesomeIcon icon={ICONS.CONFIRM} /> {MESSAGES.CALCULATE}
        </button>
      </div>
    </section>
  )
}
