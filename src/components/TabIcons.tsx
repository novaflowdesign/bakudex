import { useId } from 'react'

const line = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

/** Series: a screen (the anime) with a play mark. */
export function SeriesIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
      <rect x="3" y="5" width="18" height="12" rx="2.5" {...line} />
      <path d="M10.5 8.6v4.8l4-2.4z" fill="currentColor" />
      <path d="M8 20.5h8" {...line} />
    </svg>
  )
}

/** Dex: a grid of tiles. */
export function DexIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" {...line} />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" {...line} />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" {...line} />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" {...line} />
    </svg>
  )
}

/** Collection: a display case with balls. */
export function CollectionIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
      <rect x="3" y="4" width="18" height="16" rx="2.5" {...line} />
      <path d="M3 12h18" {...line} />
      <circle cx="8" cy="8.2" r="2" {...line} />
      <circle cx="16" cy="8.2" r="2" {...line} />
      <circle cx="12" cy="16.2" r="2" {...line} />
    </svg>
  )
}

/** Favourites: a star. */
export function StarIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
      <path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" {...line} />
    </svg>
  )
}

/**
 * Centre "add" button art: a closed Bakugan ball (generic, Pyrus red) with a
 * seam and highlight, plus a small "+" badge.
 */
export function AddBallIcon({ size = 44 }: { size?: number }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs>
        <radialGradient id={`${id}b`} cx="35%" cy="28%" r="80%">
          <stop offset="0" stopColor="#ff9a8f" />
          <stop offset="0.45" stopColor="#e5484d" />
          <stop offset="1" stopColor="#8f1d22" />
        </radialGradient>
      </defs>
      <circle cx="24" cy="24" r="21" fill={`url(#${id}b)`} stroke="#5e1014" strokeWidth="1.5" />
      {/* seam between the two halves */}
      <path d="M3.5 25.5 Q24 32.5 44.5 25.5" fill="none" stroke="#4a0c10" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M8 18 Q24 12 40 18" fill="none" stroke="#ffb3ab" strokeWidth="1.2" strokeLinecap="round" opacity="0.5" />
      <ellipse cx="16" cy="13" rx="6" ry="3.2" fill="#fff" opacity="0.55" transform="rotate(-25 16 13)" />
      {/* "+" badge */}
      <circle cx="37" cy="37" r="9" fill="#14141c" />
      <circle cx="37" cy="37" r="7.5" fill="#f5b301" />
      <path d="M37 33v8M33 37h8" stroke="#1a1a1a" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}
