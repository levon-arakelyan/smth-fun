import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import ChipPicker from './ChipPicker.jsx'

/**
 * A number's power (a pow segment of the level): its exponent at the number's top-right. With several exponents,
 * tapping it opens a picker.
 *
 * Props:
 *   exponents      the pow segment's exponents
 *   exponentIndex  the chosen one
 *   onChange       called with a new exponent index
 *   interactive    false: shown only (completed route, or placing a tool)
 *   onPlace        a factorial is being placed and can go after this power: the badge becomes a tap target that calls it
 *   placeLabel     the tap target's label
 */
export default function PowerBadge({ exponents, exponentIndex, onChange, interactive, onPlace = null, placeLabel }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const exponent = exponents[exponentIndex]

  return (
    <span className="pow">
      {onPlace ? (
        <button type="button" className="chip pow-btn is-place-target" onClick={onPlace} aria-label={placeLabel}>
          <span>{exponent}</span>
        </button>
      ) : interactive && exponents.length > 1 ? (
        <ChipPicker
          className="pow-btn"
          options={exponents}
          selectedIndex={exponentIndex}
          onSelect={onChange}
          label={t('equation.changeExponent', { value: exponent })}
          listLabel={t('equation.exponentList')}
          optionLabel={(value) => t('equation.power', { value })}
        />
      ) : (
        // Like a number chip: still drawn as a picker while it can't be opened (placing a tool)
        <span className={`chip pow-btn ${exponents.length > 1 ? 'is-pick' : ''}`} aria-label={t('equation.power', { value: exponent })}>
          <span>{exponent}</span>
        </span>
      )}
    </span>
  )
}
