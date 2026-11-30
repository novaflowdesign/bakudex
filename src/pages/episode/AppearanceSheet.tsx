import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BottomSheet } from '../../components/BottomSheet'
import { Segmented, StarButton } from '../../components/Segmented'
import { useData } from '../../data/dataContext'
import { attributeInfo, VARIANT_STATUS_LABELS } from '../../lib/labels'
import type { AppearanceView } from './appearanceView'

export function AppearanceSheet({ item, onClose }: { item: AppearanceView; onClose: () => void }) {
  const { data, setAppearanceNote, removeAppearance, updateVariant } = useData()
  // Live variant (the `item` prop is a snapshot taken when the sheet opened).
  const variant = data.variants.find((v) => v.id === item.variant.id) ?? item.variant
  const [note, setNote] = useState(item.appearance.note ?? '')
  const [confirmDelete, setConfirmDelete] = useState(false)

  const title = `${item.bakugan.name} ${attributeInfo(item.variant.attribute).label}`

  function save() {
    const trimmed = note.trim()
    if (trimmed !== (item.appearance.note ?? '')) setAppearanceNote(item.appearance.id, trimmed || null)
    onClose()
  }

  return (
    <BottomSheet title={title} onClose={onClose}>
      <div className="sheet-row">
        <Segmented
          label="Status wariantu"
          small
          value={variant.status}
          options={VARIANT_STATUS_LABELS}
          onChange={(status) => updateVariant(variant.id, { status })}
        />
        <StarButton
          on={variant.is_favorite}
          onToggle={() => updateVariant(variant.id, { is_favorite: !variant.is_favorite })}
        />
      </div>
      {item.bakugan.status !== 'active' && (
        <p className="muted small">
          Cały Bakugan ma status „{item.bakugan.status === 'curiosity' ? 'Ciekawostka' : 'Nie wydano'}” (zmienisz w
          szczegółach).
        </p>
      )}
      <label className="field">
        Notatka
        <textarea
          rows={3}
          placeholder="np. czyj to Bakugan"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      <div className="sheet__actions">
        <button className="btn btn--primary" onClick={save}>
          Zapisz
        </button>
        {confirmDelete ? (
          <button
            className="btn btn--danger"
            onClick={() => {
              removeAppearance(item.appearance.id)
              onClose()
            }}
          >
            Na pewno? Usuń
          </button>
        ) : (
          <button className="btn btn--ghost-danger" onClick={() => setConfirmDelete(true)}>
            Usuń z odcinka
          </button>
        )}
      </div>
      <p className="muted small">
        Usunięcie wystąpienia nie usuwa Bakugana ani posiadanych egzemplarzy.
      </p>
      <Link className="detail-link" to={`/bakugan/${item.bakugan.id}`}>
        Szczegóły Bakugana ›
      </Link>
    </BottomSheet>
  )
}
