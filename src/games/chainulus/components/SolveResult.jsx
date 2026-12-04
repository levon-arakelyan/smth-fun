import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { BASE_PATH } from '../constants/routes.js'

/**
 * Message shown after the player solves a level.
 * - perfect: solved in the minimum number of steps
 * - bonusEarned: the min-steps bonus was earned just now (not on an earlier solve)
 * - bonusPoints: this level's min-steps bonus
 * - nextPath: URL of the next level if it's unlocked, otherwise null (then "Back to worlds" is shown)
 */
export default function SolveResult({ steps, perfect, bonusEarned, bonusPoints, nextPath, onTryAgain }) {
  return (
    <div className={`solve-result ${perfect ? 'is-perfect' : ''}`} role="status">
      {perfect ? (
        <>
          <p>
            <FontAwesomeIcon icon={ICONS.PERFECT} className="result-icon" /> {MESSAGES.RESULT_PERFECT(steps)}
          </p>
          {bonusEarned && <p className="bonus">{MESSAGES.RESULT_BONUS(bonusPoints)}</p>}
        </>
      ) : (
        <>
          <p>
            <FontAwesomeIcon icon={ICONS.SOLVED} className="result-icon" /> {MESSAGES.RESULT_SOLVED(steps)}
          </p>
          <p className="muted">{MESSAGES.RESULT_TRY_AGAIN_HINT(bonusPoints)}</p>
        </>
      )}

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
