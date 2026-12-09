// The final boss (the world with `boss: true` in data/worlds.js): a timed fight where equations come with a gap
// to fill. Texts: "boss.*" in src/locales/<language>/chainulus.json.

/** Correct answers it takes to defeat the boss. */
export const BOSS_HP = 10

/** Wrong answers or timeouts the player survives. */
export const BOSS_HEARTS = 3

/** Seconds for each equation: the first one gets FIRST, and the time shrinks to LAST by the end of the fight. */
export const BOSS_SECONDS = { FIRST: 15, LAST: 6 }

/** Coins for defeating the boss (the first time). */
export const BOSS_REWARD_COINS = 200
