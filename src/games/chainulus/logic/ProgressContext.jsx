import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { loadJSON, saveJSON } from '../../../shared/storage.js'
import { PROGRESS_STORAGE_KEY } from '../constants/storage.js'
import { EMPTY_PROGRESS, recordSolve } from './progress.js'

const ProgressContext = createContext(null)

/** Holds Chainulus progress, shared by all its screens, and saves it on every change. */
export function ProgressProvider({ children }) {
  const [progress, setProgress] = useState(() => loadJSON(PROGRESS_STORAGE_KEY, EMPTY_PROGRESS))

  useEffect(() => saveJSON(PROGRESS_STORAGE_KEY, progress), [progress])

  const solveLevel = useCallback((levelId, steps) => setProgress((p) => recordSolve(p, levelId, steps)), [])

  return <ProgressContext.Provider value={{ progress, solveLevel }}>{children}</ProgressContext.Provider>
}

export function useProgress() {
  const value = useContext(ProgressContext)
  if (!value) throw new Error('useProgress must be used inside <ProgressProvider>')
  return value
}
