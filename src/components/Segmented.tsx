export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  small,
}: {
  label: string
  value: T
  options: Record<T, string>
  onChange: (value: T) => void
  small?: boolean
}) {
  const keys = Object.keys(options) as T[]
  return (
    <div
      className={`segmented${small ? ' segmented--small' : ''}`}
      style={{ gridTemplateColumns: `repeat(${keys.length}, 1fr)` }}
      role="radiogroup"
      aria-label={label}
    >
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          className={`segmented__item${value === k ? ' segmented__item--on' : ''}`}
          onClick={() => value !== k && onChange(k)}
        >
          {options[k]}
        </button>
      ))}
    </div>
  )
}

export function StarButton({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      className={`star${on ? ' star--on' : ''}`}
      aria-pressed={on}
      aria-label={on ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
      onClick={onToggle}
    >
      {on ? '★' : '☆'}
    </button>
  )
}
