import { WORLDS } from '../data/worlds.js'
import { DEFAULT_UNLOCK_PERCENT, FIRST_LEVEL, FIRST_WORLD, MIN_STEPS_BONUS_COINS } from '../constants/game.js'
import { makeLevelId } from '../constants/routes.js'
import { DIFFICULTY } from '../constants/difficulty.js'
import { validateLevel } from './equality.js'
import { readFixedTools } from './fixedTools.js'

const DIFFICULTY_IDS = new Set(Object.values(DIFFICULTY).map((difficulty) => difficulty.id))

/** Reports keys of a world's `coins` table that aren't difficulty ids (a typo would be silently ignored). */
function checkWorldCoins(world, worldNo) {
  const unknown = Object.keys(world.coins ?? {}).filter((id) => !DIFFICULTY_IDS.has(id))
  if (unknown.length > 0) console.error(`[Chainulus] World ${worldNo}: unknown difficulties in \`coins\`: ${unknown.join(', ')}`)
}

// Turn the raw content into ready-to-use objects: fill defaults, add numbers and ids.
const worlds = WORLDS.map((world, worldIndex) => {
  const worldNo = worldIndex + FIRST_WORLD
  checkWorldCoins(world, worldNo)
  return {
    ...world,
    worldNo,
    unlockPercent: world.unlockPercent ?? DEFAULT_UNLOCK_PERCENT,
    levels: world.levels.map((written, levelIndex) => {
      const levelNo = levelIndex + FIRST_LEVEL
      const id = makeLevelId(worldNo, levelNo)
      // Fixed tool markers come out of `equality` and become `fixedTools`
      const { equality, sourceIndex, fixedTools, errors: markerErrors } = readFixedTools(written.equality)
      const level = { ...written, equality, fixedTools }

      // Catch config mistakes early; an invalid level can't be opened.
      const errors = [...markerErrors, ...validateLevel(level, sourceIndex)]
      if (errors.length > 0) console.error(`[Chainulus] Level ${id} is invalid:\n- ${errors.join('\n- ')}`)

      return {
        ...level,
        worldNo,
        levelNo,
        id,
        errors,
        // The level's own value, else the world's, else the default.
        coins: level.coins ?? world.coins?.[level.difficulty.id] ?? level.difficulty.coins,
        bonusCoins: level.bonusCoins ?? world.bonusCoins ?? MIN_STEPS_BONUS_COINS,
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
