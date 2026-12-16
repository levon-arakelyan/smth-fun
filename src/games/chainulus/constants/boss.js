import { OP } from './operations.js'
import { DIFFICULTY } from './difficulty.js'

// The final boss, Chainlord (the world with `boss: true` in data/worlds.js): a timed fight where each equation has a
// gap, and the player picks what fills it from BOSS_ANSWER_COUNT answers. Texts: "boss.*" in
// src/locales/<language>/chainulus.json. The logic is in logic/boss.js, logic/useBossFight.js and logic/progress.js.

/** Correct answers it takes to defeat the boss. */
export const BOSS_HP = 15

/** The player's lives: a wrong answer or a timeout takes one, and the fight is lost with none left. */
export const BOSS_HEARTS = 4

/**
 * Coins won or lost. FIRST until the boss is defeated once, REMATCH after. A loss never takes more coins than the
 * player has.
 */
export const BOSS_STAKES = {
  FIRST: { WIN: 240, LOSE: 40 },
  REMATCH: { WIN: 60, LOSE: 10 },
}

/** Answers to pick from for each gap (one of them right). */
export const BOSS_ANSWER_COUNT = 4

/** Keys that pick the answers, in order (desktop). */
export const BOSS_ANSWER_KEYS = ['1', '2', '3', '4']

/** How long the right answer (and the player's wrong one) stays shown before the next equation (ms). */
export const BOSS_FEEDBACK_MS = 900

/** How often the timer updates (ms). */
export const BOSS_TICK_MS = 100

/** The countdown before the fight: from this number down to 1, then "Fight!". */
export const BOSS_COUNTDOWN_FROM = 3

/** How long each countdown number shows (ms). */
export const BOSS_COUNTDOWN_STEP_MS = 1000

/** How long "Fight!" shows after the countdown, before the first equation (ms). */
export const BOSS_COUNTDOWN_GO_MS = 1000

/** Where each countdown step flies in from (a class on it, see Boss.css): 3, 2, 1, then "Fight!" (0). */
export const COUNTDOWN_FROM_SIDE = { 3: 'top', 2: 'left', 1: 'right', 0: 'bottom' }

/** Timer at or below this share of its time: shown as urgent. */
export const BOSS_URGENT_SHARE = 0.34

/** Most tries at building an equation from the phase's shapes before falling back to its `fallbackShape`. */
export const BOSS_MAX_TRIES = 400

/**
 * The operators a phase's `fallbackShape` is built with. Adding or taking away a small number can always go on from
 * any start in the phase's result range, so the chain of equations (each starting from the last one's result)
 * never breaks.
 */
export const FALLBACK_OPS = [OP.ADD, OP.SUB]

/** What a gap can stand for. */
export const GAP_KIND = {
  NUMBER: 'number',
  OP: 'op',
  POW: 'pow',
}

/** Fight states (see logic/useBossFight.js). */
export const FIGHT_STATUS = {
  READY: 'ready',
  COUNTDOWN: 'countdown',
  ANSWERING: 'answering',
  FEEDBACK: 'feedback',
  WON: 'won',
  LOST: 'lost',
}

/** How an equation ended. */
export const ANSWER_OUTCOME = {
  HIT: 'hit',
  WRONG: 'wrong',
  TIMEOUT: 'timeout',
}

/**
 * Wrong number answers are near the right one: these are added to it (and 0 − it, its negative). Those that would
 * also fill the gap correctly are left out.
 */
export const NUMBER_DISTRACTOR_OFFSETS = [1, -1, 2, -2, 3, -3, 10, -10]

/** Exponents a power gap offers. */
export const POW_ANSWERS = [0, 1, 2, 3, 4]

/**
 * A number with a power or a factorial on it is drawn from these instead of the phase's numbers: bigger ones blow
 * past any result range, so they'd almost never make a usable equation.
 */
export const POW_BASE_RANGE = { min: 0, max: 12 }
export const FACT_BASE_RANGE = { min: 0, max: 6 }

/*
 * Equation shapes, one token per space:
 *   n  a number (the first token is always a plain number: tools never go on the first one, as in the levels)
 *   o  an operator
 *   p  a power on what's right before it (a number, or a range that just closed)
 *   !  a factorial on what's right before it
 *   (  )    parentheses          √(  )√   a square root          |(  )|   an absolute value
 * Ranges follow the level rules (see data/worlds.js): at least 2 numbers in parentheses, never crossing.
 */

/**
 * The phases, by the boss's HP: a phase lasts from `fromHp` down to the next phase's `fromHp` + 1.
 *   difficulty     its colors: a difficulty's (see styles.css)
 *   seconds        time for each of its equations
 *   ops, powers    operators and exponents its equations are built with
 *   numbers        the numbers inside its equations (see POW_BASE_RANGE, FACT_BASE_RANGE for those under a power or
 *                  a factorial). All within −20…20, except the first one: it's the previous equation's result
 *   results        what its equations may come out at; also where the next equation starts (the chain), so each
 *                  phase's results fit in the next one's
 *   shapes         its equation shapes, picked by `weight` (shares of 100)
 *   fallbackShape  built with FALLBACK_OPS when no shape goes on from the start number (see FALLBACK_OPS)
 *   gaps           what its gap can be
 */
