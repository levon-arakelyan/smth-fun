import { useCallback, useId, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import Popover from '../../../shared/components/Popover.jsx'
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx'
import { POPOVER_ALIGN } from '../../../shared/constants/popover.js'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { ROUTE_NAME_MAX_LENGTH } from '../constants/game.js'

const RENAME_KEYS = { SAVE: 'Enter', CANCEL: 'Escape' }

/** "✓ 4 steps" / "2 steps" */
function RouteMeta({ route, completed }) {
  return (
    <span className="route-meta">
      {completed && <FontAwesomeIcon icon={ICONS.SOLVED} className="route-done" />} {MESSAGES.ROUTE_STEPS(route.steps.length)}
    </span>
  )
}

/**
 * The active route (tap it to switch routes or start a new one), with rename, delete and new-route buttons.
 * Renaming swaps the row for a text field with a character counter.
 * `game` is the level game (useLevelGame).
 */
export default function RouteRow({ game }) {
  const { levelRoutes, activeRoute } = game
  const listId = useId()
  const buttonRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [draft, setDraft] = useState(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const closeDelete = useCallback(() => setDeleteOpen(false), [])
  const completed = game.isRouteCompleted(activeRoute)

  function saveRename() {
    game.renameRoute(activeRoute.id, draft)
    setDraft(null)
  }

  function handleRenameKey(e) {
    if (e.key === RENAME_KEYS.SAVE) saveRename()
    if (e.key === RENAME_KEYS.CANCEL) setDraft(null)
  }

  // An empty route has nothing to lose: delete right away. Otherwise ask first.
  function handleDelete() {
    if (activeRoute.steps.length === 0) game.deleteRoute(activeRoute.id)
    else setDeleteOpen(true)
  }

  function pick(run) {
    setMenuOpen(false)
    buttonRef.current?.focus({ preventScroll: true })
    run()
  }

  if (draft !== null) {
    return (
      <div className="route-row">
        <label className="rename-field">
          <FontAwesomeIcon icon={ICONS.RENAME} className="rename-icon" />
          <input
            type="text"
            value={draft}
            maxLength={ROUTE_NAME_MAX_LENGTH}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleRenameKey}
            onFocus={(e) => e.target.select()}
            aria-label={MESSAGES.RENAME_ROUTE}
            autoFocus
          />
          <span className="rename-counter" aria-hidden="true">
            {MESSAGES.NAME_COUNTER(draft.length, ROUTE_NAME_MAX_LENGTH)}
          </span>
        </label>
        <button type="button" className="btn btn-primary icon-btn" onClick={saveRename} aria-label={MESSAGES.SAVE_NAME}>
          <FontAwesomeIcon icon={ICONS.SAVE} />
        </button>
        <button type="button" className="btn icon-btn" onClick={() => setDraft(null)} aria-label={MESSAGES.CANCEL}>
          <FontAwesomeIcon icon={ICONS.CANCEL} />
        </button>
      </div>
    )
  }

  return (
    <div className="route-row" role="group" aria-label={MESSAGES.ROUTES_LABEL}>
      <button
        ref={buttonRef}
        type="button"
        className="btn route-btn"
        onClick={() => setMenuOpen((open) => !open)}
        aria-haspopup="listbox"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? listId : undefined}
        aria-label={MESSAGES.ROUTES_BUTTON_LABEL(activeRoute.name, MESSAGES.ROUTE_STEPS(activeRoute.steps.length), completed)}
      >
        <FontAwesomeIcon icon={ICONS.ROUTE} className="route-icon" />
        <span className="route-name">{activeRoute.name}</span>
        <RouteMeta route={activeRoute} completed={completed} />
        <FontAwesomeIcon icon={ICONS.ROUTE_MENU} className="route-chevron" />
      </button>
      <button
        type="button"
        className="btn icon-btn"
        onClick={() => setDraft(activeRoute.name)}
        aria-label={MESSAGES.RENAME_ROUTE}
        title={MESSAGES.RENAME_ROUTE}
      >
        <FontAwesomeIcon icon={ICONS.RENAME} />
      </button>
      {game.canDeleteRoute(activeRoute) && (
        <button type="button" className="btn icon-btn" onClick={handleDelete} aria-label={MESSAGES.DELETE_ROUTE} title={MESSAGES.DELETE_ROUTE}>
          <FontAwesomeIcon icon={ICONS.DELETE} />
        </button>
      )}
      <button type="button" className="btn icon-btn" onClick={game.newRoute} aria-label={MESSAGES.NEW_ROUTE} title={MESSAGES.NEW_ROUTE}>
        <FontAwesomeIcon icon={ICONS.NEW_ROUTE} />
      </button>

      <Popover anchorRef={buttonRef} open={menuOpen} onClose={closeMenu} id={listId} align={POPOVER_ALIGN.START} className="routes-popover">
        <p className="popover-title" aria-hidden="true">
          {MESSAGES.ROUTES_LABEL}
        </p>
        <div className="popover-list" role="listbox" aria-label={MESSAGES.ROUTES_LABEL}>
          {levelRoutes.list.map((route) => (
            <button
              key={route.id}
              type="button"
              role="option"
              className="popover-option"
              aria-selected={route.id === activeRoute.id}
              onClick={() => pick(() => game.switchRoute(route.id))}
            >
              <FontAwesomeIcon icon={ICONS.ROUTE} />
              <span className="route-name">{route.name}</span>
              <RouteMeta route={route} completed={game.isRouteCompleted(route)} />
            </button>
          ))}
        </div>
        <hr className="popover-divider" />
        <button type="button" className="popover-option route-add" onClick={() => pick(game.newRoute)}>
          <FontAwesomeIcon icon={ICONS.NEW_ROUTE} />
          <span className="route-name">{MESSAGES.NEW_ROUTE}</span>
        </button>
      </Popover>

      <ConfirmModal
        open={deleteOpen}
        title={MESSAGES.DELETE_ROUTE}
        message={MESSAGES.CONFIRM_DELETE(activeRoute.name)}
        confirmLabel={MESSAGES.DELETE_ROUTE}
        icon={ICONS.DELETE}
        danger
        onConfirm={() => {
          game.deleteRoute(activeRoute.id)
          setDeleteOpen(false)
        }}
        onCancel={closeDelete}
      />
    </div>
  )
}
