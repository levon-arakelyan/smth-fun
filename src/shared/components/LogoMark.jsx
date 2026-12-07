/** Two linked chain rings (accent and goal colors). Decorative: size it with `className` / CSS. */
export default function LogoMark({ className = '' }) {
  return (
    <svg className={`logo-mark ${className}`} viewBox="0 0 54 34" aria-hidden="true">
      <rect className="logo-ring-1" x="3" y="5" width="28" height="24" rx="12" />
      <rect className="logo-ring-2" x="23" y="5" width="28" height="24" rx="12" />
    </svg>
  )
}
