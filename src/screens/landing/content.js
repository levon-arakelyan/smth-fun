// Landing page content and its chain demo's animation timings.
import {
  faFloppyDisk,
  faLink,
  faPlay,
  faPuzzlePiece,
  faShapes,
  faTableCells,
  faWandMagicSparkles,
  faFlagCheckered,
  faCircleInfo,
} from '@fortawesome/free-solid-svg-icons'

export const LANDING_ICONS = {
  HUB: faPuzzlePiece,
  EYEBROW: faLink,
  PLAY: faPlay,
  SAVE: faFloppyDisk,
  GOAL: faFlagCheckered,
  INFO: faCircleInfo,
  CURRENT_GAME: faLink,
}

export const LANDING_TEXT = {
  HUB_NOTE: '1 game · more soon',
  EYEBROW: 'A chain-math puzzle',
  TAGLINE: 'Start from a number. Chain equations. Reach the goal.',
  PLAY: 'Play',
  SAVE_NOTE: 'No account needed. Progress saves automatically.',
  DEMO_TITLE: 'Example chain',
  DEMO_GOAL: (goal) => `Goal ${goal}`,
  DEMO_LABEL: 'Example chain: 2 + 4 = 6, 6 + 4 = 10, 10 + 5 = 15, goal reached',
  DEMO_FOOT: 'Each result becomes the start of the next equation.',
  HOW_LABEL: 'How it works',
  GAMES_TITLE: 'All Games',
  PLAYING_NOW: 'Playing now',
  COMING_SOON: 'Coming soon',
}

/** Where the game's title is split: the part from here on gets the highlighter underline ("Chain" + "ulus"). */
export const TITLE_HIGHLIGHT_FROM = 'Chain'.length

/** The demo chain: each row is `from + n = to`; the last one reaches the goal. */
export const DEMO_CHAIN = [
  { from: 2, op: '+', n: 4, to: 6 },
  { from: 6, op: '+', n: 4, to: 10 },
  { from: 10, op: '+', n: 5, to: 15 },
]

export const DEMO_GOAL = DEMO_CHAIN.at(-1).to

/** "How it works" steps. */
export const HOW_IT_WORKS = ['Pick the operators and numbers', 'Confirm to chain the result', 'Hit the target in the fewest steps']

/** Placeholder slots for games to come, next to the current game. */
export const COMING_SOON_ICONS = [faShapes, faTableCells, faWandMagicSparkles]

/** Chain demo timings (ms) and motion. It loops: rows appear one by one, links draw between them, then it fades out. */
export const CHAIN_DEMO = {
  START_DELAY: 350,
  LINK_DRAW: 380,
  ROW_POP: 420,
  ROW_GAP: 520,
  RESULT_POP: 300,
  GOAL_POP: 600,
  HOLD: 2600,
  FADE_OUT: 300,
  ROW_OFFSET: 10,
  ROW_START_SCALE: 0.96,
  LINK_START_SCALE: 0.6,
  RESULT_PEAK_SCALE: 1.14,
  /** How far the connector curves bend down / up (px). */
  CURVE: 26,
  /** The connector starts / ends this far inside the result / start chip (px). */
  CURVE_INSET: 2,
}
