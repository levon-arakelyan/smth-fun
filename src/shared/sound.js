import { useEffect, useState, useSyncExternalStore } from 'react'
import { loadJSON, saveJSON } from './storage.js'
import { LEGACY_MUSIC_STORAGE_KEY, SOUND_STORAGE_KEY } from './constants/storage.js'
import { CLICK_SOUND, MS_PER_SECOND, MUSIC_TRACKS, SOUND, SOUND_EFFECTS } from './constants/audio.js'

/*
 * All the app's sound: music and sound effects, under one on/off switch, each with its own volume (Settings → Sounds).
 * It's on by default (SOUND.DEFAULT_ON) but browsers block sound until the player interacts, so it starts on their
 * first click, tap or key press. It fades in and out, goes quiet while the tab is hidden, and the player's settings
 * are saved.
 *
 * Music: MAIN plays everywhere; a screen can ask for another track while it's open (useMusicTrack). The player outlives
 * the pages, so music keeps playing across them. A track is only downloaded once it's about to play. Each track streams
 * from an <audio> element; its loudness goes through Web Audio (iOS ignores an <audio> element's own volume, a gain
 * node works everywhere).
 * Sound effects (playSound): short files, downloaded at startup and decoded once sound is allowed, so they play at
 * once and may overlap.
 *
 *   track <audio> → track gain (0 ↔ its level) → music gain (music volume) → duck (1, lower under a ducking effect) ─┐
 *   effect buffer → effect gain (its level) → sounds gain (sounds volume) ──────────────────────────────────────┴→
 *     master (1, 0 when off) → speakers
 */

const clampVolume = (value, fallback) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback)

/** The saved settings, or the older music-only ones carried over (their volume was the music's). */
function loadSettings() {
  const saved = loadJSON(SOUND_STORAGE_KEY, null) ?? loadJSON(LEGACY_MUSIC_STORAGE_KEY, null)
  return {
    on: typeof saved?.on === 'boolean' ? saved.on : SOUND.DEFAULT_ON,
    musicVolume: clampVolume(saved?.musicVolume ?? saved?.volume, SOUND.DEFAULT_MUSIC_VOLUME),
    soundsVolume: clampVolume(saved?.soundsVolume, SOUND.DEFAULT_SOUNDS_VOLUME),
  }
}

const listeners = new Set()
let settings = loadSettings()

/** Created on the first interaction (an AudioContext made earlier starts suspended). */
let context = null
let master = null
let musicBus = null
let musicDuck = null
/** When the music comes back up after ducking effects (performance.now() time), and the timer that does it. */
let duckUntil = 0
let duckTimer = null
let soundsBus = null
/** Sound effect id → its file's bytes (a Promise), downloaded at startup. */
const effectFiles = new Map()
/** Sound effect id → its decoded AudioBuffer (a Promise), once sound is allowed. */
const effectBuffers = new Map()
/** Track id → { track, audio, gain }, made the first time the track plays. */
const players = new Map()
/** Gain node → the timer of its ramp's `done`. */
const rampTimers = new Map()
/** Player → the animation frame of its slowdown (see slowDown). */
const slowFrames = new Map()
/** A track waiting out the silence before it starts, after a track change: { id, timer }, or null. */
let pendingStart = null
/** Open screens' track requests, newest last: the newest wins (see useMusicTrack). */
let requests = []

const isRunning = () => context?.state === 'running'
const shouldPlay = () => settings.on && isRunning() && !document.hidden
const activeRequest = () => requests.at(-1) ?? null
const activeTrack = () => activeRequest()?.track ?? MUSIC_TRACKS.MAIN
const isSilence = (track) => !track.src

/** Ramps `node`'s gain from where it is now to `target` over `duration` ms, then calls `done`. Cancels its ramp running. */
function rampTo(node, target, duration, done) {
  clearTimeout(rampTimers.get(node))
  const param = node.gain
  const now = context.currentTime
  // Start the new ramp from where the old one got to. (Not cancelAndHoldAtTime: Chrome holds a wrong value with it
  // once an earlier ramp has ended, and the fade then starts from almost nothing.)
  const current = param.value
  param.cancelScheduledValues(now)
  param.setValueAtTime(current, now)
  param.linearRampToValueAtTime(target, now + duration / MS_PER_SECOND)
  if (done) rampTimers.set(node, setTimeout(done, duration))
}

