// Tools the player can put on the equation's numbers (never on the current value).
// A level lists the tools it offers in `tools`; texts: "tools.*" in src/locales/<language>/chainulus.json.

/** Tool ids, as used in a level's `tools` config. */
export const TOOL = {
  ROOT: 'root',
  POWER: 'power',
}

/** Order of the tools in the toolbox. */
export const TOOL_ORDER = [TOOL.ROOT, TOOL.POWER]

/** What each tool's toolbox button shows. */
export const TOOL_SYMBOL = {
  [TOOL.ROOT]: '√',
  [TOOL.POWER]: 'xⁿ',
}

/** Between the power tool's exponents after its name in the tools list: "Power (2, 3)". */
export const EXPONENT_LIST_SEPARATOR = ', '

/** Smallest allowed exponent: a negative one would give fractions. */
export const MIN_POWER = 0

/** Smallest allowed `uses` of a tool. */
export const MIN_TOOL_USES = 1

/** Key that cancels placing a tool. */
export const CANCEL_PLACING_KEY = 'Escape'
