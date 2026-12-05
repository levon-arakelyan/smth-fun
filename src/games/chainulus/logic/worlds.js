import { createWorlds } from '../data/worlds.js'
import { DEFAULT_UNLOCK_PERCENT, FIRST_LEVEL, FIRST_WORLD, MIN_STEPS_BONUS_POINTS } from '../constants/game.js'
import { makeLevelId } from '../constants/routes.js'
import { WORLDS_STORAGE_KEY } from '../constants/storage.js'
import { loadJSON, saveJSON } from '../../../shared/storage.js'
import { validateLevel } from './equality.js'

/** The player's saved worlds; on the first visit (nothing saved) they are generated and saved. */
function loadOrCreateWorlds() {
  const saved = loadJSON(WORLDS_STORAGE_KEY, null)
  if (Array.isArray(saved) && saved.length > 0) return saved

  const created = createWorlds()
  saveJSON(WORLDS_STORAGE_KEY, created)
  return created
}

// Turn the raw content into ready-to-use objects: fill defaults, add numbers and ids.
const worlds = loadOrCreateWorlds().map((world, worldIndex) => {
  const worldNo = worldIndex + FIRST_WORLD
  return {
    ...world,
    worldNo,
    unlockPercent: world.unlockPercent ?? DEFAULT_UNLOCK_PERCENT,
    levels: world.levels.map((level, levelIndex) => {
      const levelNo = levelIndex + FIRST_LEVEL
      const id = makeLevelId(worldNo, levelNo)

      // Catch config mistakes early; an invalid level can't be opened.
      const errors = validateLevel(level)
      if (errors.length > 0) console.error(`[Chainulus] Level ${id} is invalid:\n- ${errors.join('\n- ')}`)

      return {
        ...level,
        worldNo,
        levelNo,
        id,
        errors,
        points: level.points ?? level.difficulty.points,
        bonusPoints: level.bonusPoints ?? MIN_STEPS_BONUS_POINTS,
      }
    }),
  }
})

export const getWorlds = () => worlds

export const getWorld = (worldNo) => worlds[worldNo - FIRST_WORLD] ?? null

export const getLevel = (worldNo, levelNo) => getWorld(worldNo)?.levels[levelNo - FIRST_LEVEL] ?? null

/** The level after `level`: next in the same world, else the first level of the next world, else null. */
export const getNextLevel = (level) =>
  getLevel(level.worldNo, level.levelNo + 1) ?? getLevel(level.worldNo + 1, FIRST_LEVEL)
