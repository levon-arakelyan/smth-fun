// Difficulty tiers. `points` are awarded once, the first time a level is solved.
// `dividerRuleExceptions`: numbers a generated level may draw next to any other number,
// even though they divide it (see logic/generator.js).
export const DIFFICULTY = {
  EASY: { id: 'easy', label: 'Easy', points: 10, dividerRuleExceptions: [1] },
  MEDIUM: { id: 'medium', label: 'Medium', points: 20, dividerRuleExceptions: [1] },
  HARD: { id: 'hard', label: 'Hard', points: 30, dividerRuleExceptions: [] },
  NIGHTMARE: { id: 'nightmare', label: 'Nightmare', points: 50, dividerRuleExceptions: [] },
}
