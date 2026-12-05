import { STARS_PERFECT } from './game.js'
import { EVAL_ERROR, VALUE_RANGE } from './equality.js'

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

  // Gameplay
  TARGET_LABEL: 'Target:',
  LEVEL_COMPLETED: 'Completed',
  TARGET_RECORD: (best, min) => `Best: ${best} · Min: ${min}`,
  CALCULATE: 'CONFIRM!',
  CHOOSE_OPTION: 'Choose an option',
  UNDO: 'Undo',
  CLEAR: 'Clear',
  CLEAR_ROUTE: 'Clear route',
  STEPS: (steps) => `Steps: ${steps}`,
  UNKNOWN_RESULT: '?',
  HISTORY_TITLE: 'History',
  HISTORY_EMPTY: 'No steps yet. Pick your numbers and press Calculate.',
  CONFIRM_CLEAR: 'Clear all steps of this route?',
  EVAL_ERRORS: {
    [EVAL_ERROR.NOT_WHOLE]: 'The result must be a whole number.',
    [EVAL_ERROR.DIV_ZERO]: 'You can’t divide by zero.',
    [EVAL_ERROR.TOO_SMALL]: `The result can’t be below ${VALUE_RANGE.min}.`,
    [EVAL_ERROR.TOO_LARGE]: `The result can’t be above ${VALUE_RANGE.max}.`,
  },

  // Routes
  ROUTE_DEFAULT_NAME: (no) => `Route ${no}`,
  ROUTES_LABEL: 'Routes',
  CHOOSE_ROUTE: 'Choose a route',
  NEW_ROUTE: 'New route',
  RENAME_ROUTE: 'Rename route',
  DELETE_ROUTE: 'Delete route',
  CONFIRM_DELETE: (name) => `Delete “${name}”?`,
  ROUTE_STEPS: (steps) => `${steps} ${steps === 1 ? 'step' : 'steps'}`,
  ROUTE_COMPLETED: 'Completed',

  // Result shown after a solve
  RESULT_TITLE: 'Level complete!',
  RESULT_PERFECT: (steps) => `Perfect! You solved it in the minimum ${steps} steps.`,
  RESULT_BONUS: (bonus) => `+${bonus} bonus`,
  RESULT_SOLVED: (steps) => `Solved in ${steps} steps.`,
  RESULT_TRY_AGAIN_HINT: (bonus) => `It can be done in fewer. Want to try again for the +${bonus} bonus?`,
  TRY_AGAIN: 'New route',
}
