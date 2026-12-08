import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link, Navigate, useParams } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import Modal from '../../../shared/components/Modal.jsx'
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx'
import SettingsMenu from '../../../shared/components/SettingsMenu.jsx'
import { usePageEnter } from '../../../shared/usePageEnter.js'
import { wait } from '../../../shared/animate.js'
import { PAGE_DEPTH } from '../../../shared/constants/motion.js'
import { BASE_PATH, LEVEL_ID_PARAM, levelPath, parseLevelId } from '../constants/routes.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { CANCEL_PLACING_KEY, TOOL } from '../constants/tools.js'
import { CONFIRM_MOTION } from '../constants/motion.js'
import { travelToChain } from '../motion/levelMotion.js'
import { getLevel, getNextLevel } from '../logic/worlds.js'
import { getRecord, isLevelUnlocked, isPerfect } from '../logic/progress.js'
import { canPlacePower, canPlaceRoot } from '../logic/tools.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import { useLevelGame } from '../logic/useLevelGame.js'
import TargetCard from '../components/TargetCard.jsx'
import RouteRow from '../components/RouteRow.jsx'
import Toolbox from '../components/Toolbox.jsx'
import Equation from '../components/Equation.jsx'
import History from '../components/History.jsx'
import LevelComplete from '../components/LevelComplete.jsx'
import './Level.css'

/** Route guard: only real, valid, unlocked levels get through; everything else goes back to the worlds page. */
export default function Level() {
  const { progress } = useProgress()
  const params = parseLevelId(useParams()[LEVEL_ID_PARAM])
  const level = params && getLevel(params.worldNo, params.levelNo)

  if (!level || level.errors.length > 0 || !isLevelUnlocked(progress, level)) {
    return <Navigate to={BASE_PATH} replace />
  }
  // `key` resets the screen's local state when moving to another level.
  return <LevelView key={level.id} level={level} />
}

/** How many numbers each tool could still go on. */
function toolTargets(tools, numberCount) {
  const count = (canPlace) => Array.from({ length: numberCount }, (_, n) => n).filter((n) => canPlace(tools, n)).length
  return { [TOOL.ROOT]: count(canPlaceRoot), [TOOL.POWER]: count(canPlacePower) }
}

/**
 * The level screen. Phone: one column (target, route, tools, equation, history). From 760px: a side column
 * (target, route, tools) next to the main one (equation, history). History fills the rest of the screen's height.
 *
 * CONFIRM! plays in order: the equation folds into its result, the step is added, the result travels into the
 * current value while the step flies into History, and, if the goal was reached, the "Completed" badge pops and
 * the level-complete pop-up celebrates.
 */
