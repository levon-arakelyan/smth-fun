import { OP } from '../constants/operations.js'
import { DIFFICULTY } from '../constants/difficulty.js'
import { SEGMENT, op, num } from '../constants/equality.js'

const { EASY, MEDIUM, HARD, NIGHTMARE } = DIFFICULTY

/*
 * ✏️  Chainulus content: edit this file to add or change worlds and levels.
 *
 * World:
 *   name          shown to the player
 *   description   one short line under the name
 *   unlockPercent optional: % of this world's levels to solve before the NEXT world opens (default 70)
 *   levels        the world's levels, in order. The number of levels = length of this array.
 *
 * Level:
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
export const WORLDS = [
  {
    name: 'Addition',
    description: 'Climb to the goal one sum at a time.',
    levels: [
      // Full form, for reference; the rest use the short helpers.
      {
        start: 1,
        goal: 5,
        equality: [
          { type: SEGMENT.OP, options: [OP.ADD] },
          { type: SEGMENT.NUMBER, options: [2] },
        ],
        minSteps: 2,
        difficulty: EASY,
      },
      { start: 2, goal: 15, equality: [op(OP.ADD), num(4, 5)], minSteps: 3, difficulty: EASY },
      { start: 3, goal: 20, equality: [op(OP.ADD), num(2, 5)], minSteps: 4, difficulty: EASY },
      { start: 0, goal: 23, equality: [op(OP.ADD), num(5, 6)], minSteps: 4, difficulty: MEDIUM },
      { start: 11, goal: 73, equality: [op(OP.ADD), num(8, 9, 13)], minSteps: 6, difficulty: MEDIUM },
      { start: 7, goal: 40, equality: [op(OP.ADD), num(4, 9)], minSteps: 7, difficulty: MEDIUM },
      { start: 5, goal: 48, equality: [op(OP.ADD), num(6, 7)], minSteps: 7, difficulty: HARD },
      { start: 4, goal: 95, equality: [op(OP.ADD), num(7, 11, 12)], minSteps: 8, difficulty: HARD },
      { start: 9, goal: 131, equality: [op(OP.ADD), num(13, 17, 19)], minSteps: 8, difficulty: HARD },
      { start: 6, goal: 250, equality: [op(OP.ADD), num(19, 27, 31)], minSteps: 8, difficulty: NIGHTMARE },
    ],
  },
  {
    name: 'Multiplication',
    description: 'Numbers grow fast. Pick your factors wisely.',
    levels: [
      { start: 1, goal: 8, equality: [op(OP.MUL, OP.ADD), num(2)], minSteps: 3, difficulty: EASY },
      { start: 2, goal: 24, equality: [op(OP.MUL), num(2, 3)], minSteps: 3, difficulty: EASY },
      { start: 3, goal: 36, equality: [op(OP.MUL), num(2, 3)], minSteps: 3, difficulty: EASY },
      { start: 3, goal: 48, equality: [op(OP.MUL), num(2)], minSteps: 4, difficulty: MEDIUM },
      { start: 2, goal: 48, equality: [op(OP.MUL), num(2, 3)], minSteps: 4, difficulty: MEDIUM },
      { start: 5, goal: 180, equality: [op(OP.MUL), num(2, 3)], minSteps: 4, difficulty: MEDIUM },
      { start: 3, goal: 216, equality: [op(OP.MUL), num(2, 3)], minSteps: 5, difficulty: HARD },
      { start: 3, goal: 324, equality: [op(OP.MUL), num(2, 3)], minSteps: 5, difficulty: HARD },
      { start: 7, goal: 756, equality: [op(OP.MUL), num(2, 3)], minSteps: 5, difficulty: HARD },
      { start: 1, goal: 960, equality: [op(OP.MUL), num(2, 3, 5)], minSteps: 8, difficulty: NIGHTMARE },
    ],
  },
  {
    name: 'Subtraction & Division',
    description: 'Work your way down. Division must come out whole.',
    levels: [
      { start: 20, goal: 14, equality: [op(OP.SUB), num(3)], minSteps: 2, difficulty: EASY },
      { start: 50, goal: 5, equality: [op(OP.DIV), num(2, 5)], minSteps: 2, difficulty: EASY },
      { start: 100, goal: 7, equality: [op(OP.SUB, OP.DIV), num(3, 4)], minSteps: 3, difficulty: EASY },
      { start: 90, goal: 8, equality: [op(OP.SUB, OP.DIV), num(2, 5)], minSteps: 3, difficulty: MEDIUM },
      { start: 64, goal: 9, equality: [op(OP.SUB, OP.DIV), num(2, 7)], minSteps: 3, difficulty: MEDIUM },
      { start: 729, goal: 2, equality: [op(OP.SUB, OP.DIV), num(4, 9)], minSteps: 4, difficulty: MEDIUM },
      { start: 200, goal: 13, equality: [op(OP.SUB, OP.DIV), num(3, 4)], minSteps: 5, difficulty: HARD },
      { start: 999, goal: 1, equality: [op(OP.SUB, OP.DIV), num(3, 9)], minSteps: 5, difficulty: HARD },
      { start: 600, goal: 7, equality: [op(OP.SUB, OP.DIV), num(3, 8)], minSteps: 5, difficulty: HARD },
      { start: 777, goal: 4, equality: [op(OP.SUB, OP.DIV), num(6, 7, 13)], minSteps: 6, difficulty: NIGHTMARE },
    ],
  },
]