export const BOSS_PHASES = [
  {
    id: 'dozing',
    fromHp: 15,
    difficulty: DIFFICULTY.EASY,
    seconds: 15,
    ops: [OP.ADD, OP.SUB, OP.MUL, OP.DIV],
    powers: [],
    numbers: { min: 0, max: 20 },
    results: { min: 0, max: 20 },
    shapes: [
      { shape: 'n o n', weight: 75 },
      { shape: 'n o n o n', weight: 25 },
    ],
    fallbackShape: 'n o n',
    gaps: [GAP_KIND.NUMBER],
  },
  {
    id: 'wakeUp',
    fromHp: 12,
    difficulty: DIFFICULTY.MEDIUM,
    seconds: 12,
    ops: [OP.ADD, OP.SUB, OP.MUL, OP.DIV, OP.CAT],
    powers: [2, 3],
    numbers: { min: 0, max: 20 },
    results: { min: 0, max: 99 },
    shapes: [
      // Two numbers: 25 in all
      { shape: 'n o n', weight: 15 },
      { shape: 'n o n p', weight: 10 },
      // Three numbers: 75 in all
      { shape: 'n o n o n', weight: 45 },
      { shape: 'n o n p o n', weight: 15 },
      { shape: 'n o n o n p', weight: 15 },
    ],
    fallbackShape: 'n o n',
    gaps: [GAP_KIND.NUMBER, GAP_KIND.OP],
  },
  {
    id: 'tangled',
    fromHp: 9,
    difficulty: DIFFICULTY.HARD,
    seconds: 10,
    ops: [OP.ADD, OP.SUB, OP.MUL, OP.DIV, OP.CAT],
    powers: [2, 3],
    numbers: { min: -20, max: 20 },
    results: { min: -199, max: 199 },
    // Three numbers only, with brackets, factorials and powers on them
    shapes: [
      { shape: 'n o n o n', weight: 30 },
      { shape: 'n o ( n o n )', weight: 25 },
      { shape: 'n o n ! o n', weight: 15 },
      { shape: 'n o n o n !', weight: 10 },
      { shape: 'n o n p o n', weight: 10 },
      { shape: 'n o n o n p', weight: 10 },
    ],
    fallbackShape: 'n o n o n',
    gaps: [GAP_KIND.NUMBER, GAP_KIND.OP, GAP_KIND.POW],
  },
  {
    id: 'galaxyBrain',
    fromHp: 5,
    difficulty: DIFFICULTY.NIGHTMARE,
    seconds: 12,
    ops: [OP.ADD, OP.SUB, OP.MUL, OP.DIV, OP.CAT],
    powers: [2, 3],
    numbers: { min: -20, max: 20 },
    results: { min: -999, max: 999 },
    shapes: [
      // Three numbers: 50 in all
      { shape: 'n o n o n', weight: 10 },
      { shape: 'n o ( n o n )', weight: 10 },
      { shape: 'n o √( n o n )√', weight: 10 },
      { shape: 'n o |( n o n )| p', weight: 10 },
      { shape: 'n o n ! o n p', weight: 10 },
      // Four numbers: 50 in all
      { shape: 'n o n o n o n', weight: 10 },
      { shape: 'n o ( n o n ) o n', weight: 10 },
      { shape: 'n o n o √( n o n )√', weight: 10 },
      { shape: 'n o |( n o n )| o n p', weight: 10 },
      { shape: 'n o n ! o ( n o n )', weight: 10 },
    ],
    fallbackShape: 'n o n o n',
    gaps: [GAP_KIND.NUMBER, GAP_KIND.OP, GAP_KIND.POW],
  },
]

/** The shape tokens (see above). */
export const SHAPE_TOKEN = {
  NUMBER: 'n',
  OP: 'o',
  POW: 'p',
  FACT: '!',
  PAREN_START: '(',
  PAREN_END: ')',
  ROOT_START: '√(',
  ROOT_END: ')√',
  ABS_START: '|(',
  ABS_END: ')|',
}

export const SHAPE_SEPARATOR = ' '

/** The gap in an equation, in LaTeX: a question mark, made a tile by its class (Boss.css). */
export const GAP_CLASS = 'boss-gap'
// \\mathord: KaTeX takes a bare "?" for closing punctuation, which drops the spacing of an operator next to it.
// The empty group after it (GAP_END_TEX) takes the spacing before the next operator, keeping it outside the tile.
export const GAP_END_TEX = '{}'
export const GAP_TEX = `\\htmlClass{${GAP_CLASS}}{\\mathord{?}}${GAP_END_TEX}`

/** An operator's gap (and the operator filling it) keeps an operator's spacing: "4 + 3", not "4+3". */
export const opGapTex = (tex) => `\\mathbin{${tex}}`

/** The right answer once it's shown in the gap, styled by this class (Boss.css). */
export const FILLED_GAP_CLASS = 'boss-gap-filled'

