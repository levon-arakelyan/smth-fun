// Chainulus animation timings (ms) and shapes. Shared timings and easings are in shared/constants/motion.js.

/** Worlds page: cards rise in one after another, their tiles pop in after them. */
export const WORLDS_ENTER = {
  /** Waits for the page's own slide-in before the cards start. */
  START_DELAY: 120,
  CARD_DURATION: 360,
  CARD_STAGGER: 70,
  CARD_OFFSET: 18,
  TILE_DURATION: 320,
  /** The first tile of a card starts this long after its card. */
  TILE_DELAY: 120,
  TILE_STAGGER: 22,
  TILE_START_SCALE: 0.8,
}

/** The coins badge counts up from the last total the player saw (and down, right away, when coins are spent). */
export const COINS_COUNT = {
  DELAY: 500,
  SPEND_DELAY: 0,
  DURATION: 700,
  POP_DELAY: 1000,
  POP_DURATION: 500,
  POP_SCALE: 1.12,
}

/** Back on Worlds after a solve: the newly earned stars spin in, and the tile gets a goal-colored ring. */
export const NEW_STARS = {
  DELAY: 650,
  DURATION: 420,
  STAGGER: 160,
  START_ROTATE: -90,
  PEAK_ROTATE: 10,
  PEAK_SCALE: 1.5,
  /** Where in the animation the peak is (0–1). */
  PEAK_AT: 0.7,
  RING_DELAY: 900,
  RING_DURATION: 700,
  RING_SIZE: 8,
  /** When several tiles got stars, each next one starts this much later. */
  TILE_STAGGER: 120,
}

/** A world just completed (or perfected): after the new stars, its trophy and its pill pop in, and the card gets a ring. */
export const WORLD_COMPLETE = {
  DELAY: 1300,
  DURATION: 520,
  START_ROTATE: -25,
  PEAK_SCALE: 1.35,
  /** Where in the animation the peak is (0–1). */
  PEAK_AT: 0.6,
  /** The pill starts this long after the trophy. */
  PILL_DELAY: 180,
  PILL_START_SCALE: 0.6,
  RING_DURATION: 800,
  RING_SIZE: 10,
}

/** A newly opened level: its lock shakes, opens and lifts off, then the tile pops. */
export const TILE_UNLOCK = {
  DELAY: 900,
  SHAKE_DURATION: 420,
  SHAKE_ANGLES: [-18, 16, -8],
  LIFT_DURATION: 360,
  LIFT_OFFSET: -18,
  LIFT_END_SCALE: 0.7,
  POP_DURATION: 380,
  POP_FROM_SCALE: 0.7,
  POP_PEAK_SCALE: 1.08,
}

/** A newly opened world: the striped cover shows "Unlocked!", its lock shakes, then the cover lifts away. */
export const WORLD_UNLOCK = {
  DELAY: 500,
  SHAKE_DURATION: 420,
  SHAKE_ANGLES: [-14, 12],
  LIFT_DURATION: 700,
  LIFT_OFFSET: -14,
  LIFT_END_SCALE: 1.03,
}

/** Tile variant of the unlock cover, and the world variant. */
export const UNLOCK_COVER = {
  TILE: 'tile',
  WORLD: 'world',
}

/** A factorial's "!" pops in when it's placed. */
export const FACT_POP = {
  DURATION: 320,
  PEAK_SCALE: 1.5,
}

// ---------- Level screen ----------

/**
 * CONFIRM: the equation folds into its result (which pulses), then the result travels on an arc into the
 * current value box while the new step flies from the equation into History. The value snaps in with a pulse
 * ring, the step settles with a small pop.
 */
export const CONFIRM_MOTION = {
  COLLAPSE_DURATION: 240,
  /** The folding parts slide this share of the way toward the result while they shrink and fade. */
  COLLAPSE_PULL: 0.35,
  COLLAPSE_SCALE: 0.7,
  RESULT_PULSE_DURATION: 260,
  RESULT_PULSE_SCALE: 1.25,
  TRAVEL_DURATION: 520,
  /** How high (px) the value rises above the straight line at mid-flight, and how big it gets there. */
  TRAVEL_ARC: 46,
  TRAVEL_PEAK_SCALE: 1.18,
  STEP_DURATION: 560,
  STEP_START_SCALE: 1.15,
  STEP_MID_SCALE: 1.05,
  /** Where in the flight (0–1) the step is fully visible, and how high (px) it rises there. */
  STEP_MID_AT: 0.35,
  STEP_MID_RISE: 10,
  SNAP_DURATION: 320,
  SNAP_SCALE: 1.35,
  /** The ring (px) that pulses out of the current value box when the value lands. */
  RING_DURATION: 520,
  RING_SIZE: 12,
  STEP_POP_DURATION: 300,
  STEP_POP_FROM: 0.94,
  STEP_POP_PEAK: 1.03,
  /** Without motion, the new step just fades in. */
  STEP_FADE_DURATION: 120,
  /** After the value lands on the goal, a short pause before the celebration. */
  SOLVED_PAUSE: 260,
}

