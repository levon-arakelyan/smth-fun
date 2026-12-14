import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { loadJSON, saveJSON } from '../../../shared/storage.js'
import { PROGRESS_STORAGE_KEY } from '../constants/storage.js'
import {
  EMPTY_PROGRESS,
  describeSolve,
  finishBossFight,
  finishQuickMath,
  getLevelRoutes,
  normalizeProgress,
  recordSolve,
  settleAbandonedFight,
  settleAbandonedQuickMath,
  startBossFight,
  startQuickMath,
} from './progress.js'
import { getWorlds } from './worlds.js'

const ProgressContext = createContext(null)

/** The saved progress. A boss fight or quick math question still in progress was left by closing or reloading the game: lost. */
function loadProgress() {
  const saved = normalizeProgress(loadJSON(PROGRESS_STORAGE_KEY, EMPTY_PROGRESS))
  return settleAbandonedQuickMath(settleAbandonedFight(saved, getWorlds()), getWorlds())
}

/** `solve`, plus the worlds completed by earlier solves the Worlds page hasn't celebrated yet. */
const withPendingWorlds = (pending, solve) => ({
  ...solve,
  completedWorldNos: [...new Set([...(pending?.completedWorldNos ?? []), ...solve.completedWorldNos])],
})

/**
 * Holds Chainulus progress, shared by all its screens, and saves it on every change.
 * `lastSolve` (not saved) is what the latest solve or first boss win changed (see describeSolve), so the Worlds page
 * can celebrate it once; the page clears it with `clearLastSolve`.
 */
export function ProgressProvider({ children }) {
  const [progress, setProgress] = useState(loadProgress)
  const [lastSolve, setLastSolve] = useState(null)
  const progressRef = useRef(progress)

  useEffect(() => {
    progressRef.current = progress
    saveJSON(PROGRESS_STORAGE_KEY, progress)
  }, [progress])

  const solveLevel = useCallback((levelId, steps) => {
    // A solve only changes `levels`, which is all describeSolve reads, so the latest saved state is a safe "before".
    const before = progressRef.current
    const solve = describeSolve(before, recordSolve(before, levelId, steps), getWorlds())
    setLastSolve((pending) => withPendingWorlds(pending, solve))
    // Functional update: the same click also updates the route, and that must not be lost.
    setProgress((p) => recordSolve(p, levelId, steps))
  }, [])

  const clearLastSolve = useCallback(() => setLastSolve(null), [])

  /** Applies `updater(levelRoutes)` to a level's routes (creating "Route 1" on first use). */
  const updateLevelRoutes = useCallback(
    (level, updater) =>
      setProgress((p) => ({ ...p, routes: { ...p.routes, [level.id]: updater(getLevelRoutes(p, level)) } })),
    [],
  )

  /** Applies a purchase: `buy(progress, ...args)`, one of the `buy*` functions in shop.js. */
  const purchase = useCallback((buy, ...args) => setProgress((p) => buy(p, ...args)), [])

  /** A boss fight starts (see startBossFight in progress.js). */
  const beginBossFight = useCallback(() => setProgress(startBossFight), [])

  /** The boss fight in progress ends, won or lost, with its coins. */
  const endBossFight = useCallback((won) => {
    const before = progressRef.current
    if (won && !before.boss.defeated) {
      const solve = describeSolve(before, finishBossFight(before, getWorlds(), won), getWorlds())
      setLastSolve((pending) => withPendingWorlds(pending, solve))
    }
    setProgress((p) => finishBossFight(p, getWorlds(), won))
  }, [])

  /** A quick math question is asked (see startQuickMath in progress.js). */
  const beginQuickMath = useCallback(() => setProgress((p) => startQuickMath(p, getWorlds())), [])

  /** The quick math question in progress ends, right or wrong, with its coins. */
  const endQuickMath = useCallback((won) => setProgress((p) => finishQuickMath(p, getWorlds(), won)), [])

  return (
    <ProgressContext.Provider
      value={{
        progress,
        solveLevel,
        updateLevelRoutes,
        purchase,
        lastSolve,
        clearLastSolve,
        beginBossFight,
        endBossFight,
        beginQuickMath,
        endQuickMath,
      }}
    >
      {children}
    </ProgressContext.Provider>
  )
}

export function useProgress() {
  const value = useContext(ProgressContext)
  if (!value) throw new Error('useProgress must be used inside <ProgressProvider>')
  return value
}
