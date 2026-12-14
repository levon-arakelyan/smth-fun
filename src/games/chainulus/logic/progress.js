import {
  FIRST_LEVEL,
  FIRST_WORLD,
  LEGACY_ROUTE_NAME,
  PERCENT,
  STARS_NONE,
  STARS_PERFECT,
  STARS_SOLVED,
  UNLOCK_ALL,
  WORLD_COMPLETION,
} from '../constants/game.js'
import { BOSS_STAKES } from '../constants/boss.js'
import { QUICK_MATH_PER_DAY, QUICK_MATH_STAKES } from '../constants/quickMath.js'
import { getWorld } from './worlds.js'
import { createLevelRoutes } from './routes.js'

/*
 * Progress state shape (this is what gets saved):
 *   {
 *     levels: { [levelId]: { bestSteps: number } },
 *     routes: { [levelId]: levelRoutes },              // see routes.js
 *     coinsSpent: number,                              // everything bought so far (see shop.js)
 *     extraUses: { [levelId]: { [toolId]: number } },  // bought tool uses, on every route of the level
 *     minRevealed: { [levelId]: true },                // bought a look at the minimum before solving
 *     boughtLevels: { [levelId]: true },               // opened with coins
 *     boughtWorlds: { [worldNo]: true },               // opened with coins
 *     boss: {                                          // the final boss fight (see constants/boss.js)
 *       defeated: boolean,                             //   won at least once
 *       inProgress: boolean,                           //   a fight started and not finished: lost if the game reloads
 *       coinsWon: number,                              //   coins won in all fights
 *       coinsLost: number,                             //   coins lost in all fights
 *     },
 *     quickMath: {                                     // quick math questions (see constants/quickMath.js)
 *       day: string | null,                            //   the last day one was asked (see dayKey)
 *       used: number,                                  //   questions asked that day
 *       inProgress: boolean,                           //   one was asked and not answered: wrong if the game reloads
 *       coinsWon: number,                              //   coins won with all of them
 *       coinsLost: number,                             //   coins lost with all of them
 *     },
 *   }
 * A level is "solved" when it has a record. Earned coins are always derived from this state, never stored;
 * the player's balance is that minus `coinsSpent`.
 */
export const EMPTY_PROGRESS = {
  levels: {},
  routes: {},
  coinsSpent: 0,
  extraUses: {},
  minRevealed: {},
  boughtLevels: {},
  boughtWorlds: {},
  boss: { defeated: false, inProgress: false, coinsWon: 0, coinsLost: 0 },
  quickMath: { day: null, used: 0, inProgress: false, coinsWon: 0, coinsLost: 0 },
}

/** An unnamed route saved by an older version, with its English default name. */
const unnameLegacy = (route) => (route.name === LEGACY_ROUTE_NAME(route.no) ? { ...route, name: null } : route)

/**
 * Saved progress from older versions may lack newer keys: fill them in. Unnamed routes used to be saved as
 * "Route N" in English; they become unnamed, so they show in the player's language. A key no longer used
 * (`assisted`: help once cost a level its bonus) is dropped.
 */
