// npm run chainulus:check
// Checks every Chainulus level: it can be solved, and its `minSteps` is the true fewest number of steps
// (found by the same search the game's auto step uses, logic/solver.js). Exits with 1 if any level is wrong.
import { getWorlds } from '../../src/games/chainulus/logic/worlds.js'
import { findNextMove, levelUses } from '../../src/games/chainulus/logic/solver.js'
import { SOLVER_GAVE_UP } from '../../src/games/chainulus/constants/solver.js'

let problems = 0
for (const world of getWorlds()) {
  for (const level of world.levels) {
    if (level.errors.length > 0) continue // already reported by worlds.js
    const started = performance.now()
    const result = findNextMove(level, level.start, levelUses(level))
    const ms = Math.round(performance.now() - started)
    if (result === SOLVER_GAVE_UP) {
      console.warn(`? ${level.id}: too many possible moves to check (${ms} ms)`)
    } else if (result === null) {
      problems++
      console.error(`✗ ${level.id}: the goal ${level.goal} can't be reached from ${level.start}`)
    } else if (result.steps !== level.minSteps) {
      problems++
      console.error(`✗ ${level.id}: minSteps is ${level.minSteps}, but it can be solved in ${result.steps} (${ms} ms)`)
    } else {
      console.log(`✓ ${level.id}: ${result.steps} steps (${ms} ms)`)
    }
  }
}
process.exit(problems > 0 ? 1 : 0)
