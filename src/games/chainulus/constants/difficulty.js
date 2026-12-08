// Difficulty tiers. `coins` are awarded once, the first time a level is solved.
// Their names are in src/locales/<language>/chainulus.json under "difficulty.<id>".
export const DIFFICULTY = {
  EASY: { id: 'easy', coins: 10 },
  MEDIUM: { id: 'medium', coins: 20 },
  HARD: { id: 'hard', coins: 30 },
  NIGHTMARE: { id: 'nightmare', coins: 50 },
}
