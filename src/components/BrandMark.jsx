/** was-at logo: an @ inside a location pin, gold on ink. */
export function BrandMark({ size = 32 }) {
  return (
    <span className="vt-brand-mark" style={{ width: size, height: size, borderRadius: size * 0.25 }} aria-hidden="true">
      <svg viewBox="0 0 40 40" width={size * 0.66} height={size * 0.66} fill="none" stroke="currentColor"
        strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 36s11-10.5 11-19a11 11 0 0 0-22 0c0 8.5 11 19 11 19z" />
        <circle cx="20" cy="17" r="3" />
        <path d="M23 14v4a2 2 0 0 0 4 0v-1a7 7 0 1 0-3 5.7" />
      </svg>
    </span>
  );
}
