import { useState } from 'react'
import { BottomSheet } from '../../components/BottomSheet'
import { FinishTag } from '../../components/FinishIcon'
import { EditBakuganButton, FavoriteStar, PreviewCard } from '../../components/PreviewCard'
import { useData } from '../../data/dataContext'
import type { AppearanceView } from './appearanceView'

/**
 * An appearance in an episode: preview (photo, name, attribute, status, owned
 * finishes, note), then „Edytuj Bakugana”, „Usuń z odcinka” and the star.
 * The appearance note (e.g. whose Bakugan it is) is edited in place.
 */
export function AppearanceSheet({ item, onClose }: { item: AppearanceView; onClose: () => void }) {
  const { data, setAppearanceNote, removeAppearance } = useData()
  // Live rows (the `item` prop is a snapshot taken when the sheet opened).
  const variant = data.variants.find((v) => v.id === item.variant.id) ?? item.variant
  const bakugan = data.bakugans.find((b) => b.id === item.bakugan.id) ?? item.bakugan
  const appearance = data.appearances.find((a) => a.id === item.appearance.id) ?? item.appearance
  const owned = data.ownedItems.filter((o) => o.variant_id === variant.id)
  const [note, setNote] = useState(appearance.note ?? '')
  const [editingNote, setEditingNote] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  function commitNote() {
    setEditingNote(false)
    const next = note.trim() || null
    if (next !== appearance.note) setAppearanceNote(appearance.id, next)
  }

  const noteSlot = editingNote ? (
    <textarea
      className="preview__note-input"
      rows={2}
      autoFocus
      placeholder="np. czyj to Bakugan"
      value={note}
      onChange={(e) => setNote(e.target.value)}
      onBlur={commitNote}
    />
  ) : (
    <button className="preview__note-btn" onClick={() => setEditingNote(true)}>
      {appearance.note ? (
        <span className="preview__note">{appearance.note}</span>
      ) : (
        <span className="muted small">Brak notatki</span>
      )}{' '}
      <span className="muted small">✎</span>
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
        noteSlot={noteSlot}
        details={
          owned.length === 0 ? (
            <span className="muted">nie posiadasz</span>
          ) : (
            [...new Set(owned.map((o) => o.finish))].map((f) => <FinishTag key={f} finish={f} />)
          )
        }
      />
      <div className="sheet__actions preview-actions">
        <EditBakuganButton bakuganId={bakugan.id} onClose={onClose} />
        {confirmDelete ? (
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
        )}
        <FavoriteStar variant={variant} />
      </div>
      {confirmDelete && (
        <p className="muted small">Usunięcie wystąpienia nie usuwa Bakugana ani posiadanych egzemplarzy.</p>
      )}
    </BottomSheet>
  )
}
