import { useEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { animate, wait } from '../../../shared/animate.js'
import { EASING } from '../../../shared/constants/motion.js'
import { TILE_UNLOCK, UNLOCK_COVER, WORLD_UNLOCK } from '../constants/motion.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'

const MOTION = {
  [UNLOCK_COVER.TILE]: TILE_UNLOCK,
  [UNLOCK_COVER.WORLD]: WORLD_UNLOCK,
}

/**
 * Covers something that just opened (a level tile or a whole world) as if it were still locked, then plays the
 * unlock: the lock shakes and opens, and the cover lifts away. Calls `onDone` when it's gone.
 *
 * Props:
 *   variant  UNLOCK_COVER.TILE or UNLOCK_COVER.WORLD
 *   delay    extra wait (ms) before it starts, e.g. for the page's own enter animation
 *   onDone   called once the cover has lifted
 */
export default function UnlockCover({ variant, delay = 0, onDone }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const coverRef = useRef(null)
  const lockRef = useRef(null)
  const [opened, setOpened] = useState(false)
  const motion = MOTION[variant]
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  })

  useEffect(() => {
    let alive = true
    ;(async () => {
      await wait(delay + motion.DELAY)
      if (!alive) return
      const angles = [0, ...motion.SHAKE_ANGLES, 0]
      await animate(lockRef.current, angles.map((deg) => ({ transform: `rotate(${deg}deg)` })), { duration: motion.SHAKE_DURATION })
      if (!alive) return
      setOpened(true)
      await animate(
        coverRef.current,
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${motion.LIFT_OFFSET}px) scale(${motion.LIFT_END_SCALE})` }],
        { duration: motion.LIFT_DURATION, easing: EASING.IN_OUT, fill: 'forwards' },
      )
      if (!alive) return
      // A tile pops as it's revealed (the world variant has no pop).
      if (motion.POP_DURATION) {
        animate(
          coverRef.current.parentElement,
          [{ transform: `scale(${motion.POP_FROM_SCALE})` }, { transform: `scale(${motion.POP_PEAK_SCALE})` }, { transform: 'none' }],
          { duration: motion.POP_DURATION, easing: EASING.SPRING },
        )
      }
      onDoneRef.current()
    })()
    return () => {
      alive = false
    }
  }, [delay, motion])

  return (
    <span className={`unlock-cover is-${variant}`} ref={coverRef} aria-hidden="true">
      <span className="unlock-cover-inner">
        <span ref={lockRef} className="unlock-cover-lock">
          <FontAwesomeIcon icon={opened ? ICONS.LOCK_OPEN : ICONS.LOCK} />
        </span>
        {variant === UNLOCK_COVER.WORLD && <span>{t('worlds.unlocked')}</span>}
      </span>
    </span>
  )
}
