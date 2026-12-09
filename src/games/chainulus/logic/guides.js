// Builds Chainulus' guides for the level being played (see shared/guide/Guide.jsx). Texts: chainulus.json 'guide'.
import { ADVANCE } from '../../../shared/constants/guide.js'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { isGuideTargetShown } from '../../../shared/guide/guideTarget.js'
import { ACTION_GROUP } from '../constants/actions.js'
import { AFTER_CONFIRM_DELAY, GUIDE_ID, GUIDE_TARGET } from '../constants/guides.js'
import { PURCHASE } from '../constants/shop.js'
import { choicesFor, evaluate, numberSegments } from './equality.js'

const { NEXT, CLICK } = ADVANCE

/** Wide layout's dropdown, or the small layout's Actions dropdown: whichever is on screen. */
const HELP_CONTROL = [GUIDE_TARGET.HELP_BUTTON, GUIDE_TARGET.ACTIONS_BUTTON]
const TOOLS_CONTROL = [GUIDE_TARGET.TOOLS_BUTTON, GUIDE_TARGET.ACTIONS_BUTTON]

const isSmallLayout = () => isGuideTargetShown(GUIDE_TARGET.ACTIONS_BUTTON)

/**
 * The picker the basic guide teaches: the first number the player can change, else the first operator; null if
 * everything is fixed. It has them pick an option other than the selected one (one that gives a valid result if
 * there is any), never the solver's: the guide teaches the controls, it doesn't solve the level.
 */
function guidePicker(level, game) {
  const numbers = numberSegments(level.equality)
  const changeable = (segmentIndex) => level.equality[segmentIndex].options.length > 1
  const numberSegment = numbers.find(changeable)
  const operatorSegment = numbers.map((segmentIndex) => segmentIndex - 1).find(changeable)
  const isNumber = numberSegment !== undefined
  const segmentIndex = isNumber ? numberSegment : operatorSegment
  if (segmentIndex === undefined) return null

  const { selection, currentValue } = game
  const others = level.equality[segmentIndex].options.map((_, i) => i).filter((i) => i !== selection.options[segmentIndex])
  const isValid = (optionIndex) => {
    const options = selection.options.map((index, i) => (i === segmentIndex ? optionIndex : index))
    return !('error' in evaluate(currentValue, level, choicesFor(level, { ...selection, options })))
  }
  const optionIndex = others.find(isValid) ?? others[0]
  const value = level.equality[segmentIndex].options[optionIndex]
  return isNumber
    ? { target: GUIDE_TARGET.NUMBER, option: GUIDE_TARGET.numberOption(value), text: 'guide.basic.tapNumber', value }
    : { target: GUIDE_TARGET.OPERATOR, option: GUIDE_TARGET.operatorOption(value), text: 'guide.basic.tapOperator', value }
}

/** The basics, from the current value: the goal, changing a number (or operator), CONFIRM!, History. */
export function basicGuide(level, game, confirmLabel) {
  const picker = guidePicker(level, game)
  return {
    id: GUIDE_ID.BASIC,
    ns: NAMESPACES.CHAINULUS,
    values: { goal: level.goal, start: game.currentValue, pick: picker?.value, confirm: confirmLabel },
    steps: [
      { target: GUIDE_TARGET.GOAL, text: 'guide.basic.goal', advance: NEXT },
      { target: GUIDE_TARGET.CURRENT, text: 'guide.basic.start', advance: NEXT },
      ...(picker
        ? [
            { target: picker.target, text: picker.text, advance: CLICK },
            // Closing the picker without picking goes back to 'tap the number'
            { target: picker.option, text: 'guide.basic.pick', advance: CLICK, backIfMissing: true },
          ]
        : []),
      { target: GUIDE_TARGET.CONFIRM, text: 'guide.basic.confirm', advance: CLICK },
      { target: GUIDE_TARGET.HISTORY, text: 'guide.basic.history', advance: NEXT, delay: AFTER_CONFIRM_DELAY },
    ],
  }
}

/** The step that opens a dropdown's group in the small layout's Actions dropdown (passed by in the wide layout). */
const openGroupStep = (groupId, text) => ({
  target: GUIDE_TARGET.actionsGroup(groupId),
  text,
  advance: CLICK,
  backIfMissing: true,
  skip: () => !isSmallLayout(),
})

/**
 * The paid help: the player opens the Help dropdown (on small screens, through Actions), then each option is
 * described in turn. Nothing has to be clicked or bought; closing the list goes back to the step that opens it.
 *
 *   canRevealMin  'Show minimum' is on offer (it isn't once the minimum is known)
 */
export function helpGuide(canRevealMin) {
  return {
    id: GUIDE_ID.HELP,
    ns: NAMESPACES.CHAINULUS,
    steps: [
      { target: HELP_CONTROL, text: 'guide.help.open', advance: CLICK },
      openGroupStep(ACTION_GROUP.HELP, 'guide.help.openGroup'),
      ...(canRevealMin
        ? [{ target: GUIDE_TARGET.helpOption(PURCHASE.REVEAL_MIN), text: 'guide.help.minimum', advance: NEXT, backIfMissing: true }]
        : []),
      { target: GUIDE_TARGET.helpOption(PURCHASE.AUTO_STEP), text: 'guide.help.autoStep', advance: NEXT, backIfMissing: true },
    ],
  }
}

/**
 * The level's tools, like the help guide: the player opens the Tools dropdown, then each tool and buying a use
 * are described in turn. It covers all the level's tools, so it marks each tool's guide done.
 *
 *   id       the tool guide that runs (GUIDE_ID.tool(...))
 *   toolIds  the level's tools, in the list's order
 */
export function toolsGuide(id, toolIds) {
  return {
    id,
    ns: NAMESPACES.CHAINULUS,
    doneIds: toolIds.map(GUIDE_ID.tool),
    steps: [
      { target: TOOLS_CONTROL, text: 'guide.tools.open', advance: CLICK },
      openGroupStep(ACTION_GROUP.TOOLS, 'guide.tools.openGroup'),
      ...toolIds.map((toolId) => ({ target: GUIDE_TARGET.toolOption(toolId), text: `guide.tools.${toolId}`, advance: NEXT, backIfMissing: true })),
      // All the "+1" options together
      { target: toolIds.map(GUIDE_TARGET.toolBuyOption), highlightAll: true, text: 'guide.tools.buyUse', advance: NEXT, backIfMissing: true },
    ],
  }
}

/**
 * Routes, like the help guide: the player opens the routes dropdown, then the route list and "New route" are
 * described, and last the rename button (after the dropdown, so the open list doesn't cover it).
 */
export function routesGuide() {
  return {
    id: GUIDE_ID.ROUTES,
    ns: NAMESPACES.CHAINULUS,
    steps: [
      { target: GUIDE_TARGET.ROUTES_BUTTON, text: 'guide.routes.open', advance: CLICK },
      { target: GUIDE_TARGET.ROUTE_OPTION, highlightAll: true, text: 'guide.routes.list', advance: NEXT, backIfMissing: true },
      { target: GUIDE_TARGET.NEW_ROUTE_OPTION, text: 'guide.routes.newRoute', advance: NEXT, backIfMissing: true },
      { target: GUIDE_TARGET.ROUTE_RENAME, text: 'guide.routes.rename', advance: NEXT },
    ],
  }
}
