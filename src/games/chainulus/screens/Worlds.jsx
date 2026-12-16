import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from '../../../shared/router.jsx'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ROUTES } from '../../../shared/constants/routes.js'
import { EASING, PAGE_DEPTH } from '../../../shared/constants/motion.js'
import { animate } from '../../../shared/animate.js'
import { usePageEnter } from '../../../shared/usePageEnter.js'
import SettingsMenu from '../../../shared/components/SettingsMenu.jsx'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { NEW_STARS, WORLD_COMPLETE, WORLDS_ENTER } from '../constants/motion.js'
import { getWorlds } from '../logic/worlds.js'
import { PRICE, PURCHASE } from '../constants/shop.js'
import { coinsBalance, quickMathLeft, solvedTotal } from '../logic/progress.js'
import { buyLevel, buyWorld, canAfford } from '../logic/shop.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import CoinsBadge from '../components/CoinsBadge.jsx'
import WorldCard from '../components/WorldCard.jsx'
import PurchaseModal from '../components/PurchaseModal.jsx'
import QuickMathModal from '../components/QuickMathModal.jsx'
import './Worlds.css'

const NO_SOLVE = { newStars: [], unlockedLevelIds: [], unlockedWorldNos: [], completedWorldNos: [] }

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

/** The trophy and pill of a world just completed (or perfected) pop in, and its card gets a ring in their color. */
function playCompletedWorlds(page, worldNos) {
  worldNos.forEach((worldNo) => {
    const card = page.querySelector(`[data-world-no="${worldNo}"]`)
    const trophy = card?.querySelector('.world-trophy')
    if (!trophy) return
    card.scrollIntoView({ block: 'nearest' })
    const delay = WORLDS_ENTER.START_DELAY + WORLD_COMPLETE.DELAY
    const timing = { duration: WORLD_COMPLETE.DURATION, easing: EASING.SPRING, fill: 'backwards' }
    animate(
      trophy,
      [
        { transform: `scale(0) rotate(${WORLD_COMPLETE.START_ROTATE}deg)` },
        { transform: `scale(${WORLD_COMPLETE.PEAK_SCALE})`, offset: WORLD_COMPLETE.PEAK_AT },
        { transform: 'none' },
      ],
      { ...timing, delay },
    )
    animate(
      card.querySelector('.completion-pill'),
      [{ opacity: 0, transform: `scale(${WORLD_COMPLETE.PILL_START_SCALE})` }, { opacity: 1, transform: 'none' }],
      { ...timing, delay: delay + WORLD_COMPLETE.PILL_DELAY },
    )
    animate(card, [{ boxShadow: '0 0 0 0 var(--completion)' }, { boxShadow: `0 0 0 ${WORLD_COMPLETE.RING_SIZE}px transparent` }], {
      duration: WORLD_COMPLETE.RING_DURATION,
      delay,
    })
  })
}

export default function Worlds() {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const { progress, lastSolve, clearLastSolve, purchase } = useProgress()
  const worlds = getWorlds()
  const { solved, total } = solvedTotal(progress, worlds)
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
    playCompletedWorlds(page, solve.completedWorldNos)
    // Only the script's own animations: cancelling a CSS one (the tiles' shine) would stop it for good
    return () =>
      page
        .getAnimations({ subtree: true })
        .filter((a) => a.constructor === Animation)
        .forEach((a) => a.cancel())
  }, [solve])

  const handleUnlocked = (key) => {
    setPendingLevels((ids) => ids.filter((id) => id !== key))
    setPendingWorlds((nos) => nos.filter((no) => no !== key))
  }

  // The unlock being asked about: { kind, icon, message, affordable, level?, world? }, or null.
  const [request, setRequest] = useState(null)
  const closeRequest = useCallback(() => setRequest(null), [])
  const [quickMathOpen, setQuickMathOpen] = useState(false)
  const ask = (kind, extra, message) =>
    setRequest({ kind, icon: ICONS.UNLOCK, message, affordable: canAfford(progress, kind), ...extra })
  const priceText = (kind) => t('coins.amount', { count: PRICE[kind] })

  const askLevel = (level) =>
    ask(PURCHASE.UNLOCK_LEVEL, { level }, t('shop.unlockLevel.confirm', { world: level.worldNo, level: level.levelNo, price: priceText(PURCHASE.UNLOCK_LEVEL) }))
  const askWorld = (world) =>
    ask(PURCHASE.UNLOCK_WORLD, { world }, t('shop.unlockWorld.confirm', { no: world.worldNo, name: t(`worldTexts.${world.key}.name`), price: priceText(PURCHASE.UNLOCK_WORLD) }))

  /** Buys it, and plays the unlock over what opened, as after a solve. */
  function confirmRequest() {
    const { kind, level, world } = request
    setRequest(null)
    if (kind === PURCHASE.UNLOCK_LEVEL) {
      purchase(buyLevel, level)
      setPendingLevels((ids) => [...ids, level.id])
    }
    if (kind === PURCHASE.UNLOCK_WORLD) {
      purchase(buyWorld, world)
      setPendingWorlds((nos) => [...nos, world.worldNo])
    }
  }

  return (
    <main className="worlds" ref={pageRef}>
      {/* The top bar (with the coins) and the title (with the levels solved in all worlds) stay at the top while
          the worlds scroll under them */}
      <div className="worlds-head">
        <div className="topbar">
          <Link to={ROUTES.HOME} className="btn">
            <FontAwesomeIcon icon={ICONS.BACK} /> {t('worlds.back')}
          </Link>
          <span className="topbar-spacer" />
          <CoinsBadge
            coins={coinsBalance(progress, worlds)}
            onClick={() => setQuickMathOpen(true)}
            questionsLeft={quickMathLeft(progress)}
          />
          <SettingsMenu />
        </div>

        <div className="page-head">
          <h1 className="page-title">{t('worlds.title')}</h1>
          <span className="solved-badge" role="img" aria-label={t('worlds.progressText', { solved, total })}>
            {/* Small screens show just the numbers (CSS); the aria-label above still says what they are */}
            <span className="solved-badge-full">{t('worlds.solvedTotal', { solved, total })}</span>
            <span className="solved-badge-short">{t('worlds.progress', { solved, total })}</span>
          </span>
        </div>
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
            onBuyLevel={askLevel}
            onBuyWorld={askWorld}
          />
        ))}
      </div>

      <PurchaseModal request={request} onConfirm={confirmRequest} onCancel={closeRequest} />
      <QuickMathModal open={quickMathOpen} onClose={() => setQuickMathOpen(false)} />
    </main>
  )
}
