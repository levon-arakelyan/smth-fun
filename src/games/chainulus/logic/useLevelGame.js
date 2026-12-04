import { useState } from 'react'
import { useProgress } from './ProgressContext.jsx'
import { getLevelRoutes, isPerfect } from './progress.js'
import { choicesFor, evaluate, sanitizeSelection } from './equality.js'
import * as RouteLogic from './routes.js'

/**
 * Everything the level screen needs: the active route's state plus all player actions.
 * State lives in the progress context, so every change is saved immediately.
 */
export function useLevelGame(level) {
  const { progress, solveLevel, updateLevelRoutes } = useProgress()
  // Set only for the solve that just happened (to show "+bonus" once, not when revisiting a route).
  const [justSolved, setJustSolved] = useState(null)

  const levelRoutes = getLevelRoutes(progress, level)
  const activeRoute = RouteLogic.getActiveRoute(levelRoutes)
  const currentValue = RouteLogic.routeValue(activeRoute, level)
  const completed = RouteLogic.isRouteCompleted(activeRoute, level)
  const selection = sanitizeSelection(level, activeRoute.selection)
  const choices = choicesFor(level, selection)
  const preview = evaluate(currentValue, choices)
  const steps = activeRoute.steps

  const update = (updater) => updateLevelRoutes(level, updater)

  function select(segmentIndex, optionIndex) {
    const next = selection.map((index, i) => (i === segmentIndex ? optionIndex : index))
    update((lr) => RouteLogic.setSelection(lr, level, next))
  }

  /** Applies the current equation as a new step. Returns true if this step solved the level. */
  function calculate() {
    if (completed || 'error' in preview) return false
    const step = { from: currentValue, choices, result: preview.value }
    update((lr) => RouteLogic.pushStep(lr, level, step))

    if (step.result !== level.goal) return false
    const stepCount = steps.length + 1
    const bonusEarned = stepCount <= level.minSteps && !isPerfect(progress, level)
    solveLevel(level.id, stepCount)
    setJustSolved({ routeId: activeRoute.id, bonusEarned })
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
    canRestart: !completed && steps.length > 0,
    bonusEarned: justSolved?.routeId === activeRoute.id && justSolved.bonusEarned,

    select,
    calculate,
    undo: () => update((lr) => RouteLogic.popStep(lr, level)),
    restart: () => update((lr) => RouteLogic.clearSteps(lr, level)),
    newRoute: () => update((lr) => RouteLogic.addRoute(lr, level)),
    switchRoute: (id) => update((lr) => RouteLogic.setActiveRoute(lr, id)),
    renameRoute: (id, name) => update((lr) => RouteLogic.renameRoute(lr, level, id, name)),
    deleteRoute: (id) => update((lr) => RouteLogic.deleteRoute(lr, level, id)),
    canDeleteRoute: (route) => RouteLogic.canDeleteRoute(levelRoutes, level, route),
    isRouteCompleted: (route) => RouteLogic.isRouteCompleted(route, level),
  }
}
