import { useRef } from 'react'
import { Link } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import LogoMark from '../../shared/components/LogoMark.jsx'
import SettingsMenu from '../../shared/components/SettingsMenu.jsx'
import { HUB_NAME } from '../../shared/constants/app.js'
import { PAGE_DEPTH } from '../../shared/constants/motion.js'
import { usePageEnter } from '../../shared/usePageEnter.js'
import chainulus from '../../games/chainulus/index.jsx'
import ChainDemo from './ChainDemo.jsx'
import { COMING_SOON_ICONS, HOW_IT_WORKS, LANDING_ICONS, LANDING_TEXT, TITLE_HIGHLIGHT_FROM } from './content.js'
import './Landing.css'

/** The hub's home page: the current game's hero with a live example, how it works, and the game shelf. */
export default function Landing() {
  const pageRef = useRef(null)
  usePageEnter(pageRef, PAGE_DEPTH.HUB)
  const title = chainulus.title

  return (
    <main className="landing" ref={pageRef}>
      <header className="hub-head">
        <span className="hub-dot" aria-hidden="true">
          <FontAwesomeIcon icon={LANDING_ICONS.HUB} />
        </span>
        <span className="hub-name">{HUB_NAME}</span>
        <SettingsMenu />
      </header>

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <FontAwesomeIcon icon={LANDING_ICONS.EYEBROW} /> {LANDING_TEXT.EYEBROW}
          </span>
          <h1 className="title-xl">
            <LogoMark className="title-logo" />
            <span>
              {title.slice(0, TITLE_HIGHLIGHT_FROM)}
              <span className="title-highlight">{title.slice(TITLE_HIGHLIGHT_FROM)}</span>
            </span>
          </h1>
          <p className="tagline">{LANDING_TEXT.TAGLINE}</p>
          <div className="play-row">
            {/* A <Link> is a real link, so Enter and middle-click work too */}
            <Link to={chainulus.basePath} className="btn btn-primary btn-play">
              <FontAwesomeIcon icon={LANDING_ICONS.PLAY} />
              {LANDING_TEXT.PLAY}
            </Link>
            <span className="play-note">
              <FontAwesomeIcon icon={LANDING_ICONS.SAVE} />
              {LANDING_TEXT.SAVE_NOTE}
            </span>
          </div>
        </div>
        <div className="demo-wrap">
          <ChainDemo />
        </div>
      </section>

      <ol className="how" aria-label={LANDING_TEXT.HOW_LABEL}>
        {HOW_IT_WORKS.map((text, i) => (
          <li key={i}>
            <b>{i + 1}</b>
            {text}
          </li>
        ))}
      </ol>

      <section>
        <h2 className="section-title">{LANDING_TEXT.GAMES_TITLE}</h2>
        <ul className="game-shelf">
          <li>
            <Link to={chainulus.basePath} className="game-slot is-current">
              <FontAwesomeIcon icon={LANDING_ICONS.CURRENT_GAME} />
              <span>
                {title}
                <small>{LANDING_TEXT.PLAYING_NOW}</small>
              </span>
            </Link>
          </li>
          {COMING_SOON_ICONS.map((icon, i) => (
            <li key={i} className="game-slot is-soon">
              <FontAwesomeIcon icon={icon} />
              <span>{LANDING_TEXT.COMING_SOON}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
