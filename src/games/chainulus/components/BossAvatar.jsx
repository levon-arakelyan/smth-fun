import { BOSS_PHASES } from '../constants/boss.js'
import './BossAvatar.css'

/*
 * Chainlord's face in each phase (see BOSS_PHASES), drawn on a 200 × 200 grid. Colors come from classes: a
 * "fill-<color>" or "stroke-<color>" class paints with that color of BossAvatar.css.
 */

const [DOZING, WAKE_UP, TANGLED, GALAXY_BRAIN] = BOSS_PHASES.map((phase) => phase.id)

/** Easy phase: dozing with its eyes closed, still frowning; horns still stubs. */
const Dozing = () => (
  <>
    <path className="no-fill stroke-green-ink" d="M156 34 H168 L156 46 H168 M174 14 H183 L174 23 H183" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <path className="fill-green stroke-green-ink" d="M50 108 L29.42 137.77 L53.31 131.54 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-green stroke-green-ink" d="M150 108 L170.58 137.77 L146.69 131.54 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-green-ink stroke-green-ink" d="M76 57 Q70 42 80 36 Q86 44 90 53 Z" strokeWidth="2" strokeLinejoin="round" />
    <path className="fill-green-ink stroke-green-ink" d="M124 57 Q130 42 120 36 Q114 44 110 53 Z" strokeWidth="2" strokeLinejoin="round" />
    <path className="fill-green stroke-green-ink" d="M48 98 Q48 50 100 50 Q152 50 152 98 L146 140 Q136 180 100 184 Q64 180 54 140 Z" strokeWidth="4" strokeLinejoin="round" />
    <path className="no-fill stroke-green-ink" d="M70 126 Q100 114 130 126" strokeWidth="3" strokeLinecap="round" />
    <path className="stroke-green-ink" d="M84 138 L93 142 M116 138 L107 142" strokeWidth="4" strokeLinecap="round" />
    <path className="no-fill stroke-green-ink" d="M76 163 Q100 159 124 163" strokeWidth="4" strokeLinecap="round" />
    <path className="no-fill stroke-green-ink" d="M62 104 Q76 108 90 104 M110 104 Q124 108 138 104" strokeWidth="4" strokeLinecap="round" />
    <path className="stroke-green-ink" d="M62 91 L90 95 M138 91 L110 95" strokeWidth="4" strokeLinecap="round" />
    <circle className="fill-green-soft stroke-green-ink" cx="100" cy="72" r="12" strokeWidth="3" />
    <path className="stroke-green-ink" d="M93 72 H107" strokeWidth="3.5" strokeLinecap="round" />
  </>
)

/** Medium phase: just woken up and grumpy. */
const WakeUp = () => (
  <>
    <path className="fill-amber stroke-amber-ink" d="M50 108 L19.74 108 L53.31 131.54 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-amber stroke-amber-ink" d="M150 108 L180.26 108 L146.69 131.54 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-amber stroke-amber-ink" d="M48 98 Q48 50 100 50 Q152 50 152 98 L146 140 Q136 180 100 184 Q64 180 54 140 Z" strokeWidth="4" strokeLinejoin="round" />
    <path className="fill-amber-ink stroke-amber-ink" d="M86.63 50.87 C77.3 34.87 66.67 32 52 36 C64 38.67 69.07 42.29 73.07 54.29 Z" strokeWidth="2" strokeLinejoin="round" />
    <path className="fill-amber-ink stroke-amber-ink" d="M113.76 51.07 C123.09 35.07 133.33 32 148 36 C136 38.67 130.15 42.87 126.15 54.87 Z" strokeWidth="2" strokeLinejoin="round" />
    <path className="no-fill stroke-amber-ink" d="M70 126 Q100 114 130 126" strokeWidth="3" strokeLinecap="round" />
    <path className="stroke-amber-ink" d="M84 138 L93 142 M116 138 L107 142" strokeWidth="4" strokeLinecap="round" />
    <path className="no-fill stroke-amber-ink" d="M74 164 Q100 156 126 164" strokeWidth="4" strokeLinecap="round" />
    <path className="fill-tooth stroke-amber-ink" d="M84 161 L88 174 L93 159.75 Z M107 159 L112 174 L116 161 Z" strokeWidth="2" strokeLinejoin="round" />
    <ellipse className="fill-eye" cx="76" cy="104" rx="13" ry="9" />
    <rect className="fill-pupil" x="74" y="96" width="4" height="16" rx="2" />
    <ellipse className="fill-eye" cx="124" cy="104" rx="13" ry="9" />
    <rect className="fill-pupil" x="122" y="96" width="4" height="16" rx="2" />
    <path className="fill-amber" d="M58 86 H93 V104 L58 98 Z" />
    <path className="fill-amber" d="M142 86 H107 V104 L142 98 Z" />
    <path className="stroke-amber-ink" d="M60 97 L92 104 M140 97 L108 104" strokeWidth="5" strokeLinecap="round" />
    <circle className="fill-amber-soft stroke-amber-ink" cx="100" cy="72" r="12" strokeWidth="3" />
    <path className="stroke-amber-ink" d="M100 65 V79 M93 72 H107" strokeWidth="3.5" strokeLinecap="round" />
  </>
)

