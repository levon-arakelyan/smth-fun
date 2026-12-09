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
 *   boss          optional: true for the final boss (a timed fight, still to be built): no levels, its card
 *                 shows the boss instead of tiles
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
 *                   paren: { uses }             parentheses around two or more neighbouring numbers
 *                   power: { uses, exponents }  raises one number to one of `exponents`
 *                 Roots and parentheses never overlap one another.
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
    key: 'w1',
    levels: [{ start: 2, goal: 15, equality: [op(ADD, SUB), num(3, 5)], minSteps: 3, difficulty: EASY }],
  },
  {
    key: 'w2',
    levels: [{ start: 1, goal: 40, equality: [op(ADD), num(4, 7), op(ADD, SUB), num(2, 3)], minSteps: 4, difficulty: EASY }],
  },
  {
    key: 'w3',
    levels: [{ start: 2, goal: 60, equality: [op(MUL, DIV), num(2, 3, 5)], minSteps: 3, difficulty: EASY }],
  },
  {
    key: 'w4',
    // With the parentheses it takes 3 steps; without them, 4.
    levels: [
      {
        start: 1, goal: 60, equality: [op(MUL), num(2, 3), op(ADD), num(1, 4)], minSteps: 3, difficulty: EASY,
        tools: { paren: { uses: 1 } },
      },
    ],
  },
  {
    key: 'w5',
    // TODO: concatenation (‖) isn't built yet; a plain level until then.
    levels: [{ start: 1, goal: 70, equality: [op(ADD, MUL), num(3, 7)], minSteps: 3, difficulty: EASY }],
  },
  {
    key: 'w6',
    levels: [{ start: 3, goal: -20, equality: [op(SUB, ADD), num(4, 9)], minSteps: 4, difficulty: EASY }],
  },
  {
    key: 'w7',
    // TODO: abs and factorial aren't built yet; only power and square root for now.
    levels: [
      {
        start: 1, goal: 34, equality: [op(ADD), num(3, 5)], minSteps: 3, difficulty: EASY,
        tools: { power: { uses: 1, exponents: [2] } },
      },
    ],
  },
  // The final boss: a timed fight, not levels (still to be built). Its card shows it's coming.
  { key: 'w8', boss: true, levels: [] },
]
