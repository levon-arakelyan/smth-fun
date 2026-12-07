import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { levelPath } from '../constants/routes.js'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { STARS_NONE, STARS_PERFECT } from '../constants/game.js'
import { UNLOCK_COVER } from '../constants/motion.js'
import { isLevelUnlocked, levelCoins, levelStars } from '../logic/progress.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import UnlockCover from './UnlockCover.jsx'

const STAR_SLOTS = Array.from({ length: STARS_PERFECT }, (_, i) => i)

/**
 * One level in a world's grid, tinted by its difficulty: locked, open (number + difficulty), or solved
 * (number, stars and coins). A perfect solve (all stars) gets a slow shine.
 *
 * Props:
 *   level         the level
 *   unlocking     it just opened: play the unlock over it (see UnlockCover)
 *   delay         when the unlock starts (ms)
 *   onUnlocked    called when the unlock has played
 */
export default function LevelTile({ level, unlocking = false, delay, onUnlocked }) {
  const { progress } = useProgress()

  if (!isLevelUnlocked(progress, level)) {
    return (
      <span className="tile is-locked" role="img" aria-label={MESSAGES.TILE_LOCKED_LABEL(level.levelNo)}>
        <FontAwesomeIcon icon={ICONS.LOCK} />
      </span>
    )
  }

  const stars = levelStars(progress, level)
  const solved = stars > STARS_NONE
  const coins = solved ? levelCoins(progress, level) : level.coins
  const difficulty = level.difficulty
  const state = stars === STARS_PERFECT ? 'is-perfect' : solved ? 'is-solved' : ''
  const label = solved
    ? MESSAGES.TILE_SOLVED_LABEL(level.levelNo, difficulty.label, stars, coins)
    : MESSAGES.TILE_OPEN_LABEL(level.levelNo, difficulty.label, coins)

  return (
    <Link
      to={levelPath(level.worldNo, level.levelNo)}
      className={`tile difficulty-${difficulty.id} ${state}`}
      data-level-id={level.id}
      aria-label={label}
      title={solved ? MESSAGES.LEVEL_STARS(stars) : undefined}
    >
      <span className="tile-no">{level.levelNo}</span>
      {solved ? (
        <>
          <span className="tile-stars">
            {STAR_SLOTS.map((i) => (
              <FontAwesomeIcon key={i} icon={ICONS.STAR} className={i < stars ? 'tile-star is-on' : 'tile-star'} />
            ))}
          </span>
          <span className="tile-coins">{MESSAGES.COINS(coins)}</span>
        </>
      ) : (
        <span className="tile-label">{difficulty.label}</span>
      )}
      {unlocking && <UnlockCover variant={UNLOCK_COVER.TILE} delay={delay} onDone={onUnlocked} />}
    </Link>
  )
}
