/** was-at logo: a route line ending at a stop. */
export function BrandMark({ size = 32 }) {
  return (
    <span className="vt-brand-mark" style={{ width: size, height: size, borderRadius: size * 0.25 }} aria-hidden="true">
      <svg viewBox="0 0 40 40" width={size * 0.66} height={size * 0.66} fill="none" stroke="currentColor"
        strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 30c5 0 6-8 11-8s5 6 9 6 4-14 8-14" />
        <circle cx="34" cy="14" r="3" fill="currentColor" />
      </svg>
    </span>
  );
}
