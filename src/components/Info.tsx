import type { ReactNode } from 'react'

/** Small "i" button that toggles an explanation (rendered separately with `InfoText`). */
export function InfoButton({ open, onClick, label }: { open: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      className={`info-btn${open ? ' info-btn--on' : ''}`}
      aria-expanded={open}
      aria-label={`Co to znaczy: ${label}`}
      onClick={onClick}
    >
      i
    </button>
  )
}

export function InfoText({ children }: { children: ReactNode }) {
  return <p className="info-text">{children}</p>
}
