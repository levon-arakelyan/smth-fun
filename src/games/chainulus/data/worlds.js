import { OP } from '../constants/operations.js'
import { DIFFICULTY } from '../constants/difficulty.js'
import { op, num, pow, parenStart, parenEnd, rootStart, rootEnd, absStart, absEnd, fact } from '../constants/equality.js'

const { EASY, MEDIUM, HARD, NIGHTMARE } = DIFFICULTY
const { ADD, SUB, MUL, DIV, CAT } = OP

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
 *   boss          optional: true for the final boss, Chainlord (a timed fight: see constants/boss.js): no levels,
 *                 its card shows the boss instead of tiles
 *
 * Level:
 *   start, goal   integers
 *   equality      what the player builds each step, after their current value:
 *                 a list of segments alternating operator, number, operator, number... A number may be followed
 *                 by a pow segment: the exponents it is raised to (shown at its top-right).
 *                 Each segment has `options`; one option = fixed, several = the player picks one.
 *                 The first option is selected by default.
 *   minSteps      fewest steps needed (nothing checks it: keep it right!). Solving in this many earns the bonus.
 *   difficulty    one of DIFFICULTY.*
 *   tools         optional: the toolbox (no `tools` = no toolbox). Uses are per route; each placed tool spends one
 *                 when the step is calculated. Tools go on numbers only, never on the current value.
 *                   root:  { uses }             a square root over one or more neighbouring numbers
 *                   paren: { uses }             parentheses around two or more neighbouring numbers
 *                   abs:   { uses }             an absolute value around one or more neighbouring numbers
 *                   fact:  { uses }             a factorial: of a number (before its power, 3!² = 36, or after it,
 *                                               (3²)! = 720), or of a range (after its bracket or root: (2 + 3)!,
 *                                               √9!; with the power it takes, before it or after: (2 + 3)!², ((1 + 1)²)!)
 *                 Roots, parentheses and absolute values may nest (the player's too) but never cross.
 *                 Fixed tools: the level can put tools on its numbers itself by writing markers inside `equality`
 *                 (import them from constants/equality.js). They're always there, the player can't move or remove
 *                 them, they need no `tools` entry and spend no uses; the player's tools can't overlap them.
 *                   parenStart() ... parenEnd()   parentheses around the numbers between (at least 2)
 *                   rootStart() ... rootEnd()     a square root over the numbers between (at least 1)
 *                   absStart() ... absEnd()       an absolute value around the numbers between (at least 1)
 *                   fact()                        the factorial of what's right before it: a number, a pow, or an ...End()
 *                 A ...Start() goes right before a number (never before the current value); an ...End() goes after
 *                 a number, after its pow if it has one. A pow right after an ...End() raises the whole range instead
 *                 of its last number (a root then shows in brackets: (√4)³; a number still has only one pow).
 *                 fact() before a pow comes first, fact() after a pow comes after it; one fact() on each.
 *                 Ranges may nest, up to MAX_RANGE_DEPTH deep (constants/tools.js), but never cross. Ranges on the very
 *                 same numbers go parentheses outside, then root, then absolute value: rootStart(), absStart() ... absEnd(), rootEnd().
 *                   equality: [op(ADD), parenStart(), num(5), op(ADD), rootStart(), num(1), op(ADD), num(3), rootEnd(), parenEnd()]
 *                     → current + (5 + √(1 + 3))
 *                   equality: [op(MUL), num(2, 3), op(ADD), parenStart(), num(1, 4), op(MUL), num(5), parenEnd()]
 *                     → current × 2 + (1 × 5)
 *                   equality: [op(ADD), num(3), fact(), pow(2)]   → current + 3!²
 *                   equality: [op(ADD), num(3), pow(2), fact()]   → current + (3²)!
 *                   equality: [op(ADD), absStart(), num(1), op(SUB), num(3), absEnd(), pow(2)]   → current + |1 − 3|²
 *                   equality: [op(ADD), parenStart(), num(1), op(ADD), num(2), parenEnd(), fact()]   → current + (1 + 2)!
 *   coins         optional: coins for solving the level (default: the world's `coins` for its difficulty,
 *                 else the difficulty's coins)
 *   bonusCoins    optional: extra coins for solving it in minSteps (default: the world's `bonusCoins`, else 10)
 *
 * Writing segments: the full form and the short helpers are the same thing:
 *   { type: SEGMENT.OP, options: [OP.ADD] }      ===  op(OP.ADD)
 *   { type: SEGMENT.NUMBER, options: [3, 4] }    ===  num(3, 4)
 *   { type: SEGMENT.POW, options: [2, 3] }       ===  pow(2, 3)
 *
 * Example: current + [3 or 4] squared or cubed, then × or + [7 or 8]. Normal math order applies (powers first,
 * then × ÷, then + −).
 *   { start: 1, goal: 50, minSteps: 3, difficulty: HARD, coins: 45, bonusCoins: 20,
 *     equality: [op(ADD), num(3, 4), pow(2, 3), op(MUL, ADD), num(7, 8)],
 *     tools: { root: { uses: 1 }, fact: { uses: 2 } } }
 *
 * Every result must be a whole number from -999 to 999 (see VALUE_RANGE in constants/equality.js),
 * and the number under a square root must be a perfect square.
 * World and level numbers come from their position in these arrays.
 */

export const WORLDS = [
  {
    key: 'w1',
    levels: [{ start: 2, goal: 15, equality: [op(ADD, SUB), parenStart(), absStart(), rootStart(), num(5, 4), fact(), pow(2), rootEnd(), op(SUB), num(3), absEnd(), parenEnd(), pow(3)], minSteps: 3, difficulty: EASY }],
  },
  {
    key: 'w2',
    levels: [{ start: 1, goal: 40, equality: [op(ADD), num(4, 7), op(ADD, SUB), num(2, 3), op(ADD, SUB), num(2, 3),fact()], minSteps: 4, difficulty: EASY, tools: {paren: {uses: 1}} }],
  },
  {
    key: 'w3',
    levels: [{ start: 2, goal: 60, equality: [op(MUL), num(2), op(MUL), num(2, 5), pow(2, 3)], minSteps: 3, difficulty: EASY, tools: {paren: {uses: 1}, abs: {uses: 1}} }],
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
    // With ∥ it takes 3 steps; with + and × instead, 5.
    levels: [{ start: 1, goal: 86, equality: [op(ADD, CAT), num(3, 7), op(ADD, CAT), num(3, 7),  ], tools: {paren: {uses: 1}},minSteps: 3, difficulty: EASY }],
  },
  {
    key: 'w6',
    levels: [{ start: 3, goal: -20, equality: [op(SUB, ADD), num(4, 9)], minSteps: 4, difficulty: EASY }],
  },
  {
    key: 'w7',
    // 3 steps with its tools (4 without); there are several ways, so none of the tools is required on its own.
    levels: [
      {
        start: 1, goal: 256, equality: [op(ADD, MUL), num(2, 10),op(SUB), num(3, 9),  pow(2, 3)], minSteps: 3, difficulty: EASY,
        tools: { abs: { uses: 1 }, fact: { uses: 1 }, paren: { uses: 1 }, root: { uses: 1 } },
      },
    ],
  },
  // The final boss, Chainlord: a timed fight, not levels (screens/Boss.jsx). Its card links to the fight.
  { key: 'w8', boss: true, levels: [] },
]