function setup() {
  const AudioContext = window.AudioContext ?? window.webkitAudioContext
  if (!AudioContext) return
  context = new AudioContext()
  master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)
  musicBus = context.createGain()
  musicBus.gain.value = settings.musicVolume
  musicDuck = context.createGain()
  musicBus.connect(musicDuck).connect(master)
  soundsBus = context.createGain()
  soundsBus.gain.value = settings.soundsVolume
  soundsBus.connect(master)
  Object.values(SOUND_EFFECTS).forEach((effect) => decodeEffect(effect).catch(() => {}))
}

/** Downloads a sound effect's file (once). */
function downloadEffect(effect) {
  if (!effectFiles.has(effect.id)) {
    const download = fetch(effect.src).then((response) =>
      response.ok ? response.arrayBuffer() : Promise.reject(new Error(response.statusText)),
    )
    effectFiles.set(effect.id, download)
  }
  return effectFiles.get(effect.id)
}

/**
 * The sound effect, decoded (a Promise; once). A missing or broken file rejects, and is tried again the next time
 * it's played: stay silent meanwhile, the game works without it.
 */
function decodeEffect(effect) {
  if (!effectBuffers.has(effect.id)) {
    const decoding = downloadEffect(effect)
      .then((data) => context.decodeAudioData(data))
      .catch((error) => {
        effectFiles.delete(effect.id)
        effectBuffers.delete(effect.id)
        throw error
      })
    effectBuffers.set(effect.id, decoding)
  }
  return effectBuffers.get(effect.id)
}

/** The track's player, made on first use (that's when its file starts downloading). */
function playerOf(track) {
  if (!players.has(track.id)) {
    const audio = new Audio(track.src)
    audio.loop = true
    const gain = context.createGain()
    gain.gain.value = 0
    context.createMediaElementSource(audio).connect(gain).connect(musicBus)
    players.set(track.id, { track, audio, gain })
  }
  return players.get(track.id)
}

/**
 * Slows the player down from its current speed to `endRate` over `duration` ms, its pitch dropping with it (a
 * "tape stop"). Speed is a property of the <audio> element, not of Web Audio, so it's stepped every frame.
 */
function slowDown(player, endRate, duration) {
  cancelAnimationFrame(slowFrames.get(player))
  const { audio } = player
  audio.preservesPitch = false
  audio.webkitPreservesPitch = false
  const from = audio.playbackRate
  const start = performance.now()
  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration)
    audio.playbackRate = from + (endRate - from) * progress
    if (progress < 1) slowFrames.set(player, requestAnimationFrame(step))
  }
  slowFrames.set(player, requestAnimationFrame(step))
}

/** Back to normal speed and pitch (after a slowdown). */
function resetSpeed(player) {
  cancelAnimationFrame(slowFrames.get(player))
  player.audio.playbackRate = 1
  player.audio.preservesPitch = true
  player.audio.webkitPreservesPitch = true
}

function pausePlayer(player) {
  player.audio.pause()
  resetSpeed(player)
}

/** Fades a playing track out (with `outro`: its length and a slowdown, see MUSIC_OUTROS), then pauses it. */
function fadeOut(player, outro) {
  const duration = outro?.duration ?? SOUND.FADE
  if (outro) slowDown(player, outro.endRate, duration)
  // Paused once faded out, unless it became the active track again meanwhile
  rampTo(player.gain, 0, duration, () => {
    if (activeTrack().id !== player.track.id) pausePlayer(player)
  })
}

/** Starts the track's <audio> if it's paused. */
function playAudio(player) {
  const { audio } = player
  if (!audio.paused) return
  resetSpeed(player)
  // An <audio> whose file failed to load (missing, network error) never tries again by itself: fetch it anew.
  if (audio.error) audio.load()
  // No file yet, or the browser refused without an interaction: stay silent (the game works without it) and try
  // again on the next one.
  audio.play().catch(armUnlock)
}

function cancelPendingStart() {
  clearTimeout(pendingStart?.timer)
  pendingStart = null
}

