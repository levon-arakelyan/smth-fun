import { useId } from 'react'
import { Link } from '../../../shared/router.jsx'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { WORLD_COMPLETION } from '../constants/game.js'
import { UNLOCK_COVER } from '../constants/motion.js'
import { getWorld } from '../logic/worlds.js'
import { PRICE, PURCHASE } from '../constants/shop.js'
import { BOSS_HEARTS, BOSS_HP } from '../constants/boss.js'
import { secondsRange } from '../logic/boss.js'
import { BOSS_PATH } from '../constants/routes.js'
import { bossStakes, isSolved, isWorldUnlocked, requiredToUnlock, worldCompletion } from '../logic/progress.js'
import { canAfford, canBuyWorld } from '../logic/shop.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import PriceTag from './PriceTag.jsx'
import ChainProgress from './ChainProgress.jsx'
import LevelTile from './LevelTile.jsx'
import TrophyMark from './TrophyMark.jsx'
import UnlockCover from './UnlockCover.jsx'

/**
 * A world: number, name, description, progress chain, and its level tiles. The final boss (`world.boss`) shows
 * its badge and its arena (stats, what the next fight wins and loses, and the Fight link) instead of the count, chain
 * and tiles. Once completed (see worldCompletion), its number shows in a trophy with a pill on the right, silver or gold
 * ("Defeated" for the boss). A locked world shows striped, with
 * what it takes to open it; the next locked world can also be bought open.
 *
 * Props:
 *   world             the world
 *   unlocking         the world just opened: play the unlock over the card
 *   unlockingLevelIds levels in it that just opened
 *   delay             when the unlocks start (ms)
 *   onUnlocked(key)   called when an unlock has played; key is the level id, or the world number for the card
 *   onBuyLevel(level) the player wants to buy a locked level of this world open
 *   onBuyWorld(world) the player wants to buy this world open
 */
export default function WorldCard({ world, unlocking = false, unlockingLevelIds = [], delay, onUnlocked, onBuyLevel, onBuyWorld }) {
  const { t, i18n } = useTranslation(NAMESPACES.CHAINULUS)
  const { progress } = useProgress()
  const headingId = useId()
  const descriptionId = useId()
  const name = t(`worldTexts.${world.key}.name`)
  const descriptionKey = `worldTexts.${world.key}.description`
  // A world without a description shows none (not the raw key).
  const description = i18n.exists(descriptionKey, { ns: NAMESPACES.CHAINULUS }) ? t(descriptionKey) : null
  const unlocked = isWorldUnlocked(progress, world)
  const prevWorld = getWorld(world.worldNo - 1)
  const solvedLevels = world.levels.filter((level) => isSolved(progress, level.id))
  const solved = solvedLevels.length
  const total = world.levels.length
  const stakes = bossStakes(progress)
  const completion = unlocked ? worldCompletion(progress, world) : WORLD_COMPLETION.NONE
  const completed = completion !== WORLD_COMPLETION.NONE
  const perfect = completion === WORLD_COMPLETION.PERFECT

  return (
    <section
      className={`world-card ${unlocked ? '' : 'is-locked'} ${world.boss ? 'is-boss' : ''} ${completion}`}
      data-world-no={world.worldNo}
      aria-labelledby={unlocked ? headingId : undefined}
      aria-describedby={description ? descriptionId : undefined}
      aria-label={unlocked ? undefined : t('worlds.lockedRegion', { no: world.worldNo, name })}
    >
      <div className="world-top">
        {completed ? (
          <TrophyMark no={world.worldNo} perfect={perfect} className="world-trophy" />
        ) : (
          <span className="world-no" aria-hidden="true">
            {world.worldNo}
          </span>
        )}
        <div className="world-meta">
          <h2 id={headingId}>{name}</h2>
          {description && (
            <p id={descriptionId} className="world-desc">
              {description}
            </p>
          )}
        </div>
        <div className="world-side">
          {!world.boss && (
            <span className="world-count" aria-hidden="true">
              {t('worlds.progress', { solved, total })}
            </span>
          )}
          {completed && (
            <span className={`completion-pill ${perfect ? 'is-gold' : ''}`}>
              <FontAwesomeIcon icon={world.boss ? ICONS.BOSS_DEFEATED : perfect ? ICONS.WORLD_PERFECT : ICONS.WORLD_COMPLETED} />{' '}
              {t(world.boss ? 'boss.defeated' : perfect ? 'worlds.perfect' : 'worlds.completed')}
            </span>
          )}
          {!unlocked && (
            <span className="locked-pill">
              <FontAwesomeIcon icon={ICONS.LOCK} /> {t('worlds.locked')}
            </span>
          )}
        </div>
      </div>

      {!world.boss && <ChainProgress solvedLevels={solvedLevels} total={total} />}

      {unlocked && world.boss ? (
        <div className="boss-arena">
          <span className="boss-avatar" aria-hidden="true">
            <FontAwesomeIcon icon={ICONS.BOSS} />
          </span>
          <ul className="boss-stats">
            <li>
              <FontAwesomeIcon icon={ICONS.BOSS_HP} /> {t('boss.hp', { count: BOSS_HP })}
            </li>
            <li>
              <FontAwesomeIcon icon={ICONS.BOSS_HEARTS} /> {t('boss.hearts', { count: BOSS_HEARTS })}
            </li>
            <li>
              <FontAwesomeIcon icon={ICONS.BOSS_TIMER} /> {t('boss.timer', secondsRange())}
            </li>
            <li>
              <FontAwesomeIcon icon={ICONS.COINS} />{' '}
              {t('boss.stakes', { win: t('coins.amount', { count: stakes.WIN }), lose: t('coins.amount', { count: stakes.LOSE }) })}
            </li>
          </ul>
          <Link to={BOSS_PATH} className="btn boss-fight">
            <FontAwesomeIcon icon={ICONS.BOSS_FIGHT} /> {t(progress.boss.defeated ? 'boss.rematch' : 'boss.fight')}
          </Link>
        </div>
      ) : unlocked ? (
        <div className="tiles">
          {world.levels.map((level) => (
            <LevelTile
              key={level.id}
              level={level}
              unlocking={unlockingLevelIds.includes(level.id)}
              delay={delay}
              onUnlocked={() => onUnlocked(level.id)}
              onBuy={onBuyLevel}
            />
          ))}
        </div>
      ) : (
        <p className="lock-message">
          <span className="lock-message-icon" aria-hidden="true">
            <FontAwesomeIcon icon={ICONS.LOCK} />
          </span>
          <span className="lock-message-text">
            {t('worlds.lockedHint', { count: requiredToUnlock(prevWorld), world: t(`worldTexts.${prevWorld.key}.name`) })}
          </span>
          {canBuyWorld(progress, world) && (
            <button
              type="button"
              className="btn btn-sm world-buy"
              onClick={() => onBuyWorld(world)}
              disabled={!canAfford(progress, PURCHASE.UNLOCK_WORLD)}
              aria-label={t('shop.withPrice', { action: t('shop.unlockWorld.button'), price: t('coins.amount', { count: PRICE[PURCHASE.UNLOCK_WORLD] }) })}
            >
              <FontAwesomeIcon icon={ICONS.UNLOCK} /> {t('shop.unlockWorld.button')} <PriceTag price={PRICE[PURCHASE.UNLOCK_WORLD]} />
            </button>
          )}
        </p>
      )}

      {unlocking && <UnlockCover variant={UNLOCK_COVER.WORLD} delay={delay} onDone={() => onUnlocked(world.worldNo)} />}
    </section>
  )
}
