import { useCallback, useId, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import Popover from '../../../shared/components/Popover.jsx'
import { POPOVER_ALIGN } from '../../../shared/constants/popover.js'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import { TOOL_SYMBOL } from '../constants/tools.js'
import { levelToolIds } from '../logic/tools.js'
import ToolOptions from './ToolOptions.jsx'
import PlacingHint from './PlacingHint.jsx'

/**
 * The level's tools, as a dropdown like the routes one (big screens; small ones use ActionsMenu). The button shows
 * "Tools" and the uses left in all, or, while a tool is being placed, that tool. The list is ToolOptions. Picking a
 * tool starts placing it (picking the one being placed cancels); a hint below says what to tap next. Hidden if the
 * level has no tools.
 *
 * Props:
 *   level      the level (its `tools` config)
 *   usesLeft   { [toolId]: uses left on this route, after the ones placed now }
 *   targets    { [toolId]: how many numbers it could still go on }
 *   placing    id of the tool being placed, or null
 *   onToggle   called with a tool id: start placing it, or cancel if it's the one being placed
 *   disabled   the route is completed: tools can't be used
 *   canBuy     the player has enough coins for a tool use
 *   onBuyUse   called with a tool id: the player wants to buy one more use of it
 */
export default function Toolbox({ level, usesLeft, targets, placing, onToggle, disabled, canBuy, onBuyUse }) {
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

  function pick(run) {
    setMenuOpen(false)
    buttonRef.current?.focus({ preventScroll: true })
    run()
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
        {...guideTarget(GUIDE_TARGET.TOOLS_BUTTON)}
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
        <ToolOptions
          level={level}
          usesLeft={usesLeft}
          targets={targets}
          placing={placing}
          canBuy={canBuy}
          onPick={(id) => pick(() => onToggle(id))}
          onBuyUse={(id) => pick(() => onBuyUse(id))}
        />
      </Popover>

      {placing && <PlacingHint placing={placing} onCancel={() => onToggle(placing)} />}
    </div>
  )
}
