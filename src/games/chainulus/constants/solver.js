// The shortest-way search (see logic/solver.js).

/**
 * The most equations one search may calculate. A level with many numbers and tools has a huge number of
 * possible moves; past this the search gives up (returns SOLVER_GAVE_UP) instead of freezing the page.
 */
export const MAX_EVALUATIONS = 800000

/** Returned when the search was too big to finish (see MAX_EVALUATIONS). */
export const SOLVER_GAVE_UP = 'gaveUp'

/** What an auto step will do (see useLevelGame's planAutoStep). */
export const AUTO_STEP_PLAN = {
  /** Play the next step of a shortest way from the current value. */
  NEXT: 'next',
  /** The goal can't be reached from here: start a new route with the first step of a shortest way. */
  NEW_ROUTE: 'newRoute',
  /** No way found (the level is broken, or too big to search): nothing to sell. */
  NONE: 'none',
}
