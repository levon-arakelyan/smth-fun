// Tools the player can put on the equation's numbers (never on the current value).
// A level lists the tools it offers in `tools`; texts: "tools.*" in src/locales/<language>/chainulus.json.

/** Tool ids, as used in a level's `tools` config. */
export const TOOL = {
  ROOT: 'root',
  PAREN: 'paren',
  ABS: 'abs',
  FACT: 'fact',
}

/** Order of the tools in the toolbox. */
export const TOOL_ORDER = [TOOL.ROOT, TOOL.FACT, TOOL.PAREN, TOOL.ABS]

/** What each tool's toolbox button shows. */
export const TOOL_SYMBOL = {
  [TOOL.ROOT]: '√',
  [TOOL.FACT]: 'n!',
  [TOOL.PAREN]: '( )',
  [TOOL.ABS]: '| |',
}

/** The factorial mark after a number. */
export const FACT_SIGN = '!'

/** Tools that cover a range of neighbouring numbers; ranges never overlap, whatever their tool. */
export const RANGE_TOOLS = [TOOL.ROOT, TOOL.PAREN, TOOL.ABS]

/** Fewest numbers a range tool covers: parentheses around a single number would change nothing. */
export const MIN_RANGE_SPAN = {
  [TOOL.ROOT]: 1,
  [TOOL.PAREN]: 2,
  [TOOL.ABS]: 1,
}

/** Range tools drawn as a pair of brackets on both sides of their numbers (the root draws a roof instead). */
export const BRACKET_TOOLS = [TOOL.PAREN, TOOL.ABS]

/** Where each tool's placed items are kept in a tools object (see logic/tools.js). */
export const TOOL_LIST = {
  [TOOL.ROOT]: 'roots',
  [TOOL.PAREN]: 'parens',
  [TOOL.ABS]: 'abs',
  [TOOL.FACT]: 'facts',
}

/** Smallest allowed `uses` of a tool. */
export const MIN_TOOL_USES = 1

/** Key that cancels placing a tool. */
export const CANCEL_PLACING_KEY = 'Escape'
