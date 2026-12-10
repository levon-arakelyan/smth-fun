import { useEffect, useRef } from 'react'
import { animate } from '../../../shared/animate.js'
import { EASING } from '../../../shared/constants/motion.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { FACT_POP } from '../constants/motion.js'
import { REMOVE_CHIP_ABOVE } from '../constants/rangeMark.js'
import RemoveChip from './RemoveChip.jsx'

/**
 * A factorial on a number: "!" right after its chip (before a power badge, as in 3!²). Tapping it selects it:
 * it turns red and a Remove chip floats above it.
 *
 * Props:
 *   selected     it's selected: red, with a Remove chip
 *   onSelect     the "!" was tapped
 *   onRemove     removes the factorial
 *   interactive  false: shown only (completed route, placing a tool, or a fixed factorial)
 *   fixed        the level's own factorial (see logic/fixedTools.js): drawn like the equation's fixed parts
 *   animateIn    it was just placed: pop in
 */
export default function FactMark({ selected, onSelect, onRemove, interactive, fixed = false, animateIn }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const markRef = useRef(null)

  useEffect(() => {
    if (!animateIn) return
    animate(
      markRef.current,
      [{ transform: 'scale(0)', opacity: 0 }, { transform: `scale(${FACT_POP.PEAK_SCALE})`, opacity: 1 }, { transform: 'none' }],
      { duration: FACT_POP.DURATION, easing: EASING.SPRING },
    )
  }, [animateIn])

  // The "!" is drawn by CSS (a bar and a dot), so it can be as tall as the chip beside it without getting wider
  const sign = <span className="fact-sign" aria-hidden="true" />
  if (!interactive) {
    return (
      <span ref={markRef} className={`fact ${fixed ? 'is-fixed' : ''}`} role="img" aria-label={t('tools.names.fact')}>
        {sign}
      </span>
    )
  }

  const rect = selected ? markRef.current?.getBoundingClientRect() : null
  return (
    <>
      <button
        ref={markRef}
        type="button"
        className={`fact ${selected ? 'is-selected' : ''}`}
        onClick={onSelect}
        aria-label={t('tools.names.fact')}
        aria-pressed={selected}
      >
        {sign}
      </button>
      {rect && (
        <RemoveChip
          label={t('tools.removeFact')}
          onRemove={onRemove}
          at={{ x: rect.left + rect.width / 2, y: rect.top - REMOVE_CHIP_ABOVE }}
        />
      )}
    </>
  )
}
