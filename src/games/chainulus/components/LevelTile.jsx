import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { levelPath } from '../constants/routes.js'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { STARS_NONE } from '../constants/game.js'
import { isLevelUnlocked, levelPoints, levelStars } from '../logic/progress.js'
import { useProgress } from '../logic/ProgressContext.jsx'

/** One level in a world's grid: locked, open, or solved (1 star) / perfect (2 stars). */
export default function LevelTile({ level }) {
  const { progress } = useProgress()

  if (!isLevelUnlocked(progress, level)) {
    return (
      <div className={`level-tile is-locked difficulty-${level.difficulty.id}`} aria-label={`${level.levelNo}: ${MESSAGES.LEVEL_LOCKED}`}>
        <FontAwesomeIcon icon={ICONS.LOCK} className="level-lock" />
      </div>
    )
  }

  const stars = levelStars(progress, level)
  const points = levelPoints(progress, level)
  const className = ['level-tile', `difficulty-${level.difficulty.id}`, stars > STARS_NONE ? 'is-solved' : ''].join(' ')

  return (
    <Link to={levelPath(level.worldNo, level.levelNo)} className={className}>
      {stars > STARS_NONE && (
        <span className="level-stars" aria-label={MESSAGES.LEVEL_STARS(stars)}>
          {Array.from({ length: stars }, (_, i) => (
            <FontAwesomeIcon key={i} icon={ICONS.STAR} />
          ))}
        </span>
      )}
      {/* Points collected on this level (difficulty points + min-steps bonus), shown once completed */}
      {stars > STARS_NONE && (
        <span className="level-points" aria-label={MESSAGES.LEVEL_POINTS(points)}>
          {points}
        </span>
      )}
      <span className="level-no">{level.levelNo}</span>
      <span className="level-difficulty">{level.difficulty.label}</span>
    </Link>
  )
}
