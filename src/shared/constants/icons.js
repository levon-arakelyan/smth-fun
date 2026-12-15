// Icons used by the app shell and shared components. Games keep their own icon list.
import {
  faArrowLeft,
  faCheck,
  faChevronDown,
  faQuestion,
  faGear,
  faLanguage,
  faMoon,
  faSun,
  faVolumeHigh,
  faVolumeLow,
  faVolumeXmark,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import { THEME } from '../theme.js'

export const ICONS = {
  BACK: faArrowLeft,
  CHECK: faCheck,
  CHEVRON_DOWN: faChevronDown,
  CLOSE: faXmark,
  SETTINGS: faGear,
  GUIDES: faQuestion,
  LANGUAGE: faLanguage,
  /** Sounds on / off (Settings), and the volume sliders' two ends. */
  SOUNDS: faVolumeHigh,
  SOUNDS_OFF: faVolumeXmark,
  VOLUME_LOW: faVolumeLow,
  VOLUME_HIGH: faVolumeHigh,
  THEME: {
    [THEME.LIGHT]: faSun,
    [THEME.DARK]: faMoon,
  },
}
