import { REDUCED_MOTION_FADE_MAX, REDUCED_MOTION_QUERY, REDUCED_MOTION_WAIT_MAX } from './constants/motion.js'

// No window when prerendering (see entry-server.jsx): no motion to reduce there.
export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia(REDUCED_MOTION_QUERY).matches

/**
 * Runs a Web Animations API animation and resolves when it ends (or is cancelled).
 * With reduced motion it becomes a short opacity fade, or nothing if the keyframes don't touch opacity.
 */
export function animate(el, keyframes, options = {}) {
  if (!el?.animate) return Promise.resolve()

  if (prefersReducedMotion()) {
    if (!keyframes.some((frame) => 'opacity' in frame)) return Promise.resolve()
    const fade = keyframes.map((frame) => ({ opacity: frame.opacity ?? 1 }))
    const duration = Math.min(options.duration ?? REDUCED_MOTION_FADE_MAX, REDUCED_MOTION_FADE_MAX)
    return el.animate(fade, { duration, fill: options.fill }).finished.catch(() => {})
  }
  return el.animate(keyframes, options).finished.catch(() => {})
}

/** Resolves after `ms` (shortened with reduced motion). */
export const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, prefersReducedMotion() ? Math.min(ms, REDUCED_MOTION_WAIT_MAX) : ms))
