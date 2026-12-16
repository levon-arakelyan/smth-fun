import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

/** With `allowClasses`, only \htmlClass is trusted: it adds a CSS class and can't do anything else. */
const trustClasses = (context) => context.command === '\\htmlClass'

/**
 * Renders a LaTeX formula with KaTeX, e.g. <MathFormula tex="6 \times 4 = 24" />.
 * Invalid input is shown in red instead of crashing the page (throwOnError: false).
 * `allowClasses` lets the formula style its parts with \htmlClass{name}{...}.
 */
export default function MathFormula({ tex, className = '', allowClasses = false }) {
  const html = useMemo(
    () => katex.renderToString(tex, { throwOnError: false, ...(allowClasses && { trust: trustClasses, strict: 'ignore' }) }),
    [tex, allowClasses],
  )
  // KaTeX output is generated from our own formula string, not from user input.
  return <span className={`math-formula ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}
