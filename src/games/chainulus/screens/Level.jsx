import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useParams } from 'react-router'
import { Link, Navigate } from '../../../shared/router.jsx'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import Modal from '../../../shared/components/Modal.jsx'
import ConfirmModal from '../../../shared/components/ConfirmModal.jsx'
import SettingsMenu from '../../../shared/components/SettingsMenu.jsx'
import GuidesMenu from '../../../shared/components/GuidesMenu.jsx'
import Guide from '../../../shared/guide/Guide.jsx'
import { startGuide, stopStartedGuide, useActiveGuide, useGuideRun } from '../../../shared/guide/guideStore.js'
import { usePageEnter } from '../../../shared/usePageEnter.js'
import { wait } from '../../../shared/animate.js'
import { PAGE_DEPTH, PAGE_ENTER_DURATION } from '../../../shared/constants/motion.js'
import { BASE_PATH, LEVEL_ID_PARAM, levelPath, parseLevelId } from '../constants/routes.js'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { CANCEL_PLACING_KEY, TOOL_ORDER } from '../constants/tools.js'
import { CONFIRM_MOTION } from '../constants/motion.js'
import { PRICE, PURCHASE } from '../constants/shop.js'
import { ACTION_GROUP } from '../constants/actions.js'
import { GUIDE_ID, GUIDE_LEVEL, GUIDE_MENU_ITEM } from '../constants/guides.js'
import { basicGuide, helpGuide, routesGuide, toolsGuide } from '../logic/guides.js'
import { travelToChain } from '../motion/levelMotion.js'
import { getLevel, getNextLevel, getWorlds } from '../logic/worlds.js'
import { coinsBalance, getRecord, isLevelUnlocked, isPerfect, quickMathLeft } from '../logic/progress.js'
import { levelToolIds, placesFor } from '../logic/tools.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import { useLevelGame } from '../logic/useLevelGame.js'
import CoinsBadge from '../components/CoinsBadge.jsx'
import TargetCard from '../components/TargetCard.jsx'
import RouteRow from '../components/RouteRow.jsx'
import Toolbox from '../components/Toolbox.jsx'
import Equation from '../components/Equation.jsx'
import History from '../components/History.jsx'
import LevelComplete from '../components/LevelComplete.jsx'
import HelpRow from '../components/HelpRow.jsx'
import ActionsMenu from '../components/ActionsMenu.jsx'
import ToolOptions from '../components/ToolOptions.jsx'
import HelpOptions, { availableHelpCount, hasUsableHelp } from '../components/HelpOptions.jsx'
import PurchaseModal from '../components/PurchaseModal.jsx'
import QuickMathModal from '../components/QuickMathModal.jsx'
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

/** How many places each tool could still go on (see placesFor in tools.js). */
function toolTargets(tools, numberCount, fixed, powered) {
  return Object.fromEntries(TOOL_ORDER.map((id) => [id, placesFor(tools, id, numberCount, fixed, powered)]))
}

