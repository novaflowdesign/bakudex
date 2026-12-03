import { useId } from 'react'
import type { OwnedItem } from '../data/types'
import { FINISH_LABELS } from '../lib/labels'

type Finish = OwnedItem['finish']

/**
 * Finish symbol: a closed Bakugan ball (two halves with a seam).
 * Standard = solid gold; Translucent = see-through teal "glass" with a highlight.
 */
export function FinishIcon({ finish, size = 16 }: { finish: Finish; size?: number }) {
  const id = useId()
  const solid = finish === 'standard'
  return (
    <svg
      className="finish-icon"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      role="img"
      aria-label={FINISH_LABELS[finish]}
    >
      <defs>
        <radialGradient id={id} cx="35%" cy="30%" r="75%">
          {solid ? (
            <>
              <stop offset="0" stopColor="#ffe08a" />
              <stop offset="0.55" stopColor="#f2b32c" />
              <stop offset="1" stopColor="#a86a0c" />
            </>
          ) : (
            <>
              <stop offset="0" stopColor="#d9fbff" stopOpacity="0.9" />
              <stop offset="0.6" stopColor="#5fd4e0" stopOpacity="0.45" />
              <stop offset="1" stopColor="#1f9fb4" stopOpacity="0.6" />
            </>
          )}
        </radialGradient>
      </defs>
      <circle cx="10" cy="10" r="8.5" fill={`url(#${id})`} stroke={solid ? '#8a5608' : '#7fe6f0'} strokeWidth="1.2" />
      <path
        d="M1.8 10.6 Q10 13.4 18.2 10.6"
        fill="none"
        stroke={solid ? '#7a4a06' : '#b9f6fb'}
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity={solid ? 0.8 : 0.9}
      />
      <ellipse cx="7" cy="6" rx="2.6" ry="1.5" fill="#fff" opacity={solid ? 0.55 : 0.8} transform="rotate(-25 7 6)" />
    </svg>
  )
}

/** Icon + name, e.g. in lists. */
export function FinishTag({ finish }: { finish: Finish }) {
  return (
    <span className="finish-tag">
      <FinishIcon finish={finish} size={14} />
      {FINISH_LABELS[finish]}
    </span>
  )
}