/** Hard phase: angry, horns bent into brackets, smoke from the nose. */
const Tangled = () => (
  <>
    <circle className="fill-smoke" cx="40" cy="128" r="7" />
    <circle className="fill-smoke" cx="28" cy="118" r="5" />
    <circle className="fill-smoke" cx="160" cy="128" r="7" />
    <circle className="fill-smoke" cx="172" cy="118" r="5" />
    <path className="fill-red-ink stroke-red-ink" d="M66 62 Q34 38 62 2 Q50 34 82 54 Z" strokeWidth="2" strokeLinejoin="miter" />
    <path className="fill-red-ink stroke-red-ink" d="M134 62 Q166 38 138 2 Q150 34 118 54 Z" strokeWidth="2" strokeLinejoin="miter" />
    <path className="fill-red stroke-red-ink" d="M47.74 90 L14 74 L32 96 L12 104 L50.66 114.22 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-red stroke-red-ink" d="M152.26 90 L186 74 L168 96 L188 104 L149.34 114.22 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-red stroke-red-ink" d="M48 98 Q48 50 100 50 Q152 50 152 98 L146 140 Q136 180 100 184 Q64 180 54 140 Z" strokeWidth="4" strokeLinejoin="round" />
    <path className="no-fill stroke-red-ink" d="M70 126 Q100 114 130 126" strokeWidth="3" strokeLinecap="round" />
    <path className="stroke-red-ink" d="M84 138 L93 142 M116 138 L107 142" strokeWidth="4" strokeLinecap="round" />
    <path className="fill-throat stroke-red-ink" d="M72 168 C90.67 154.67 109.33 154.67 128 168 C118.86 170.61 108.48 165.39 99.34 165.44 C89.82 165.5 81.52 170.72 72 168 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-tooth" d="M83 163 L87 174 L91 160 Z M109 160 L113 174 L117 163 Z" />
    <circle className="fill-tooth" cx="76" cy="104" r="12" />
    <circle className="fill-tooth" cx="124" cy="104" r="12" />
    <circle className="fill-pupil" cx="121" cy="105" r="6" />
    <path className="stroke-red-ink" d="M60 84 L92 96 M140 84 L108 96" strokeWidth="7" strokeLinecap="round" />
    <circle className="fill-pupil" cx="79" cy="105" r="6" />
    <circle className="fill-red-soft stroke-red-ink" cx="100" cy="70" r="12" strokeWidth="3" />
    <path className="stroke-red-ink" d="M96 63 V77 M104 63 V77" strokeWidth="3.5" strokeLinecap="round" />
  </>
)

