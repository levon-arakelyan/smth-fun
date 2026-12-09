import { useEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { prefersReducedMotion } from '../../../shared/animate.js'
import { EASING } from '../../../shared/constants/motion.js'
import { COINS_COUNT } from '../constants/motion.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import './CoinsBadge.css'

/** The total the player last saw, kept across page visits so a new total can count up from it. */
let shownCoins = null

const easeOutCubic = (k) => 1 - (1 - k) ** 3

/**
 * Coins pill (the player's balance). When it changed since the player last saw it, the number counts to the new
 * one; when it grew, the pill also pops.
 */
export default function CoinsBadge({ coins }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const badgeRef = useRef(null)
  const valueRef = useRef(null)
  // The count to play: from the total last seen (on mount) or last shown here, to `coins`. Kept in state so
  // StrictMode's double effect run plays the same count.
  const [count, setCount] = useState(() => ({ from: shownCoins ?? coins, to: coins }))
  if (count.to !== coins) setCount({ from: count.to, to: coins })
  const { from } = count

  useEffect(() => {
    shownCoins = coins
    const value = valueRef.current
    if (from === coins || prefersReducedMotion()) {
      value.textContent = coins
      return
    }
    const start = performance.now() + (coins > from ? COINS_COUNT.DELAY : COINS_COUNT.SPEND_DELAY)
    let frame
    const tick = (now) => {
      const k = Math.min(Math.max((now - start) / COINS_COUNT.DURATION, 0), 1)
      value.textContent = Math.round(from + (coins - from) * easeOutCubic(k))
      if (k < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    // Spending counts down quietly; only earning pops.
    const pop =
      coins > from &&
      badgeRef.current.animate(
        [{ transform: 'scale(1)' }, { transform: `scale(${COINS_COUNT.POP_SCALE})` }, { transform: 'scale(1)' }],
        { duration: COINS_COUNT.POP_DURATION, delay: COINS_COUNT.POP_DELAY, easing: EASING.SPRING },
      )
    return () => {
      cancelAnimationFrame(frame)
      if (pop) pop.cancel()
      value.textContent = coins
    }
  }, [from, coins])

  return (
    <span className="coins-badge" ref={badgeRef} role="img" aria-label={t('coins.total', { count: coins })}>
      <FontAwesomeIcon icon={ICONS.COINS} />
      {/* Starts at `from`; the effect counts it up by writing the text directly, without re-rendering every frame */}
      <span ref={valueRef}>{from}</span>{' '}
      {/* Small screens hide the word (CSS); the aria-label above still says it */}
      <span className="coins-badge-unit">{t('coins.unit', { count: coins })}</span>
    </span>
  )
}
