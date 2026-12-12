// Chainulus URLs. A level URL looks like /chainulus/w1l3 (world 1, level 3).

export const BASE_PATH = '/chainulus'

/** The final boss fight: /chainulus/boss (a fixed path, so it wins over a level id). */
export const BOSS_SEGMENT = 'boss'
export const BOSS_PATH = `${BASE_PATH}/${BOSS_SEGMENT}`

/** Name of the URL parameter holding the level id. */
export const LEVEL_ID_PARAM = 'levelId'

const LEVEL_ID_PATTERN = /^w(\d+)l(\d+)$/

export const makeLevelId = (worldNo, levelNo) => `w${worldNo}l${levelNo}`

export const levelPath = (worldNo, levelNo) => `${BASE_PATH}/${makeLevelId(worldNo, levelNo)}`

/** "w1l3" -> { worldNo: 1, levelNo: 3 }, or null if malformed. */
export function parseLevelId(levelId) {
  const match = LEVEL_ID_PATTERN.exec(levelId ?? '')
  if (!match) return null
  return { worldNo: Number(match[1]), levelNo: Number(match[2]) }
}
