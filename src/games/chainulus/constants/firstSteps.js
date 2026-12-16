// The "First step" help (see logic/firstSteps.js): each level's first step of a shortest way, found ahead of time by
// `npm run chainulus:check` and saved in data/firstSteps.generated.js.

/**
 * The fingerprint of a level's data (32-bit FNV-1a over its JSON), so a saved first step is only used for the level
 * as it was when the step was found.
 */
export const FINGERPRINT_HASH = { OFFSET: 0x811c9dc5, PRIME: 0x01000193, RADIX: 16 }
