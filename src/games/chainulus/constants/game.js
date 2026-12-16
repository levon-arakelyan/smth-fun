export const GAME_ID = 'chainulus'
export const GAME_TITLE = 'Chainulus'

/** Default share of a world's levels to solve before the next world opens. */
export const DEFAULT_UNLOCK_PERCENT = 70
export const PERCENT = 100

/** Milliseconds in a second (timers). */
export const MS_PER_SECOND = 1000

/** TEMPORARY (dev): open every world and level, ignoring progress. Set back to false before release. */
export const UNLOCK_ALL = false

/** Extra coins for solving a level in its minimum number of steps (once per level). */
export const MIN_STEPS_BONUS_COINS = 10

/** Stars shown on a level tile. */
export const STARS_NONE = 0
export const STARS_SOLVED = 1
export const STARS_PERFECT = 2

/** Worlds and levels are numbered from 1 (as shown to the player and in URLs). */
export const FIRST_WORLD = 1
export const FIRST_LEVEL = 1

/** Routes (a player's attempts at a level). */
export const FIRST_ROUTE_NO = 1
export const ROUTE_ID_PREFIX = 'r'
export const ROUTE_NAME_MAX_LENGTH = 24
/** Routes shown per page of the routes dropdown (more get page arrows). */
export const ROUTES_PER_PAGE = 7
/** Older saves stored unnamed routes as this English text: those become unnamed (see normalizeProgress). */
export const LEGACY_ROUTE_NAME = (no) => `Route ${no}`

/** CSS class on a step's result in the history's TeX (shown bold and colored). */
export const STEP_RESULT_CLASS = 'step-result'

/**
 * How far a world is done (also its card's class on the Worlds page): silver once every level is solved, gold once
 * every one is solved in its minimum steps. The boss world is PERFECT once Chainlord is defeated.
 */
export const WORLD_COMPLETION = {
  NONE: '',
  COMPLETED: 'is-completed',
  PERFECT: 'is-perfect',
}
