import { Routes, Route, Navigate } from 'react-router'
import { ROUTES } from './shared/constants/routes.js'
import Landing from './screens/landing/Landing.jsx'
import chainulus from './games/chainulus/index.jsx'

// Every game mounts itself under its own base path. To add a game, import it and add one <Route>.
export default function App() {
  return (
    // Container for the container-query breakpoints, the background glow and the paper grain
    <div className="app">
      <Routes>
        <Route path={ROUTES.HOME} element={<Landing />} />
        <Route path={`${chainulus.basePath}/*`} element={<chainulus.Routes />} />
        {/* Unknown URLs go back to the landing page */}
        <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
      </Routes>
    </div>
  )
}
