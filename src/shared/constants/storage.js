// localStorage keys used by the app shell. Games keep their own keys.

/** The player's theme choice (see shared/theme.js). */
export const THEME_STORAGE_KEY = 'app.theme.v1'

/** The player's language choice (see shared/i18n.js). Until there is one, the device's language is used. */
export const LANGUAGE_STORAGE_KEY = 'app.language.v1'

/** Ids of the guides the player has finished or skipped (see shared/guide). */
export const GUIDES_STORAGE_KEY = 'app.guides.v1'

/** The player's sound settings: { on, musicVolume, soundsVolume } (see shared/sound.js). */
export const SOUND_STORAGE_KEY = 'app.sound.v1'

/** Older music-only settings ({ on, volume }): read once to carry them over to SOUND_STORAGE_KEY. */
export const LEGACY_MUSIC_STORAGE_KEY = 'app.music.v1'
