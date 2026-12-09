import { OP } from '../constants/operations.js'
import { DIFFICULTY } from '../constants/difficulty.js'
import { op, num } from '../constants/equality.js'

const { EASY, MEDIUM, HARD, NIGHTMARE } = DIFFICULTY
const { ADD, SUB, MUL, DIV } = OP

/*
 * ✏️  Chainulus content: edit this file to add or change worlds and levels.
 *
 * World:
 *   key           names the world's texts: its name and description (shown under the name on the Worlds page)
 *                 are in src/locales/<language>/chainulus.json under "worldTexts.<key>.name" / ".description"
 *                 (add them for every language)
 *   unlockPercent optional: % of this world's levels to solve before the NEXT world opens (default 70)
 *   coins         optional: coins for solving a level of this world, per difficulty id; difficulties left out
 *                 keep their default (DIFFICULTY in constants/difficulty.js). A level's own `coins` still wins.
 *                   coins: { [HARD.id]: 60, [NIGHTMARE.id]: 100 }
 *   bonusCoins    optional: min-steps bonus for this world's levels (default 10). A level's own `bonusCoins` still wins.
 *   levels        the world's levels, in order. The number of levels = length of this array.
 *
 * Level:
 *   start, goal   integers
 *   equality      what the player builds each step, after their current value:
 *                 a list of segments alternating operator, number, operator, number...
 *                 Each segment has `options`; one option = fixed, several = the player picks one.
 *                 The first option is selected by default.
 *   minSteps      fewest steps needed (nothing checks it: keep it right!). Solving in this many earns the bonus.
 *   difficulty    one of DIFFICULTY.*
 *   tools         optional: the toolbox (no `tools` = no toolbox). Uses are per route; each placed tool spends one
 *                 when the step is calculated. Tools go on numbers only, never on the current value.
 *                   root:  { uses }             a square root over one or more neighbouring numbers
 *                   power: { uses, exponents }  raises one number to one of `exponents`
 *   coins         optional: coins for solving the level (default: the world's `coins` for its difficulty,
 *                 else the difficulty's coins)
 *   bonusCoins    optional: extra coins for solving it in minSteps (default: the world's `bonusCoins`, else 10)
 *
 * Writing segments: the full form and the short helpers are the same thing:
 *   { type: SEGMENT.OP, options: [OP.ADD] }      ===  op(OP.ADD)
 *   { type: SEGMENT.NUMBER, options: [3, 4] }    ===  num(3, 4)
 *
 * Example: current + [3 or 4] then × or + [7 or 8]. Normal math order applies (× ÷ before + −).
 *   { start: 1, goal: 50, minSteps: 3, difficulty: HARD, coins: 45, bonusCoins: 20,
 *     equality: [op(ADD), num(3, 4), op(MUL, ADD), num(7, 8)],
 *     tools: { root: { uses: 1 }, power: { uses: 2, exponents: [2, 3] } } }
 *
 * Every result must be a whole number from -999 to 999 (see VALUE_RANGE in constants/equality.js),
 * and the number under a square root must be a perfect square.
 * World and level numbers come from their position in these arrays.
 */

