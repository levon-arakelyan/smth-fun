import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ROUTES } from '../../../shared/constants/routes.js'
import { EASING, PAGE_DEPTH } from '../../../shared/constants/motion.js'
import { animate } from '../../../shared/animate.js'
import { usePageEnter } from '../../../shared/usePageEnter.js'
import SettingsMenu from '../../../shared/components/SettingsMenu.jsx'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { NEW_STARS, WORLDS_ENTER } from '../constants/motion.js'
import { getWorlds } from '../logic/worlds.js'
import { solvedCount, totalCoins } from '../logic/progress.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import CoinsBadge from '../components/CoinsBadge.jsx'
import WorldCard from '../components/WorldCard.jsx'
import './Worlds.css'

const NO_SOLVE = { newStars: [], unlockedLevelIds: [], unlockedWorldNos: [] }

/** Cards rise in one after another; each card's tiles pop in after it. */
function playEnter(page) {
  page.querySelectorAll('.world-card').forEach((card, i) => {
    const cardDelay = WORLDS_ENTER.START_DELAY + i * WORLDS_ENTER.CARD_STAGGER
    animate(card, [{ opacity: 0, transform: `translateY(${WORLDS_ENTER.CARD_OFFSET}px)` }, { opacity: 1, transform: 'none' }], {
      duration: WORLDS_ENTER.CARD_DURATION,
      delay: cardDelay,
      easing: EASING.OUT,
      fill: 'backwards',
    })
    card.querySelectorAll('.tile').forEach((tile, j) =>
      animate(tile, [{ opacity: 0, transform: `scale(${WORLDS_ENTER.TILE_START_SCALE})` }, { opacity: 1, transform: 'none' }], {
        duration: WORLDS_ENTER.TILE_DURATION,
        delay: cardDelay + WORLDS_ENTER.TILE_DELAY + j * WORLDS_ENTER.TILE_STAGGER,
        easing: EASING.SPRING,
        fill: 'backwards',
      }),
    )
  })
}

/** The stars a solve just earned spin in, and their tile gets a ring. */
function playNewStars(page, newStars) {
  newStars.forEach(({ levelId, from }, n) => {
    const tile = page.querySelector(`[data-level-id="${levelId}"]`)
    if (!tile) return
    tile.scrollIntoView({ block: 'nearest' })
    const baseDelay = WORLDS_ENTER.START_DELAY + n * NEW_STARS.TILE_STAGGER
    ;[...tile.querySelectorAll('.tile-star.is-on')].slice(from).forEach((star, i) =>
      animate(
        star,
        [
          { transform: `scale(0) rotate(${NEW_STARS.START_ROTATE}deg)` },
          { transform: `scale(${NEW_STARS.PEAK_SCALE}) rotate(${NEW_STARS.PEAK_ROTATE}deg)`, offset: NEW_STARS.PEAK_AT },
          { transform: 'none' },
        ],
        { duration: NEW_STARS.DURATION, delay: baseDelay + NEW_STARS.DELAY + i * NEW_STARS.STAGGER, easing: EASING.SPRING, fill: 'backwards' },
      ),
    )
    animate(tile, [{ boxShadow: '0 0 0 0 var(--goal)' }, { boxShadow: `0 0 0 ${NEW_STARS.RING_SIZE}px transparent` }], {
      duration: NEW_STARS.RING_DURATION,
      delay: baseDelay + NEW_STARS.RING_DELAY,
    })
  })
}

export default function Worlds() {
  const { progress, lastSolve, clearLastSolve } = useProgress()
  const worlds = getWorlds()
  const pageRef = useRef(null)
  usePageEnter(pageRef, PAGE_DEPTH.GAME_HOME)

  // What the latest solve changed, read once per visit; the record is cleared so it only plays once.
  const [solve] = useState(() => lastSolve ?? NO_SOLVE)
  const [pendingLevels, setPendingLevels] = useState(solve.unlockedLevelIds)
  const [pendingWorlds, setPendingWorlds] = useState(solve.unlockedWorldNos)
  useEffect(() => clearLastSolve(), [clearLastSolve])

  useLayoutEffect(() => {
    const page = pageRef.current
    playEnter(page)
    playNewStars(page, solve.newStars)
    return () => page.getAnimations({ subtree: true }).forEach((a) => a.cancel())
  }, [solve])

  const handleUnlocked = (key) => {
    setPendingLevels((ids) => ids.filter((id) => id !== key))
    setPendingWorlds((nos) => nos.filter((no) => no !== key))
  }

  const total = worlds.reduce((sum, world) => sum + world.levels.length, 0)
  const solved = worlds.reduce((sum, world) => sum + solvedCount(progress, world), 0)

  return (
    <main className="worlds" ref={pageRef}>
      <div className="topbar">
        <Link to={ROUTES.HOME} className="btn btn-ghost">
          <FontAwesomeIcon icon={ICONS.BACK} /> {MESSAGES.BACK}
        </Link>
        <span className="topbar-spacer" />
        <CoinsBadge coins={totalCoins(progress, worlds)} />
        <SettingsMenu />
      </div>

      <div className="page-head">
        <h1 className="page-title">{MESSAGES.WORLDS_TITLE}</h1>
        <span className="page-sub">{MESSAGES.WORLDS_SOLVED(solved, total)}</span>
      </div>

      <div className="world-list">
        {worlds.map((world) => (
          <WorldCard
            key={world.worldNo}
            world={world}
            unlocking={pendingWorlds.includes(world.worldNo)}
            unlockingLevelIds={pendingLevels}
            delay={WORLDS_ENTER.START_DELAY}
            onUnlocked={handleUnlocked}
          />
        ))}
      </div>
    </main>
  )
}
