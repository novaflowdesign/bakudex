import type { OwnedItemFields } from '../data/dataContext'
import { parsePrice } from '../lib/price'
import type { OwnedDraft } from './ownedDraft'

const FINISHES: { id: OwnedItemFields['finish']; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'translucent', label: 'Translucent' },
]

export function OwnedFields({ draft, onChange }: { draft: OwnedDraft; onChange: (d: OwnedDraft) => void }) {
  const priceInvalid = parsePrice(draft.price) === undefined
  return (
    <div className="form">
      <div className="field">
        Wykończenie
        <div className="segmented segmented--2" role="radiogroup" aria-label="Wykończenie">
          {FINISHES.map((f) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={draft.finish === f.id}
              className={`segmented__item${draft.finish === f.id ? ' segmented__item--on' : ''}`}
              onClick={() => onChange({ ...draft, finish: f.id })}
            >
              {f.label}
            </button>
          ))}
        </div>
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
