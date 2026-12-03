import type { OwnedItemFields } from '../data/dataContext'
import { parsePrice } from '../lib/price'
import { FINISH_LABELS } from '../lib/labels'
import { FinishIcon } from './FinishIcon'
import type { OwnedDraft } from './ownedDraft'

const FINISHES: OwnedItemFields['finish'][] = ['standard', 'translucent']

export function OwnedFields({ draft, onChange }: { draft: OwnedDraft; onChange: (d: OwnedDraft) => void }) {
  const priceInvalid = parsePrice(draft.price) === undefined
  return (
    <div className="form">
      <div className="field">
        Wykończenie
        <div className="segmented segmented--2" role="radiogroup" aria-label="Wykończenie">
          {FINISHES.map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={draft.finish === f}
              className={`segmented__item finish-option${draft.finish === f ? ' segmented__item--on' : ''}`}
              onClick={() => onChange({ ...draft, finish: f })}
            >
              <FinishIcon finish={f} size={20} />
              {FINISH_LABELS[f]}
            </button>
          ))}
        </div>
        <span className="muted small">
          {draft.finish === 'standard'
            ? 'Standard liczy się do Master setu (jak w anime).'
            : 'Translucent nie występował w anime: trafia do Dodatkowych i liczy się tylko do Base setu.'}
        </span>
      </div>
      <label className="field">
        Cena (zł)
        <input
          type="text"
          inputMode="decimal"
          placeholder="opcjonalnie, np. 49,99"
          value={draft.price}
          aria-invalid={priceInvalid}
          onChange={(e) => onChange({ ...draft, price: e.target.value })}
        />
        {priceInvalid && <span className="error small">Wpisz kwotę, np. 49,99</span>}
      </label>
      <label className="field">
        Notatka
        <textarea
          rows={2}
          placeholder="np. skąd, stan"
          value={draft.notes}
          onChange={(e) => onChange({ ...draft, notes: e.target.value })}
        />
      </label>
    </div>
  )
}
