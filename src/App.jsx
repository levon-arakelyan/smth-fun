import { Routes, Route, Navigate } from 'react-router'
import Landing from './screens/Landing.jsx'
import Game from './screens/Game.jsx'

// All screens live here. To add a screen, add one <Route>.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/chainulus" element={<Game />} />
      {/* Unknown URLs go back to the landing page */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
