import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ICONS } from '../shared/constants/icons.js'
import chainulus from '../games/chainulus/index.jsx'

// A sample chain that shows how the game works at a glance.
const EXAMPLE = [
  { from: 2, op: '+', n: 4, to: 6 },
  { from: 6, op: '+', n: 4, to: 10 },
  { from: 10, op: '+', n: 5, to: 15, goal: true },
]

export default function Landing() {
  return (
    <main className="screen landing">
      <h1 className="title">{chainulus.title}</h1>
      <p className="tagline">Start from a number. Chain equations. Reach the goal.</p>

      <ol className="example" aria-label="Example: start at 2, reach 15">
        {EXAMPLE.map((s, i) => (
          // Each line fades in a little later than the previous one.
          <li key={i} style={{ animationDelay: `${0.3 + i * 0.45}s` }}>
            <span className="muted">{s.from}</span> {s.op} {s.n} ={' '}
            <strong className={s.goal ? 'goal' : undefined}>{s.to}</strong>
            {s.goal && <FontAwesomeIcon icon={ICONS.CHECK} className="check" />}
          </li>
        ))}
      </ol>

      {/* A <Link> is a real link, so Enter and middle-click work too */}
      <Link to={chainulus.basePath} className="btn btn-primary">
        Play
      </Link>
    </main>
  )
}
