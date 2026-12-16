import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ICONS } from '../constants/icons.js'

/** A trophy with a number in its cup (a solved level's, a completed world's): gold if `perfect`, else silver. Decorative. */
export default function TrophyMark({ no, perfect, className = '' }) {
  return (
    <span className={`trophy-mark ${perfect ? 'is-gold' : ''} ${className}`} aria-hidden="true">
      <span className="trophy-no">{no}</span>
      <FontAwesomeIcon icon={ICONS.TROPHY} />
    </span>
  )
}
