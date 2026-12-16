import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from '../../../shared/router.jsx'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import Modal from '../../../shared/components/Modal.jsx'
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx'
import SettingsMenu from '../../../shared/components/SettingsMenu.jsx'
import MathFormula from '../../../shared/components/MathFormula.jsx'
import { usePageEnter } from '../../../shared/usePageEnter.js'
import { confettiBurst } from '../motion/celebrate.js'
import { playSound, restartMusicTrack, useMusicTrack } from '../../../shared/sound.js'
import { MUSIC_OUTROS, MUSIC_TRACKS, SOUND_EFFECTS } from '../../../shared/constants/audio.js'
import { PAGE_DEPTH } from '../../../shared/constants/motion.js'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { BASE_PATH } from '../constants/routes.js'
import {
  ANSWER_OUTCOME,
  BOSS_ANSWER_KEYS,
  BOSS_COUNTDOWN_GO_MS,
  BOSS_COUNTDOWN_STEP_MS,
  BOSS_HEARTS,
  BOSS_HP,
  BOSS_PHASES,
  BOSS_URGENT_SHARE,
  COUNTDOWN_FROM_SIDE,
  FIGHT_STATUS,
} from '../constants/boss.js'
import { PERCENT } from '../constants/game.js'
import { getWorlds } from '../logic/worlds.js'
import { bossLossCoins, bossStakes, coinsBalance, isWorldUnlocked } from '../logic/progress.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import { useBossFight } from '../logic/useBossFight.js'
import { secondsRange } from '../logic/boss.js'
import CoinsBadge from '../components/CoinsBadge.jsx'
import BossAvatar from '../components/BossAvatar.jsx'
import './Level.css'
import './Boss.css'

const { READY, COUNTDOWN, ANSWERING, FEEDBACK, WON, LOST } = FIGHT_STATUS

/** Route guard: the fight opens only once the boss world is open. */
export default function Boss() {
  const { progress } = useProgress()
  const world = getWorlds().find((w) => w.boss)
  if (!world || !isWorldUnlocked(progress, world)) return <Navigate to={BASE_PATH} replace />
  return <BossView />
}

/**
 * The boss fight: two boxes in the phase's colors, one above the other.
 *   Equation box (half the screen): Chainlord's face on top, the equation with its gap below.
 *   Answers box (the rest): the time left, the answers, then Chainlord's HP (bottom left) and the player's lives
 *     (bottom right).
 * The phase shows in the boxes' colors and the face, and changes with the equation that starts it.
 * Before the fight only the equation box shows, full height, with the rules, what's at stake and the Fight button;
 * Fight counts down 3, 2, 1 (each flying in from its side), then "FIGHT!" (from below), in the same box; then the face
 * and equation fade in and the answers box rises.
 * A hidden page pauses the fight: the equation box then waits for Continue (the equation and answers stay hidden).
 */
