import { useState } from 'react'
import { useProgress } from './ProgressContext.jsx'
import { extraUsesOf, getLevelRoutes, getRecord, isMinKnown, isPerfect } from './progress.js'
import { choicesFor, evaluate, numberSegments, sanitizeSelection } from './equality.js'
import * as Tools from './tools.js'
import * as RouteLogic from './routes.js'
import * as Shop from './shop.js'
import { findNextMove } from './solver.js'
import { TOOL, TOOL_ORDER } from '../constants/tools.js'
import { AUTO_STEP_PLAN, SOLVER_GAVE_UP } from '../constants/solver.js'
import { PURCHASE } from '../constants/shop.js'

/**
 * Everything the level screen needs: the active route's state plus all player actions.
 * State lives in the progress context, so every change is saved immediately.
 */
export function useLevelGame(level) {
  const { progress, solveLevel, updateLevelRoutes, purchase } = useProgress()
  // Set only for the solve that just happened (to show what it earned once, not when revisiting a route).
  const [justSolved, setJustSolved] = useState(null)

  const levelRoutes = getLevelRoutes(progress, level)
  const activeRoute = RouteLogic.getActiveRoute(levelRoutes)
  const currentValue = RouteLogic.routeValue(activeRoute, level)
  const completed = RouteLogic.isRouteCompleted(activeRoute, level)
  const selection = sanitizeSelection(level, activeRoute.selection)
  const choices = choicesFor(level, selection)
  const steps = activeRoute.steps
  const applied = level.tools ? Tools.applyTools(selection.tools) : Tools.NO_TOOLS
  const preview = evaluate(currentValue, level, choices, applied)
  const numberCount = numberSegments(level.equality).length
  // The level's own tools: always there, the player's ones can't overlap them
  const fixed = Tools.fixedToolsOf(level)
  // Numbers with a power: a range ending on one can take it (see tools.js)
  const powered = Tools.poweredNumbers(level)

  const update = (updater) => updateLevelRoutes(level, updater)

  function select(segmentIndex, optionIndex) {
    const options = selection.options.map((index, i) => (i === segmentIndex ? optionIndex : index))
    update((lr) => RouteLogic.setSelection(lr, level, { ...selection, options }))
  }

  /** Changes the placed tools with `change(tools)` (a function from tools.js). */
  function changeTools(change) {
    update((lr) => RouteLogic.setSelection(lr, level, { ...selection, tools: change(selection.tools) }))
  }

  const toolIds = Tools.levelToolIds(level)
  /** Uses of each tool left on the route, not counting the ones placed now unless `placed` is given. */
  const usesLeftWith = (routeSteps, placed) =>
    Object.fromEntries(toolIds.map((id) => [id, Tools.usesLeft(level, routeSteps, placed, id, extraUsesOf(progress, level.id, id))]))
  const usesLeft = usesLeftWith(steps, selection.tools)

  /**
   * What an auto step would do now: { type: AUTO_STEP_PLAN.*, move } (move: the selection to calculate).
   * From the current value if the goal can still be reached from it (with the tool uses left), else from the
   * start on a new route.
   */
  function planAutoStep() {
    const solverUses = (left) => Object.fromEntries(TOOL_ORDER.map((id) => [id, left[id] ?? 0]))
    const here = findNextMove(level, currentValue, solverUses(usesLeftWith(steps, Tools.NO_TOOLS)))
    if (here === SOLVER_GAVE_UP) return { type: AUTO_STEP_PLAN.NONE }
    if (here !== null) return { type: AUTO_STEP_PLAN.NEXT, move: here.move }
    const fresh = findNextMove(level, level.start, solverUses(usesLeftWith([], Tools.NO_TOOLS)))
    if (fresh === SOLVER_GAVE_UP || fresh === null) return { type: AUTO_STEP_PLAN.NONE }
    return { type: AUTO_STEP_PLAN.NEW_ROUTE, move: fresh.move }
  }

  /** Pays for the auto step and puts its move in the equation (on a new route if planned so); CONFIRM follows. */
  function buyAutoStep(plan) {
    if (completed || plan.type === AUTO_STEP_PLAN.NONE || !Shop.canAfford(progress, PURCHASE.AUTO_STEP)) return false
    purchase(Shop.buyAutoStep)
    update((lr) => {
      const routes = plan.type === AUTO_STEP_PLAN.NEW_ROUTE ? RouteLogic.addRoute(lr, level) : lr
      return RouteLogic.setSelection(routes, level, plan.move)
    })
    return true
  }

  /** Applies the current equation as a new step. Returns true if this step solved the level. */
  function calculate() {
    if (completed || 'error' in preview) return false
    const step = { from: currentValue, choices, tools: applied, result: preview.value }
    // The placed tools are spent: the next step starts without them.
    update((lr) => RouteLogic.setSelection(RouteLogic.pushStep(lr, level, step), level, { ...selection, tools: Tools.NO_TOOLS }))

    if (step.result !== level.goal) return false
    const stepCount = steps.length + 1
    const bonusEarned = stepCount <= level.minSteps && !isPerfect(progress, level)
    // The level's coins come with its first solve only.
    const coinsEarned = getRecord(progress, level.id) ? 0 : level.coins
    solveLevel(level.id, stepCount)
    setJustSolved({ routeId: activeRoute.id, bonusEarned, coinsEarned })
    return true
  }

  return {
    levelRoutes,
    activeRoute,
    currentValue,
    selection,
    preview,
    steps,
    completed,
    canCalculate: !completed && !('error' in preview),
    canUndo: !completed && steps.length > 0,
    canClear: !completed && steps.length > 0,
    bonusEarned: justSolved?.routeId === activeRoute.id && justSolved.bonusEarned,
    coinsEarned: justSolved?.routeId === activeRoute.id ? justSolved.coinsEarned : 0,

    select,
    usesLeft,
    minKnown: isMinKnown(progress, level),
    canAfford: (kind) => Shop.canAfford(progress, kind),
    canRevealMin: Shop.canRevealMin(progress, level),
    buyToolUse: (id) => purchase(Shop.buyToolUse, level, id),
    buyRevealMin: () => purchase(Shop.buyRevealMin, level),
    planAutoStep,
    buyAutoStep,
    numberCount,
    fixed,
    powered,
    // Ranges: a square root, parentheses or an absolute value (`tool`), known by their first and last numbers
    placeRange: (tool, number) => usesLeft[tool] > 0 && changeTools((t) => Tools.placeRange(t, tool, number, numberCount, fixed)),
    resizeRange: (tool, from, to, end) => changeTools((t) => Tools.resizeRange(t, tool, from, to, end, numberCount, fixed, powered)),
    moveRangeStart: (tool, from, to, newFrom) => changeTools((t) => Tools.moveRangeStart(t, tool, from, to, newFrom, fixed)),
    removeRange: (tool, from, to) => changeTools((t) => Tools.removeRange(t, tool, from, to)),
    // `target`: a number, a number's power, a range or a range's power (see factTargets in tools.js)
    placeFact: (target) => usesLeft[TOOL.FACT] > 0 && changeTools((t) => Tools.placeFact(t, target, numberCount, fixed, powered)),
    removeFact: (target) => changeTools((t) => Tools.removeFact(t, target)),
    calculate,
    undo: () => update((lr) => RouteLogic.popStep(lr, level)),
    clear: () => update((lr) => RouteLogic.clearSteps(lr, level)),
    newRoute: () => update((lr) => RouteLogic.addRoute(lr, level)),
    switchRoute: (id) => update((lr) => RouteLogic.setActiveRoute(lr, id)),
    renameRoute: (id, name) => update((lr) => RouteLogic.renameRoute(lr, level, id, name)),
    deleteRoute: (id) => update((lr) => RouteLogic.deleteRoute(lr, level, id)),
    canDeleteRoute: (route) => RouteLogic.canDeleteRoute(levelRoutes, level, route),
    isRouteCompleted: (route) => RouteLogic.isRouteCompleted(route, level),
  }
}
