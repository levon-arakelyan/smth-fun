import { useTranslation } from 'react-i18next'
import MathFormula from '../../../shared/components/MathFormula.jsx'
import Modal from '../../../shared/components/Modal.jsx'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'
import { TOOL_INFO_EXAMPLES } from '../constants/tools.js'
import './ToolInfoModal.css'

/**
 * The math behind a tool (`tool`: its id): what it does, worked examples, and what it takes in this game.
 * Opened from the placing hint's info button.
 *
 * Props: tool, open, onClose
 */
export default function ToolInfoModal({ tool, open, onClose }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  return (
    <Modal open={open} onClose={onClose} title={t(`tools.names.${tool}`)} icon={ICONS.TOOL_INFO} className="modal-tool-info">
      <p>{t(`tools.info.${tool}.what`)}</p>
      <ul className="tool-info-examples">
        {TOOL_INFO_EXAMPLES[tool].map((tex) => (
          <li key={tex}>
            <MathFormula tex={tex} />
          </li>
        ))}
      </ul>
      <p className="tool-info-rule">{t(`tools.info.${tool}.rule`)}</p>
    </Modal>
  )
}
