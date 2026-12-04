import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { loadJSON, saveJSON } from '../../../shared/storage.js'
import { PROGRESS_STORAGE_KEY } from '../constants/storage.js'
import { EMPTY_PROGRESS, getLevelRoutes, normalizeProgress, recordSolve } from './progress.js'

const ProgressContext = createContext(null)

/** Holds Chainulus progress, shared by all its screens, and saves it on every change. */
export function ProgressProvider({ children }) {
  const [progress, setProgress] = useState(() => normalizeProgress(loadJSON(PROGRESS_STORAGE_KEY, EMPTY_PROGRESS)))

  useEffect(() => saveJSON(PROGRESS_STORAGE_KEY, progress), [progress])

  const solveLevel = useCallback((levelId, steps) => setProgress((p) => recordSolve(p, levelId, steps)), [])

  /** Applies `updater(levelRoutes)` to a level's routes (creating "Route 1" on first use). */
  const updateLevelRoutes = useCallback(
    (level, updater) =>
      setProgress((p) => ({ ...p, routes: { ...p.routes, [level.id]: updater(getLevelRoutes(p, level)) } })),
    [],
  )

  return (
    <ProgressContext.Provider value={{ progress, solveLevel, updateLevelRoutes }}>{children}</ProgressContext.Provider>
  )
}

export function useProgress() {
  const value = useContext(ProgressContext)
  if (!value) throw new Error('useProgress must be used inside <ProgressProvider>')
  return value
}
