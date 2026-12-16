import { Route, Routes } from 'react-router'
import { Navigate } from '../../shared/router.jsx'
import { NAMESPACES } from '../../shared/constants/i18n.js'
import { GAME_ID, GAME_TITLE } from './constants/game.js'
import { BASE_PATH, BOSS_SEGMENT, LEVEL_ID_PARAM, parseLevelId } from './constants/routes.js'
import { ProgressProvider } from './logic/ProgressContext.jsx'
import Worlds from './screens/Worlds.jsx'
import Level from './screens/Level.jsx'
import Boss from './screens/Boss.jsx'
import './styles.css'

/** All Chainulus routes, relative to BASE_PATH. */
function ChainulusRoutes() {
  return (
    <ProgressProvider>
      <Routes>
        <Route index element={<Worlds />} />
        <Route path={BOSS_SEGMENT} element={<Boss />} />
        <Route path={`:${LEVEL_ID_PARAM}`} element={<Level />} />
        {/* Anything else under this game goes to the worlds page */}
        <Route path="*" element={<Navigate to={BASE_PATH} replace />} />
      </Routes>
    </ProgressProvider>
  )
}

/**
 * What search engines read about a page, by its path under BASE_PATH ("", "/boss", "/w1l3"), with `t` in the page's
 * language: { title, description?, indexable }, or null for an unknown path. Only the worlds page is listed: a level
 * on its own says little, and the worlds page links to every one.
 */
function seo(subPath, t) {
  const segment = subPath.replace(/^\/|\/$/g, '')
  if (segment === '') return { title: t('seo.worlds.title'), description: t('seo.worlds.description'), indexable: true }
  if (segment === BOSS_SEGMENT) return { title: t('seo.boss.title', { boss: t('boss.name') }), indexable: false }
  const level = parseLevelId(segment)
  if (level) return { title: t('seo.level.title', { world: level.worldNo, level: level.levelNo }), indexable: false }
  return null
}

/** What the app shell needs to know about this game. */
export default {
  id: GAME_ID,
  title: GAME_TITLE,
  basePath: BASE_PATH,
  namespace: NAMESPACES.CHAINULUS,
  Routes: ChainulusRoutes,
  seo,
  /** Paths search engines should list (see seo). */
  indexedPaths: [BASE_PATH],
}