/**
 * The solving CONFIRM: the orange result box glides to the middle while it widens into the "Goal achieved" pill.
 * Its number fades out early, the label fades in at the end, then the pill pops.
 */
export const GOAL_EXPAND = {
  DURATION: 520,
  /** Where in the widening (0–1) the number is gone, and where the label starts / finishes fading in. */
  VALUE_OUT_AT: 0.3,
  LABEL_IN_FROM: 0.55,
  LABEL_IN_DURATION: 200,
  POP_DURATION: 320,
  POP_SCALE: 1.1,
}

/** The result flips in when it changes (rotates down from above). */
export const RESULT_FLIP = {
  DURATION: 220,
  /** Starts this far down (percent of its height), tilted by this many degrees. */
  OFFSET: 45,
  ANGLE: 75,
}

/** When the equation's result turns into "?", the reason fades in under it, sliding down from this far (px). */
export const ERROR_MESSAGE = {
  DURATION: 220,
  OFFSET: -4,
}

/**
 * The current value rolls to its new number on Undo, Clear and route changes: the old one slides out,
 * the new one slides in (up when going forward, down when going back).
 */
export const VALUE_ROLL = {
  DURATION: 300,
  /** Percent of the box's height the numbers slide. */
  DISTANCE: 90,
  FORWARD: 1,
  BACK: -1,
}

/** Undo: the last step slides out to the right before it's removed. */
export const STEP_UNDO = {
  DURATION: 200,
  OFFSET: 28,
  END_SCALE: 0.95,
}

/** The target card's "Completed" badge pops in when the level is solved. */
export const COMPLETED_POP = {
  DURATION: 420,
  START_ROTATE: -12,
  PEAK_SCALE: 1.2,
}

/**
 * The level-complete pop-up: the badge pops in, the earned stars spin in one by one, the coin chips pop.
 * A perfect solve adds a sheen across the trophy and a ring bursting out of it.
 */
export const CELEBRATION = {
  BADGE_DURATION: 620,
  BADGE_START_ROTATE: -25,
  BADGE_PEAK_ROTATE: 6,
  BADGE_PEAK_SCALE: 1.18,
  BADGE_PEAK_AT: 0.65,
  STARS_DELAY: 420,
  STAR_STAGGER: 220,
  STAR_DURATION: 420,
  STAR_START_SCALE: 0.2,
  STAR_START_ROTATE: -80,
  STAR_PEAK_SCALE: 1.55,
  STAR_PEAK_ROTATE: 12,
  STAR_PEAK_AT: 0.6,
  SHEEN_DELAY: 700,
  SHEEN_DURATION: 900,
  SHEEN_REPEAT: 2,
  SHEEN_PAUSE: 500,
  /** Percent of the badge's width the sheen starts and ends outside it. */
  SHEEN_TRAVEL: 120,
  CHIPS_DELAY: 900,
  CHIP_DURATION: 420,
  CHIP_PEAK_SCALE: 1.2,
  RING_DELAY: 250,
  RING_DURATION: 700,
  /** The ring's size (px) and how much it grows from / to. */
  RING_SIZE: 140,
  RING_START_SCALE: 0.5,
  RING_END_SCALE: 2.2,
  RING_START_OPACITY: 0.9,
}

/** Confetti bursting out of the level-complete badge or the boss win badge. Sizes in px, times in ms. */
export const CONFETTI = {
  COUNT: 44,
  PERFECT_COUNT: 80,
  /** Colors, as CSS custom properties, given out in turn. */
  COLORS: ['--accent', '--goal', '--easy', '--night', '--hard', '--med'],
  MIN_SIZE: 6,
  SIZE_RANGE: 6,
  /** Share of pieces that are strips (this much as tall as wide), and that are round. */
  STRIP_SHARE: 0.5,
  STRIP_RATIO: 0.45,
  ROUND_SHARE: 0.3,
  MIN_SPEED: 90,
  SPEED_RANGE: 170,
  /** Vertical spread compared to horizontal, and the upward kick every piece gets. */
  VERTICAL_SQUASH: 0.8,
  UPWARD_KICK: 90,
  /** How far pieces fall after their burst, and where in the animation (0–1) the burst ends. */
  FALL: 300,
  BURST_END: 0.45,
  /** Share of the horizontal distance covered by the end of the burst. */
  BURST_SPREAD: 0.8,
  MAX_SPIN: 360,
  MAX_FALL_SPIN: 720,
  MIN_DURATION: 1100,
  DURATION_RANGE: 600,
  MIN_DELAY: 150,
  DELAY_RANGE: 120,
  /** The layer is removed once every piece is surely done. */
  CLEANUP_AFTER: 2200,
}
