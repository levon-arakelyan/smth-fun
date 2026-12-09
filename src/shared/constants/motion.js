// Motion tokens for JS animations (mirrors the --d-* and --e-* tokens in shared/styles/tokens.css).

/** Durations in ms. */
export const DURATION = {
  INSTANT: 90,
  FAST: 140,
  BASE: 220,
  ENTER: 360,
  TRAVEL: 560,
  CELEBRATE: 1100,
}

export const EASING = {
  OUT: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  IN_OUT: 'cubic-bezier(0.65, 0, 0.35, 1)',
  SPRING: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
}

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** With reduced motion, an animation becomes an opacity fade of at most this long (or nothing, if it has no opacity). */
export const REDUCED_MOTION_FADE_MAX = 120

/** With reduced motion, waits between animation steps are capped at this. */
export const REDUCED_MOTION_WAIT_MAX = 40

/** Page enter: slides in this far (px) from the side it comes from, for this long (ms). */
export const PAGE_ENTER_OFFSET = 40
export const PAGE_ENTER_DURATION = DURATION.ENTER

/**
 * How deep each page is (landing → game home → playing). Going deeper slides in from the right,
 * going back slides in from the left.
 */
export const PAGE_DEPTH = {
  HUB: 0,
  GAME_HOME: 1,
  GAME_PLAY: 2,
}

/** Modal: enters with a rise + scale, leaves with a fade. */
export const MODAL_ENTER_OFFSET = 16
export const MODAL_ENTER_SCALE = 0.94
export const MODAL_EXIT_DURATION = 160

/** Dropdown menu: drops in from slightly above, a little smaller. */
export const MENU_ENTER_OFFSET = -6
export const MENU_ENTER_SCALE = 0.96

/** Popover: pops from its anchor's side, slightly smaller. */
export const POPOVER_ENTER_OFFSET = 6
export const POPOVER_ENTER_SCALE = 0.92
export const POPOVER_ENTER_DURATION = 180
