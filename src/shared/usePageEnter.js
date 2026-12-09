import { useLayoutEffect, useRef } from 'react'
import { animate } from './animate.js'
import { EASING, PAGE_ENTER_DURATION, PAGE_ENTER_OFFSET } from './constants/motion.js'

// Depth of the page shown last (null before the first page), to know which side the next one comes from.
let lastDepth = null

const NO_ENTER = 0
const FROM_RIGHT = 1
const FROM_LEFT = -1

/**
 * Slides and fades a page in when it mounts: from the right when going deeper (PAGE_DEPTH), from the left
 * when going back. The very first page of the visit just appears.
 */
export function usePageEnter(ref, depth) {
  // Worked out once per mount (StrictMode runs effects twice; a ref survives that).
  const directionRef = useRef(null)

  useLayoutEffect(() => {
    if (directionRef.current === null) {
      directionRef.current = lastDepth === null ? NO_ENTER : depth >= lastDepth ? FROM_RIGHT : FROM_LEFT
      lastDepth = depth
    }
    const direction = directionRef.current
    if (direction === NO_ENTER) return
    animate(
      ref.current,
      [{ opacity: 0, transform: `translateX(${PAGE_ENTER_OFFSET * direction}px)` }, { opacity: 1, transform: 'none' }],
      { duration: PAGE_ENTER_DURATION, easing: EASING.OUT },
    )
  }, [ref, depth])
}
