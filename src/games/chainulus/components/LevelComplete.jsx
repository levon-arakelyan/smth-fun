import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { BASE_PATH } from '../constants/routes.js'
import { STARS_PERFECT, STARS_SOLVED } from '../constants/game.js'
import { celebrate } from '../motion/celebrate.js'

/**
 * Content of the level-complete pop-up: a badge (a trophy for a perfect solve, else a check), the stars earned,
 * how it went, the coins this solve earned, the player's best against the minimum, and what to do next.
 * It celebrates when it opens: the badge pops, the stars spin in, the coin chips pop, and confetti bursts out
 * (a perfect solve adds a sheen, a ring and more confetti).
 *
 * Props:
 *   steps           steps of the route that reached the goal
 *   perfect         that route used the minimum number of steps
 *   coinsEarned     the level's coins, if this was its first solve (else 0)
 *   bonusEarned     the min-steps bonus was earned just now (not on an earlier solve)
 *   bonusCoins      the level's min-steps bonus
 *   bonusAvailable  the bonus hasn't been earned on any route yet (then a hint invites to try again)
 *   bestSteps, minSteps  the player's best on this level and the minimum
 *   nextPath        URL of the next level if it's open, otherwise null (then "Back to worlds" is shown)
 *   onTryAgain      starts a new route
 */
export default function LevelComplete({
  steps,
  perfect,
  coinsEarned,
  bonusEarned,
  bonusCoins,
  bonusAvailable,
  bestSteps,
  minSteps,
  nextPath,
  onTryAgain,
}) {
  const badgeRef = useRef(null)
  const sheenRef = useRef(null)
  const starsRef = useRef(null)
  const chipsRef = useRef(null)
  const earnedStars = perfect ? STARS_PERFECT : STARS_SOLVED

  useEffect(
    () =>
      celebrate({
        badge: badgeRef.current,
        sheen: sheenRef.current,
        stars: [...starsRef.current.querySelectorAll('.is-on')],
        chips: [...(chipsRef.current?.children ?? [])],
        perfect,
      }),
    [perfect],
  )

  return (
    <div className={`level-complete ${perfect ? 'is-perfect' : ''}`}>
      <div ref={badgeRef} className="win-badge" aria-hidden="true">
        <FontAwesomeIcon icon={perfect ? ICONS.PERFECT : ICONS.SOLVED} />
        {perfect && <span ref={sheenRef} className="win-sheen" />}
      </div>
      <div ref={starsRef} className="win-stars" role="img" aria-label={MESSAGES.LEVEL_STARS(earnedStars)}>
        {Array.from({ length: STARS_PERFECT }, (_, i) => (
          <FontAwesomeIcon key={i} icon={ICONS.STAR} className={i < earnedStars ? 'is-on' : ''} />
        ))}
      </div>
      <h2 className="modal-title">{MESSAGES.RESULT_TITLE}</h2>
      <p>{perfect ? MESSAGES.RESULT_PERFECT(steps) : MESSAGES.RESULT_SOLVED(steps)}</p>

      {(bonusEarned || coinsEarned > 0) && (
        <div ref={chipsRef} className="win-chips">
          {coinsEarned > 0 && (
            <span className="win-chip">
              <FontAwesomeIcon icon={ICONS.COINS} /> {MESSAGES.RESULT_COINS(coinsEarned)}
            </span>
          )}
          {bonusEarned && (
            <span className="win-chip is-bonus">
              <FontAwesomeIcon icon={ICONS.BONUS} /> {MESSAGES.RESULT_BONUS(bonusCoins)}
            </span>
          )}
        </div>
      )}
      {!perfect && bonusAvailable && <p className="win-hint">{MESSAGES.RESULT_TRY_AGAIN_HINT(bonusCoins)}</p>}
      <p className="win-record">{MESSAGES.LEVEL_RECORD(bestSteps, minSteps)}</p>

      <div className="modal-actions">
        {!perfect && (
          <button type="button" className="btn" onClick={onTryAgain}>
            <FontAwesomeIcon icon={ICONS.TRY_AGAIN} /> {MESSAGES.TRY_AGAIN}
          </button>
        )}
        {nextPath ? (
          <Link to={nextPath} className="btn btn-primary" data-autofocus>
            {MESSAGES.NEXT_LEVEL} <FontAwesomeIcon icon={ICONS.NEXT} />
          </Link>
        ) : (
          <Link to={BASE_PATH} className="btn btn-primary" data-autofocus>
            <FontAwesomeIcon icon={ICONS.BACK} /> {MESSAGES.BACK_TO_WORLDS_LONG}
          </Link>
        )}
      </div>
    </div>
  )
}
