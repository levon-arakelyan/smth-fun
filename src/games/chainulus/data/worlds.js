import { OP } from '../constants/operations.js'
import { DIFFICULTY } from '../constants/difficulty.js'
import { SEGMENT, op, num } from '../constants/equality.js'
import { generateLevels, range } from '../logic/generator.js'

const { EASY, MEDIUM, HARD, NIGHTMARE } = DIFFICULTY

/*
 * ✏️  Chainulus content: edit this file to add or change worlds and levels.
 *
 * createWorlds() runs ONCE per player (on their first visit); the result is saved in localStorage
 * and reused from then on. Clear that storage to get freshly generated worlds.
 *
 * World:
 *   name          shown to the player
 *   description   one short line under the name
 *   unlockPercent optional: % of this world's levels to solve before the NEXT world opens (default 70)
 *   levels        the world's levels, in order. The number of levels = length of this array.
 *
 * Level (hand-written):
 *   start, goal   integers
 *   equality      what the player builds each step, after their current value:
 *                 a list of segments alternating operator, number, operator, number...
 *                 Each segment has `options`; one option = fixed, several = the player picks one.
 *                 The first option is selected by default.
 *   minSteps      fewest steps needed. Solving in this many earns the bonus.
 *   difficulty    one of DIFFICULTY.*
 *   points        optional: points for solving the level (default: the difficulty's points)
 *   bonusPoints   optional: extra points for solving it in minSteps (default 10)
 *
 * Levels (random): ...generateLevels({ count, equationConfig, starts, goals, minSteps: { min, max }, difficulty })
 *   equationConfig  one entry per segment: { type: SEGMENT.*, allowedChoicesCount, allowedChoices }
 *                   → `allowedChoicesCount` different options are drawn from `allowedChoices`
 *   starts, goals   start / goal is picked from these (range(a, b) = every integer from a to b)
 *   minSteps        allowed range of the level's fewest steps (calculated by the solver)
 *
 * Writing segments: the full form and the short helpers are the same thing:
 *   { type: SEGMENT.OP, options: [OP.ADD] }      ===  op(OP.ADD)
 *   { type: SEGMENT.NUMBER, options: [3, 4] }    ===  num(3, 4)
 *
 * Example: current + [3 or 4] then × or + [7 or 8]. Normal math order applies (× ÷ before + −).
 *   { start: 1, goal: 50, minSteps: 3, difficulty: HARD, points: 45, bonusPoints: 20,
 *     equality: [op(OP.ADD), num(3, 4), op(OP.MUL, OP.ADD), num(7, 8)] }
 *
 * Every result must be a whole number from 0 to 999 (see VALUE_RANGE in constants/equality.js).
 * World and level numbers come from their position in these arrays.
 */

/** equationConfig shorthand: `allowed` number of operators drawn from `choices` */
const opPool = (allowed, ...choices) => ({ type: SEGMENT.OP, allowedChoicesCount: allowed, allowedChoices: choices })

/** equationConfig shorthand: `allowed`  number of drawn from `choices` */
const numPool = (allowed, choices) => ({ type: SEGMENT.NUMBER, allowedChoicesCount: allowed, allowedChoices: choices })

export const createWorlds = () => [
  {
    name: 'Addition',
    description: 'Climb to the goal one sum at a time.',
    levels: [
      ...generateLevels({
        count: 2,
        equationConfig: [opPool(1, OP.ADD), numPool(2, range(1, 5))],
        starts: range(0, 5),
        goals: range(10, 15),
        minSteps: { min: 2, max: 3 },
        difficulty: EASY,
      }),
      ...generateLevels({
        count: 2,
        equationConfig: [opPool(1, OP.ADD), numPool(2, range(4, 9))],
        starts: range(0, 5),
        goals: range(15, 20),
        minSteps: { min: 3, max: 4 },
        difficulty: MEDIUM,
      }),
      ...generateLevels({
        count: 2,
        equationConfig: [opPool(1, OP.ADD), numPool(3, range(1, 12))],
        starts: range(0, 5),
        goals: range(15, 30),
        minSteps: { min: 3, max: 4 },
        difficulty: HARD,
      }),
      ...generateLevels({
        count: 1,
        equationConfig: [opPool(1, OP.ADD), numPool(3, range(1, 12)), opPool(1, OP.ADD), numPool(3, range(1, 12))],
        starts: range(5, 20),
        goals: range(15, 50),
        minSteps: { min: 3, max: 5 },
        difficulty: NIGHTMARE,
      })
    ],
  },
  {
    name: 'Multiplication',
    description: 'Numbers grow fast. Pick your factors wisely.',
    levels: [
      ...generateLevels({
        count: 2,
        equationConfig: [opPool(2, OP.MUL, OP.ADD), numPool(1, range(1, 3))],
        starts: range(1, 3),
        goals: range(8, 30),
        minSteps: { min: 2, max: 3 },
        difficulty: EASY,
      }),
      ...generateLevels({
        count: 2,
        equationConfig: [opPool(2, OP.MUL, OP.ADD), numPool(2, range(2, 5))],
        starts: range(1, 5),
        goals: range(10, 50),
        minSteps: { min: 2, max: 4 },
        difficulty: MEDIUM,
      }),
      ...generateLevels({
        count: 2,
        equationConfig: [opPool(2, OP.MUL, OP.ADD), numPool(3, range(1, 7))],
        starts: range(1, 7),
        goals: range(10, 50),
        minSteps: { min: 2, max: 4},
        difficulty: HARD,
      }),
      ...generateLevels({
        count: 1,
        equationConfig: [opPool(1, OP.MUL), numPool(2, range(2, 5)), opPool(2, OP.MUL, OP.ADD), numPool(2, range(5, 9))],
        starts: range(1, 7),
        goals: range(10, 50),
        minSteps: { min: 2, max: 4},
        difficulty: NIGHTMARE,
      })
    ],
  },
  {
    name: 'Subtraction & Division',
    description: 'Work your way down. Division must come out whole.',
    levels: [
      ...generateLevels({
        count: 2,
        equationConfig: [opPool(1, OP.SUB, OP.DIV), numPool(2, range(2, 9))],
        starts: range(20, 100),
        goals: range(1, 20),
        minSteps: { min: 2, max: 3 },
        difficulty: EASY,
      }),
      ...generateLevels({
        count: 2,
        equationConfig: [opPool(2, OP.SUB, OP.DIV), numPool(2, range(2, 9))],
        starts: range(10, 150),
        goals: range(1, 15),
        minSteps: { min: 3, max: 4 },
        difficulty: MEDIUM,
      }),
      ...generateLevels({
        count: 2,
        equationConfig: [opPool(2, OP.ADD, OP.MUL), numPool(2, range(2, 9)), opPool(2, OP.SUB, OP.DIV), numPool(2, range(2, 9))],
        starts: range(1, 100),
        goals: range(1, 100),
        minSteps: { min: 3, max: 4 },
        difficulty: HARD,
      }),
      ...generateLevels({
        count: 3,
        equationConfig: [opPool(4, ...OP.all()), numPool(1, range(2, 9)), opPool(4, ...OP.all()), numPool(1, range(2, 9))],
        starts: range(1, 100),
        goals: range(1, 100),
        minSteps: { min: 3, max: 5  },
        difficulty: NIGHTMARE,
      }),
    ],
  },
]
