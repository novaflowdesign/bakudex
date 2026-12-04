import { useState } from 'react'
import { BottomSheet } from '../../components/BottomSheet'
import { FinishTag } from '../../components/FinishIcon'
import { EditBakuganButton, PreviewCard } from '../../components/PreviewCard'
import { Segmented } from '../../components/Segmented'
import { useData } from '../../data/dataContext'
import { shownVariantStatus, VARIANT_STATUS_LABELS } from '../../lib/labels'
import type { AppearanceView } from './appearanceView'

/**
 * An appearance in an episode. Opens as a preview (photo, name, attribute,
 * star, status, note); „Edytuj” reveals the status and the appearance note.
 */
export function AppearanceSheet({ item, onClose }: { item: AppearanceView; onClose: () => void }) {
  const { data, setAppearanceNote, removeAppearance, updateVariant } = useData()
  // Live rows (the `item` prop is a snapshot taken when the sheet opened).
  const variant = data.variants.find((v) => v.id === item.variant.id) ?? item.variant
  const bakugan = data.bakugans.find((b) => b.id === item.bakugan.id) ?? item.bakugan
  const appearance = data.appearances.find((a) => a.id === item.appearance.id) ?? item.appearance
  const owned = data.ownedItems.filter((o) => o.variant_id === variant.id)
  const [note, setNote] = useState(appearance.note ?? '')
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  function save() {
    const trimmed = note.trim()
    if (trimmed !== (appearance.note ?? '')) setAppearanceNote(appearance.id, trimmed || null)
    onClose()
  }

  const remove = confirmDelete ? (
    <button
      className="btn btn--danger"
      onClick={() => {
        removeAppearance(appearance.id)
        onClose()
      }}
    >
      Na pewno? Usuń
    </button>
  ) : (
    <button className="btn btn--ghost-danger" onClick={() => setConfirmDelete(true)}>
      Usuń z odcinka
    </button>
  )

  return (
    <BottomSheet title="W odcinku" onClose={onClose}>
      <PreviewCard
        bakugan={bakugan}
        variant={variant}
        owned={item.owned}
        paths={[variant.image_path, bakugan.image_path]}
        curiosity={variant.status !== 'to_collect' || bakugan.status !== 'active'}
        note={appearance.note}
        details={
          owned.length === 0 ? (
            <span className="muted">nie posiadasz</span>
          ) : (
            [...new Set(owned.map((o) => o.finish))].map((f) => <FinishTag key={f} finish={f} />)
          )
        }
      />

      {editing ? (
        <>
          <div className="form">
            <div className="field">
              Status wariantu
              <Segmented
                label="Status wariantu"
                small
                value={shownVariantStatus(variant.status)}
                options={VARIANT_STATUS_LABELS}
                onChange={(status) => updateVariant(variant.id, { status })}
              />
              {bakugan.status !== 'active' && (
                <span className="muted small">Cały Bakugan ma status „Dodatkowy” (zmienisz w edycji Bakugana).</span>
              )}
            </div>
            <label className="field">
              Notatka
              <textarea
                rows={3}
                placeholder="np. czyj to Bakugan"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>
          <div className="sheet__actions">
            <button className="btn btn--primary" onClick={save}>
              Zapisz
            </button>
            <EditBakuganButton bakuganId={bakugan.id} onClose={onClose} />
            {remove}
          </div>
        </>
      ) : (
        <div className="sheet__actions">
          <button className="btn btn--primary" onClick={() => setEditing(true)}>
            Edytuj
          </button>
          <EditBakuganButton bakuganId={bakugan.id} onClose={onClose} />
          {remove}
        </div>
      )}
      {confirmDelete && (
        <p className="muted small">Usunięcie wystąpienia nie usuwa Bakugana ani posiadanych egzemplarzy.</p>
      )}
    </BottomSheet>
  )
}
