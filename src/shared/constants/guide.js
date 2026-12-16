// Interactive guides (see shared/guide/Guide.jsx).

/** The attribute that marks an element a guide step can point at: <button data-guide="my-game.confirm">. */
export const GUIDE_TARGET_ATTR = 'data-guide'

/** How a step moves on to the next one. */
export const ADVANCE = {
  /** The player presses the bubble's Next (or, on the last step, Done) button. */
  NEXT: 'next',
  /** The player clicks the highlighted element itself. */
  CLICK: 'click',
}

/** Which way the guide moves through its steps (skipped steps are passed in that direction). */
export const GUIDE_DIRECTION = {
  FORWARD: 1,
  BACK: -1,
}

/** Sizes in px. */
export const GUIDE_LAYOUT = {
  /** Room around the highlighted element inside the spotlight. */
  SPOT_PADDING: 6,
  SPOT_RADIUS: 14,
  /** Between the spotlight and the bubble. */
  GAP: 12,
  /** The bubble stays this far from the screen's edges. */
  EDGE: 12,
  /** The arrow stays this far from the bubble's corners. */
  ARROW_INSET: 18,
}

/** This key ends (skips) the guide. */
export const GUIDE_END_KEY = 'Escape'

/** A target missing for this long (ms) counts as gone (a popover may need a frame to appear). */
export const GUIDE_MISSING_GRACE = 300