function BossView() {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const { progress } = useProgress()
  const fight = useBossFight()
  const navigate = useNavigate()
  const pageRef = useRef(null)
  usePageEnter(pageRef, PAGE_DEPTH.GAME_PLAY)
  const [fleeOpen, setFleeOpen] = useState(false)
  // The fight was already paused when the player asked to flee: cancelling leaves it paused.
  const pausedBeforeFlee = useRef(false)
  const { status, paused, phase, question } = fight

  // Music: a ticking clock while Chainlord waits (before the fight, and while it's paused); none during the countdown
  // (it has its own sound), so the boss track starts right as "FIGHT!" is over (and continues where it was after a
  // pause). A lost fight ends it with a "tape stop", then silence; a won one keeps it playing. Each visit starts both
  // tracks over. The main track comes back when the page closes.
  useEffect(() => {
    restartMusicTrack(MUSIC_TRACKS.BOSS)
    restartMusicTrack(MUSIC_TRACKS.TICKING)
  }, [])
  let musicTrack = MUSIC_TRACKS.BOSS
  let musicOutro = null
  if (status === LOST || status === COUNTDOWN) musicTrack = MUSIC_TRACKS.SILENCE
  else if (status === READY || paused) musicTrack = MUSIC_TRACKS.TICKING
  if (status === LOST) musicOutro = MUSIC_OUTROS.DEFEAT
  useMusicTrack(musicTrack, musicOutro)
  // A won fight: the victory sound plays over the boss track and confetti bursts out of the win badge (a big burst,
  // with a ring); both stopped if the page moves on
  const resultBadgeRef = useRef(null)
  useEffect(() => {
    if (status !== WON) return
    const stopSound = playSound(SOUND_EFFECTS.VICTORY)
    const stopConfetti = confettiBurst(resultBadgeRef.current, { big: true })
    return () => {
      stopSound()
      stopConfetti()
    }
  }, [status])

  // The countdown's sound plays once as it starts; a countdown called off (the page was hidden) stops it.
  const stopCountdownSound = useRef(null)
  useEffect(() => {
    if (status === COUNTDOWN) {
      stopCountdownSound.current ??= playSound(SOUND_EFFECTS.COUNTDOWN)
      return
    }
    if (status === READY) stopCountdownSound.current?.()
    stopCountdownSound.current = null
  }, [status])
  useEffect(() => () => stopCountdownSound.current?.(), [])
  const answering = status === ANSWERING && !paused
  const phaseNo = BOSS_PHASES.indexOf(phase) + 1
  const coins = (count) => t('coins.amount', { count })

  // Each equation's end plays how it went: a right answer the correct sound, a wrong one or running out of time the
  // wrong sound. The winning answer plays the correct sound too, then the victory sound as the result opens.
  const feedback = status === FEEDBACK ? fight.outcome : null
  useEffect(() => {
    if (feedback) playSound(feedback === ANSWER_OUTCOME.HIT ? SOUND_EFFECTS.CORRECT : SOUND_EFFECTS.WRONG)
  }, [feedback])

  const { answer } = fight
  useEffect(() => {
    if (!answering) return
    const handleKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const index = BOSS_ANSWER_KEYS.indexOf(e.key)
      if (index >= 0) answer(index)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [answering, answer])

  function askFlee() {
    pausedBeforeFlee.current = fight.paused
    fight.pause()
    setFleeOpen(true)
  }

  function cancelFlee() {
    setFleeOpen(false)
    if (!pausedBeforeFlee.current) fight.resume()
  }

  function flee() {
    setFleeOpen(false)
    fight.flee()
    navigate(BASE_PATH)
  }

  const timeShare = fight.seconds > 0 ? fight.timeLeft / fight.seconds : 0
  const urgent = (status === ANSWERING || status === FEEDBACK) && timeShare <= BOSS_URGENT_SHARE
  const showEquation = (status === ANSWERING || status === FEEDBACK) && !paused
  const stakes = bossStakes(progress)
  // A loss can't take coins the player doesn't have: with none to lose, no "Lose" chip
  const lossCoins = bossLossCoins(progress, getWorlds())
  // Before the fight (and during the countdown) only the equation box shows, full height
  const started = status !== READY && status !== COUNTDOWN
  // Both boxes take the phase's colors (see styles.css)
  const phaseClass = `difficulty-${phase.difficulty.id} is-${phase.id}`

  return (
    <main className="level boss" ref={pageRef}>
      <div className="topbar">
        {fight.running ? (
          <button type="button" className="btn btn-ghost" aria-label={t('boss.flee')} onClick={askFlee}>
            <FontAwesomeIcon icon={ICONS.BACK} /> <span className="topbar-back-label">{t('boss.flee')}</span>
          </button>
        ) : (
          <Link to={BASE_PATH} className="btn btn-ghost" aria-label={t('level.back')}>
            <FontAwesomeIcon icon={ICONS.BACK} /> <span className="topbar-back-label">{t('level.back')}</span>
          </Link>
        )}
        <span className="topbar-spacer" />
        <CoinsBadge coins={coinsBalance(progress, getWorlds())} />
        <SettingsMenu />
      </div>
      <h1 className="sr-only">{t('boss.name')}</h1>

      <div className={`boss-body ${started ? '' : 'is-ready'}`}>
        {/* The equation box: Chainlord on top, the equation (or what's before the fight, or the pause) below */}
        <section className={`boss-box boss-equation ${phaseClass} ${status === FEEDBACK ? `is-${fight.outcome}` : ''}`} aria-label={t('boss.equation')}>
          {/* The phase is told by the box's colors and the face; screen readers get it in words */}
          {started && <p className="sr-only">{t('boss.phase', { no: phaseNo, name: t(`boss.phases.${phase.id}`) })}</p>}

          {started && <BossAvatar phase={phase.id} className="boss-face" />}

          {status === READY && (
            <div className="boss-ready">
              <h2>{t('boss.ready.title')}</h2>
              <p>{t('boss.ready.text')}</p>
              <ul className="boss-rules">
                <li>
                  <FontAwesomeIcon icon={ICONS.BOSS_HP} /> {t('boss.hp', { count: BOSS_HP })}
                </li>
                <li>
                  <FontAwesomeIcon icon={ICONS.BOSS_HEARTS} /> {t('boss.hearts', { count: BOSS_HEARTS })}
                </li>
                <li>
                  <FontAwesomeIcon icon={ICONS.BOSS_TIMER} />{' '}
                  {t('boss.timer', secondsRange())}
                </li>
                <li>
                  <FontAwesomeIcon icon={ICONS.BOSS_PAUSED} /> {t('boss.pauseRule')}
                </li>
              </ul>
              <div className="boss-stakes">
                <span className="boss-stake is-win">
                  <FontAwesomeIcon icon={ICONS.COINS} /> {t('boss.stakeWin', { coins: coins(stakes.WIN) })}
                </span>
                {lossCoins > 0 && (
                  <span className="boss-stake is-lose">
                    <FontAwesomeIcon icon={ICONS.COINS} /> {t('boss.stakeLose', { coins: coins(lossCoins) })}
                  </span>
                )}
              </div>
              <button type="button" className="btn boss-start" onClick={fight.start} data-autofocus data-no-click-sound>
                <FontAwesomeIcon icon={ICONS.BOSS_FIGHT} /> {t('boss.fight')}
              </button>
            </div>
          )}

          {status === COUNTDOWN && (
            <div className="boss-countdown" aria-live="assertive">
              {/* A new key per number restarts its animation */}
              <span
                key={fight.count}
                className={`boss-count from-${COUNTDOWN_FROM_SIDE[fight.count]} ${fight.count > 0 ? '' : 'is-go'}`}
                style={{ '--boss-count-ms': `${fight.count > 0 ? BOSS_COUNTDOWN_STEP_MS : BOSS_COUNTDOWN_GO_MS}ms` }}
              >
                {fight.count > 0 ? fight.count : t('boss.fight')}
              </span>
            </div>
          )}

          {paused && (
            <div className="boss-paused">
              <h2>
                <FontAwesomeIcon icon={ICONS.BOSS_PAUSED} /> {t('boss.paused.title')}
              </h2>
              <p>{t('boss.paused.text')}</p>
              {!fleeOpen && (
                <button type="button" className="btn btn-primary" onClick={fight.resume}>
                  <FontAwesomeIcon icon={ICONS.BOSS_CONTINUE} /> {t('boss.paused.continue')}
                </button>
              )}
            </div>
          )}

          {showEquation && (
            <div className="boss-equation-bottom">
              <div className="eq-scroll">
                <MathFormula className="boss-formula" tex={status === FEEDBACK ? question.solvedTex : question.tex} allowClasses />
              </div>
              <p className={`boss-outcome ${fight.outcome ? `is-${fight.outcome}` : ''}`} aria-live="polite">
                {status === FEEDBACK && t(`boss.outcome.${fight.outcome}`)}
              </p>
            </div>
          )}
        </section>

        {/* The answers box (once the fight started): the answers, then Chainlord's HP and the player's lives */}
        {started && (
          <section className={`boss-box boss-answers ${phaseClass}`} aria-label={t('boss.answers')}>
            {/* The time left on the equation: a bar, and the seconds at its end */}
            <div className={`boss-timer ${urgent ? 'is-urgent' : ''} ${showEquation ? '' : 'is-hidden'}`}>
              <div className="boss-timer-track" aria-hidden="true">
                <div className="boss-timer-bar" style={{ width: `${timeShare * PERCENT}%` }} />
              </div>
              <span className="boss-timer-time">
                <FontAwesomeIcon icon={ICONS.BOSS_TIMER} />{' '}
                {t('boss.seconds', { count: Math.ceil(fight.timeLeft) })}
              </span>
            </div>
            <div className="boss-answer-grid">
              {showEquation &&
                question.answers.map((option, i) => {
                  const right = i === question.rightIndex
                  const state = status !== FEEDBACK ? '' : right ? 'is-right' : i === fight.picked ? 'is-wrong' : 'is-dim'
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`boss-answer ${state}`}
                      disabled={!answering}
                      aria-label={t('boss.answerNo', { no: i + 1 })}
                      onClick={() => answer(i)}
                      data-no-click-sound
                    >
                      <span className="boss-answer-key" aria-hidden="true">
                        {BOSS_ANSWER_KEYS[i]}
                      </span>
                      <MathFormula className="boss-answer-math" tex={option.tex} />
                    </button>
                  )
                })}
            </div>
            <footer className="boss-meters">
              <div className="boss-meter">
                <span className="boss-meter-label">
                  {t('boss.name')}
                </span>
                <div className="boss-hp" role="img" aria-label={t('boss.hpLeft', { hp: fight.hp, max: BOSS_HP })}>
                  {Array.from({ length: BOSS_HP }, (_, i) => (
                    <span key={i} className={i < fight.hp ? 'is-on' : ''} />
                  ))}
                </div>
              </div>
              <div className="boss-meter is-player">
                <span className="boss-meter-label">{t('boss.you')}</span>
                <div
                  className="boss-hearts"
                  role="img"
                  aria-label={t('boss.livesLeft', {
                    count: fight.hearts,
                    max: BOSS_HEARTS,
                  })}
                >
                  {Array.from({ length: BOSS_HEARTS }, (_, i) => (
                    <FontAwesomeIcon key={i} icon={ICONS.BOSS_HEARTS} className={i < fight.hearts ? 'is-on' : ''} />
                  ))}
                </div>
              </div>
            </footer>
          </section>
        )}
      </div>

      <ConfirmModal
        open={fleeOpen}
        title={t('boss.fleeTitle')}
        message={t('boss.fleeMessage', {
          coins: coins(fight.stakes?.lose ?? 0),
        })}
        confirmLabel={t('boss.flee')}
        icon={ICONS.BACK}
        danger
        onConfirm={flee}
        onCancel={cancelFlee}
      />

      <Modal
        open={status === WON || status === LOST}
        onClose={fight.reset}
        label={t('boss.result.label')}
        className="modal-win boss-result"
      >
        <div
          ref={resultBadgeRef}
          className={`boss-result-badge ${status === WON ? 'is-won' : 'is-lost'}`}
          aria-hidden="true"
        >
          <FontAwesomeIcon icon={status === WON ? ICONS.BOSS_WON : ICONS.BOSS_LOST} />
        </div>
        <h2 className="modal-title">{t(status === WON ? 'boss.result.wonTitle' : 'boss.result.lostTitle')}</h2>
        <p>{t(status === WON ? 'boss.result.wonText' : 'boss.result.lostText')}</p>
        {fight.stakes && (status === WON ? fight.stakes.win : fight.stakes.lose) > 0 && (
          <div className="win-chips">
            <span className={`win-chip ${status === WON ? 'is-bonus' : 'is-lost'}`}>
              <FontAwesomeIcon icon={ICONS.COINS} />{' '}
              {t(status === WON ? 'boss.result.coinsWon' : 'boss.result.coinsLost', {
                coins: coins(status === WON ? fight.stakes.win : fight.stakes.lose),
              })}
            </span>
          </div>
        )}
        <div className="modal-actions">
          <Link to={BASE_PATH} className="btn btn-ghost">
            {t('boss.result.back')}
          </Link>
          <button type="button" className="btn btn-primary" onClick={fight.reset} data-autofocus>
            <FontAwesomeIcon icon={ICONS.BOSS_FIGHT} /> {t('boss.result.again')}
          </button>
        </div>
      </Modal>
    </main>
  )
}
