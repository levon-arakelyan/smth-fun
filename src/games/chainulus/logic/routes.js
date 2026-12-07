import { FIRST_ROUTE_NO, ROUTE_ID_PREFIX, ROUTE_NAME_MAX_LENGTH } from '../constants/game.js'
import { MESSAGES } from '../constants/messages.js'
import { defaultSelection } from './equality.js'

/*
 * A level's routes (the player's attempts), as saved:
 *   { activeId, nextNo, list: [route] }
 * route:
 *   { id, no, name, selection: { options: [optionIndex per segment], tools }, steps: [{ from, choices, tools, result }] }
 * (selection `tools` = the placed tools, step `tools` = the tools it used: see tools.js)
 *
 * All functions are pure: they return a NEW object and never change the one passed in.
 * Rules enforced here (not only in the UI):
 *   - a completed route is frozen: no new steps, no undo, no clear, no selection change, no delete
 *   - the last remaining route can't be deleted
 */

const makeRoute = (level, no) => ({
  id: `${ROUTE_ID_PREFIX}${no}`,
  no, // kept so an emptied name can fall back to "Route N"
  name: MESSAGES.ROUTE_DEFAULT_NAME(no),
  selection: defaultSelection(level),
  steps: [],
})

export const createLevelRoutes = (level) => ({
  activeId: makeRoute(level, FIRST_ROUTE_NO).id,
  nextNo: FIRST_ROUTE_NO + 1,
  list: [makeRoute(level, FIRST_ROUTE_NO)],
})

export const getActiveRoute = (levelRoutes) =>
  levelRoutes.list.find((route) => route.id === levelRoutes.activeId) ?? levelRoutes.list[0]

const lastStep = (route) => route.steps.at(-1) ?? null

/** The number the next step starts from. */
export const routeValue = (route, level) => lastStep(route)?.result ?? level.start

export const isRouteCompleted = (route, level) => lastStep(route)?.result === level.goal

/** Applies `change(route)` to the route with `id` (unless it's frozen and `allowFrozen` is false). */
function updateRoute(levelRoutes, level, id, change, allowFrozen = false) {
  return {
    ...levelRoutes,
    list: levelRoutes.list.map((route) => {
      if (route.id !== id) return route
      if (!allowFrozen && isRouteCompleted(route, level)) return route
      return { ...route, ...change(route) }
    }),
  }
}

const updateActive = (levelRoutes, level, change) => updateRoute(levelRoutes, level, levelRoutes.activeId, change)

// ---------- Route list ----------

export function addRoute(levelRoutes, level) {
  const route = makeRoute(level, levelRoutes.nextNo)
  return { activeId: route.id, nextNo: levelRoutes.nextNo + 1, list: [...levelRoutes.list, route] }
}

export function setActiveRoute(levelRoutes, id) {
  return levelRoutes.list.some((route) => route.id === id) ? { ...levelRoutes, activeId: id } : levelRoutes
}

/** Trimmed, at most ROUTE_NAME_MAX_LENGTH characters; an empty name goes back to "Route N". */
export function renameRoute(levelRoutes, level, id, name) {
  const clean = name.trim().slice(0, ROUTE_NAME_MAX_LENGTH)
  return updateRoute(levelRoutes, level, id, (route) => ({ name: clean || MESSAGES.ROUTE_DEFAULT_NAME(route.no) }), true)
}

export const canDeleteRoute = (levelRoutes, level, route) =>
  levelRoutes.list.length > 1 && !isRouteCompleted(route, level)

export function deleteRoute(levelRoutes, level, id) {
  const route = levelRoutes.list.find((r) => r.id === id)
  if (!route || !canDeleteRoute(levelRoutes, level, route)) return levelRoutes
  const list = levelRoutes.list.filter((r) => r.id !== id)
  // If the active route was deleted, switch to the last remaining one.
  const activeId = levelRoutes.activeId === id ? list.at(-1).id : levelRoutes.activeId
  return { ...levelRoutes, activeId, list }
}

// ---------- Active route ----------

export const setSelection = (levelRoutes, level, selection) => updateActive(levelRoutes, level, () => ({ selection }))

export const pushStep = (levelRoutes, level, step) =>
  updateActive(levelRoutes, level, (route) => ({ steps: [...route.steps, step] }))

export const popStep = (levelRoutes, level) =>
  updateActive(levelRoutes, level, (route) => ({ steps: route.steps.slice(0, -1) }))

/** Clear: removes all steps and resets the choices to the first options. */
export const clearSteps = (levelRoutes, level) =>
  updateActive(levelRoutes, level, () => ({ steps: [], selection: defaultSelection(level) }))
