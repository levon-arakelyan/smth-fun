import { useCallback, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import Modal from '../../../shared/components/Modal.jsx'
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx'
import { BASE_PATH, LEVEL_ID_PARAM, levelPath, parseLevelId } from '../constants/routes.js'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { getLevel, getNextLevel } from '../logic/worlds.js'
import { getRecord, isLevelUnlocked, isPerfect } from '../logic/progress.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import { useLevelGame } from '../logic/useLevelGame.js'
import RouteSelect from '../components/RouteSelect.jsx'
import Equation from '../components/Equation.jsx'
import History from '../components/History.jsx'
import SolveResult from '../components/SolveResult.jsx'

/** Route guard: only real, valid, unlocked levels get through; everything else goes back to the worlds page. */
export default function Level() {
  const { progress } = useProgress()
  const params = parseLevelId(useParams()[LEVEL_ID_PARAM])
  const level = params && getLevel(params.worldNo, params.levelNo)

  if (!level || level.errors.length > 0 || !isLevelUnlocked(progress, level)) {
    return <Navigate to={BASE_PATH} replace />
  }
  // `key` resets the screen's local state when moving to another level.
  return <LevelView key={level.id} level={level} />
}

function LevelView({ level }) {
  const { progress } = useProgress()
  const game = useLevelGame(level)
  const record = getRecord(progress, level.id)
  const [resultOpen, setResultOpen] = useState(false)
  const closeResult = useCallback(() => setResultOpen(false), [])
  const [clearOpen, setClearOpen] = useState(false)
  const closeClear = useCallback(() => setClearOpen(false), [])

  // "Next level" only if it exists and is open (a next world may still be locked).
  const next = getNextLevel(level)
  const nextPath = next && isLevelUnlocked(progress, next) ? levelPath(next.worldNo, next.levelNo) : null

  function handleCalculate() {
    if (game.calculate()) setResultOpen(true)
  }

  function confirmClear() {
    game.clear()
    setClearOpen(false)
  }

  function handleNewRoute() {
    game.newRoute()
    setResultOpen(false)
  }

  return (
    <main className="page level-page">
      <div className="page-bar">
        <Link to={BASE_PATH} className="btn btn-small">
          <FontAwesomeIcon icon={ICONS.BACK} /> {MESSAGES.BACK_TO_WORLDS}
        </Link>
        {/* Once the level is solved (on any route), the next level is one tap away */}
        {record && nextPath && (
          <Link to={nextPath} className="btn btn-small btn-filled">
            {MESSAGES.NEXT_LEVEL} <FontAwesomeIcon icon={ICONS.NEXT} />
          </Link>
        )}
      </div>

      <section className={`target-box difficulty-${level.difficulty.id}`}>
        {/* "Completed" badge on the top border, once the level is solved */}
        {record && <span className="target-completed">{MESSAGES.LEVEL_COMPLETED}</span>}
        <p className="world-label">{MESSAGES.LEVEL_LABEL(level.worldNo, level.levelNo)}</p>
        <h1 className="target-title">
          {MESSAGES.TARGET_LABEL} <span className="target-number">{level.goal}</span>
        </h1>
        <p className="target-points">
          {level.difficulty.label} · {MESSAGES.LEVEL_POINTS(level.points)}
        </p>
        {/* The minimum is only revealed once the level has been solved */}
        {record && (
          <p className="world-label target-record">{MESSAGES.TARGET_RECORD(record.bestSteps, level.minSteps)}</p>
        )}
      </section>

      <RouteSelect game={game} />

      <Equation
        level={level}
        currentValue={game.currentValue}
        selection={game.selection}
        preview={game.preview}
        onSelect={game.select}
        disabled={game.completed}
      >
        {/* A completed route is frozen, so there's nothing to confirm */}
        {!game.completed && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleCalculate}
            disabled={!game.canCalculate}
          >
            {MESSAGES.CALCULATE}
          </button>
        )}
      </Equation>

      <History
        steps={game.steps}
        canUndo={game.canUndo}
        canClear={game.canClear}
        onUndo={game.undo}
        onClear={() => setClearOpen(true)}
      />

      <ConfirmModal
        open={clearOpen}
        title={MESSAGES.CLEAR_ROUTE}
        message={MESSAGES.CONFIRM_CLEAR}
        confirmLabel={MESSAGES.CLEAR}
        onConfirm={confirmClear}
        onCancel={closeClear}
      />

      <Modal open={resultOpen && game.completed} onClose={closeResult} title={MESSAGES.RESULT_TITLE}>
        <SolveResult
          steps={game.steps.length}
          perfect={game.steps.length <= level.minSteps}
          bonusEarned={game.bonusEarned}
          bonusPoints={level.bonusPoints}
          bonusAvailable={!isPerfect(progress, level)}
          bestSteps={record?.bestSteps}
          minSteps={level.minSteps}
          nextPath={nextPath}
          onTryAgain={handleNewRoute}
        />
      </Modal>
    </main>
  )
}
