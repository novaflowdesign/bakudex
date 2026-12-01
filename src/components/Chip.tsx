import type { ReactNode } from 'react'

/** Toggle chip for filters; optional attribute colour. */
export function Chip({
  on,
  color,
  ink = '#fff',
  onClick,
  children,
}: {
  on: boolean
  color?: string
  ink?: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      className={`chip${on ? ' chip--on' : ''}`}
      aria-pressed={on}
      style={on && color ? { background: color, borderColor: color, color: ink } : color ? { borderColor: color } : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
