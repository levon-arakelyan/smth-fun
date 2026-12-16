import { useTranslation } from 'react-i18next'
import { ROUTES } from '../constants/routes.js'
import { useLanguage } from '../i18n.js'
import { localizePath } from '../languagePath.js'
import LogoMark from './LogoMark.jsx'
import './CrashScreen.css'

/**
 * What the player sees when the app crashed (see ErrorBoundary). Both ways out load the page again, so the app starts
 * fresh; the saved progress isn't touched.
 */
export default function CrashScreen() {
  const { t } = useTranslation()
  const language = useLanguage()

  return (
    <main className="crash" role="alert">
      <LogoMark className="crash-logo" />
      <h1 className="crash-title">{t('crash.title')}</h1>
      <p className="crash-text">{t('crash.text')}</p>
      <div className="crash-actions">
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          {t('crash.reload')}
        </button>
        {/* A plain link, not a router one: the router may be what crashed */}
        <a href={localizePath(ROUTES.HOME, language)} className="btn">
          {t('crash.home')}
        </a>
      </div>
    </main>
  )
}
