import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { ICONS } from '../constants/icons.js'
import { VOLUME_PERCENT, VOLUME_STEP_PERCENT } from '../constants/audio.js'
import { setMusicVolume, setSoundOn, setSoundsVolume, useSoundSettings } from '../sound.js'
import Modal from './Modal.jsx'
import './SoundsModal.css'

/** One volume slider (0..1 shown in percent), with its label. Disabled while sound is off. */
function VolumeSlider({ label, volume, disabled, onChange }) {
  const { t } = useTranslation()
  const percent = Math.round(volume * VOLUME_PERCENT)
  const text = t('sound.percent', { volume: percent })
  return (
    <label className={`sound-volume ${disabled ? 'is-off' : ''}`}>
      <span className="sound-volume-label">{label}</span>
      <span className="sound-volume-row">
        <FontAwesomeIcon icon={ICONS.VOLUME_LOW} aria-hidden="true" />
        <input
          type="range"
          min={0}
          max={VOLUME_PERCENT}
          step={VOLUME_STEP_PERCENT}
          value={percent}
          disabled={disabled}
          aria-valuetext={text}
          style={{ '--fill': volume }}
          onChange={(e) => onChange(Number(e.target.value) / VOLUME_PERCENT)}
        />
        <FontAwesomeIcon icon={ICONS.VOLUME_HIGH} aria-hidden="true" />
        <output className="sound-volume-value">{text}</output>
      </span>
    </label>
  )
}

/**
 * Sounds settings: one on/off switch for all sound, then a volume slider for music and one for sound effects.
 * Changes apply at once (and are saved); × or Esc closes it.
 *
 * Props:
 *   open, onClose  as in Modal
 */
export default function SoundsModal({ open, onClose }) {
  const { t } = useTranslation()
  const { on, musicVolume, soundsVolume } = useSoundSettings()

  return (
    <Modal open={open} onClose={onClose} title={t('settings.sounds')} className="modal-sounds">
      <div className="sound-settings">
        <button
          type="button"
          role="switch"
          aria-checked={on}
          className="sound-switch"
          data-autofocus
          onClick={() => setSoundOn(!on)}
        >
          <span className="sound-switch-icon" aria-hidden="true">
            <FontAwesomeIcon icon={on ? ICONS.SOUNDS : ICONS.SOUNDS_OFF} />
          </span>
          <span className="sound-switch-label">{t('settings.sounds')}</span>
          <span className="sound-switch-state">{on ? t('sound.on') : t('sound.off')}</span>
          <span className="sound-switch-track" aria-hidden="true">
            <span className="sound-switch-knob" />
          </span>
        </button>

        <VolumeSlider label={t('sound.music')} volume={musicVolume} disabled={!on} onChange={setMusicVolume} />
        <VolumeSlider label={t('sound.effects')} volume={soundsVolume} disabled={!on} onChange={setSoundsVolume} />
      </div>
    </Modal>
  )
}
