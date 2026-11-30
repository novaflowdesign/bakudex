import { percent } from '../progress/computeProgress'
import type { Counter } from '../progress/types'

/** "X z Y" */
export function CountLabel({ counter, className = '' }: { counter: Counter; className?: string }) {
  return (
    <span className={`count ${className}`}>
      <strong>{counter.owned}</strong> z {counter.total}
    </span>
  )
}

export function ProgressBar({ counter, complete }: { counter: Counter; complete?: boolean }) {
  const p = percent(counter) ?? 0
  return (
    <div
      className={`bar${complete ? ' bar--complete' : ''}`}
      role="progressbar"
      aria-valuenow={p}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="bar__fill" style={{ width: `${p}%` }} />
    </div>
  )
}

export function Donut({ counter, complete, size = 96 }: { counter: Counter; complete?: boolean; size?: number }) {
  const p = percent(counter)
  const stroke = 10
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg
      className={`donut${complete ? ' donut--complete' : ''}`}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={p === null ? 'brak danych' : `${p}%`}
    >
      <circle className="donut__track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" />
      <circle
        className="donut__fill"
        cx={size / 2}
        cy={size / 2}
        r={r}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - (p ?? 0) / 100)}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="donut__label">
        {p === null ? '–' : `${p}%`}
      </text>
    </svg>
  )
}
