import { useState } from 'react'
import { BottomSheet } from '../../components/BottomSheet'
import { useData } from '../../data/dataContext'
import { attributeInfo } from '../../lib/labels'
import type { AppearanceView } from './appearanceView'

export function AppearanceSheet({ item, onClose }: { item: AppearanceView; onClose: () => void }) {
  const { setAppearanceNote, removeAppearance } = useData()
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
    </BottomSheet>
  )
}