export function normalizeProgress(saved) {
  const current = { ...saved }
  delete current.assisted
  const progress = {
    ...EMPTY_PROGRESS,
    ...current,
    boss: { ...EMPTY_PROGRESS.boss, ...current.boss },
    quickMath: { ...EMPTY_PROGRESS.quickMath, ...current.quickMath },
  }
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

/** The player may see the level's minimum: it's solved, or they bought a look. */
export const isMinKnown = (progress, level) => isSolved(progress, level.id) || progress.minRevealed[level.id] === true

/** Tool uses of `toolId` bought on this level (for every route). */
export const extraUsesOf = (progress, levelId, toolId) => progress.extraUses[levelId]?.[toolId] ?? 0

/** 0 = unsolved, 1 = solved, 2 = solved in the minimum number of steps. */
export function levelStars(progress, level) {
  if (isPerfect(progress, level)) return STARS_PERFECT
  return isSolved(progress, level.id) ? STARS_SOLVED : STARS_NONE
}

export const solvedCount = (progress, world) =>
  world.levels.filter((level) => isSolved(progress, level.id)).length

/** How far the world is done: one of WORLD_COMPLETION. */
export function worldCompletion(progress, world) {
  if (world.boss) return progress.boss.defeated ? WORLD_COMPLETION.PERFECT : WORLD_COMPLETION.NONE
  if (world.levels.length === 0 || solvedCount(progress, world) < world.levels.length) return WORLD_COMPLETION.NONE
  return world.levels.every((level) => isPerfect(progress, level)) ? WORLD_COMPLETION.PERFECT : WORLD_COMPLETION.COMPLETED
}

/** Solved levels of the whole game, locked worlds included ({ solved, total }); a boss world has no levels. */
export const solvedTotal = (progress, worlds) => ({
  solved: worlds.reduce((sum, world) => sum + solvedCount(progress, world), 0),
  total: worlds.reduce((sum, world) => sum + world.levels.length, 0),
})

/** How many levels of `world` must be solved to open the next world. */
export const requiredToUnlock = (world) => Math.ceil((world.levels.length * world.unlockPercent) / PERCENT)

/** The first world is open; a later one opens when bought, or when enough of the one before it is solved. */
export function isWorldUnlocked(progress, world) {
  if (UNLOCK_ALL) return true
  if (world.worldNo === FIRST_WORLD) return true
  if (progress.boughtWorlds[world.worldNo]) return true
  const prev = getWorld(world.worldNo - 1)
  return isWorldUnlocked(progress, prev) && solvedCount(progress, prev) >= requiredToUnlock(prev)
}

/** Levels open one by one: level N needs level N-1 solved (or bought). */
export function isLevelUnlocked(progress, level) {
  if (UNLOCK_ALL) return true
  const world = getWorld(level.worldNo)
  if (!isWorldUnlocked(progress, world)) return false
  if (level.levelNo === FIRST_LEVEL) return true
  if (progress.boughtLevels[level.id]) return true
  const prevLevel = world.levels[level.levelNo - FIRST_LEVEL - 1]
  return isSolved(progress, prevLevel.id)
}

export function levelCoins(progress, level) {
  if (!isSolved(progress, level.id)) return 0
  const bonus = isPerfect(progress, level) ? level.bonusCoins : 0
  return level.coins + bonus
}

/** Every coin earned so far (spent and lost ones included): levels, boss wins and quick math. */
export const totalCoins = (progress, worlds) =>
  worlds.reduce((sum, world) => sum + world.levels.reduce((s, level) => s + levelCoins(progress, level), 0), 0) +
  progress.boss.coinsWon +
  progress.quickMath.coinsWon

/** Coins the player can still spend. */
export const coinsBalance = (progress, worlds) =>
  totalCoins(progress, worlds) - progress.coinsSpent - progress.boss.coinsLost - progress.quickMath.coinsLost

// ---------- Boss fight ----------

/** What the next boss fight wins or loses: { WIN, LOSE } (see BOSS_STAKES). */
export const bossStakes = (progress) => (progress.boss.defeated ? BOSS_STAKES.REMATCH : BOSS_STAKES.FIRST)

/** Coins a lost fight takes now: its stake, but never more than the player has. */
export const bossLossCoins = (progress, worlds) => Math.max(0, Math.min(bossStakes(progress).LOSE, coinsBalance(progress, worlds)))

/** A fight starts: until it's finished, reloading the game loses it (see settleAbandonedFight). */
export const startBossFight = (progress) => ({ ...progress, boss: { ...progress.boss, inProgress: true } })

/** The fight in progress ends: won or lost, with its coins. No fight in progress: nothing changes (it pays once). */
export function finishBossFight(progress, worlds, won) {
  if (!progress.boss.inProgress) return progress
  const boss = { ...progress.boss, inProgress: false }
  if (won) return { ...progress, boss: { ...boss, defeated: true, coinsWon: boss.coinsWon + bossStakes(progress).WIN } }
  return { ...progress, boss: { ...boss, coinsLost: boss.coinsLost + bossLossCoins(progress, worlds) } }
}

/** A fight left unfinished (the game was closed or reloaded during it) counts as lost. */
export const settleAbandonedFight = (progress, worlds) =>
  progress.boss.inProgress ? finishBossFight(progress, worlds, false) : progress

// ---------- Quick math ----------

/** A day on the device's clock, as saved: "2025-3-9". */
const dayKey = (date = new Date()) => [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-')

const usedToday = ({ quickMath }) => (quickMath.day === dayKey() ? quickMath.used : 0)

/** Questions the player can still take today. */
export const quickMathLeft = (progress) => Math.max(0, QUICK_MATH_PER_DAY - usedToday(progress))

/** Whether `coins` (the player's balance) are enough to take a question: what a wrong answer loses. */
export const canAffordQuickMath = (coins) => coins >= QUICK_MATH_STAKES.LOSE

/** Coins a wrong answer takes now: never more than the player has. */
export const quickMathLossCoins = (progress, worlds) => Math.max(0, Math.min(QUICK_MATH_STAKES.LOSE, coinsBalance(progress, worlds)))

/** A question is asked: it uses up one of today's, and reloading the game before answering loses it. */
export function startQuickMath(progress, worlds) {
  if (progress.quickMath.inProgress || quickMathLeft(progress) === 0) return progress
  if (!canAffordQuickMath(coinsBalance(progress, worlds))) return progress
  return { ...progress, quickMath: { ...progress.quickMath, day: dayKey(), used: usedToday(progress) + 1, inProgress: true } }
}

/** The question in progress ends, with its coins. None in progress: nothing changes (it pays once). */
export function finishQuickMath(progress, worlds, won) {
  if (!progress.quickMath.inProgress) return progress
  const quickMath = { ...progress.quickMath, inProgress: false }
  if (won) return { ...progress, quickMath: { ...quickMath, coinsWon: quickMath.coinsWon + QUICK_MATH_STAKES.WIN } }
  return { ...progress, quickMath: { ...quickMath, coinsLost: quickMath.coinsLost + quickMathLossCoins(progress, worlds) } }
}

/** A question left unanswered (the game was closed or reloaded during it) counts as wrong. */
export const settleAbandonedQuickMath = (progress, worlds) => finishQuickMath(progress, worlds, false)

/**
 * What a solve (or a boss win) changed, for the Worlds page to celebrate once:
 *   newStars          [{ levelId, from }]  levels that gained stars, and how many they had before
 *   unlockedLevelIds  levels that just opened (not counting the first level of a world that just opened)
 *   unlockedWorldNos  worlds that just opened
 *   completedWorldNos worlds that just became completed or perfect (see worldCompletion)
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
    completedWorldNos: worlds
      .filter((world) => worldCompletion(after, world) !== worldCompletion(before, world))
      .map((world) => world.worldNo),
  }
}

/** Returns a NEW progress state with this solve recorded (keeps the best step count). */
export function recordSolve(progress, levelId, steps) {
  const prev = getRecord(progress, levelId)
  const bestSteps = prev ? Math.min(prev.bestSteps, steps) : steps
  return { ...progress, levels: { ...progress.levels, [levelId]: { bestSteps } } }
}
