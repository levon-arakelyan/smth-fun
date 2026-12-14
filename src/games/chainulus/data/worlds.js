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
    levels: [
      { start: 2, goal: 15, equality: [op(ADD), num(4, 5)], minSteps: 3, difficulty: EASY },
      { start: 17, goal: 4, equality: [op(SUB), num(3, 5)], minSteps: 3, difficulty: EASY },
      { start: 0, goal: 19, equality: [op(ADD), num(3, 7, 9)], minSteps: 3, difficulty: MEDIUM },
      { start: 14, goal: 10, equality: [op(ADD, SUB), num(3, 10)], minSteps: 3, difficulty: MEDIUM },
      { start: 2, goal: 8, equality: [op(ADD, SUB), num(4, 14)], minSteps: 3, difficulty: HARD },
      { start: 2, goal: 0, equality: [op(ADD, SUB), num(5, 8, 11)], minSteps: 3, difficulty: HARD },
      { start: 10, goal: 5, equality: [op(ADD, SUB), num(6, 10, 13)], minSteps: 4, difficulty: NIGHTMARE },
    ],
  },
  {
    key: 'w2',
    levels: [
      { start: 9, goal: 32, equality: [op(ADD), num(3, 10)], minSteps: 3, difficulty: EASY },
      { start: 4, goal: 21, equality: [op(ADD), num(2, 5), op(ADD), num(2, 5)], minSteps: 2, difficulty: EASY },
      { start: 20, goal: 18, equality: [op(ADD, SUB), num(3), op(ADD, SUB), num(7)], minSteps: 3, difficulty: MEDIUM },
      { start: 14, goal: 17, equality: [op(ADD), num(4, 7), op(ADD, SUB), num(5)], minSteps: 3, difficulty: MEDIUM },
      { start: 3, goal: 14, equality: [op(SUB), num(1, 2, 3, 5), op(ADD), num(9)], minSteps: 2, difficulty: HARD },
      { start: 12, goal: 21, equality: [op(ADD, SUB), num(1), op(ADD), num(2, 3, 5)], minSteps: 2, difficulty: HARD },
      { start: 19, goal: 39, equality: [op(ADD, SUB), num(10, 11), op(ADD, SUB), num(13)], minSteps: 2, difficulty: NIGHTMARE },
      { start: 33, goal: 39, equality: [op(ADD, SUB), num(3, 5), op(ADD), num(5, 7)], minSteps: 2, difficulty: NIGHTMARE }
    ],
  },
  {
    key: 'w3',
    levels: [
      { start: 1, goal: 144, equality: [op(MUL), num(2), op(MUL), num(1, 3)], minSteps: 4, difficulty: EASY },
      { start: 8, goal: 12, equality: [op(MUL, DIV), num(2, 3)], minSteps: 2, difficulty: EASY },
      { start: 60, goal: 3, equality: [op(MUL), num(2, 5), op(DIV), num(10)], minSteps: 3, difficulty: EASY },
      { start: 14, goal: 25, equality: [op(MUL, ADD), num(5), op(DIV, SUB), num(10)], minSteps: 2, difficulty: MEDIUM },
      { start: 12, goal: 13, equality: [op(MUL, DIV, ADD, SUB), num(4)], minSteps: 3, difficulty: MEDIUM },
      { start: 45, goal: 31, equality: [op(MUL, DIV), num(15), op(ADD, SUB), num(1)], minSteps: 2, difficulty: MEDIUM },
      { start: 50, goal: 6, equality: [op(ADD), num(4, 6), op(SUB), num(4, 6), op(MUL), num(4, 6)], minSteps: 2, difficulty: HARD },
      { start: 35, goal: 18, equality: [op(DIV), num(1, 5, 7, 11), op(ADD), num(2, 3, 8, 13)], minSteps: 1, difficulty: HARD },
      { start: 6, goal: 35, equality: [op(MUL, DIV, ADD, SUB), num(6), op(MUL, DIV, ADD, SUB), num(6), op(MUL, DIV, ADD, SUB), num(6)], minSteps: 1, difficulty: NIGHTMARE },
    ],
  },
  {
    key: 'w4',
    levels: [
      { start: 2, goal: 10, equality: [op(MUL), parenStart(), num(2, 4), op(ADD), num(2, 3), parenEnd()], minSteps: 1, difficulty: EASY },
      { start: 33, goal: 11, equality: [op(DIV), num(9, 10), op(SUB), num(4, 7)], minSteps: 1, tools: {paren: {uses: 1}}, difficulty: EASY },
      { start: 37, goal: 17, equality: [op(SUB), num(8, 9, 10), op(SUB), num(6)], minSteps: 2, tools: {paren: {uses: 1}}, difficulty: MEDIUM },
      { start: 70, goal: 18, equality: [op(SUB), num(8), op(ADD), num(7), op(MUL), num(2)], minSteps: 2, tools: {paren: {uses: 2}}, difficulty: HARD },
      { start: 45, goal: 49, equality: [op(SUB), num(8), op(ADD, SUB), num(7), op(MUL), num(2)], minSteps: 2, tools: {paren: {uses: 2}}, difficulty: NIGHTMARE },
      { start: 60, goal: 6, equality: [op(SUB, ADD), num(3, 8), op(MUL), num(2, 7), op(MUL, SUB), num(2)], minSteps: 1, tools: {paren: {uses: 1}}, difficulty: NIGHTMARE },
    ],
  },
  {
    key: 'w5',
    levels: [
      { start: -5, goal: 1, equality: [op(ADD, SUB), num(-2, 2)], minSteps: 3, difficulty: MEDIUM },
      { start: -18, goal: -14, equality: [op(MUL, DIV), num(-3, 3), op(ADD), num(-2)], minSteps: 2, difficulty: HARD },
      { start: 17, goal: -36, equality: [op(SUB), num(5, 6, 7, 8), op(ADD, MUL), num(1, 2, 3, 5)], minSteps: 2, tools: { paren: { uses: 1 } }, difficulty: NIGHTMARE },
      { start: -20, goal: 23, equality: [op(ADD, SUB, MUL, DIV), num(5), op(ADD, SUB, MUL, DIV), num(5)], minSteps: 2, tools: { paren: { uses: 1 } }, difficulty: NIGHTMARE },
      { start: -16, goal: -1, equality: [op(DIV), num(5, 6, 7, 8), op(ADD, SUB, MUL, DIV), num(5)], minSteps: 2, tools: { paren: { uses: 1 } }, difficulty: NIGHTMARE },
    ],
  },
  {
    key: 'w6',
    levels: [
      { start: 12, goal: 17, equality: [op(CAT, DIV, SUB), num(3, 6)], minSteps: 3, difficulty: HARD },
      { start: 6, goal: 43, equality: [op(ADD, SUB), num(2, 3, 4), pow(2, 3)], minSteps: 2, difficulty: NIGHTMARE },
      { start: 5, goal: 120, equality: [op(ADD, SUB), num(1, 2), op(CAT, ADD), num(1, 2, 3), pow(2)], minSteps: 2, tools: { paren: { uses: 1 } }, difficulty: NIGHTMARE },
      { start: 43, goal: 14, equality: [op(CAT, DIV), num(2, 4, 8), op(ADD, SUB), num(2, 3), pow(2, 3)], minSteps: 2, tools: { paren: { uses: 1 } }, difficulty: NIGHTMARE },
    ],
  },
  {
    key: 'w7',
    // Each tool the player gets is needed to solve the level in its minSteps.
    levels: [
      { start: 23, goal: 6, equality: [op(ADD, SUB), num(3, 4)], minSteps: 3, tools: { fact: { uses: 1 } }, difficulty: EASY },
      { start: 25, goal: 5, equality: [op(ADD, SUB), num(4, 9)], minSteps: 3, tools: { root: { uses: 1 } }, difficulty: EASY },
      { start: 3, goal: 14, equality: [op(ADD), num(2, 3), op(SUB), num(5, 9)], minSteps: 3, tools: { abs: { uses: 2 } }, difficulty: EASY },
      { start: 10, goal: 89, equality: [op(ADD, SUB), num(3, 4), fact(), op(ADD, SUB), num(1, 5)], minSteps: 3, difficulty: EASY },
      { start: 12, goal: 9, equality: [op(ADD, DIV), rootStart(), num(7, 9), op(ADD), num(9, 16), rootEnd()], minSteps: 3, difficulty: EASY },
      { start: 11, goal: 62, equality: [op(MUL, ADD), absStart(), num(1, 2), op(SUB), num(4, 5), absEnd()], minSteps: 3, difficulty: EASY },
      { start: 15, goal: 13, equality: [op(ADD, DIV), num(4, 9)], minSteps: 2, tools: { root: { uses: 1 }, fact: { uses: 1 } }, difficulty: MEDIUM },
      { start: 4, goal: 76, equality: [op(MUL, SUB), num(2, 3), op(SUB), num(5, 6)], minSteps: 2, tools: { abs: { uses: 1 }, fact: { uses: 1 } }, difficulty: MEDIUM },
      { start: 30, goal: 100, equality: [op(SUB, MUL), num(3, 6), pow(2), op(ADD), num(4, 8), pow(2)], minSteps: 2, tools: { root: { uses: 1 } }, difficulty: MEDIUM },
      { start: 16, goal: 75, equality: [op(MUL, ADD), num(3, 7), op(SUB), num(4, 16)], minSteps: 2, tools: { abs: { uses: 1 }, root: { uses: 1 } }, difficulty: HARD },
      { start: 28, goal: 99, equality: [op(ADD, DIV), num(3, 4), op(ADD, MUL), num(1, 5)], minSteps: 2, tools: { root: { uses: 1 }, fact: { uses: 1 } }, difficulty: HARD },
      { start: 18, goal: 44, equality: [op(ADD, DIV), num(4, 9), op(SUB), num(3, 5)], minSteps: 2, tools: { abs: { uses: 1 }, fact: { uses: 1 }, root: { uses: 1 } }, difficulty: HARD },
    ],
  },
  // The final boss, Chainlord: a timed fight, not levels (screens/Boss.jsx). Its card links to the fight.
  { key: 'w8', boss: true, levels: [] },
]
