import { Link } from 'react-router'
import { ROUTES } from '../../../shared/constants/routes.js'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'
import { getWorlds } from '../logic/worlds.js'
import { totalPoints } from '../logic/progress.js'
import { useProgress } from '../logic/ProgressContext.jsx'
import WorldCard from '../components/WorldCard.jsx'

export default function Worlds() {
  const { progress } = useProgress()
  const worlds = getWorlds()

  return (
    <main className="page">
      <div className="page-bar">
        <Link to={ROUTES.HOME} className="btn btn-small">
          <FontAwesomeIcon icon={ICONS.BACK} /> {MESSAGES.BACK}
        </Link>
        <span className="points-badge">{MESSAGES.TOTAL_POINTS(totalPoints(progress, worlds))}</span>
      </div>
      <h1 className="page-title">{MESSAGES.WORLDS_TITLE}</h1>
      {worlds.map((world) => (
        <WorldCard key={world.worldNo} world={world} />
      ))}
    </main>
  )
}
