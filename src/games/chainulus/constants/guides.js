// Chainulus' interactive guides (see shared/guide/Guide.jsx and logic/guides.js).
import { CONFIRM_MOTION } from './motion.js'

/** Guide ids (saved once done). There is one tools guide per tool. */
export const GUIDE_ID = {
  BASIC: 'chainulus.basic',
  HELP: 'chainulus.help',
  ROUTES: 'chainulus.routes',
  tool: (toolId) => `chainulus.tools.${toolId}`,
}

/** The Guides menu's items. */
export const GUIDE_MENU_ITEM = {
  BASIC: 'basic',
  ROUTES: 'routes',
  HELP: 'help',
  TOOLS: 'tools',
}

/** What the guides point at; elements carry these through guideTarget(). */
export const GUIDE_TARGET = {
  GOAL: 'chainulus.goal',
  CURRENT: 'chainulus.current',
  /** The first number / operator the player can change, and its picker's options by value. */
  NUMBER: 'chainulus.number',
  numberOption: (value) => `chainulus.number.${value}`,
  OPERATOR: 'chainulus.operator',
  operatorOption: (value) => `chainulus.operator.${value}`,
  CONFIRM: 'chainulus.confirm',
  HISTORY: 'chainulus.history',
  /** Wide layout's dropdowns; the small layout has the Actions dropdown instead, with a group per dropdown. */
  HELP_BUTTON: 'chainulus.helpButton',
  TOOLS_BUTTON: 'chainulus.toolsButton',
  ACTIONS_BUTTON: 'chainulus.actionsButton',
  actionsGroup: (groupId) => `chainulus.actions.${groupId}`,
  /** Options in the Help and Tools lists: a help by its PURCHASE kind, a tool and "+1 tool" by the tool's id. */
  helpOption: (kind) => `chainulus.help.${kind}`,
  toolOption: (toolId) => `chainulus.tool.${toolId}`,
  toolBuyOption: (toolId) => `chainulus.toolBuy.${toolId}`,
  /** The routes dropdown, its route options (all of them), its "New route" option, and the rename button. */
  ROUTES_BUTTON: 'chainulus.routesButton',
  ROUTE_OPTION: 'chainulus.routeOption',
  NEW_ROUTE_OPTION: 'chainulus.newRouteOption',
  ROUTE_RENAME: 'chainulus.routeRename',
}

/** Levels where a guide starts by itself (the tools guides start on the first level with each tool). */
export const GUIDE_LEVEL = {
  BASIC: { worldNo: 1, levelNo: 1 },
  ROUTES: { worldNo: 1, levelNo: 2 },
  HELP: { worldNo: 1, levelNo: 3 },
}

/** CONFIRM! folds the equation, then the step flies into History: point at History once it has landed. */
export const AFTER_CONFIRM_DELAY = CONFIRM_MOTION.COLLAPSE_DURATION + CONFIRM_MOTION.STEP_DURATION + CONFIRM_MOTION.SNAP_DURATION
