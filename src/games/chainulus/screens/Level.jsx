import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { BASE_PATH, LEVEL_ID_PARAM, levelPath, parseLevelId } from '../constants/routes.js'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { getLevel, getNextLevel } from '../logic/worlds.js'
import { getRecord, isLevelUnlocked, isPerfect } from '../logic/progress.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import SolveResult from '../components/SolveResult.jsx'

/** Route guard: only real, unlocked levels get through; everything else goes back to the worlds page. */
export default function Level() {
  const { progress } = useProgress()
  const params = parseLevelId(useParams()[LEVEL_ID_PARAM])
  const level = params && getLevel(params.worldNo, params.levelNo)

  if (!level || !isLevelUnlocked(progress, level)) {
    return <Navigate to={BASE_PATH} replace />
  }
  // `key` resets the screen's state when moving to another level.
  return <LevelView key={level.id} level={level} />
}

function LevelView({ level }) {
  const { progress, solveLevel } = useProgress()
  const [result, setResult] = useState(null)
  const [devSteps, setDevSteps] = useState(level.minSteps)
  const record = getRecord(progress, level.id)

  // "Next level" only if it exists and is open (a next world may still be locked).
  const next = getNextLevel(level)
  const nextPath = next && isLevelUnlocked(progress, next) ? levelPath(next.worldNo, next.levelNo) : null

  function handleSolved(steps) {
    const perfect = steps <= level.minSteps
    const bonusEarned = perfect && !isPerfect(progress, level)
    solveLevel(level.id, steps)
    setResult({ steps, perfect, bonusEarned })
  }

  return (
    <main className="page level-page">
      <div className="page-bar">
        <Link to={BASE_PATH} className="btn btn-small">
          <FontAwesomeIcon icon={ICONS.BACK} /> {MESSAGES.BACK_TO_WORLDS}
        </Link>
        <span className={`difficulty-chip difficulty-${level.difficulty.id}`}>
          {level.difficulty.label} · {MESSAGES.LEVEL_POINTS(level.points)}
        </span>
      </div>

      <p className="world-label">{MESSAGES.LEVEL_LABEL(level.worldNo, level.levelNo)}</p>
      <h1 className="page-title">{MESSAGES.START_GOAL(level.start, level.goal)}</h1>
      <p className="in-progress">{MESSAGES.IN_PROGRESS}</p>
      {/* The minimum is only revealed once the level has been solved */}
      {record && <p className="level-record">{MESSAGES.LEVEL_RECORD(record.bestSteps, level.minSteps)}</p>}

      {result ? (
        <SolveResult {...result} bonusPoints={level.bonusPoints} nextPath={nextPath} onTryAgain={() => setResult(null)} />
      ) : (
        // TEMPORARY: simulates a solve until gameplay exists. Remove this block later.
        <div className="dev-solve">
          <label>
            {MESSAGES.DEV_STEPS}{' '}
            <input
              type="number"
              min={level.minSteps}
              value={devSteps}
              onChange={(e) => setDevSteps(Number(e.target.value))}
            />
          </label>
          <button
            type="button"
            className="btn"
            onClick={() => handleSolved(Math.max(level.minSteps, devSteps))}
          >
            {MESSAGES.DEV_MARK_SOLVED}
          </button>
        </div>
      )}
    </main>
  )
}
