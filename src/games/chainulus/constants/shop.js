// What the player can spend coins on (see logic/shop.js). Texts: "shop.*" in src/locales/<language>/chainulus.json.

/** Purchase kinds; each names its texts under "shop.<kind>". */
export const PURCHASE = {
  /** One more use of a tool the level offers, on every route of that level. */
  TOOL_USE: 'toolUse',
  /** Shows the level's minimum number of steps before it's solved. */
  REVEAL_MIN: 'revealMin',
  /** Plays the first step of a shortest way to the goal (on a new route if the active one has steps). */
  FIRST_STEP: 'firstStep',
  /** Opens a locked level of an open world. */
  UNLOCK_LEVEL: 'unlockLevel',
  /** Opens the next locked world (its first level opens with it). */
  UNLOCK_WORLD: 'unlockWorld',
}

/** Price of each purchase, in coins. */
export const PRICE = {
  [PURCHASE.TOOL_USE]: 15,
  [PURCHASE.REVEAL_MIN]: 5,
  [PURCHASE.FIRST_STEP]: 20,
  [PURCHASE.UNLOCK_LEVEL]: 30,
  [PURCHASE.UNLOCK_WORLD]: 150,
}

/** Tool uses one TOOL_USE purchase adds. */
export const USES_PER_PURCHASE = 1
