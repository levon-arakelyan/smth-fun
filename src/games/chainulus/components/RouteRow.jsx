import { useCallback, useId, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import Popover from '../../../shared/components/Popover.jsx'
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx'
import { POPOVER_ALIGN } from '../../../shared/constants/popover.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import { ROUTE_NAME_MAX_LENGTH, ROUTES_PER_PAGE } from '../constants/game.js'

const RENAME_KEYS = { SAVE: 'Enter', CANCEL: 'Escape' }

/** "✓ 4 steps" / "2 steps" */
function RouteMeta({ route, completed }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  return (
    <span className="route-meta">
      {completed && <FontAwesomeIcon icon={ICONS.SOLVED} className="route-done" />} {t('routes.steps', { count: route.steps.length })}
    </span>
  )
}

/**
 * The active route (tap it to switch routes), with rename, delete and new-route buttons.
 * The dropdown lists ROUTES_PER_PAGE routes per page, opening on the active route's page.
 * Renaming swaps the row for a text field with a character counter.
 * `game` is the level game (useLevelGame).
 */
export default function RouteRow({ game }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const { levelRoutes, activeRoute } = game
  const listId = useId()
  const buttonRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [page, setPage] = useState(0)
  const [draft, setDraft] = useState(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const closeDelete = useCallback(() => setDeleteOpen(false), [])
  const completed = game.isRouteCompleted(activeRoute)
  const pages = Math.ceil(levelRoutes.list.length / ROUTES_PER_PAGE)
  const pageRoutes = levelRoutes.list.slice(page * ROUTES_PER_PAGE, (page + 1) * ROUTES_PER_PAGE)
  // A route the player didn't name shows as "Route N" in their language.
  const nameOf = (route) => route.name ?? t('routes.defaultName', { no: route.no })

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

  function toggleMenu() {
    if (!menuOpen) setPage(Math.floor(levelRoutes.list.indexOf(activeRoute) / ROUTES_PER_PAGE))
    setMenuOpen(!menuOpen)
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
            aria-label={t('routes.rename')}
            autoFocus
          />
          <span className="rename-counter" aria-hidden="true">
            {t('routes.counter', { length: draft.length, max: ROUTE_NAME_MAX_LENGTH })}
          </span>
        </label>
        <button type="button" className="btn btn-primary icon-btn" onClick={saveRename} aria-label={t('routes.saveName')}>
          <FontAwesomeIcon icon={ICONS.SAVE} />
        </button>
        <button type="button" className="btn icon-btn" onClick={() => setDraft(null)} aria-label={t('routes.cancel')}>
          <FontAwesomeIcon icon={ICONS.CANCEL} />
        </button>
      </div>
    )
  }

  return (
    <div className="route-row" role="group" aria-label={t('routes.label')}>
      <button
        ref={buttonRef}
        type="button"
        className="btn route-btn"
        onClick={toggleMenu}
        aria-haspopup="listbox"
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? listId : undefined}
        aria-label={t(completed ? 'routes.buttonCompleted' : 'routes.button', { name: nameOf(activeRoute), steps: t('routes.steps', { count: activeRoute.steps.length }) })}
        {...guideTarget(GUIDE_TARGET.ROUTES_BUTTON)}
      >
        <FontAwesomeIcon icon={ICONS.ROUTE} className="route-icon" />
        <span className="route-name">{nameOf(activeRoute)}</span>
        <RouteMeta route={activeRoute} completed={completed} />
        <FontAwesomeIcon icon={ICONS.ROUTE_MENU} className="route-chevron" />
      </button>
      <button
        type="button"
        className="btn icon-btn"
        onClick={() => setDraft(nameOf(activeRoute))}
        aria-label={t('routes.rename')}
        title={t('routes.rename')}
        {...guideTarget(GUIDE_TARGET.ROUTE_RENAME)}
      >
        <FontAwesomeIcon icon={ICONS.RENAME} />
      </button>
      {game.canDeleteRoute(activeRoute) && (
        <button type="button" className="btn icon-btn" onClick={handleDelete} aria-label={t('routes.delete')} title={t('routes.delete')}>
          <FontAwesomeIcon icon={ICONS.DELETE} />
        </button>
      )}
      <button
        type="button"
        className="btn icon-btn"
        onClick={game.newRoute}
        aria-label={t('routes.new')}
        title={t('routes.new')}
        {...guideTarget(GUIDE_TARGET.NEW_ROUTE_BUTTON)}
      >
        <FontAwesomeIcon icon={ICONS.NEW_ROUTE} />
      </button>

      <Popover anchorRef={buttonRef} open={menuOpen} onClose={closeMenu} id={listId} align={POPOVER_ALIGN.START} className="routes-popover">
        <p className="popover-title" aria-hidden="true">
          {t('routes.label')}
        </p>
        <div className="popover-list" role="listbox" aria-label={t('routes.label')}>
          {pageRoutes.map((route) => (
            <button
              key={route.id}
              type="button"
              role="option"
              className="popover-option"
              aria-selected={route.id === activeRoute.id}
              onClick={() => pick(() => game.switchRoute(route.id))}
              {...guideTarget(GUIDE_TARGET.ROUTE_OPTION)}
            >
              <FontAwesomeIcon icon={ICONS.ROUTE} />
              <span className="route-name">{nameOf(route)}</span>
              <RouteMeta route={route} completed={game.isRouteCompleted(route)} />
            </button>
          ))}
        </div>
        {pages > 1 && (
          <div className="route-pages">
            <button
              type="button"
              className="btn btn-ghost icon-btn"
              onClick={() => setPage(page - 1)}
              disabled={page === 0}
              aria-label={t('routes.prevPage')}
              title={t('routes.prevPage')}
            >
              <FontAwesomeIcon icon={ICONS.PREV_PAGE} />
            </button>
            <span className="route-page" aria-live="polite">
              {t('routes.page', { page: page + 1, pages })}
            </span>
            <button
              type="button"
              className="btn btn-ghost icon-btn"
              onClick={() => setPage(page + 1)}
              disabled={page === pages - 1}
              aria-label={t('routes.nextPage')}
              title={t('routes.nextPage')}
            >
              <FontAwesomeIcon icon={ICONS.NEXT_PAGE} />
            </button>
          </div>
        )}
      </Popover>

      <ConfirmModal
        open={deleteOpen}
        title={t('routes.delete')}
        message={t('routes.confirmDelete', { name: nameOf(activeRoute) })}
        confirmLabel={t('routes.delete')}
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
