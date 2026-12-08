import { useEffect, useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { animate } from '../../../shared/animate.js'
import { EASING } from '../../../shared/constants/motion.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { POWER_POP } from '../constants/motion.js'
import ChipPicker from './ChipPicker.jsx'

/**
 * A power on a number: its exponent at the number's top-right. Tapping it opens a picker with the level's
 * exponents and a remove button at the picker's top-right corner.
 *
 * Props:
 *   exponents      the level's exponents
 *   exponentIndex  the chosen one
 *   onChange       called with a new exponent index
 *   onRemove       removes the power
 *   interactive    false: shown only (completed route, or placing a tool)
 *   animateIn      it was just placed: pop in
 */
export default function PowerBadge({ exponents, exponentIndex, onChange, onRemove, interactive, animateIn }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const badgeRef = useRef(null)
  const exponent = exponents[exponentIndex]

  useEffect(() => {
    if (!animateIn) return
    animate(
      badgeRef.current,
      [{ transform: 'scale(0)', opacity: 0 }, { transform: `scale(${POWER_POP.PEAK_SCALE})`, opacity: 1 }, { transform: 'none' }],
      { duration: POWER_POP.DURATION, easing: EASING.SPRING },
    )
  }, [animateIn])

  return (
    <span className="pow" ref={badgeRef}>
      {/* Even with a single exponent it's a picker: that's where the remove button is */}
      {interactive ? (
        <ChipPicker
          className="pow-btn"
          options={exponents}
          selectedIndex={exponentIndex}
          onSelect={onChange}
          label={t('equation.changeExponent', { value: exponent })}
          listLabel={t('equation.exponentList')}
          optionLabel={(value) => t('equation.power', { value })}
          extra={(close) => (
            <button
              type="button"
              className="popover-corner-x"
              aria-label={t('tools.removePower')}
              title={t('tools.removePower')}
              onClick={() => {
                close()
                onRemove()
              }}
            >
              <FontAwesomeIcon icon={ICONS.REMOVE_TOOL} />
            </button>
          )}
        />
      ) : (
        <span className="chip pow-btn is-fixed" aria-label={t('equation.power', { value: exponent })}>
          <span>{exponent}</span>
        </span>
      )}
    </span>
  )
}
