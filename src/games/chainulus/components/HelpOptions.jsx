import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import { PRICE, PURCHASE } from '../constants/shop.js'
import PriceTag from './PriceTag.jsx'

/**
 * The paid help on offer now: "Show minimum" (only while it's hidden) and "First step" (only if the level has one:
 * see logic/firstSteps.js; off on a completed route).
 * `disabled` = can't be used now, whatever the coins.
 */
export const helpOptions = (game) =>
  [
    game.canRevealMin && { kind: PURCHASE.REVEAL_MIN, icon: ICONS.REVEAL_MIN, disabled: false },
    game.hasFirstStep && { kind: PURCHASE.FIRST_STEP, icon: ICONS.FIRST_STEP, disabled: game.completed },
  ].filter(Boolean)

/** Any help can be used now (ignoring coins)? */
export const hasUsableHelp = (game) => helpOptions(game).some((option) => !option.disabled)

/** Can this help be bought now: usable, and affordable? */
const isAvailable = (game, option) => !option.disabled && game.canAfford(option.kind)

/** How many help options the player can buy now (shown on the Help button as "2 available"). */
export const availableHelpCount = (game) => helpOptions(game).filter((option) => isAvailable(game, option)).length

/**
 * The paid help as a list of options (in the Help dropdown and in the Actions modal), each with its price,
 * disabled when it can't be used or the player can't afford it.
 *
 * Props:
 *   game    the level game (useLevelGame)
 *   onPick  called with PURCHASE.REVEAL_MIN or PURCHASE.FIRST_STEP
 */
export default function HelpOptions({ game, onPick }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  return (
    <div className="popover-list" role="menu" aria-label={t('shop.helpLabel')}>
      {helpOptions(game).map((option) => {
        const { kind, icon } = option
        const label = t(`shop.${kind}.button`)
        return (
          <button
            key={kind}
            type="button"
            role="menuitem"
            className="popover-option"
            disabled={!isAvailable(game, option)}
            onClick={() => onPick(kind)}
            aria-label={t('shop.withPrice', { action: label, price: t('coins.amount', { count: PRICE[kind] }) })}
            {...guideTarget(GUIDE_TARGET.helpOption(kind))}
          >
            <span className="tool-symbol help-symbol" aria-hidden="true">
              <FontAwesomeIcon icon={icon} />
            </span>
            <span className="tool-name">{label}</span>
            <PriceTag price={PRICE[kind]} />
          </button>
        )
      })}
    </div>
  )
}
