import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import { EXPONENT_LIST_SEPARATOR, TOOL, TOOL_SYMBOL } from '../constants/tools.js'
import { PRICE, PURCHASE } from '../constants/shop.js'
import { levelToolIds } from '../logic/tools.js'
import PriceTag from './PriceTag.jsx'

/**
 * The level's tools as a list of options (in the Toolbox dropdown and in the Actions modal): each tool's symbol,
 * name and uses left as "×2" (a usable power tool also shows its exponents: "Power (2, 3)"), then, under a
 * divider, "+1 <tool>" with its price for each tool.
 *
 * Props:
 *   level      the level (its `tools` config)
 *   usesLeft   { [toolId]: uses left on this route, after the ones placed now }
 *   targets    { [toolId]: how many numbers it could still go on }
 *   placing    id of the tool being placed, or null
 *   disabled   the route is completed: every option is off
 *   canBuy     the player has enough coins for a tool use
 *   onPick     called with a tool id: start placing it, or cancel if it's the one being placed
 *   onBuyUse   called with a tool id: the player wants to buy one more use of it
 */
export default function ToolOptions({ level, usesLeft, targets, placing, disabled = false, canBuy, onPick, onBuyUse }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const ids = levelToolIds(level)

  return (
    <>
      <div className="popover-list" role="listbox" aria-label={t('tools.title')}>
        {ids.map((id) => {
          const left = usesLeft[id]
          const active = placing === id
          const unusable = left <= 0 || targets[id] === 0
          // A usable power tool also lists the exponents it can raise to: "Power (2, 3)".
          const toolName = t(`tools.names.${id}`)
          const name =
            id === TOOL.POWER && !unusable
              ? t('tools.nameWithExponents', { name: toolName, exponents: level.tools[id].exponents.join(EXPONENT_LIST_SEPARATOR) })
              : toolName
          return (
            <button
              key={id}
              type="button"
              role="option"
              className="popover-option"
              aria-selected={active}
              disabled={disabled || (unusable && !active)}
              onClick={() => onPick(id)}
              aria-label={t('tools.buttonLabel', { name, count: left })}
              {...guideTarget(GUIDE_TARGET.toolOption(id))}
            >
              <span className="tool-symbol" aria-hidden="true">
                {TOOL_SYMBOL[id]}
              </span>
              <span className="tool-name">{name}</span>
              <span className="tool-left" aria-hidden="true">
                {t('tools.left', { count: left })}
              </span>
            </button>
          )
        })}
      </div>
      <hr className="popover-divider" />
      {ids.map((id) => {
        const label = t('shop.toolUse.button', { tool: t(`tools.names.${id}`) })
        return (
          <button
            key={id}
            type="button"
            className="popover-option tool-buy"
            disabled={disabled || !canBuy}
            onClick={() => onBuyUse(id)}
            aria-label={t('shop.withPrice', { action: label, price: t('coins.amount', { count: PRICE[PURCHASE.TOOL_USE] }) })}
            {...guideTarget(GUIDE_TARGET.toolBuyOption(id))}
          >
            <span className="tool-symbol help-symbol" aria-hidden="true">
              <FontAwesomeIcon icon={ICONS.BUY_USE} />
            </span>
            <span className="tool-name">{label}</span>
            <PriceTag price={PRICE[PURCHASE.TOOL_USE]} />
          </button>
        )
      })}
    </>
  )
}
