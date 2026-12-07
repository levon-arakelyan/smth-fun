import { useEffect, useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MESSAGES } from '../constants/messages.js'
import { DIFFICULTY_ICONS, ICONS } from '../constants/icons.js'
import { popBadge } from '../motion/levelMotion.js'

/**
 * The level's card, tinted by its difficulty: where it is, the difficulty and its coins, the target number,
 * and, once solved, a "Completed" badge and the player's best against the minimum.
 *
 * Props:
 *   level       the level
 *   record      the player's record on it ({ bestSteps }), or null if not solved yet
 *   solveCount  goes up with each solve on this screen: the "Completed" badge pops
 */
export default function TargetCard({ level, record, solveCount }) {
  const difficulty = level.difficulty
  const badgeRef = useRef(null)

  useEffect(() => {
    if (solveCount) popBadge(badgeRef.current)
  }, [solveCount])

  return (
    <section className={`target-card difficulty-${difficulty.id}`}>
      {record && (
        <span ref={badgeRef} className="completed-badge">
          <FontAwesomeIcon icon={ICONS.SOLVED} /> {MESSAGES.LEVEL_COMPLETED}
        </span>
      )}
      <div className="target-info">
        <span className="target-where">{MESSAGES.LEVEL_LABEL(level.worldNo, level.levelNo)}</span>
        <span className="difficulty-chip">
          <FontAwesomeIcon icon={DIFFICULTY_ICONS[difficulty.id]} /> {MESSAGES.DIFFICULTY_CHIP(difficulty.label, level.coins)}
        </span>
        {/* The minimum is only revealed once the level has been solved */}
        {record && (
          <span className="target-record">
            <FontAwesomeIcon icon={ICONS.RECORD} /> {MESSAGES.TARGET_RECORD(record.bestSteps, level.minSteps)}
          </span>
        )}
      </div>
      <div className="target-goal">
        <span className="target-goal-label">
          <FontAwesomeIcon icon={ICONS.TARGET} /> {MESSAGES.TARGET_LABEL}
        </span>
        <span className="target-goal-value">{level.goal}</span>
      </div>
    </section>
  )
}
