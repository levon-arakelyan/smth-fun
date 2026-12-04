import { STARS_PERFECT } from './game.js'

// All player-facing texts of Chainulus, in one place.
export const MESSAGES = {
  WORLDS_TITLE: 'Worlds',
  BACK: 'Back',
  BACK_TO_WORLDS: 'Worlds',
  BACK_TO_WORLDS_LONG: 'Back to worlds',
  NEXT_LEVEL: 'Next level',
  TOTAL_POINTS: (points) => `${points} pts`,
  WORLD_LABEL: (worldNo) => `World ${worldNo}`,
  LEVEL_LABEL: (worldNo, levelNo) => `World ${worldNo} · Level ${levelNo}`,
  WORLD_PROGRESS: (solved, total) => `${solved}/${total}`,
  WORLD_LOCKED: (required, prevWorldName) => `Solve ${required} levels in ${prevWorldName} to unlock`,
  LEVEL_POINTS: (points) => `${points} pts`,
  LEVEL_RECORD: (best, min) => `Your best: ${best} · Minimum: ${min}`,
  LEVEL_LOCKED: 'Locked',
  LEVEL_STARS: (stars) => `${stars} of ${STARS_PERFECT} stars`,
  IN_PROGRESS: 'In progress',
  START_GOAL: (start, goal) => `Start at ${start}, reach ${goal}`,

  // Result shown after a solve
  RESULT_PERFECT: (steps) => `Perfect! You solved it in the minimum ${steps} steps.`,
  RESULT_BONUS: (bonus) => `+${bonus} bonus`,
  RESULT_SOLVED: (steps) => `Solved in ${steps} steps.`,
  RESULT_TRY_AGAIN_HINT: (bonus) => `It can be done in fewer. Want to try again for the +${bonus} bonus?`,
  TRY_AGAIN: 'Try again',

  // Temporary dev control (remove with gameplay)
  DEV_MARK_SOLVED: 'Mark solved',
  DEV_STEPS: 'Steps',
}
