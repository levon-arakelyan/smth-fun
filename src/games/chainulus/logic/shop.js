import { FIRST_WORLD } from '../constants/game.js'
import { PRICE, PURCHASE, USES_PER_PURCHASE } from '../constants/shop.js'
import { coinsBalance, isLevelUnlocked, isMinKnown, isWorldUnlocked } from './progress.js'
import { levelToolIds } from './tools.js'
import { getWorld, getWorlds } from './worlds.js'

/*
 * Spending coins. Every `buy*` takes the progress and returns a NEW one with the purchase paid for and recorded,
 * or the SAME one if it isn't allowed or affordable (rules are enforced here, not only in the UI).
 * The first step itself is put in the equation by the level game (see firstSteps.js and useLevelGame.js).
 */

export const canAfford = (progress, kind) => coinsBalance(progress, getWorlds()) >= PRICE[kind]

const pay = (progress, kind) => ({ ...progress, coinsSpent: progress.coinsSpent + PRICE[kind] })

/** Pays for `kind` and applies `change`, if `allowed` and affordable. */
function buy(progress, kind, allowed, change) {
  if (!allowed || !canAfford(progress, kind)) return progress
  return change(pay(progress, kind))
}

// ---------- Tool use ----------

/** Only a tool the level offers can get more uses. */
export const canBuyToolUse = (level, toolId) => levelToolIds(level).includes(toolId)

export const buyToolUse = (progress, level, toolId) =>
  buy(progress, PURCHASE.TOOL_USE, canBuyToolUse(level, toolId), (p) => {
    const uses = p.extraUses[level.id] ?? {}
    const extraUses = { ...p.extraUses, [level.id]: { ...uses, [toolId]: (uses[toolId] ?? 0) + USES_PER_PURCHASE } }
    return { ...p, extraUses }
  })

// ---------- Minimum ----------

/** Worth buying only while the minimum is still hidden (it shows for free once the level is solved). */
export const canRevealMin = (progress, level) => !isMinKnown(progress, level)

export const buyRevealMin = (progress, level) =>
  buy(progress, PURCHASE.REVEAL_MIN, canRevealMin(progress, level), (p) => ({
    ...p,
    minRevealed: { ...p.minRevealed, [level.id]: true },
  }))

// ---------- First step ----------

export const buyFirstStep = (progress) => buy(progress, PURCHASE.FIRST_STEP, true, (p) => p)

// ---------- Unlocks ----------

/** Any locked level of an open world. */
export const canBuyLevel = (progress, level) =>
  isWorldUnlocked(progress, getWorld(level.worldNo)) && !isLevelUnlocked(progress, level)

export const buyLevel = (progress, level) =>
  buy(progress, PURCHASE.UNLOCK_LEVEL, canBuyLevel(progress, level), (p) => ({
    ...p,
    boughtLevels: { ...p.boughtLevels, [level.id]: true },
  }))

/** Only the next world: the locked one right after the furthest open world. Its first level opens with it. */
export const canBuyWorld = (progress, world) =>
  world.worldNo !== FIRST_WORLD &&
  !isWorldUnlocked(progress, world) &&
  isWorldUnlocked(progress, getWorld(world.worldNo - 1))

export const buyWorld = (progress, world) =>
  buy(progress, PURCHASE.UNLOCK_WORLD, canBuyWorld(progress, world), (p) => ({
    ...p,
    boughtWorlds: { ...p.boughtWorlds, [world.worldNo]: true },
  }))
