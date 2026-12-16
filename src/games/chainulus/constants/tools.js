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

/** Marks a factorial after the power in a factorial's key (see factKey in logic/tools.js). */
export const FACT_AFTER_POW_KEY = '^'

/**
 * Tools that cover a range of neighbouring numbers. Ranges may nest (one inside another), never cross
 * (see rangesProblem in logic/tools.js).
 */
export const RANGE_TOOLS = [TOOL.ROOT, TOOL.PAREN, TOOL.ABS]

/** Most ranges inside one another (1 = no nesting). */
export const MAX_RANGE_DEPTH = 3

/**
 * Different tools may cover exactly the same numbers only in this order, outer first: (√|x|), (√x), (|x|), √|x|.
 * The other way round they change nothing (|√x| is just √x), and neither does a second range of the same tool.
 * Parentheses around a range on the same numbers change nothing either, but they let a range grow over all the
 * numbers in parentheses.
 */
export const SAME_SPAN_ORDER = [TOOL.PAREN, TOOL.ROOT, TOOL.ABS]

/**
 * The brackets drawn around what a factorial after a power takes, (3²)!, ((2 + 3)²)!, nest on the same numbers as a
 * range: around a number, inside every range (after the last of SAME_SPAN_ORDER); around a range, right outside it
 * (this much before that range's place in SAME_SPAN_ORDER). The brackets of a range taking a power that need them
 * ((√9)², see BRACKETED_POW_TOOLS) sit between the two (BEFORE_POW_OFFSET): ((√9)²)!.
 */
export const GROUP_SPAN_RANK = { AROUND_NUMBER: SAME_SPAN_ORDER.length, AROUND_RANGE_OFFSET: -0.5, BEFORE_POW_OFFSET: -0.25 }

/** Why a set of ranges isn't allowed (see rangesProblem in logic/tools.js). */
export const RANGE_PROBLEM = {
  CROSS: 'cross',
  SAME_SPAN: 'sameSpan',
  TOO_DEEP: 'tooDeep',
  POW_TOOL: 'powTool',
  POW_TWICE: 'powTwice',
  FACT_TWICE: 'factTwice',
  FACT_TOOL: 'factTool',
}

/**
 * Range tools that can take their last number's power, so it raises the whole range: (5 + 6)², |5 − 9|³, (√9)².
 */
export const POW_TAKING_TOOLS = [TOOL.PAREN, TOOL.ABS, TOOL.ROOT]

/**
 * Range tools drawn (and written in History) with brackets around them when they take a power: √9² would read as
 * √(9²), so it's (√9)².
 */
export const BRACKETED_POW_TOOLS = [TOOL.ROOT]

/** Range tools that can take their last number's fixed factorial: (4 + 2)!, |1 − 3|! (not a root). */
export const FACT_TAKING_TOOLS = [TOOL.PAREN, TOOL.ABS]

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

/**
 * Worked examples in a tool's explanation (the placing hint's info button), as LaTeX for MathFormula. The texts around
 * them: "tools.info.<tool>" in the locale files.
 */
export const TOOL_INFO_EXAMPLES = {
  [TOOL.ROOT]: ['\\sqrt{9} = 3', '\\sqrt{16} = 4', '\\sqrt{7 + 9} = \\sqrt{16} = 4'],
  [TOOL.FACT]: ['3! = 1 \\times 2 \\times 3 = 6', '4! = 1 \\times 2 \\times 3 \\times 4 = 24', '0! = 1'],
  [TOOL.PAREN]: ['(2 + 3) \\times 4 = 5 \\times 4 = 20', '2 + 3 \\times 4 = 2 + 12 = 14'],
  [TOOL.ABS]: ['\\lvert -5 \\rvert = 5', '\\lvert 5 \\rvert = 5', '\\lvert 2 - 7 \\rvert = \\lvert -5 \\rvert = 5'],
}

/** Key that cancels placing a tool. */
export const CANCEL_PLACING_KEY = 'Escape'
