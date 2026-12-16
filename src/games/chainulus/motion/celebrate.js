// Celebrations: the level-complete one (see components/LevelComplete.jsx: badge, stars, sheen, chips, ring, confetti),
// and a plain confetti burst (the boss win).
import { animate, prefersReducedMotion } from '../../../shared/animate.js'
import { EASING } from '../../../shared/constants/motion.js'
import { CELEBRATION as C, CONFETTI } from '../constants/motion.js'

const random = (range) => Math.random() * range

/** A layer over everything (the modal included) for the ring and the confetti. */
function burstLayer() {
  const layer = document.createElement('div')
  layer.className = 'confetti-layer'
  layer.setAttribute('aria-hidden', 'true')
  document.body.appendChild(layer)
  return layer
}

/** A ring bursting out of the point (x, y). */
function ringBurst(layer, x, y) {
  const ring = document.createElement('div')
  ring.className = 'ring-burst'
  const half = C.RING_SIZE / 2
  Object.assign(ring.style, { left: `${x - half}px`, top: `${y - half}px`, width: `${C.RING_SIZE}px`, height: `${C.RING_SIZE}px` })
  layer.appendChild(ring)
  animate(ring, [{ transform: `scale(${C.RING_START_SCALE})`, opacity: C.RING_START_OPACITY }, { transform: `scale(${C.RING_END_SCALE})`, opacity: 0 }], {
    duration: C.RING_DURATION,
    delay: C.RING_DELAY,
    easing: EASING.OUT,
    fill: 'both',
  })
}

/** `count` pieces of confetti bursting out of the point (x, y), then falling. */
function confetti(layer, x, y, count) {
  const styles = getComputedStyle(document.documentElement)
  const colors = CONFETTI.COLORS.map((name) => styles.getPropertyValue(name).trim())
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('i')
    const width = CONFETTI.MIN_SIZE + random(CONFETTI.SIZE_RANGE)
    const height = Math.random() < CONFETTI.STRIP_SHARE ? width * CONFETTI.STRIP_RATIO : width
    Object.assign(piece.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${width}px`,
      height: `${height}px`,
      background: colors[i % colors.length],
      borderRadius: Math.random() < CONFETTI.ROUND_SHARE ? '50%' : '',
    })
    layer.appendChild(piece)

    const angle = random(Math.PI * 2)
    const speed = CONFETTI.MIN_SPEED + random(CONFETTI.SPEED_RANGE)
    const dx = Math.cos(angle) * speed
    const dy = Math.sin(angle) * speed * CONFETTI.VERTICAL_SQUASH - CONFETTI.UPWARD_KICK
    animate(
      piece,
      [
        { transform: 'translate(-50%, -50%) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx * CONFETTI.BURST_SPREAD}px, ${dy}px) rotate(${random(CONFETTI.MAX_SPIN)}deg)`, opacity: 1, offset: CONFETTI.BURST_END },
        { transform: `translate(${dx}px, ${dy + CONFETTI.FALL}px) rotate(${random(CONFETTI.MAX_FALL_SPIN)}deg)`, opacity: 0 },
      ],
      {
        duration: CONFETTI.MIN_DURATION + random(CONFETTI.DURATION_RANGE),
        delay: CONFETTI.MIN_DELAY + random(CONFETTI.DELAY_RANGE),
        easing: EASING.OUT,
        fill: 'both',
      },
    )
  }
}

/**
 * Plays the celebration in the level-complete pop-up. `badge` is the trophy / check badge (with a `sheen` inside
 * for perfect solves), `stars` the earned star elements (shown filled from the start with reduced motion, so
 * they're only animated here), `chips` the coin chips. Returns a cleanup function that removes the confetti.
 */
export function celebrate({ badge, sheen, stars, chips, perfect }) {
  if (prefersReducedMotion()) return () => {}

  animate(
    badge,
    [
      { transform: `scale(0) rotate(${C.BADGE_START_ROTATE}deg)` },
      { transform: `scale(${C.BADGE_PEAK_SCALE}) rotate(${C.BADGE_PEAK_ROTATE}deg)`, offset: C.BADGE_PEAK_AT },
      { transform: 'none' },
    ],
    { duration: C.BADGE_DURATION, easing: EASING.SPRING },
  )
  stars.forEach((star, i) =>
    animate(
      star,
      [
        { transform: `scale(${C.STAR_START_SCALE}) rotate(${C.STAR_START_ROTATE}deg)`, opacity: 0 },
        { transform: `scale(${C.STAR_PEAK_SCALE}) rotate(${C.STAR_PEAK_ROTATE}deg)`, opacity: 1, offset: C.STAR_PEAK_AT },
        { transform: 'none', opacity: 1 },
      ],
      { duration: C.STAR_DURATION, delay: C.STARS_DELAY + i * C.STAR_STAGGER, easing: EASING.SPRING, fill: 'backwards' },
    ),
  )
  chips.forEach((chip) =>
    animate(chip, [{ transform: 'scale(0)' }, { transform: `scale(${C.CHIP_PEAK_SCALE})` }, { transform: 'none' }], {
      duration: C.CHIP_DURATION,
      delay: C.CHIPS_DELAY,
      easing: EASING.SPRING,
      fill: 'backwards',
    }),
  )
  if (perfect && sheen) {
    animate(sheen, [{ transform: `translateX(-${C.SHEEN_TRAVEL}%)` }, { transform: `translateX(${C.SHEEN_TRAVEL}%)` }], {
      duration: C.SHEEN_DURATION,
      delay: C.SHEEN_DELAY,
      endDelay: C.SHEEN_PAUSE,
      iterations: C.SHEEN_REPEAT,
      easing: EASING.IN_OUT,
    })
  }

  return confettiBurst(badge, { big: perfect })
}

/**
 * Confetti bursting out of the middle of `origin` (an element), over everything; `big` adds a ring and more confetti.
 * Nothing with reduced motion. Returns a cleanup function that removes it.
 */
export function confettiBurst(origin, { big = false } = {}) {
  if (prefersReducedMotion()) return () => {}
  const layer = burstLayer()
  const rect = origin.getBoundingClientRect()
  const x = rect.left + rect.width / 2
  const y = rect.top + rect.height / 2
  if (big) ringBurst(layer, x, y)
  confetti(layer, x, y, big ? CONFETTI.PERFECT_COUNT : CONFETTI.COUNT)
  const timer = setTimeout(() => layer.remove(), CONFETTI.CLEANUP_AFTER)
  return () => {
    clearTimeout(timer)
    layer.remove()
  }
}