/** Nightmare phase: horns, glowing eyes, stars around it, screaming. */
const GalaxyBrain = () => (
  <>
    <path className="fill-gold" d="M14 40 L17 48 L25 51 L17 54 L14 62 L11 54 L3 51 L11 48 Z" />
    <path className="fill-gold" d="M176 140 L178 146 L184 148 L178 150 L176 156 L174 150 L168 148 L174 146 Z" />
    <path className="fill-glow" d="M186 34 L188 39 L193 41 L188 43 L186 48 L184 43 L179 41 L184 39 Z" />
    <path className="fill-glow" d="M28 160 L30 165 L35 167 L30 169 L28 174 L26 169 L21 167 L26 165 Z" />
    <path className="fill-horn stroke-glow" d="M60 70 C30 56 20 30 38 4 C40 28 58 42 86 56 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-horn stroke-glow" d="M140 70 C170 56 180 30 162 4 C160 28 142 42 114 56 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="stroke-glow" d="M29 22 L43 20 M33 42 L54 36 M44 58 L66.5 46.6 M171 22 L157 20 M167 42 L146 36 M156 58 L133.3 46.8" strokeWidth="2.5" strokeLinecap="round" />
    <path className="fill-horn stroke-glow" d="M84 56 L90 26 L98 52 Z M116 56 L110 26 L102 52 Z" strokeWidth="2.5" strokeLinejoin="round" />
    <path className="fill-purple stroke-glow" d="M48.17 88.2 L6 64 L24 92 L2 100 L26 108 L10 126 L51.3 118.59 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-purple stroke-glow" d="M151.83 88.2 L194 64 L176 92 L198 100 L174 108 L190 126 L148.7 118.59 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-purple stroke-glow" d="M48 98 Q48 50 100 50 Q152 50 152 98 L146 140 Q136 180 100 184 Q64 180 54 140 Z" strokeWidth="4" strokeLinejoin="round" />
    <path className="no-fill stroke-glow" d="M70 126 Q100 114 130 126" strokeWidth="3" strokeLinecap="round" />
    <path className="stroke-glow" d="M84 138 L93 142 M116 138 L107 142" strokeWidth="4" strokeLinecap="round" />
    <path className="stroke-gold" d="M44 176 L30 190 M52 186 L44 198 M156 176 L170 190 M148 186 L156 198" strokeWidth="4" strokeLinecap="round" />
    <path className="fill-pupil stroke-glow" d="M74 156 Q100 140 126 156 Q130 178 100 182 Q70 178 74 156 Z" strokeWidth="3" strokeLinejoin="round" />
    <path className="fill-tongue" d="M85.88 176.63 C95.21 169.96 104.55 170.08 113.88 176.75 C109.12 178.79 104.37 180.89 99.61 180.82 C95.02 180.75 90.45 178.59 85.88 176.63 Z" />
    <path className="fill-tooth" d="M81.63 153.25 L86 168 L91 150.25 Z M109 150.25 L114 168 L118.25 152.88 Z M86 177 L90 167 L93.88 180 Z M106 180 L110 167 L114 177 Z" />
    <ellipse className="fill-gold" cx="76" cy="104" rx="14" ry="11" />
    <rect className="fill-pupil" x="73" y="95" width="6" height="18" rx="3" />
    <ellipse className="fill-gold" cx="124" cy="104" rx="14" ry="11" />
    <rect className="fill-pupil" x="121" y="95" width="6" height="18" rx="3" />
    <path className="stroke-glow" d="M58 86 L92 94 M142 86 L108 94" strokeWidth="6" strokeLinecap="round" />
    <circle className="fill-gold stroke-glow" cx="100" cy="70" r="12" strokeWidth="3" />
    <path className="stroke-pupil" d="M100 63 V73" strokeWidth="4" strokeLinecap="round" />
    <circle className="fill-pupil" cx="100" cy="78" r="2.4" />
  </>
)

const FACES = { [DOZING]: Dozing, [WAKE_UP]: WakeUp, [TANGLED]: Tangled, [GALAXY_BRAIN]: GalaxyBrain }

/** Chainlord in `phase` (a BOSS_PHASES id). Decorative: the screen names the boss and its phase in words. */
export default function BossAvatar({ phase, className = '' }) {
  const Face = FACES[phase]
  return (
    <svg className={`boss-avatar-art ${className}`} viewBox="0 0 200 200" aria-hidden="true">
      <Face />
    </svg>
  )
}
