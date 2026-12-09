import { useCallback, useId, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import Modal from '../../../shared/components/Modal.jsx'
import Popover from '../../../shared/components/Popover.jsx'
import { POPOVER_ALIGN } from '../../../shared/constants/popover.js'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import { TOOL_SYMBOL } from '../constants/tools.js'
import PlacingHint from './PlacingHint.jsx'

/**
 * Small screens: one "Actions" dropdown in place of the Tools, Help (and any later) dropdowns. It lists the
 * groups; picking one opens a modal with that group's options, and picking an option closes the modal and does it.
 * While a tool is being placed the button shows that tool, and the hint shows under it.
 *
 * Props:
 *   groups       [{ id, icon, label, meta?, disabled, render(pick) }], in order. `render` returns the group's
 *                options; it wraps each option's handler in `pick(handler)`, which closes the modal first.
 *   placing      id of the tool being placed, or null
 *   placingLeft  uses left of that tool
 *   unavailable  the last auto step found no way to the goal (a note under the button says so)
 *   onCancelPlacing  cancels placing the tool
 */
export default function ActionsMenu({ groups, placing, placingLeft, unavailable, onCancelPlacing }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const listId = useId()
  const buttonRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  // The group whose modal is open, or null. The last one stays shown while the modal fades out.
  const [openId, setOpenId] = useState(null)
  const [shownId, setShownId] = useState(null)
  if (openId && openId !== shownId) setShownId(openId)
  const closeGroup = useCallback(() => setOpenId(null), [])
  const shown = groups.find((group) => group.id === shownId)

  function openGroup(id) {
    setMenuOpen(false)
    // Focus goes back to the button when the modal closes.
    buttonRef.current?.focus({ preventScroll: true })
    setOpenId(id)
  }

  /** Wraps an option's handler: closes the modal, then runs it. */
  const pick =
    (handler) =>
    (...args) => {
      setOpenId(null)
      handler(...args)
    }

  const buttonName = placing ? t(`tools.names.${placing}`) : t('actions.title')

  return (
    <div className="tools-wrap">
      <button
        ref={buttonRef}
        type="button"
        className={`btn tools-btn ${placing ? 'is-placing' : ''}`}
        onClick={() => setMenuOpen((open) => !open)}
        disabled={groups.every((group) => group.disabled)}
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? listId : undefined}
        aria-label={placing ? t('tools.buttonLabel', { name: buttonName, count: placingLeft }) : undefined}
        {...guideTarget(GUIDE_TARGET.ACTIONS_BUTTON)}
      >
        {placing ? (
          <span className="tool-symbol" aria-hidden="true">
            {TOOL_SYMBOL[placing]}
          </span>
        ) : (
          <FontAwesomeIcon icon={ICONS.ACTIONS} className="tools-icon" />
        )}
        <span className="route-name">{buttonName}</span>
        {placing && <span className="route-meta">{t('tools.left', { count: placingLeft })}</span>}
        <FontAwesomeIcon icon={ICONS.TOOLS_MENU} className="route-chevron" />
      </button>

      <Popover anchorRef={buttonRef} open={menuOpen} onClose={closeMenu} id={listId} align={POPOVER_ALIGN.START} className="tools-popover">
        <p className="popover-title" aria-hidden="true">
          {t('actions.title')}
        </p>
        <div className="popover-list" role="menu" aria-label={t('actions.title')}>
          {groups.map((group) => (
            <button
              key={group.id}
              type="button"
              role="menuitem"
              className="popover-option"
              aria-haspopup="dialog"
              disabled={group.disabled}
              onClick={() => openGroup(group.id)}
              {...guideTarget(GUIDE_TARGET.actionsGroup(group.id))}
            >
              <span className="tool-symbol help-symbol" aria-hidden="true">
                <FontAwesomeIcon icon={group.icon} />
              </span>
              <span className="tool-name">{group.label}</span>
              {group.meta && <span className="tool-left">{group.meta}</span>}
            </button>
          ))}
        </div>
      </Popover>

      {placing && <PlacingHint placing={placing} onCancel={onCancelPlacing} />}
      {unavailable && (
        <p className="help-note" role="status">
          {t('shop.autoStep.unavailable')}
        </p>
      )}

      <Modal open={openId !== null} onClose={closeGroup} title={shown?.label} icon={shown?.icon} className="actions-modal">
        {shown && <div className="actions-section">{shown.render(pick)}</div>}
      </Modal>
    </div>
  )
}
