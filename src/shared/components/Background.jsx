import './Background.css'

/** The app-wide decorative background: a graph-paper grid and two soft color glows drifting around the screen. */
export default function Background() {
  return (
    <div className="app-bg" aria-hidden="true">
      <span className="app-bg-glow app-bg-glow-accent" />
      <span className="app-bg-glow app-bg-glow-goal" />
    </div>
  )
}