/** Starts the active track (if it's still the one to play) and fades it in. */
function fadeInActive() {
  pendingStart = null
  if (!shouldPlay() || isSilence(activeTrack())) return
  const active = playerOf(activeTrack())
  playAudio(active)
  rampTo(active.gain, active.track.level, SOUND.FADE)
}

/**
 * Plays the active track or stops everything, to match the current state. On a track change the old one fades out,
 * then SOUND.SWITCH_GAP of silence, then the new one fades in.
 */
function sync() {
  if (!context) return
  if (!shouldPlay()) {
    cancelPendingStart()
    if (document.hidden) {
      // Hidden: stop at once (timers are slowed down in hidden tabs)
      rampTo(master, 0, 0)
      players.forEach(pausePlayer)
      return
    }
    // Paused once faded out, unless it was turned back on meanwhile
    rampTo(master, 0, SOUND.FADE, () => {
      if (!shouldPlay()) players.forEach(pausePlayer)
    })
    return
  }
  rampTo(master, 1, SOUND.FADE)
  const track = activeTrack()
  const silence = isSilence(track)
  const active = silence ? null : playerOf(track)
  const others = [...players.values()].filter((player) => player !== active && !player.audio.paused)
  // Silence may ask for its own way of ending the music (e.g. the defeat "tape stop")
  others.forEach((player) => fadeOut(player, silence ? activeRequest()?.outro : null))

  if (silence) {
    cancelPendingStart()
  } else if (!active.audio.paused) {
    // Already playing (or was fading out, and is wanted again): bring it back, no silence
    cancelPendingStart()
    resetSpeed(active)
    rampTo(active.gain, active.track.level, SOUND.FADE)
  } else if (others.length > 0) {
    // A track change: wait for the old one to fade out, then the silence (unless this track is already waiting)
    if (pendingStart?.id === active.track.id) return
    cancelPendingStart()
    pendingStart = { id: active.track.id, timer: setTimeout(fadeInActive, SOUND.FADE + SOUND.SWITCH_GAP) }
  } else {
    // Nothing was playing (the first start, music turned on, back on the tab): start at once
    cancelPendingStart()
    fadeInActive()
  }
}

const armUnlock = () => SOUND.UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, unlock, true))
const disarmUnlock = () => SOUND.UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, unlock, true))

/**
 * Runs inside the player's interaction, where the browser allows sound: sets up the audio (once) and wakes it.
 * Keeps listening until the sound is really running (iOS refuses some events, and may suspend it again later).
 */
function unlock() {
  if (!context) setup()
  if (!context) return disarmUnlock()
  if (isRunning()) {
    disarmUnlock()
    return sync()
  }
  // play() must start in the interaction too, so it's called now; the gains stay at 0 until the context runs.
  if (settings.on && !isSilence(activeTrack())) playAudio(playerOf(activeTrack()))
  context
    .resume()
    .then(() => {
      if (isRunning()) disarmUnlock()
      sync()
    })
    .catch(() => {})
}

/** Back on the tab: the system may have suspended the audio meanwhile (iOS), then it waits for an interaction again. */
function handleVisibility() {
  if (!context) return
  if (!document.hidden && !isRunning()) {
    armUnlock()
    context.resume().then(sync).catch(() => {})
    return
  }
  sync()
}

/** A click on anything button-like plays the click sound, unless it (or what it's in) opts out. */
function handleClick(e) {
  const target = e.target instanceof Element ? e.target.closest(CLICK_SOUND.TARGETS) : null
  if (!target || target.closest(`[${CLICK_SOUND.OPT_OUT}]`)) return
  playSound(SOUND_EFFECTS.CLICK)
}

/** Call once at startup: waits for the first interaction, follows the tab's visibility, and clicks buttons. */
export function initSound() {
  armUnlock()
  // Capture: it clicks even if the button's own handler stops the event
  document.addEventListener('click', handleClick, true)
  // Small files: fetched now, so the first effect isn't late (decoding needs the AudioContext, made on the first
  // interaction)
  if (settings.on) Object.values(SOUND_EFFECTS).forEach((effect) => downloadEffect(effect).catch(() => {}))
  document.addEventListener('visibilitychange', handleVisibility)
}

function update(next) {
  settings = { ...settings, ...next }
  saveJSON(SOUND_STORAGE_KEY, settings)
  listeners.forEach((listener) => listener())
}

