import { useId } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { UNLOCK_COVER } from '../constants/motion.js'
import { getWorld } from '../logic/worlds.js'
import { isSolved, isWorldUnlocked, requiredToUnlock } from '../logic/progress.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import ChainProgress from './ChainProgress.jsx'
import LevelTile from './LevelTile.jsx'
import UnlockCover from './UnlockCover.jsx'

/**
 * A world: number, name, description, progress chain, and its level tiles. A locked world shows striped, with
 * what it takes to open it.
 *
 * Props:
 *   world             the world
 *   unlocking         the world just opened: play the unlock over the card
 *   unlockingLevelIds levels in it that just opened
 *   delay             when the unlocks start (ms)
 *   onUnlocked(key)   called when an unlock has played; key is the level id, or the world number for the card
 */
export default function WorldCard({ world, unlocking = false, unlockingLevelIds = [], delay, onUnlocked }) {
  const { progress } = useProgress()
  const headingId = useId()
  const unlocked = isWorldUnlocked(progress, world)
  const prevWorld = getWorld(world.worldNo - 1)
  const solvedLevels = world.levels.filter((level) => isSolved(progress, level.id))
  const solved = solvedLevels.length
  const total = world.levels.length

  return (
    <section
      className={`world-card ${unlocked ? '' : 'is-locked'}`}
      data-world-no={world.worldNo}
      aria-labelledby={unlocked ? headingId : undefined}
      aria-label={unlocked ? undefined : MESSAGES.WORLD_REGION_LABEL(world.worldNo, world.name, true)}
    >
      <div className="world-top">
        <span className="world-no" aria-hidden="true">
          {world.worldNo}
        </span>
        <div className="world-meta">
          <p className="world-kicker">{MESSAGES.WORLD_LABEL(world.worldNo)}</p>
          <h2 id={headingId}>{world.name}</h2>
          <p>{world.description}</p>
        </div>
        <div className="world-side">
          <span className="world-count" aria-hidden="true">
            {MESSAGES.WORLD_PROGRESS(solved, total)}
          </span>
          {!unlocked && (
            <span className="locked-pill">
              <FontAwesomeIcon icon={ICONS.LOCK} /> {MESSAGES.LOCKED}
            </span>
          )}
        </div>
      </div>

      <ChainProgress solvedLevels={solvedLevels} total={total} />

      {unlocked ? (
        <div className="tiles">
          {world.levels.map((level) => (
            <LevelTile
              key={level.id}
              level={level}
              unlocking={unlockingLevelIds.includes(level.id)}
              delay={delay}
              onUnlocked={() => onUnlocked(level.id)}
            />
          ))}
        </div>
      ) : (
        <p className="lock-message">
          <span className="lock-message-icon" aria-hidden="true">
            <FontAwesomeIcon icon={ICONS.LOCK} />
          </span>
          {MESSAGES.WORLD_LOCKED(requiredToUnlock(prevWorld), prevWorld.name)}
        </p>
      )}

      {unlocking && <UnlockCover variant={UNLOCK_COVER.WORLD} delay={delay} onDone={() => onUnlocked(world.worldNo)} />}
    </section>
  )
}
