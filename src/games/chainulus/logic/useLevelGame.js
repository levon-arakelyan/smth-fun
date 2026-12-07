import { useState } from 'react'
import { useProgress } from './ProgressContext.jsx'
import { getLevelRoutes, getRecord, isPerfect } from './progress.js'
import { choicesFor, evaluate, numberSegments, sanitizeSelection } from './equality.js'
import * as Tools from './tools.js'
import * as RouteLogic from './routes.js'
import { TOOL } from '../constants/tools.js'

/**
 * Everything the level screen needs: the active route's state plus all player actions.
 * State lives in the progress context, so every change is saved immediately.
 */
export function useLevelGame(level) {
  const { progress, solveLevel, updateLevelRoutes } = useProgress()
  // Set only for the solve that just happened (to show what it earned once, not when revisiting a route).
  const [justSolved, setJustSolved] = useState(null)

  const levelRoutes = getLevelRoutes(progress, level)
  const activeRoute = RouteLogic.getActiveRoute(levelRoutes)
  const currentValue = RouteLogic.routeValue(activeRoute, level)
  const completed = RouteLogic.isRouteCompleted(activeRoute, level)
  const selection = sanitizeSelection(level, activeRoute.selection)
  const choices = choicesFor(level, selection)
  const steps = activeRoute.steps
  const applied = level.tools ? Tools.applyTools(level, selection.tools) : Tools.NO_TOOLS
  const preview = evaluate(currentValue, level, choices, applied)
  const numberCount = numberSegments(level.equality).length

  const update = (updater) => updateLevelRoutes(level, updater)

  function select(segmentIndex, optionIndex) {
    const options = selection.options.map((index, i) => (i === segmentIndex ? optionIndex : index))
    update((lr) => RouteLogic.setSelection(lr, level, { ...selection, options }))
  }

  /** Changes the placed tools with `change(tools)` (a function from tools.js). */
  function changeTools(change) {
    update((lr) => RouteLogic.setSelection(lr, level, { ...selection, tools: change(selection.tools) }))
  }

  const usesLeft = Object.fromEntries(
    Tools.levelToolIds(level).map((id) => [id, Tools.usesLeft(level, steps, selection.tools, id)]),
  )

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
    numberCount,
    placeRoot: (number) => usesLeft[TOOL.ROOT] > 0 && changeTools((t) => Tools.placeRoot(t, number)),
    resizeRoot: (from, to) => changeTools((t) => Tools.resizeRoot(t, from, to, numberCount)),
    removeRoot: (from) => changeTools((t) => Tools.removeRoot(t, from)),
    placePower: (number) => usesLeft[TOOL.POWER] > 0 && changeTools((t) => Tools.placePower(t, number)),
    setPowerExponent: (number, index) => changeTools((t) => Tools.setPowerExponent(t, number, index)),
    removePower: (number) => changeTools((t) => Tools.removePower(t, number)),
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
