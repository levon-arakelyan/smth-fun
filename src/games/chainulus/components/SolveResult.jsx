import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { BASE_PATH } from '../constants/routes.js'

/**
 * Content of the "level complete" modal.
 * - steps: steps of the completed route being shown
 * - perfect: that route used the minimum number of steps
 * - bonusEarned: the min-steps bonus was earned just now (not on an earlier solve)
 * - bonusPoints: this level's min-steps bonus
 * - bonusAvailable: the bonus hasn't been earned on any route yet (otherwise don't promise it)
 * - bestSteps, minSteps: the player's best on this level and the minimum (revealed now that it's solved)
 * - nextPath: URL of the next level if it's unlocked, otherwise null (then "Back to worlds" is shown)
 */
export default function SolveResult({
  steps,
  perfect,
  bonusEarned,
  bonusPoints,
  bonusAvailable,
  bestSteps,
  minSteps,
  nextPath,
  onTryAgain,
}) {
  return (
    <div className={`solve-result ${perfect ? 'is-perfect' : ''}`}>
      {/* The "Level complete!" title is shown in the modal's header row */}
      <FontAwesomeIcon icon={perfect ? ICONS.PERFECT : ICONS.SOLVED} className="result-badge" />
      <p>{perfect ? MESSAGES.RESULT_PERFECT(steps) : MESSAGES.RESULT_SOLVED(steps)}</p>
      {perfect && bonusEarned && <p className="bonus">{MESSAGES.RESULT_BONUS(bonusPoints)}</p>}
      {!perfect && bonusAvailable && <p className="muted">{MESSAGES.RESULT_TRY_AGAIN_HINT(bonusPoints)}</p>}
      <p className="level-record">{MESSAGES.LEVEL_RECORD(bestSteps, minSteps)}</p>

      <div className="result-actions">
        {!perfect && (
          <button type="button" className="btn" onClick={onTryAgain}>
            <FontAwesomeIcon icon={ICONS.TRY_AGAIN} /> {MESSAGES.TRY_AGAIN}
          </button>
        )}
        {nextPath ? (
          <Link to={nextPath} className="btn btn-filled">
            {MESSAGES.NEXT_LEVEL} <FontAwesomeIcon icon={ICONS.NEXT} />
          </Link>
        ) : (
          <Link to={BASE_PATH} className="btn btn-filled">
            <FontAwesomeIcon icon={ICONS.BACK} /> {MESSAGES.BACK_TO_WORLDS_LONG}
          </Link>
        )}
      </div>
    </div>
  )
}
