import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'

/**
 * A world's progress bar: one link per solved level (in level order, tinted by that level's difficulty, with a
 * small gap between links), then a plain track for the rest. Only the bar's two ends are rounded.
 *
 * Props:
 *   solvedLevels  the world's solved levels
 *   total         how many levels the world has
 */
export default function ChainProgress({ solvedLevels, total }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  const solved = solvedLevels.length
  const rest = total - solved
  return (
    <div
      className="chain-bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={solved}
      aria-label={t('worlds.progressLabel')}
      aria-valuetext={t('worlds.progressText', { solved, total })}
    >
      {solvedLevels.map((level) => (
        <span key={level.id} className={`chain-link difficulty-${level.difficulty.id}`} />
      ))}
      {/* The unsolved part grows like that many links would */}
      {rest > 0 && <span className="chain-rest" style={{ flexGrow: rest }} />}
    </div>
  )
}
