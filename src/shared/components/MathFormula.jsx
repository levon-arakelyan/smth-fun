import { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'

/**
 * Renders a LaTeX formula with KaTeX, e.g. <MathFormula tex="6 \times 4 = 24" />.
 * Invalid input is shown in red instead of crashing the page (throwOnError: false).
 */
export default function MathFormula({ tex, className = '' }) {
  const html = useMemo(() => katex.renderToString(tex, { throwOnError: false }), [tex])
  // KaTeX output is generated from our own formula string, not from user input.
  return <span className={`math-formula ${className}`} dangerouslySetInnerHTML={{ __html: html }} />
}
