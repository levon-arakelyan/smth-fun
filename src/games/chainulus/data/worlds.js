import { OP } from '../constants/operations.js'
import { DIFFICULTY } from '../constants/difficulty.js'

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
 *   ops           allowed operations (from OP)
 *   numbers       numbers the player can use with those operations
 *   minSteps      fewest steps needed. Solving in this many earns the bonus.
 *   difficulty    one of DIFFICULTY.*
 *   points        optional: points for solving the level (default: the difficulty's points)
 *   bonusPoints   optional: extra points for solving it in minSteps (default 10)
 *
 *   Example with overrides:
 *   { start: 1, goal: 99, ops: [OP.ADD], numbers: [7], minSteps: 14, difficulty: HARD, points: 45, bonusPoints: 20 }
 *
 * World and level numbers come from their position in these arrays.
 */
export const WORLDS = [
  {
    name: 'Addition',
    description: 'Climb to the goal one sum at a time.',
    levels: [
      { start: 1, goal: 5, ops: [OP.ADD], numbers: [2], minSteps: 2, difficulty: EASY },
      { start: 2, goal: 15, ops: [OP.ADD], numbers: [4, 5], minSteps: 3, difficulty: EASY },
      { start: 3, goal: 20, ops: [OP.ADD], numbers: [2, 5], minSteps: 4, difficulty: EASY },
      { start: 0, goal: 23, ops: [OP.ADD], numbers: [5, 6], minSteps: 4, difficulty: MEDIUM },
      { start: 11, goal: 73, ops: [OP.ADD], numbers: [8, 9, 13], minSteps: 6, difficulty: MEDIUM },
      { start: 7, goal: 40, ops: [OP.ADD], numbers: [4, 9], minSteps: 7, difficulty: MEDIUM },
      { start: 5, goal: 48, ops: [OP.ADD], numbers: [6, 7], minSteps: 7, difficulty: HARD },
      { start: 4, goal: 95, ops: [OP.ADD], numbers: [7, 11, 12], minSteps: 8, difficulty: HARD },
      { start: 9, goal: 131, ops: [OP.ADD], numbers: [13, 17, 19], minSteps: 8, difficulty: HARD },
      { start: 6, goal: 250, ops: [OP.ADD], numbers: [19, 27, 31], minSteps: 8, difficulty: NIGHTMARE },
    ],
  },
  {
    name: 'Multiplication',
    description: 'Numbers grow fast. Pick your factors wisely.',
    levels: [
      { start: 1, goal: 8, ops: [OP.MUL], numbers: [2], minSteps: 3, difficulty: EASY },
      { start: 2, goal: 24, ops: [OP.MUL], numbers: [2, 3], minSteps: 3, difficulty: EASY },
      { start: 3, goal: 36, ops: [OP.MUL], numbers: [2, 3], minSteps: 3, difficulty: EASY },
      { start: 3, goal: 48, ops: [OP.MUL], numbers: [2], minSteps: 4, difficulty: MEDIUM },
      { start: 2, goal: 48, ops: [OP.MUL], numbers: [2, 3], minSteps: 4, difficulty: MEDIUM },
      { start: 5, goal: 180, ops: [OP.MUL], numbers: [2, 3], minSteps: 4, difficulty: MEDIUM },
      { start: 3, goal: 216, ops: [OP.MUL], numbers: [2, 3], minSteps: 5, difficulty: HARD },
      { start: 3, goal: 324, ops: [OP.MUL], numbers: [2, 3], minSteps: 5, difficulty: HARD },
      { start: 7, goal: 756, ops: [OP.MUL], numbers: [2, 3], minSteps: 5, difficulty: HARD },
      { start: 1, goal: 960, ops: [OP.MUL], numbers: [2, 3, 5], minSteps: 8, difficulty: NIGHTMARE },
    ],
  },
  {
    name: 'Subtraction & Division',
    description: 'Work your way down. Division must come out whole.',
    levels: [
      { start: 20, goal: 14, ops: [OP.SUB], numbers: [3], minSteps: 2, difficulty: EASY },
      { start: 50, goal: 5, ops: [OP.DIV], numbers: [2, 5], minSteps: 2, difficulty: EASY },
      { start: 100, goal: 7, ops: [OP.SUB, OP.DIV], numbers: [3, 4], minSteps: 3, difficulty: EASY },
      { start: 90, goal: 8, ops: [OP.SUB, OP.DIV], numbers: [2, 5], minSteps: 3, difficulty: MEDIUM },
      { start: 64, goal: 9, ops: [OP.SUB, OP.DIV], numbers: [2, 7], minSteps: 3, difficulty: MEDIUM },
      { start: 729, goal: 2, ops: [OP.SUB, OP.DIV], numbers: [4, 9], minSteps: 4, difficulty: MEDIUM },
      { start: 200, goal: 13, ops: [OP.SUB, OP.DIV], numbers: [3, 4], minSteps: 5, difficulty: HARD },
      { start: 999, goal: 1, ops: [OP.SUB, OP.DIV], numbers: [3, 9], minSteps: 5, difficulty: HARD },
      { start: 600, goal: 7, ops: [OP.SUB, OP.DIV], numbers: [3, 8], minSteps: 5, difficulty: HARD },
      { start: 777, goal: 4, ops: [OP.SUB, OP.DIV], numbers: [6, 7, 13], minSteps: 6, difficulty: NIGHTMARE },
    ],
  },
]
