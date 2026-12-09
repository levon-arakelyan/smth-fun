import { useCallback, useId, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import Popover from '../../../shared/components/Popover.jsx'
import { POPOVER_ALIGN } from '../../../shared/constants/popover.js'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import HelpOptions, { availableHelpCount, hasUsableHelp } from './HelpOptions.jsx'

/**
 * Paid help on the level screen (big screens; small ones use ActionsMenu), as a dropdown like the tools one:
 * the button shows "Help" and how many can be bought now, the list is HelpOptions. Disabled when no help can be
 * used now.
 *
 * Props:
 *   game         the level game (useLevelGame)
 *   unavailable  the last auto step found no way to the goal (a note under the button says so)
 *   onBuy        called with PURCHASE.REVEAL_MIN or PURCHASE.AUTO_STEP
 */
export default function HelpRow({ game, unavailable, onBuy }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const listId = useId()
  const buttonRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const available = t('shop.available', { count: availableHelpCount(game) })

  function pick(kind) {
    setMenuOpen(false)
    buttonRef.current?.focus({ preventScroll: true })
    onBuy(kind)
  }

  return (
    <div className="tools-wrap">
      <button
        ref={buttonRef}
        type="button"
        className="btn tools-btn"
        onClick={() => setMenuOpen((open) => !open)}
        disabled={!hasUsableHelp(game)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? listId : undefined}
        aria-label={t('shop.helpButtonLabel', { available })}
        {...guideTarget(GUIDE_TARGET.HELP_BUTTON)}
      >
        <FontAwesomeIcon icon={ICONS.HELP} className="tools-icon" />
        <span className="route-name">{t('shop.helpLabel')}</span>
        <span className="route-meta">{available}</span>
        <FontAwesomeIcon icon={ICONS.TOOLS_MENU} className="route-chevron" />
      </button>

      <Popover anchorRef={buttonRef} open={menuOpen} onClose={closeMenu} id={listId} align={POPOVER_ALIGN.START} className="tools-popover">
        <p className="popover-title" aria-hidden="true">
          {t('shop.helpLabel')}
        </p>
        <HelpOptions game={game} onPick={pick} />
      </Popover>

      {unavailable && (
        <p className="help-note" role="status">
          {t('shop.autoStep.unavailable')}
        </p>
      )}
    </div>
  )
}
