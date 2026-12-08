import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { TOOL_SYMBOL } from '../constants/tools.js'
import { levelToolIds } from '../logic/tools.js'

/** Pip states: spent on earlier steps, placed on the equation now (spent on Confirm), or still free. */
const PIP = { USED: 'is-used', PENDING: 'is-pending', FREE: '' }

function pipStates(total, spent, placed) {
  return Array.from({ length: total }, (_, i) => (i < spent ? PIP.USED : i < spent + placed ? PIP.PENDING : PIP.FREE))
}

/**
 * The level's tools: each shows its symbol, name, and one pip per use (spent, placed now, or free). Tapping a
 * tool starts placing it (tap again to cancel); a hint below says what to tap next. Hidden if the level has no tools.
 *
 * Props:
 *   level      the level (its `tools` config)
 *   usesLeft   { [toolId]: uses left on this route, after the ones placed now }
 *   placed     { [toolId]: how many are placed on the equation now }
 *   targets    { [toolId]: how many numbers it could still go on }
 *   placing    id of the tool being placed, or null
 *   onToggle   called with a tool id: start placing it, or cancel if it's the one being placed
 *   disabled   the route is completed: tools can't be used
 */
export default function Toolbox({ level, usesLeft, placed, targets, placing, onToggle, disabled }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const ids = levelToolIds(level)
  if (ids.length === 0) return null

  return (
    <div className="tools-wrap">
      <div className="toolbox" role="group" aria-label={t('tools.title')}>
        <span className="toolbox-label" aria-hidden="true">
          {t('tools.title')}
        </span>
        {ids.map((id) => {
          const name = t(`tools.names.${id}`)
          const total = level.tools[id].uses
          const left = usesLeft[id]
          const active = placing === id
          const unusable = left <= 0 || targets[id] === 0
          return (
            <button
              key={id}
              type="button"
              className="btn tool-btn"
              onClick={() => onToggle(id)}
              disabled={disabled || (unusable && !active)}
              aria-pressed={active}
              aria-label={t('tools.buttonLabel', { name, count: left })}
            >
              <span className="tool-symbol" aria-hidden="true">
                {TOOL_SYMBOL[id]}
              </span>
              <span className="tool-name">{name}</span>
              <span className="tool-left">
                <span className="tool-pips" aria-hidden="true">
                  {pipStates(total, total - left - placed[id], placed[id]).map((state, i) => (
                    <i key={i} className={state} />
                  ))}
                </span>
                {t('tools.left', { count: left })}
              </span>
            </button>
          )
        })}
      </div>
      {placing && <PlacingHint text={t(`tools.placeHint.${placing}`)} onCancel={() => onToggle(placing)} />}
    </div>
  )
}

/** What to tap next while placing a tool, with a Cancel button. */
function PlacingHint({ text, onCancel }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  return (
    <div className="placing-hint" role="status">
      <FontAwesomeIcon icon={ICONS.PLACE_HINT} className="placing-hint-hand" />
      <span>{text}</span>
      <button type="button" className="btn btn-sm" onClick={onCancel}>
        {t('tools.cancel')}
      </button>
    </div>
  )
}
