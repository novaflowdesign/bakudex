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
 * Centre "add" button art: a closed Bakugan ball styled after the user's
 * closed (Helix) Dragonoid: red ball, central crest, yellow V wings and side
 * triangles, a small silver panel; plus a small "+" badge. A simplified icon,
 * not a copy of the toy.
 */
export function AddBallIcon({ size = 44, plus = true }: { size?: number; plus?: boolean }) {
  const id = useId()
  const red = `${id}r`
  const yellow = `${id}y`
  const clip = `${id}c`
  const Y = `url(#${yellow})`
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <defs>
        <radialGradient id={red} cx="38%" cy="30%" r="80%">
          <stop offset="0" stopColor="#ff6a5c" />
          <stop offset="0.5" stopColor="#d81f26" />
          <stop offset="1" stopColor="#7d0a10" />
        </radialGradient>
        <linearGradient id={yellow} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe066" />
          <stop offset="1" stopColor="#f59a0b" />
        </linearGradient>
        <clipPath id={clip}>
          <circle cx="24" cy="24" r="21" />
        </clipPath>
      </defs>
      <circle cx="24" cy="24" r="21" fill={`url(#${red})`} />
      <g clipPath={`url(#${clip})`}>
        {/* central crest */}
        <path d="M20.5 3 L27.5 3 L26.5 27 L24 31 L21.5 27 Z" fill="#b5121a" stroke="#5e070b" strokeWidth="0.8" />
        <path d="M22.3 5 L25.7 5 L25.1 24 L24 26 L22.9 24 Z" fill={Y} />
        {/* V wings */}
        <path d="M19.5 9 L9 21 L10.5 25.5 L20.5 16 Z" fill={Y} stroke="#8a4a05" strokeWidth="0.7" />
        <path d="M28.5 9 L39 21 L37.5 25.5 L27.5 16 Z" fill={Y} stroke="#8a4a05" strokeWidth="0.7" />
        {/* inner red ridges */}
        <path d="M18.5 19 L13 27 L18 33 L21 27 Z" fill="#c4161e" stroke="#5e070b" strokeWidth="0.7" />
        <path d="M29.5 19 L35 27 L30 33 L27 27 Z" fill="#c4161e" stroke="#5e070b" strokeWidth="0.7" />
        {/* side triangles */}
        <path d="M4 17 L9.5 24 L3.5 27 Z" fill={Y} stroke="#8a4a05" strokeWidth="0.6" />
        <path d="M44 17 L38.5 24 L44.5 27 Z" fill={Y} stroke="#8a4a05" strokeWidth="0.6" />
        {/* lower jaw line and silver panel */}
        <path d="M14 34 L24 38.5 L34 34" fill="none" stroke="#f5b301" strokeWidth="2" strokeLinejoin="round" />
        <rect x="20.5" y="39" width="7" height="4" rx="1" fill="#d9dde3" stroke="#6b7280" strokeWidth="0.6" />
      </g>
      <circle cx="24" cy="24" r="21" fill="none" stroke="#4a060a" strokeWidth="1.4" />
      <ellipse cx="15" cy="11.5" rx="5" ry="2.4" fill="#fff" opacity="0.45" transform="rotate(-30 15 11.5)" />
      {/* "+" badge */}
      {plus && (
        <>
          <circle cx="39.5" cy="39.5" r="7.5" fill="#14141c" />
          <circle cx="39.5" cy="39.5" r="6.2" fill="#f5b301" />
          <path d="M39.5 36.2v6.6M36.2 39.5h6.6" stroke="#1a1a1a" strokeWidth="2.1" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}
