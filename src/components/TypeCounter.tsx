import { TYPE_SECTION_LABELS } from '../lib/labels'
import type { BakuganType, Counter } from '../progress/types'
import { CountLabel, ProgressBar } from './progress'

/** Compact counter for an extra type (Battle Gear / Traps), enabled in Settings. */
export function TypeCounter({
  type,
  counter,
  label,
  complete,
}: {
  type: BakuganType
  counter: Counter
  label?: string
  complete?: boolean
}) {
  return (
    <div className="type-counter">
      <div className="stat__row small">
        <span>{label ?? TYPE_SECTION_LABELS[type]}</span>
        {counter.total > 0 ? <CountLabel counter={counter} /> : <span className="muted">nic do zebrania</span>}
      </div>
      {counter.total > 0 && <ProgressBar counter={counter} complete={complete} />}
    </div>
  )
}
