import { useState } from 'react'
import { useData } from '../data/dataContext'
import { formatPrice } from '../lib/price'
import { shownVariantStatus, VARIANT_STATUS_LABELS } from '../lib/labels'
import { BottomSheet } from './BottomSheet'
import { FinishTag } from './FinishIcon'
import { draftFrom, draftToFields } from './ownedDraft'
import { OwnedFields } from './OwnedFields'
import { EditBakuganButton, PreviewCard } from './PreviewCard'
import { Segmented } from './Segmented'

/**
 * One position (owned copy). Opens as a preview (photo, name, attribute, star,
 * status, note); „Edytuj pozycję” reveals status, finish, price and note.
 * Opened from a collection tile and a filled tick in an episode.
 */
export function PositionSheet({ itemId, onClose }: { itemId: string; onClose: () => void }) {
  const { data, updateOwnedItem, removeOwnedItem, updateVariant } = useData()
  const item = data.ownedItems.find((o) => o.id === itemId)
  const variant = item && data.variants.find((v) => v.id === item.variant_id)
  const bakugan = variant && data.bakugans.find((b) => b.id === variant.bakugan_id)
  const [draft, setDraft] = useState(() => (item ? draftFrom(item) : null))
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  if (!item || !variant || !bakugan || !draft) return null

  const fields = draftToFields(draft)
  const isLast = data.ownedItems.filter((o) => o.variant_id === variant.id && o.finish === item.finish).length === 1
  const curiosity =
    item.finish === 'translucent' || variant.status !== 'to_collect' || bakugan.status !== 'active'

  function save() {
    if (!fields) return
    updateOwnedItem(itemId, fields)
    onClose()
  }

  const remove = confirmDelete ? (
    <button
      className="btn btn--danger"
      onClick={() => {
        removeOwnedItem(itemId)
        onClose()
      }}
    >
      Na pewno? Usuń
    </button>
  ) : (
    <button className="btn btn--ghost-danger" onClick={() => setConfirmDelete(true)}>
      Usuń pozycję
    </button>
  )

  return (
    <BottomSheet title="Pozycja w kolekcji" onClose={onClose}>
      <PreviewCard
        bakugan={bakugan}
        variant={variant}
        owned
        paths={[item.image_path, variant.image_path, bakugan.image_path]}
        curiosity={curiosity}
        note={item.notes}
        details={
          <>
            <FinishTag finish={item.finish} />
            {item.price !== null && <span className="muted">{formatPrice(item.price)}</span>}
          </>
        }
      />

      {editing ? (
        <>
          <div className="form">
            <div className="field">
              Status
              {draft.finish === 'standard' ? (
                <>
                  <Segmented
                    label="Status"
                    small
                    value={shownVariantStatus(variant.status)}
                    options={VARIANT_STATUS_LABELS}
                    onChange={(status) => updateVariant(variant.id, { status })}
                  />
                  {bakugan.status !== 'active' && (
                    <span className="muted small">Cały Bakugan ma status „Dodatkowy” (zmienisz w edycji Bakugana).</span>
                  )}
                </>
              ) : (
                <span className="muted small">Translucent jest zawsze Dodatkowy.</span>
              )}
            </div>
          </div>
          <OwnedFields draft={draft} onChange={setDraft} />
          <div className="sheet__actions">
            <button className="btn btn--primary" disabled={!fields} onClick={save}>
              Zapisz
            </button>
            <EditBakuganButton bakuganId={bakugan.id} onClose={onClose} />
            {remove}
          </div>
        </>
      ) : (
        <div className="sheet__actions">
          <button className="btn btn--primary" onClick={() => setEditing(true)}>
            Edytuj pozycję
          </button>
          <EditBakuganButton bakuganId={bakugan.id} onClose={onClose} />
          {remove}
        </div>
      )}
      {confirmDelete && isLast && item.finish === 'standard' && (
        <p className="error small">
          To ostatnia pozycja Standard tego wariantu: wróci do brakujących, a odcinki z nim stracą zaliczenie.
        </p>
      )}
    </BottomSheet>
  )
}