export const WORLDS = [
  {
    key: 'addition',
    levels: [
      { start: 1, goal: 11, equality: [op(ADD), num(3, 5)], minSteps: 2, difficulty: EASY },
      { start: 1, goal: 14, equality: [op(ADD), num(3, 5)], minSteps: 3, difficulty: EASY },
      { start: 2, goal: 37, equality: [op(ADD), num(4, 7, 9)], minSteps: 5, difficulty: MEDIUM },
      { start: 5, goal: 60, equality: [op(ADD), num(6, 11)], minSteps: 5, difficulty: MEDIUM },
      { start: 3, goal: 100, equality: [op(ADD), num(7, 12, 17)], minSteps: 6, difficulty: HARD },
      { start: 0, goal: 89, equality: [op(ADD), num(3, 8), op(ADD), num(5, 13)], minSteps: 5, difficulty: HARD },
      { start: 6, goal: 250, equality: [op(ADD), num(19, 27, 31)], minSteps: 8, difficulty: NIGHTMARE },
    ],
  },
  {
    key: 'multiplication',
    levels: [
      { start: 1, goal: 24, equality: [op(MUL), num(2, 3)], minSteps: 4, difficulty: EASY },
      { start: 3, goal: 54, equality: [op(MUL, ADD), num(2, 3)], minSteps: 3, difficulty: EASY },
      { start: 1, goal: 100, equality: [op(MUL, ADD), num(2, 5)], minSteps: 4, difficulty: MEDIUM },
      { start: 2, goal: 77, equality: [op(MUL, ADD), num(3, 5)], minSteps: 5, difficulty: MEDIUM },
      { start: 2, goal: 200, equality: [op(MUL, ADD), num(3, 4), op(ADD), num(1, 5)], minSteps: 4, difficulty: HARD },
      { start: 1, goal: 500, equality: [op(MUL), num(2, 3), op(ADD, MUL), num(2, 7)], minSteps: 5, difficulty: HARD },
      { start: 1, goal: 960, equality: [op(MUL), num(2, 3, 5)], minSteps: 8, difficulty: NIGHTMARE },
    ],
  },
  {
    key: 'subtractionDivision',
    levels: [
      { start: 50, goal: 5, equality: [op(SUB, DIV), num(5)], minSteps: 2, difficulty: EASY },
      { start: 96, goal: 3, equality: [op(DIV, SUB), num(2, 4)], minSteps: 3, difficulty: EASY },
      { start: 100, goal: 7, equality: [op(SUB, DIV), num(3, 4)], minSteps: 3, difficulty: MEDIUM },
      { start: 250, goal: 4, equality: [op(SUB, DIV), num(5, 7)], minSteps: 4, difficulty: MEDIUM },
      { start: 999, goal: 7, equality: [op(SUB, DIV), num(6, 9)], minSteps: 5, difficulty: HARD },
      { start: 360, goal: 11, equality: [op(SUB, DIV), num(2, 3), op(SUB), num(1, 4)], minSteps: 4, difficulty: HARD },
      { start: 777, goal: 4, equality: [op(SUB, DIV), num(6, 7, 13)], minSteps: 6, difficulty: NIGHTMARE },
    ],
  },
  {
    key: 'powerRoot',
    levels: [
      {
        start: 1, goal: 34, equality: [op(ADD), num(-3, 5)], minSteps: 3, difficulty: EASY,
        tools: { power: { uses: 1, exponents: [2] } },
      },
      {
        start: 3, goal: 14, equality: [op(ADD), num(2, 16, 25)], minSteps: 3, difficulty: EASY,
        tools: { root: { uses: 2 } },
      },
      {
        start: 2, goal: 97, equality: [op(ADD, MUL), num(2, 3)], minSteps: 4, difficulty: MEDIUM,
        tools: { power: { uses: 2, exponents: [2, 3] } },
      },
      {
        start: 1, goal: 30, equality: [op(ADD), num(7, 9), op(ADD), num(2, 7)], minSteps: 3, difficulty: MEDIUM,
        tools: { root: { uses: 2 } },
      },
      {
        start: 1, goal: 60, equality: [op(ADD), num(2, 3), op(ADD, SUB), num(4, 5)], minSteps: 5, difficulty: HARD,
        tools: { root: { uses: 1 }, power: { uses: 1, exponents: [2] } },
      },
      {
        start: 7, goal: 300, equality: [op(ADD, SUB), num(2, 6), op(ADD), num(3)], minSteps: 7, difficulty: NIGHTMARE,
        tools: { root: { uses: 2 }, power: { uses: 2, exponents: [2, 3] } },
      },
      // TEMP: a long equation for checking the sideways scroll. Remove when done.
      {
        start: 1, goal: 240, minSteps: 3, difficulty: HARD,
        equality: [
          op(ADD), num(4, 9), op(MUL), num(2), op(ADD), num(16), op(SUB), num(3, 5),
          op(ADD), num(25), op(MUL), num(1), op(ADD), num(36), op(SUB), num(7, 8),
        ],
        tools: { root: { uses: 2 }, power: { uses: 2, exponents: [2, 3] } },
      },
    ],
  },
]
