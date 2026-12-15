import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { SOUND_EFFECTS } from '../../../shared/constants/audio.js'
import { playSound } from '../../../shared/sound.js'
import { ICONS } from '../constants/icons.js'
import { BASE_PATH } from '../constants/routes.js'
import { STARS_PERFECT, STARS_SOLVED } from '../constants/game.js'
import { celebrate } from '../motion/celebrate.js'

/**
 * Content of the level-complete pop-up: a badge (a gold trophy for a perfect solve, else a silver one), the stars earned,
 * how it went, the coins this solve earned, the player's best against the minimum, and what to do next.
 * It celebrates when it opens: the badge pops, the stars spin in, the coin chips pop, and confetti bursts out
 * (a perfect solve adds a sheen, a ring and more confetti), and the victory sound plays, the music dipping under it.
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
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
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
  // Stopped if the pop-up closes before it ends
  useEffect(() => playSound(SOUND_EFFECTS.VICTORY, { duck: true }), [])

  return (
    <div className={`level-complete ${perfect ? 'is-perfect' : ''}`}>
      <div ref={badgeRef} className="win-badge" aria-hidden="true">
        <FontAwesomeIcon icon={ICONS.TROPHY} />
        {perfect && <span ref={sheenRef} className="win-sheen" />}
      </div>
      <div ref={starsRef} className="win-stars" role="img" aria-label={t('level.stars', { count: earnedStars, max: STARS_PERFECT })}>
        {Array.from({ length: STARS_PERFECT }, (_, i) => (
          <FontAwesomeIcon key={i} icon={ICONS.STAR} className={i < earnedStars ? 'is-on' : ''} />
        ))}
      </div>
      <h2 className="modal-title">{t('result.title')}</h2>
      <p>{perfect ? t('result.perfect', { count: steps }) : t('result.solved', { count: steps })}</p>

      {(bonusEarned || coinsEarned > 0) && (
        <div ref={chipsRef} className="win-chips">
          {coinsEarned > 0 && (
            <span className="win-chip">
              <FontAwesomeIcon icon={ICONS.COINS} /> {t('result.coins', { count: coinsEarned })}
            </span>
          )}
          {bonusEarned && (
            <span className="win-chip is-bonus">
              <FontAwesomeIcon icon={ICONS.BONUS} /> {t('result.bonus', { count: bonusCoins })}
            </span>
          )}
        </div>
      )}
      {!perfect && bonusAvailable && <p className="win-hint">{t('result.tryAgainHint', { bonus: t('result.bonus', { count: bonusCoins }) })}</p>}
      <p className="win-record">{t('result.record', { best: bestSteps, min: minSteps })}</p>

      <div className="modal-actions">
        {!perfect && (
          <button type="button" className="btn" onClick={onTryAgain}>
            <FontAwesomeIcon icon={ICONS.TRY_AGAIN} /> {t('result.newRoute')}
          </button>
        )}
        {nextPath ? (
          <Link to={nextPath} className="btn btn-primary" data-autofocus>
            {t('level.next')} <FontAwesomeIcon icon={ICONS.NEXT} />
          </Link>
        ) : (
          <Link to={BASE_PATH} className="btn btn-primary" data-autofocus>
            <FontAwesomeIcon icon={ICONS.BACK} /> {t('level.backLong')}
          </Link>
        )}
      </div>
    </div>
  )
}
