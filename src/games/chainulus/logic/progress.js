import {
  FIRST_LEVEL,
  FIRST_WORLD,
  LEGACY_ROUTE_NAME,
  PERCENT,
  STARS_NONE,
  STARS_PERFECT,
  STARS_SOLVED,
  UNLOCK_ALL,
} from '../constants/game.js'
import { getWorld } from './worlds.js'
import { createLevelRoutes } from './routes.js'

/*
 * Progress state shape (this is what gets saved):
 *   {
 *     levels: { [levelId]: { bestSteps: number } },
 *     routes: { [levelId]: levelRoutes }   // see routes.js
 *   }
 * A level is "solved" when it has a record. Coins are always derived from this state, never stored.
 */
export const EMPTY_PROGRESS = { levels: {}, routes: {} }

/** An unnamed route saved by an older version, with its English default name. */
const unnameLegacy = (route) => (route.name === LEGACY_ROUTE_NAME(route.no) ? { ...route, name: null } : route)

/**
 * Saved progress from older versions may lack newer keys: fill them in. Unnamed routes used to be saved as
 * "Route N" in English; they become unnamed, so they show in the player's language.
 */
export function normalizeProgress(saved) {
  const progress = { ...EMPTY_PROGRESS, ...saved }
  const routes = Object.fromEntries(
    Object.entries(progress.routes).map(([levelId, levelRoutes]) => [levelId, { ...levelRoutes, list: levelRoutes.list.map(unnameLegacy) }]),
  )
  return { ...progress, routes }
}

/** The level's saved routes, or a fresh "Route 1" if the player never played it. */
export const getLevelRoutes = (progress, level) => progress.routes[level.id] ?? createLevelRoutes(level)

export const getRecord = (progress, levelId) => progress.levels[levelId] ?? null

export const isSolved = (progress, levelId) => getRecord(progress, levelId) !== null

/** Did the player already reach the minimum number of steps on this level? */
export const isPerfect = (progress, level) => {
  const record = getRecord(progress, level.id)
  return record !== null && record.bestSteps <= level.minSteps
}

/** 0 = unsolved, 1 = solved, 2 = solved in the minimum number of steps. */
export function levelStars(progress, level) {
  if (isPerfect(progress, level)) return STARS_PERFECT
  return isSolved(progress, level.id) ? STARS_SOLVED : STARS_NONE
}

export const solvedCount = (progress, world) =>
  world.levels.filter((level) => isSolved(progress, level.id)).length

/** How many levels of `world` must be solved to open the next world. */
export const requiredToUnlock = (world) => Math.ceil((world.levels.length * world.unlockPercent) / PERCENT)

export function isWorldUnlocked(progress, world) {
  if (UNLOCK_ALL) return true
  if (world.worldNo === FIRST_WORLD) return true
  const prev = getWorld(world.worldNo - 1)
  return isWorldUnlocked(progress, prev) && solvedCount(progress, prev) >= requiredToUnlock(prev)
}

/** Levels open one by one: level N needs level N-1 solved. */
export function isLevelUnlocked(progress, level) {
  if (UNLOCK_ALL) return true
  const world = getWorld(level.worldNo)
  if (!isWorldUnlocked(progress, world)) return false
  if (level.levelNo === FIRST_LEVEL) return true
  const prevLevel = world.levels[level.levelNo - FIRST_LEVEL - 1]
  return isSolved(progress, prevLevel.id)
}

export function levelCoins(progress, level) {
  if (!isSolved(progress, level.id)) return 0
  const bonus = isPerfect(progress, level) ? level.bonusCoins : 0
  return level.coins + bonus
}

export const totalCoins = (progress, worlds) =>
  worlds.reduce((sum, world) => sum + world.levels.reduce((s, level) => s + levelCoins(progress, level), 0), 0)

/**
 * What a solve changed, for the Worlds page to celebrate once:
 *   newStars          [{ levelId, from }]  levels that gained stars, and how many they had before
 *   unlockedLevelIds  levels that just opened (not counting the first level of a world that just opened)
 *   unlockedWorldNos  worlds that just opened
 */
export function describeSolve(before, after, worlds) {
  const unlockedWorldNos = worlds
    .filter((world) => !isWorldUnlocked(before, world) && isWorldUnlocked(after, world))
    .map((world) => world.worldNo)
  const levels = worlds.flatMap((world) => world.levels)
  return {
    newStars: levels
      .filter((level) => levelStars(after, level) > levelStars(before, level))
      .map((level) => ({ levelId: level.id, from: levelStars(before, level) })),
    unlockedLevelIds: levels
      .filter((level) => !unlockedWorldNos.includes(level.worldNo))
      .filter((level) => !isLevelUnlocked(before, level) && isLevelUnlocked(after, level))
      .map((level) => level.id),
    unlockedWorldNos,
  }
}

/** Returns a NEW progress state with this solve recorded (keeps the best step count). */
export function recordSolve(progress, levelId, steps) {
  const prev = getRecord(progress, levelId)
  const bestSteps = prev ? Math.min(prev.bestSteps, steps) : steps
  return { ...progress, levels: { ...progress.levels, [levelId]: { bestSteps } } }
}
