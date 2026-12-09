import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { levelPath } from '../constants/routes.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { STARS_NONE, STARS_PERFECT } from '../constants/game.js'
import { UNLOCK_COVER } from '../constants/motion.js'
import { PRICE, PURCHASE } from '../constants/shop.js'
import { isLevelUnlocked, levelCoins, levelStars } from '../logic/progress.js'
import { canAfford, canBuyLevel } from '../logic/shop.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import PriceTag from './PriceTag.jsx'
import UnlockCover from './UnlockCover.jsx'

const STAR_SLOTS = Array.from({ length: STARS_PERFECT }, (_, i) => i)

/**
 * One level in a world's grid, tinted by its difficulty: locked, open (number + difficulty), or solved
 * (its number and a big checkmark, or the number inside a trophy for a perfect solve, over its stars).
 * Every unlocked tile gets a slow shine. The Worlds page animates newly earned stars. A locked level of an open world can be
 * bought: it shows its price, and tapping it asks first (disabled if the player can't afford it).
 *
 * Props:
 *   level         the level
 *   unlocking     it just opened: play the unlock over it (see UnlockCover)
 *   delay         when the unlock starts (ms)
 *   onUnlocked    called when the unlock has played
 *   onBuy         called with the level: the player wants to buy it open
 */
export default function LevelTile({ level, unlocking = false, delay, onUnlocked, onBuy }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const { progress } = useProgress()

  if (canBuyLevel(progress, level)) {
    const price = PRICE[PURCHASE.UNLOCK_LEVEL]
    return (
      <button
        type="button"
        className="tile is-locked is-buyable"
        onClick={() => onBuy(level)}
        disabled={!canAfford(progress, PURCHASE.UNLOCK_LEVEL)}
        aria-label={t('shop.unlockLevel.button', { level: level.levelNo, price: t('coins.amount', { count: price }) })}
      >
        <FontAwesomeIcon icon={ICONS.LOCK} />
        <PriceTag price={price} />
      </button>
    )
  }

  if (!isLevelUnlocked(progress, level)) {
    return (
      <span className="tile is-locked" role="img" aria-label={t('level.tileLocked', { level: level.levelNo })}>
        <FontAwesomeIcon icon={ICONS.LOCK} />
      </span>
    )
  }

  const stars = levelStars(progress, level)
  const solved = stars > STARS_NONE
  const coins = solved ? levelCoins(progress, level) : level.coins
  const difficulty = level.difficulty
  const state = stars === STARS_PERFECT ? 'is-perfect' : solved ? 'is-solved' : ''
  const difficultyName = t(`difficulty.${difficulty.id}`)
  const starsText = t('level.stars', { count: stars, max: STARS_PERFECT })
  const coinsText = t('coins.amount', { count: coins })
  const label = solved
    ? t('level.tileSolved', { level: level.levelNo, difficulty: difficultyName, stars: starsText, coins: coinsText })
    : t('level.tileOpen', { level: level.levelNo, difficulty: difficultyName, coins: coinsText })

  return (
    <Link
      to={levelPath(level.worldNo, level.levelNo)}
      className={`tile difficulty-${difficulty.id} ${state}`}
      data-level-id={level.id}
      aria-label={label}
      title={solved ? starsText : undefined}
    >
      {solved ? (
        <>
          <span className="tile-mark" aria-hidden="true">
            <span className="tile-mark-no">{level.levelNo}</span>
            <FontAwesomeIcon icon={stars === STARS_PERFECT ? ICONS.PERFECT : ICONS.SOLVED} />
          </span>
          <span className="tile-stars">
            {STAR_SLOTS.map((i) => (
              <FontAwesomeIcon key={i} icon={ICONS.STAR} className={i < stars ? 'tile-star is-on' : 'tile-star'} />
            ))}
          </span>
        </>
      ) : (
        <>
          <span className="tile-no">{level.levelNo}</span>
          <span className="tile-label">{difficultyName}</span>
        </>
      )}
      {unlocking && <UnlockCover variant={UNLOCK_COVER.TILE} delay={delay} onDone={onUnlocked} />}
    </Link>
  )
}
