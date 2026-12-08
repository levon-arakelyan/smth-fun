import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { animate, prefersReducedMotion, wait } from '../../shared/animate.js'
import { EASING } from '../../shared/constants/motion.js'
import { NAMESPACES } from '../../shared/constants/i18n.js'
import { CHAIN_DEMO, DEMO_CHAIN, DEMO_GOAL, LANDING_ICONS } from './content.js'

const LAST_ROW = DEMO_CHAIN.length - 1

/** The chain as text, for screen readers: "2 + 4 = 6, 6 + 4 = 10, …". */
const CHAIN_TEXT = DEMO_CHAIN.map(({ from, op, n, to }) => `${from} ${op} ${n} = ${to}`).join(', ')

/** Dotted connector from each row's result down to the next row's start, relative to `box`. */
function connectorPaths(box, rows) {
  const b = box.getBoundingClientRect()
  return rows.slice(0, -1).map((row, i) => {
    const result = row.querySelector('.chain-result').getBoundingClientRect()
    const start = rows[i + 1].querySelector('.chain-start').getBoundingClientRect()
    const x1 = result.left + result.width / 2 - b.left
    const y1 = result.bottom - b.top - CHAIN_DEMO.CURVE_INSET
    const x2 = start.left + start.width / 2 - b.left
    const y2 = start.top - b.top + CHAIN_DEMO.CURVE_INSET
    return `M${x1},${y1} C${x1},${y1 + CHAIN_DEMO.CURVE} ${x2},${y2 - CHAIN_DEMO.CURVE} ${x2},${y2}`
  })
}

/**
 * The landing page's example chain. Rows pop in one by one, a dotted link draws from each result to the next
 * start, the goal pulses, then it all fades and starts over. With reduced motion it's shown complete and still.
 */
export default function ChainDemo() {
  const { t } = useTranslation(NAMESPACES.LANDING)
  const boxRef = useRef(null)
  const rowRefs = useRef([])
  const pathRefs = useRef([])
  const [paths, setPaths] = useState([])
  const [still] = useState(prefersReducedMotion)

  // Connector shapes follow the layout.
  useLayoutEffect(() => {
    const box = boxRef.current
    const update = () => setPaths(connectorPaths(box, rowRefs.current))
    update()
    const observer = new ResizeObserver(update)
    observer.observe(box)
    return () => observer.disconnect()
  }, [])

  // The looping animation. Elements are driven directly; React only renders the static markup.
  useEffect(() => {
    if (still) return
    let alive = true
    const rows = rowRefs.current
    const links = pathRefs.current
    const hide = (els) => els.forEach((el) => el && (el.style.opacity = 0))

    async function loop() {
      while (alive) {
        hide(rows)
        hide(links)
        await wait(CHAIN_DEMO.START_DELAY)
        for (const [i, row] of rows.entries()) {
          if (!alive) return
          const link = links[i - 1]
          if (link) {
            link.style.opacity = 1
            const length = link.getTotalLength()
            await animate(link, [{ strokeDasharray: `0 ${length}` }, { strokeDasharray: `${length} 0` }], {
              duration: CHAIN_DEMO.LINK_DRAW,
              easing: EASING.OUT,
            })
          }
          row.style.opacity = 1
          animate(
            row,
            [{ opacity: 0, transform: `translateY(${CHAIN_DEMO.ROW_OFFSET}px) scale(${CHAIN_DEMO.ROW_START_SCALE})` }, { opacity: 1, transform: 'none' }],
            { duration: CHAIN_DEMO.ROW_POP, easing: EASING.SPRING },
          )
          animate(row.querySelector('.chain-start'), [{ transform: `scale(${CHAIN_DEMO.LINK_START_SCALE})` }, { transform: 'scale(1)' }], {
            duration: CHAIN_DEMO.ROW_POP,
            easing: EASING.SPRING,
          })
          await wait(CHAIN_DEMO.ROW_GAP)
          await animate(
            row.querySelector('.chain-result'),
            [{ transform: 'scale(1)' }, { transform: `scale(${CHAIN_DEMO.RESULT_PEAK_SCALE})` }, { transform: 'scale(1)' }],
            { duration: i === LAST_ROW ? CHAIN_DEMO.GOAL_POP : CHAIN_DEMO.RESULT_POP, easing: EASING.SPRING },
          )
        }
        await wait(CHAIN_DEMO.HOLD)
        if (!alive) return
        const fade = { duration: CHAIN_DEMO.FADE_OUT, fill: 'forwards' }
        await Promise.all([...rows, ...links].filter(Boolean).map((el) => animate(el, [{ opacity: 1 }, { opacity: 0 }], fade)))
        ;[...rows, ...links].forEach((el) => el?.getAnimations().forEach((a) => a.cancel()))
      }
    }
    loop()
    return () => {
      alive = false
    }
  }, [still])

  return (
    <div className="demo-card" role="img" aria-label={t('demo.label', { steps: CHAIN_TEXT })}>
      <div className="demo-head" aria-hidden="true">
        <span>{t('demo.title')}</span>
        <b>
          <FontAwesomeIcon icon={LANDING_ICONS.GOAL} /> {t('demo.goal', { goal: DEMO_GOAL })}
        </b>
      </div>
      <div className="chain-rows" ref={boxRef} aria-hidden="true">
        {DEMO_CHAIN.map((step, i) => (
          <div key={i} className="chain-row" ref={(el) => (rowRefs.current[i] = el)} style={still ? undefined : { opacity: 0 }}>
            <span className="chain-tok chain-start">{step.from}</span>
            <span className="chain-tok chain-op">{step.op}</span>
            <span className="chain-tok">{step.n}</span>
            <span className="chain-tok chain-op">=</span>
            <span className={`chain-tok chain-result ${i === LAST_ROW ? 'is-goal' : ''}`}>
              {step.to}
            </span>
          </div>
        ))}
        <svg className="chain-links">
          {paths.map((d, i) => (
            <path key={i} d={d} ref={(el) => (pathRefs.current[i] = el)} style={still ? undefined : { opacity: 0 }} />
          ))}
        </svg>
      </div>
      <div className="demo-foot" aria-hidden="true">
        <FontAwesomeIcon icon={LANDING_ICONS.INFO} />
        {t('demo.foot')}
      </div>
    </div>
  )
}
