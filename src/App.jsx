import { Routes, Route, Navigate } from 'react-router'
import { ROUTES } from './shared/constants/routes.js'
import Landing from './screens/Landing.jsx'
import chainulus from './games/chainulus/index.jsx'

// Every game mounts itself under its own base path. To add a game, import it and add one <Route>.
export default function App() {
  return (
    <Routes>
      <Route path={ROUTES.HOME} element={<Landing />} />
      <Route path={`${chainulus.basePath}/*`} element={<chainulus.Routes />} />
      {/* Unknown URLs go back to the landing page */}
      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  )
}