/** The one switch for all sound (music and sound effects). */
export function setSoundOn(on) {
  update({ on })
  sync()
}

/** 0..1. Applied at once (the player is dragging the slider). Ignored while sound is off. */
export function setMusicVolume(musicVolume) {
  if (!settings.on) return
  update({ musicVolume })
  if (musicBus) rampTo(musicBus, musicVolume, SOUND.VOLUME_RAMP)
}

/** 0..1, as setMusicVolume. */
export function setSoundsVolume(soundsVolume) {
  if (!settings.on) return
  update({ soundsVolume })
  if (soundsBus) rampTo(soundsBus, soundsVolume, SOUND.VOLUME_RAMP)
}

/** Lowers the music until `until` (performance.now() time; several overlapping effects keep it down till the last ends). */
function duckMusic(until) {
  rampTo(musicDuck, SOUND.DUCK_LEVEL, SOUND.DUCK_FADE)
  duckUntil = Math.max(duckUntil, until)
  clearTimeout(duckTimer)
  duckTimer = setTimeout(() => rampTo(musicDuck, 1, SOUND.DUCK_FADE), Math.max(0, duckUntil - performance.now()))
}

/** The music back up now (a ducking effect stopped early). */
function unduckMusic() {
  clearTimeout(duckTimer)
  duckUntil = 0
  rampTo(musicDuck, 1, SOUND.DUCK_FADE)
}

/**
 * Plays a sound effect (one of SOUND_EFFECTS) once, from the start; it may overlap others. Silent while sound is off
 * or the tab hidden, and if it can't start within SOUND.EFFECT_MAX_DELAY (sound not allowed yet, file not ready).
 * Options:
 *   duck  lower the music while it plays (SOUND.DUCK_LEVEL), so it stands out (e.g. a victory fanfare)
 * Returns a function that stops it early.
 */
export function playSound(effect, { duck = false } = {}) {
  let stopped = false
  let stopPlaying = null
  const stop = () => {
    stopped = true
    stopPlaying?.()
  }
  if (!context || !settings.on || document.hidden) return stop

  const askedAt = performance.now()
  const start = (buffer) => {
    if (stopped || !shouldPlay() || performance.now() - askedAt > SOUND.EFFECT_MAX_DELAY) return
    const source = context.createBufferSource()
    source.buffer = buffer
    const gain = context.createGain()
    gain.gain.value = effect.level
    source.connect(gain).connect(soundsBus)
    source.start()
    // Back up as the effect ends, its fade-up done by then
    if (duck) duckMusic(performance.now() + buffer.duration * MS_PER_SECOND - SOUND.DUCK_FADE)
    stopPlaying = () => {
      if (duck) unduckMusic()
      rampTo(gain, 0, SOUND.EFFECT_STOP_FADE, () => source.stop())
    }
  }
  // Usually both are ready already; on the very first interaction they may take a moment
  const allowed = isRunning() ? null : context.resume()
  Promise.all([decodeEffect(effect), allowed])
    .then(([buffer]) => start(buffer))
    .catch(() => {})
  return stop
}

/**
 * Plays `track` (one of MUSIC_TRACKS) instead of the main one while the calling component is mounted (see sync for
 * how tracks change). `track` may change while mounted (e.g. by the screen's state). If several screens ask, the one
 * mounted last wins.
 * With MUSIC_TRACKS.SILENCE, `outro` (one of MUSIC_OUTROS) is how the music playing until then ends.
 */
export function useMusicTrack(track, outro = null) {
  // One request for the component's whole life: a track change updates it in place, so the main track never
  // sneaks in between the two.
  const [request] = useState(() => ({ track, outro }))
  useEffect(() => {
    request.track = track
    request.outro = outro
    sync()
  }, [request, track, outro])
  useEffect(() => {
    requests = [...requests, request]
    sync()
    return () => {
      requests = requests.filter((r) => r !== request)
      sync()
    }
  }, [request])
}

/** The next time `track` plays, it starts from the beginning (tracks otherwise continue where they were). */
export function restartMusicTrack(track) {
  const player = players.get(track.id)
  if (player) player.audio.currentTime = 0
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The sound settings ({ on, musicVolume, soundsVolume }), kept in sync across components. */
export const useSoundSettings = () => useSyncExternalStore(subscribe, () => settings)
