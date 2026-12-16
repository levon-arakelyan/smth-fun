import { useLayoutEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router'
import { ROUTES } from './shared/constants/routes.js'
import { showLanguage, useLanguage } from './shared/i18n.js'
import { splitLanguage } from './shared/languagePath.js'
import { Navigate } from './shared/router.jsx'
import { applyHead, pageHead } from './shared/seo.js'
import Background from './shared/components/Background.jsx'
import Landing from './screens/landing/Landing.jsx'
import chainulus from './games/chainulus/index.jsx'

// Every game mounts itself under its own base path. To add a game, import it, add one <Route>, and list it in games/index.js.
export default function App() {
  // The address holds the language ("/hy/chainulus"); the routes below see the path without it ("/chainulus").
  const location = useLocation()
  const { language, path } = splitLanguage(location.pathname)
  const shown = useLanguage()

  // Back/forward can cross to another language: show it before the page is painted.
  useLayoutEffect(() => {
    if (shown !== language) showLanguage(language)
  }, [shown, language])

  // The title, description and links search engines and link previews read (see shared/seo.js).
  useLayoutEffect(() => {
    if (shown === language) applyHead(pageHead(path, language))
  }, [shown, path, language])

  return (
    // Container for the container-query breakpoints, the background and the paper grain
    <div className="app">
      {/* Outside the pages: a page's enter animation moves the page, the background stays put */}
      <Background />
      <Routes location={{ ...location, pathname: path }}>
        <Route path={ROUTES.HOME} element={<Landing />} />
        <Route path={`${chainulus.basePath}/*`} element={<chainulus.Routes />} />
        {/* Unknown URLs go back to the landing page */}
        <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
      </Routes>
    </div>
  )
}
