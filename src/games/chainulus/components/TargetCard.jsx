import { useEffect, useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { guideTarget } from '../../../shared/guide/guideTarget.js'
import { DIFFICULTY_ICONS, ICONS } from '../constants/icons.js'
import { GUIDE_TARGET } from '../constants/guides.js'
import { popBadge } from '../motion/levelMotion.js'
import { formatNumber } from '../logic/equality.js'

/**
 * The level's card, tinted by its difficulty: where it is, the difficulty and its coins, the target number,
 * and, once solved, a "Completed" badge and the player's best against the minimum (before that, the minimum alone
 * if the player bought a look at it).
 *
 * Props:
 *   level       the level
 *   record      the player's record on it ({ bestSteps }), or null if not solved yet
 *   solveCount  goes up with each solve on this screen: the "Completed" badge pops
 *   minKnown    the player may see the minimum (solved, or bought)
 */
export default function TargetCard({ level, record, solveCount, minKnown }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const difficulty = level.difficulty
  const badgeRef = useRef(null)

  useEffect(() => {
    if (solveCount) popBadge(badgeRef.current)
  }, [solveCount])

  return (
    <section className={`target-card difficulty-${difficulty.id} ${record ? 'is-completed' : ''}`}>
      {record && (
        <span ref={badgeRef} className="completed-badge">
          <FontAwesomeIcon icon={ICONS.SOLVED} /> {t('level.completed')}
        </span>
      )}
      <div className="target-info">
        <span className="target-where">{t('level.label', { world: level.worldNo, level: level.levelNo })}</span>
        <span className="difficulty-chip">
          <FontAwesomeIcon icon={DIFFICULTY_ICONS[difficulty.id]} /> {t('level.difficultyChip', { difficulty: t(`difficulty.${difficulty.id}`), coins: t('coins.amount', { count: level.coins }) })}
        </span>
        {/* The minimum is only revealed once the level has been solved, or bought */}
        {record ? (
          <span className="target-record">
            <FontAwesomeIcon icon={ICONS.RECORD} /> {t('level.record', { best: record.bestSteps, min: level.minSteps })}
          </span>
        ) : (
          minKnown && (
            <span className="target-record">
              <FontAwesomeIcon icon={ICONS.REVEAL_MIN} /> {t('level.minimum', { min: level.minSteps })}
            </span>
          )
        )}
      </div>
      <div className="target-goal" {...guideTarget(GUIDE_TARGET.GOAL)}>
        <span className="target-goal-label">
          <FontAwesomeIcon icon={ICONS.TARGET} /> {t('level.goal')}
        </span>
        <span className="target-goal-value">{formatNumber(level.goal)}</span>
      </div>
    </section>
  )
}