function LevelView({ level }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const { progress } = useProgress()
  const game = useLevelGame(level)
  const pageRef = useRef(null)
  usePageEnter(pageRef, PAGE_DEPTH.GAME_PLAY)
  const record = getRecord(progress, level.id)
  const [resultOpen, setResultOpen] = useState(false)
  const closeResult = useCallback(() => setResultOpen(false), [])
  const [clearOpen, setClearOpen] = useState(false)
  const closeClear = useCallback(() => setClearOpen(false), [])
  const equationRef = useRef(null)
  const historyRef = useRef(null)
  // CONFIRM! or Undo is animating: further presses are ignored until it's done.
  const busyRef = useRef(false)
  // Solves on this screen, so the target card's "Completed" badge pops for each.
  const [solveCount, setSolveCount] = useState(0)
  // Id of the tool being placed (the player taps a number next), or null. A completed route can't place tools.
  const [placingState, setPlacing] = useState(null)
  const placing = game.completed ? null : placingState
  const stopPlacing = useCallback(() => setPlacing(null), [])

  // Escape cancels placing a tool.
  useEffect(() => {
    if (!placing) return
    const handleKey = (e) => e.key === CANCEL_PLACING_KEY && setPlacing(null)
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [placing])

  // "Next level" only if it exists and is open (a next world may still be locked).
  const next = getNextLevel(level)
  const nextPath = next && isLevelUnlocked(progress, next) ? levelPath(next.worldNo, next.levelNo) : null

  async function handleConfirm() {
    if (busyRef.current || !game.canCalculate) return
    busyRef.current = true
    setPlacing(null)
    const value = game.preview.value
    const origin = await equationRef.current.collapse()
    // Left the screen meanwhile: don't add the step.
    if (!equationRef.current) return
    let solved = false
    // Render the new step right away, so the travel can measure where the value and the step land.
    flushSync(() => {
      solved = game.calculate()
    })
    await travelToChain({ value, ...origin, currentBox: equationRef.current.currentBox(), stepEl: historyRef.current?.lastStep() })
    if (solved) {
      await wait(CONFIRM_MOTION.SOLVED_PAUSE)
      setSolveCount((count) => count + 1)
      setResultOpen(true)
    }
    busyRef.current = false
  }

  async function handleUndo() {
    if (busyRef.current || !game.canUndo) return
    busyRef.current = true
    setPlacing(null)
    await historyRef.current.slideOutLast()
    game.undo()
    busyRef.current = false
  }

  function handleNewRoute() {
    game.newRoute()
    setResultOpen(false)
  }

  const { tools } = game.selection

  return (
    <main className="level" ref={pageRef}>
      <div className="topbar">
        <Link to={BASE_PATH} className="btn btn-ghost">
          <FontAwesomeIcon icon={ICONS.BACK} /> {t('level.back')}
        </Link>
        <span className="topbar-spacer" />
        {/* Once the level is solved (on any route), the next level is one tap away */}
        {record && nextPath && (
          <Link to={nextPath} className="btn btn-sm btn-primary">
            {t('level.next')} <FontAwesomeIcon icon={ICONS.NEXT} />
          </Link>
        )}
        <SettingsMenu />
      </div>
      <h1 className="sr-only">{t('level.label', { world: level.worldNo, level: level.levelNo })}</h1>

      <div className="level-body">
        <div className="level-side">
          <TargetCard level={level} record={record} solveCount={solveCount} />
          <RouteRow game={game} />
          <Toolbox
            level={level}
            usesLeft={game.usesLeft}
            placed={{ [TOOL.ROOT]: tools.roots.length, [TOOL.POWER]: tools.powers.length }}
            targets={toolTargets(tools, game.numberCount)}
            placing={placing}
            onToggle={(id) => setPlacing((current) => (current === id ? null : id))}
            disabled={game.completed}
          />
        </div>

        <div className="level-main">
          <Equation ref={equationRef} level={level} game={game} placing={placing} onPlaced={stopPlacing} onConfirm={handleConfirm} />
          <History
            ref={historyRef}
            level={level}
            steps={game.steps}
            canUndo={game.canUndo}
            canClear={game.canClear}
            onUndo={handleUndo}
            onClear={() => setClearOpen(true)}
          />
        </div>
      </div>

      <ConfirmModal
        open={clearOpen}
        title={t('history.clearRoute')}
        message={t('history.confirmClear')}
        confirmLabel={t('history.clear')}
        icon={ICONS.CLEAR}
        danger
        onConfirm={() => {
          game.clear()
          setClearOpen(false)
        }}
        onCancel={closeClear}
      />

      {/* Its title sits under the celebration badge, so the modal itself has none */}
      <Modal open={resultOpen && game.completed} onClose={closeResult} label={t('result.title')} className="modal-win">
        <LevelComplete
          steps={game.steps.length}
          perfect={game.steps.length <= level.minSteps}
          coinsEarned={game.coinsEarned}
          bonusEarned={game.bonusEarned}
          bonusCoins={level.bonusCoins}
          bonusAvailable={!isPerfect(progress, level)}
          bestSteps={record?.bestSteps}
          minSteps={level.minSteps}
          nextPath={nextPath}
          onTryAgain={handleNewRoute}
        />
      </Modal>
    </main>
  )
}
