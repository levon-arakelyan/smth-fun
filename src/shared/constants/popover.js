// Placement of popovers (see components/Popover.jsx). Sizes are in px.

/** Space between the popover and the element it opens from. */
export const POPOVER_GAP = 8

/** The popover stays at least this far from the window's edges. */
export const POPOVER_EDGE = 8

/** Clicks inside an element with this attribute don't close popovers (e.g. a guide explaining one). */
export const POPOVER_KEEP_OPEN_ATTR = 'data-keep-popovers'

/** Where the popover lines up with its anchor. */
export const POPOVER_ALIGN = {
  /** Centered under (or above) the anchor. */
  CENTER: 'center',
  /** Left edges lined up. */
  START: 'start',
}

/** Keys that move the focus between a popover's buttons, and where they move it. */
export const POPOVER_FOCUS_MOVES = {
  ArrowDown: (i, n) => (i + 1) % n,
  ArrowRight: (i, n) => (i + 1) % n,
  ArrowUp: (i, n) => (i - 1 + n) % n,
  ArrowLeft: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (_, n) => n - 1,
}
