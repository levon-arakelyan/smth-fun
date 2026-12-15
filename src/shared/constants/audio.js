// Music and sound effects (see shared/sound.js). The files live in public/audio/.

const audioFile = (name) => `${import.meta.env.BASE_URL}audio/${name}`

/**
 * The music tracks. Each loops forever. MAIN plays unless a screen asks for another (useMusicTrack).
 * Switching back to a track continues where it was; a screen can start one over (restartMusicTrack).
 *   src    the file
 *   level  0..1: evens out how loud the files are, so a switch doesn't jump in volume (the Settings music volume
 *          scales all of them)
 */
export const MUSIC_TRACKS = {
  MAIN: { id: 'main', src: audioFile('music.mp3'), level: 1 },
  /** Boss page (Chainulus): the fight. The file is about 8 dB louder than MAIN. */
  BOSS: { id: 'boss', src: audioFile('boss.mp3'), level: 0.4 },
  /** Boss page (Chainulus): "Chainlord awaits..." and a paused fight. */
  TICKING: { id: 'ticking', src: audioFile('clock-ticking.mp3'), level: 1 },
  /** No music: what's playing fades out (with the request's outro, if any) and nothing starts. */
  SILENCE: { id: 'silence', src: null, level: 0 },
}

/**
 * Ways a track can end when a screen asks for silence (useMusicTrack's `outro`), instead of the plain fade.
 *   duration  ms
 *   endRate   playback speed it slows down to (1 = normal): lower sounds deeper, like a tape or record losing power
 */
export const MUSIC_OUTROS = {
  /** Boss fight lost: a "tape stop". */
  DEFEAT: { duration: 3000, endRate: 0.3 },
  /** Boss fight won: a quick fade (no slowdown), making room for the victory sound. */
  VICTORY: { duration: 400, endRate: 1 },
}

/**
 * Sound effects: short, played whole (playSound), several may overlap. Loaded once sound is allowed.
 *   src    the file
 *   level  0..1, like a track's (the Settings sound effects volume scales all of them)
 */
export const SOUND_EFFECTS = {
  /** Boss fight (Chainulus): the 3, 2, 1, "FIGHT!" countdown, played once as it starts. */
  COUNTDOWN: { id: 'countdown', src: audioFile('countdown.mp3'), level: 1 },
  /** Boss fight (Chainulus): picking an answer (a wind burst). */
  ANSWER: { id: 'answer', src: audioFile('wind-burst.mp3'), level: 1 },
  /** A level solved (its pop-up opens) or the boss defeated. */
  VICTORY: { id: 'victory', src: audioFile('victory.mp3'), level: 1 },
  /** Any button clicked (see CLICK_SOUND). */
  CLICK: { id: 'click', src: audioFile('button-click.mp3'), level: 1 },
}

/** The click sound, played app-wide on whatever looks or acts like a button (see initSound). */
export const CLICK_SOUND = {
  /** What counts as a button: real ones, links styled as buttons, level tiles, menu items, switches. */
  TARGETS: 'button, .btn, .tile, [role="button"], [role="menuitem"], [role="switch"]',
  /** An attribute for a button with its own sound (e.g. a boss answer), so it doesn't click too: data-no-click-sound */
  OPT_OUT: 'data-no-click-sound',
}

export const SOUND = {
  /** Until the player changes them in Settings. Volumes are 0..1. */
  DEFAULT_ON: true,
  DEFAULT_MUSIC_VOLUME: 0.25,
  DEFAULT_SOUNDS_VOLUME: 0.5,
  /**
   * An effect played with `duck` (playSound) lowers the music to this share of its volume while it plays, fading down
   * and back up over DUCK_FADE (ms).
   */
  DUCK_LEVEL: 0.3,
  DUCK_FADE: 200,
  /** A sound effect stopped early (e.g. the countdown called off) fades out this fast (ms), without a click. */
  EFFECT_STOP_FADE: 120,
  /**
   * A sound effect asked for before it's ready (the very first interaction: sound just being allowed, the file just
   * decoded) still plays if it's ready within this (ms); later, it would be out of step with what it goes with.
   */
  EFFECT_MAX_DELAY: 250,
  /** Music: fade in when it starts, fade out when it's turned off or the track changes (ms). */
  FADE: 800,
  /** Music: when the track changes, silence between the old one fading out and the new one fading in (ms). */
  SWITCH_GAP: 1000,
  /** A volume change from a slider ramps this fast (ms): instant to the ear, but without a click. */
  VOLUME_RAMP: 40,
  /**
   * Browsers only allow sound after the player interacts: these events start it. iOS only lets some of them (a tap's
   * end, a click) start audio, so all are listened to until the sound is actually running.
   */
  UNLOCK_EVENTS: ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'],
}

/** Web Audio times are in seconds, our constants in ms. */
export const MS_PER_SECOND = 1000

/** The volume slider: shown in percent, moved in steps. */
export const VOLUME_PERCENT = 100
export const VOLUME_STEP_PERCENT = 1
