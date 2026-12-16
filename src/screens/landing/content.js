// Landing page icons, demo chain and its animation timings. Its texts are in src/locales/<language>/landing.json.
import {
  faLink,
  faPlay,
  faFlagCheckered,
  faCircleInfo,
  faHandPointer,
} from '@fortawesome/free-solid-svg-icons'

export const LANDING_ICONS = {
  EYEBROW: faLink,
  PLAY: faPlay,
  GOAL: faFlagCheckered,
  INFO: faCircleInfo,
}

/** "How it works": one icon per step, in order. Each step's text is `how.steps.<index>` in landing.json. */
export const HOW_STEP_ICONS = [faHandPointer, faLink, faFlagCheckered]

/** Where the game's title is split: the part from here on gets the highlighter underline ("Chain" + "ulus"). */
export const TITLE_HIGHLIGHT_FROM = 'Chain'.length

/** The demo chain: each row is `from + n = to`; the last one reaches the goal. */
export const DEMO_CHAIN = [
  { from: 2, op: '+', n: 4, to: 6 },
  { from: 6, op: '+', n: 4, to: 10 },
  { from: 10, op: '+', n: 5, to: 15 },
]

export const DEMO_GOAL = DEMO_CHAIN.at(-1).to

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
