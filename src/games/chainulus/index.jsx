import { Navigate, Route, Routes } from 'react-router'
import { GAME_ID, GAME_TITLE } from './constants/game.js'
import { BASE_PATH, BOSS_SEGMENT, LEVEL_ID_PARAM } from './constants/routes.js'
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

/** What the app shell needs to know about this game. */
export default {
  id: GAME_ID,
  title: GAME_TITLE,
  basePath: BASE_PATH,
  Routes: ChainulusRoutes,
}
