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
  THEME: {
    [THEME.LIGHT]: faSun,
    [THEME.DARK]: faMoon,
  },
}
