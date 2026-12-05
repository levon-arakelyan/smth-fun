import { useCallback, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import Dropdown from '../../../shared/components/Dropdown.jsx'
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { ROUTE_NAME_MAX_LENGTH } from '../constants/game.js'

/**
 * Full-width route picker (pick others from a dropdown), plus rename / delete / new-route icon buttons.
 * `game` is the object returned by useLevelGame.
 */
export default function RouteSelect({ game }) {
  const { levelRoutes, activeRoute } = game
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const closeDelete = useCallback(() => setDeleteOpen(false), [])

  function startRename() {
    setDraft(activeRoute.name)
    setRenaming(true)
  }

  function saveRename() {
    game.renameRoute(activeRoute.id, draft)
    setRenaming(false)
  }

  function handleRenameKey(e) {
    if (e.key === 'Enter') saveRename()
    if (e.key === 'Escape') setRenaming(false)
  }

  // An empty route has nothing to lose: delete right away. Otherwise ask first.
  function handleDelete() {
    if (activeRoute.steps.length === 0) game.deleteRoute(activeRoute.id)
    else setDeleteOpen(true)
  }

  function confirmDelete() {
    game.deleteRoute(activeRoute.id)
    setDeleteOpen(false)
  }

  // Name on the left, "✓ 4 steps" / "2 steps" on the right.
  const renderRoute = (option) => {
    const route = option.route
    return (
      <span className={`route-label ${game.isRouteCompleted(route) ? 'is-completed' : ''}`}>
        <span className="route-name">{route.name}</span>
        <span className="route-meta">
          {game.isRouteCompleted(route) && <FontAwesomeIcon icon={ICONS.SOLVED} aria-label={MESSAGES.ROUTE_COMPLETED} />}{' '}
          {MESSAGES.ROUTE_STEPS(route.steps.length)}
        </span>
      </span>
    )
  }

  const options = levelRoutes.list.map((route) => ({ value: route.id, label: route.name, route }))

  return (
    <div className="route-select" role="group" aria-label={MESSAGES.ROUTES_LABEL}>
      {renaming ? (
        <input
          className="route-rename"
          value={draft}
          maxLength={ROUTE_NAME_MAX_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleRenameKey}
          onBlur={saveRename}
          aria-label={MESSAGES.RENAME_ROUTE}
          autoFocus
        />
      ) : (
        <Dropdown
          className="route-dropdown"
          value={activeRoute.id}
          options={options}
          onChange={game.switchRoute}
          renderValue={renderRoute}
          renderOption={renderRoute}
          ariaLabel={MESSAGES.CHOOSE_ROUTE}
        />
      )}

      {!renaming && (
        <button
          type="button"
          className="btn btn-small route-icon-btn"
          onClick={startRename}
          aria-label={MESSAGES.RENAME_ROUTE}
          title={MESSAGES.RENAME_ROUTE}
        >
          <FontAwesomeIcon icon={ICONS.RENAME} />
        </button>
      )}
      {!renaming && game.canDeleteRoute(activeRoute) && (
        <button
          type="button"
          className="btn btn-small route-icon-btn"
          onClick={handleDelete}
          aria-label={MESSAGES.DELETE_ROUTE}
          title={MESSAGES.DELETE_ROUTE}
        >
          <FontAwesomeIcon icon={ICONS.DELETE} />
        </button>
      )}
      <button
        type="button"
        className="btn btn-small route-icon-btn"
        onClick={game.newRoute}
        aria-label={MESSAGES.NEW_ROUTE}
        title={MESSAGES.NEW_ROUTE}
      >
        <FontAwesomeIcon icon={ICONS.NEW_ROUTE} />
      </button>

      <ConfirmModal
        open={deleteOpen}
        title={MESSAGES.DELETE_ROUTE}
        message={MESSAGES.CONFIRM_DELETE(activeRoute.name)}
        confirmLabel={MESSAGES.DELETE_ROUTE}
        onConfirm={confirmDelete}
        onCancel={closeDelete}
      />
    </div>
  )
}