/**
 * The level screen. Phone: one column (target, route, actions, equation, history); the Actions dropdown lists the
 * groups (tools, help), each opening a modal with its options. From 760px: a side column (target, route, tools, help) next to the main one (equation, history).
 * Both the Actions button and the Tools / Help dropdowns are rendered; CSS shows the one that fits the width. History fills the rest of the screen's height.
 *
 * CONFIRM plays in order: the equation folds into its result, the step is added, the result travels into the
 * current value while the step flies into History, and, if the goal was reached, the "Completed" badge pops and
 * the level-complete pop-up celebrates.
 *
 * Paid help (tool uses, the minimum, the first step) asks first in a PurchaseModal. A bought first step is put in
 * the equation (on a new route if the active one has steps) and plays CONFIRM.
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
  // CONFIRM or Undo is animating: further presses are ignored until it's done.
  const busyRef = useRef(false)
  // Solves on this screen, so the target card's "Completed" badge pops for each.
  const [solveCount, setSolveCount] = useState(0)
  // Id of the tool being placed (the player taps a number next), or null. A completed route can't place tools.
  const [placingState, setPlacing] = useState(null)
  const placing = game.completed ? null : placingState
  const stopPlacing = useCallback(() => setPlacing(null), [])
  // The purchase being asked about: { kind, icon, message, affordable, toolId? }, or null.
  const [purchase, setPurchase] = useState(null)
  const closePurchase = useCallback(() => setPurchase(null), [])
  const [quickMathOpen, setQuickMathOpen] = useState(false)
  // A bought first step is in the equation: CONFIRM it once the screen shows it.
  const [autoConfirm, setAutoConfirm] = useState(false)

  // Escape cancels placing a tool, unless it closed a dialog (e.g. the tool's explanation).
  useEffect(() => {
    if (!placing) return
    const handleKey = (e) => e.key === CANCEL_PLACING_KEY && !e.defaultPrevented && setPlacing(null)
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
    // Solved: the result box widens into "Goal achieved" while the step flies into History.
    await Promise.all([
      travelToChain({ value, ...origin, currentBox: equationRef.current.currentBox(), stepEl: historyRef.current?.lastStep() }),
      solved && equationRef.current.expandGoal({ ...origin, value }),
    ])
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

  // Guides: each starts by itself once (basics on level 1, routes on level 2, help on level 3, tools when a tool
  // first shows up), and the
  // Guides menu starts any of them for this level. A started guide ends when the player leaves the level.
  useEffect(() => stopStartedGuide, [])
  const isLevel = ({ worldNo, levelNo }) => level.worldNo === worldNo && level.levelNo === levelNo
  const confirmLabel = t('equation.confirm')
  const guideToolIds = levelToolIds(level)
  const hasTools = guideToolIds.length > 0
  const guideBuilders = {
    [GUIDE_ID.BASIC]: () => basicGuide(level, game, confirmLabel),
    [GUIDE_ID.HELP]: () => helpGuide(game.canRevealMin),
    [GUIDE_ID.ROUTES]: routesGuide,
    ...(hasTools ? { [GUIDE_ID.TOOLS]: () => toolsGuide(guideToolIds) } : {}),
  }
  // The Help and Tools dropdowns are off on a completed route (Help also when none can be used).
  // The tools guide starts once, on the first level with any tool.
  const activeGuide = useActiveGuide([
    { id: GUIDE_ID.BASIC, auto: isLevel(GUIDE_LEVEL.BASIC) && !record },
    { id: GUIDE_ID.ROUTES, auto: isLevel(GUIDE_LEVEL.ROUTES) },
    { id: GUIDE_ID.HELP, auto: isLevel(GUIDE_LEVEL.HELP) && hasUsableHelp(game) },
    ...(hasTools ? [{ id: GUIDE_ID.TOOLS, auto: !game.completed }] : []),
  ])
  const guideRun = useGuideRun()

  /** Starts a guide from the menu; on a completed route it opens a new one, so the equation and dropdowns work. */
  function openGuide(id) {
    setPlacing(null)
    setResultOpen(false)
    if (game.completed) game.newRoute()
    startGuide(id)
  }

  const guideItems = [
    { id: GUIDE_MENU_ITEM.BASIC, label: t('guide.menu.basic'), icon: ICONS.GUIDE, onSelect: () => openGuide(GUIDE_ID.BASIC) },
    { id: GUIDE_MENU_ITEM.ROUTES, label: t('guide.menu.routes'), icon: ICONS.ROUTE, onSelect: () => startGuide(GUIDE_ID.ROUTES) },
    { id: GUIDE_MENU_ITEM.HELP, label: t('guide.menu.help'), icon: ICONS.HELP, onSelect: () => openGuide(GUIDE_ID.HELP) },
    {
      id: GUIDE_MENU_ITEM.TOOLS,
      label: t('guide.menu.tools'),
      icon: ICONS.TOOLS,
      disabled: !hasTools,
      onSelect: () => openGuide(GUIDE_ID.TOOLS),
    },
  ]

  // Runs after the render that shows the bought step, so CONFIRM calculates it.
  useEffect(() => {
    if (!autoConfirm) return
    setAutoConfirm(false)
    handleConfirm()
  })

  /** Asks about buying `kind` (for a tool use, of `toolId`). */
  function askPurchase(kind, toolId = null) {
    if (busyRef.current) return
    const price = t('coins.amount', { count: PRICE[kind] })
    const request = { kind, affordable: game.canAfford(kind) }
    if (kind === PURCHASE.TOOL_USE) {
      setPurchase({ ...request, toolId, icon: ICONS.BUY_USE, message: t('shop.toolUse.confirm', { tool: t(`tools.names.${toolId}`), price }) })
    } else if (kind === PURCHASE.REVEAL_MIN) {
      setPurchase({ ...request, icon: ICONS.REVEAL_MIN, message: t('shop.revealMin.confirm', { price }) })
    } else if (kind === PURCHASE.FIRST_STEP) {
      const key = game.firstStepOnNewRoute ? 'shop.firstStep.confirmNewRoute' : 'shop.firstStep.confirm'
      setPurchase({ ...request, icon: ICONS.FIRST_STEP, message: t(key, { price }) })
    }
  }

  function confirmPurchase() {
    const { kind, toolId } = purchase
    setPurchase(null)
    if (kind === PURCHASE.TOOL_USE) game.buyToolUse(toolId)
    if (kind === PURCHASE.REVEAL_MIN) game.buyRevealMin()
    if (kind === PURCHASE.FIRST_STEP && game.buyFirstStep()) {
      setPlacing(null)
      setResultOpen(false)
      setAutoConfirm(true)
    }
  }

  const { tools } = game.selection
  const targets = toolTargets(tools, game.numberCount, game.fixed, game.powered)
  const togglePlacing = (id) => setPlacing((current) => (current === id ? null : id))
  const canBuyUse = game.canAfford(PURCHASE.TOOL_USE)
  const buyUse = (id) => askPurchase(PURCHASE.TOOL_USE, id)
  const toolIds = levelToolIds(level)

  // Small screens: the groups of the Actions dropdown (see ActionsMenu), each opening a modal with its options.
  const actionGroups = [
    toolIds.length > 0 && {
      id: ACTION_GROUP.TOOLS,
      icon: ICONS.TOOLS,
      label: t('tools.title'),
      meta: t('tools.left', { count: toolIds.reduce((sum, id) => sum + game.usesLeft[id], 0) }),
      disabled: game.completed,
      render: (pick) => (
        <ToolOptions
          level={level}
          usesLeft={game.usesLeft}
          targets={targets}
          placing={placing}
          canBuy={canBuyUse}
          onPick={pick(togglePlacing)}
          onBuyUse={pick(buyUse)}
        />
      ),
    },
    {
      id: ACTION_GROUP.HELP,
      icon: ICONS.HELP,
      label: t('shop.helpLabel'),
      meta: t('shop.available', { count: availableHelpCount(game) }),
      disabled: !hasUsableHelp(game),
      render: (pick) => <HelpOptions game={game} onPick={pick(askPurchase)} />,
    },
  ].filter(Boolean)

  return (
    <main className="level" ref={pageRef}>
      <div className="topbar">
        {/* Small screens hide the label (CSS), so the link keeps its name through aria-label */}
        <Link to={BASE_PATH} className="btn btn-ghost" aria-label={t('level.back')}>
          <FontAwesomeIcon icon={ICONS.BACK} /> <span className="topbar-back-label">{t('level.back')}</span>
        </Link>
        <span className="topbar-spacer" />
        {/* Once the level is solved (on any route), the next level is one tap away (just the arrow on small screens) */}
        {record && nextPath && (
          <Link to={nextPath} className="btn btn-sm btn-primary" aria-label={t('level.next')}>
            <span className="topbar-next-label">{t('level.next')}</span> <FontAwesomeIcon icon={ICONS.NEXT} />
          </Link>
        )}
        <CoinsBadge
          coins={coinsBalance(progress, getWorlds())}
          onClick={() => setQuickMathOpen(true)}
          questionsLeft={quickMathLeft(progress)}
        />
        <GuidesMenu items={guideItems} />
        <SettingsMenu />
      </div>
      <h1 className="sr-only">{t('level.label', { world: level.worldNo, level: level.levelNo })}</h1>

      <div className="level-body">
        <div className="level-side">
          <TargetCard level={level} record={record} solveCount={solveCount} minKnown={game.minKnown} />
          <RouteRow game={game} />
          <div className="side-controls is-wide">
            <Toolbox
              level={level}
              usesLeft={game.usesLeft}
              targets={targets}
              placing={placing}
              onToggle={togglePlacing}
              disabled={game.completed}
              canBuy={canBuyUse}
              onBuyUse={buyUse}
            />
            <HelpRow game={game} onBuy={askPurchase} />
          </div>
          <div className="side-controls is-narrow">
            <ActionsMenu
              groups={actionGroups}
              placing={placing}
              placingLeft={placing ? game.usesLeft[placing] : 0}
              onCancelPlacing={() => setPlacing(null)}
            />
          </div>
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

      <PurchaseModal request={purchase} onConfirm={confirmPurchase} onCancel={closePurchase} />
      <QuickMathModal open={quickMathOpen} onClose={() => setQuickMathOpen(false)} />

      {/* Built when it starts (keyed by id and run), so its steps stay as they were while the player follows them */}
      {activeGuide && (
        <Guide key={`${activeGuide}:${guideRun}`} build={guideBuilders[activeGuide]} startDelay={PAGE_ENTER_DURATION} />
      )}

      {/* Its title sits under the celebration badge, so the modal itself has none. It waits for quick math to close. */}
      <Modal open={resultOpen && game.completed && !quickMathOpen} onClose={closeResult} label={t('result.title')} className="modal-win">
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
