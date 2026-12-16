import { useSyncExternalStore } from 'react'
import { loadJSON, saveJSON } from '../storage.js'
import { GUIDES_STORAGE_KEY } from '../constants/storage.js'

/*
 * Which guide runs. Guides the player finished or skipped are saved, so they don't start by themselves again.
 * A guide the player started (from a Guides menu) lives only until it ends or its screen closes.
 */

const saved = loadJSON(GUIDES_STORAGE_KEY, [])
const done = new Set(Array.isArray(saved) ? saved : [])
let started = null
// Counts the player's starts, so starting the guide that already runs restarts it (see useGuideRun).
let run = 0
const listeners = new Set()

const emit = () => listeners.forEach((listener) => listener())

/** The guide ended (finished or skipped): it, and the guides it covers (`alsoDone`), won't start by themselves again. */
export function finishGuide(id, alsoDone = []) {
  if (started === id) started = null
  ;[id, ...alsoDone].forEach((doneId) => done.add(doneId))
  saveJSON(GUIDES_STORAGE_KEY, [...done])
  emit()
}

/** The player asked for this guide: it runs now, in place of any other. */
export function startGuide(id) {
  started = id
  run += 1
  emit()
}

/** Forget the guide the player started (its screen closed); call on leaving the screen. */
export function stopStartedGuide() {
  if (started === null) return
  started = null
  emit()
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Goes up with every startGuide: put it in the Guide's key along with the id, so a new start restarts it. */
const currentRun = () => run
// The third argument is for prerendering (see entry-server.jsx): the same as in the browser.
export const useGuideRun = () => useSyncExternalStore(subscribe, currentRun, currentRun)

/**
 * Which of a screen's guides runs now, or null: the one the player started, else the first that may start by
 * itself (`auto`) and isn't done yet.
 *
 *   candidates  [{ id, auto }]
 */
export function useActiveGuide(candidates) {
  const active = () => {
    if (started !== null && candidates.some(({ id }) => id === started)) return started
    return candidates.find(({ id, auto }) => auto && !done.has(id))?.id ?? null
  }
  return useSyncExternalStore(subscribe, active, active)
}
