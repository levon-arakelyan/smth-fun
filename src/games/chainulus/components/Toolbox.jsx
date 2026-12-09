import { useCallback, useId, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import Popover from '../../../shared/components/Popover.jsx'
import { POPOVER_ALIGN } from '../../../shared/constants/popover.js'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { EXPONENT_LIST_SEPARATOR, TOOL, TOOL_SYMBOL } from '../constants/tools.js'
import { levelToolIds } from '../logic/tools.js'

/** Pip states: spent on earlier steps, placed on the equation now (spent on Confirm), or still free. */
const PIP = { USED: 'is-used', PENDING: 'is-pending', FREE: '' }

function pipStates(total, spent, placed) {
  return Array.from({ length: total }, (_, i) => (i < spent ? PIP.USED : i < spent + placed ? PIP.PENDING : PIP.FREE))
}

/**
 * The level's tools, as a dropdown like the routes one. The button shows "Tools" and the uses left in all, or,
 * while a tool is being placed, that tool. The list shows each tool's symbol, name, and one pip per use (spent,
 * placed now, or free); a usable power tool also shows its exponents after its name: "Power (2, 3)". Picking a tool starts placing it (picking the one being placed cancels); a hint below
 * says what to tap next. Hidden if the level has no tools.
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
  const listId = useId()
  const buttonRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const ids = levelToolIds(level)
  if (ids.length === 0) return null

  const totalLeft = ids.reduce((sum, id) => sum + usesLeft[id], 0)
  const buttonName = placing ? t(`tools.names.${placing}`) : t('tools.title')
  const buttonLeft = placing ? usesLeft[placing] : totalLeft

  function pick(id) {
    setMenuOpen(false)
    buttonRef.current?.focus({ preventScroll: true })
    onToggle(id)
  }

  return (
    <div className="tools-wrap">
      <button
        ref={buttonRef}
        type="button"
        className={`btn tools-btn ${placing ? 'is-placing' : ''}`}
        onClick={() => setMenuOpen((open) => !open)}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? listId : undefined}
        aria-label={t('tools.buttonLabel', { name: buttonName, count: buttonLeft })}
      >
        {placing ? (
          <span className="tool-symbol" aria-hidden="true">
            {TOOL_SYMBOL[placing]}
          </span>
        ) : (
          <FontAwesomeIcon icon={ICONS.TOOLS} className="tools-icon" />
        )}
        <span className="route-name">{buttonName}</span>
        <span className="route-meta">{t('tools.left', { count: buttonLeft })}</span>
        <FontAwesomeIcon icon={ICONS.TOOLS_MENU} className="route-chevron" />
      </button>

      <Popover anchorRef={buttonRef} open={menuOpen} onClose={closeMenu} id={listId} align={POPOVER_ALIGN.START} className="tools-popover">
        <p className="popover-title" aria-hidden="true">
          {t('tools.title')}
        </p>
        <div className="popover-list" role="listbox" aria-label={t('tools.title')}>
          {ids.map((id) => {
            const total = level.tools[id].uses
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
                disabled={unusable && !active}
                onClick={() => pick(id)}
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
      </Popover>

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
