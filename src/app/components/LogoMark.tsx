/**
 * The UtoTouren mark: a peak painted with the white-red-white blaze of a Swiss
 * mountain trail (Bergwanderweg). Same shapes as src/app/icon.svg and public/logo.svg.
 * Decorative: always placed next to the "UtoTouren" name.
 */
export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="3 5 26 22" className={`shrink-0 ${className}`}>
      <path d="M3 27L14 5L19 13L22 9.5L29 27Z" fill="#fff" />
      <path d="M9 15H24.2L26.2 20H6.5Z" className="fill-blaze" />
    </svg>
  );
}
