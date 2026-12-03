/** Drawn "×" (a text ✕ renders differently per font / iOS and is not centred). */
export function XIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden focusable="false">
      <path d="M2 2 12 12 M12 2 2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  )
}

/** Round close / cancel button with a fixed size, centred icon. */
export function CloseButton({ onClick, label = 'Zamknij' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" className="close-btn" onClick={onClick} aria-label={label}>
      <XIcon />
    </button>
  )
}
