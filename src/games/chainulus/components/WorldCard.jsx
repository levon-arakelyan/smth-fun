import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { getWorld } from '../logic/worlds.js'
import { isWorldUnlocked, requiredToUnlock, solvedCount } from '../logic/progress.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import LevelTile from './LevelTile.jsx'

export default function WorldCard({ world }) {
  const { progress } = useProgress()
  const unlocked = isWorldUnlocked(progress, world)
  const solved = solvedCount(progress, world)
  const total = world.levels.length
  const prevWorld = getWorld(world.worldNo - 1)

  return (
    <section className={`world-card ${unlocked ? '' : 'is-locked'}`}>
      <header className="world-header">
        <div>
          <p className="world-label">{MESSAGES.WORLD_LABEL(world.worldNo)}</p>
          <h2 className="world-name">{world.name}</h2>
          <p className="world-description">{world.description}</p>
        </div>
        <span className="world-count">{MESSAGES.WORLD_PROGRESS(solved, total)}</span>
      </header>

      <progress className="world-progress" value={solved} max={total} />

      {unlocked ? (
        <div className="level-grid">
          {world.levels.map((level) => (
            <LevelTile key={level.id} level={level} />
          ))}
        </div>
      ) : (
        <p className="world-lock">
          <FontAwesomeIcon icon={ICONS.LOCK} /> {MESSAGES.WORLD_LOCKED(requiredToUnlock(prevWorld), prevWorld.name)}
        </p>
      )}
    </section>
  )
}
