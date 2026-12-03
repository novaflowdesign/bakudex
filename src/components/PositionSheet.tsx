import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../data/dataContext'
import { attributeInfo, shownVariantStatus, VARIANT_STATUS_LABELS } from '../lib/labels'
import { BottomSheet } from './BottomSheet'
import { draftFrom, draftToFields } from './ownedDraft'
import { OwnedFields } from './OwnedFields'
import { Segmented } from './Segmented'

/**
 * One position (owned copy), edited directly: status, finish, price, note, delete.
 * Opened from a collection tile, a filled tick in an episode and "›" in Bakugan details.
 */
export function PositionSheet({ itemId, onClose }: { itemId: string; onClose: () => void }) {
  const { data, updateOwnedItem, removeOwnedItem, updateVariant } = useData()
  const item = data.ownedItems.find((o) => o.id === itemId)
  const variant = item && data.variants.find((v) => v.id === item.variant_id)
  const bakugan = variant && data.bakugans.find((b) => b.id === variant.bakugan_id)
  const [draft, setDraft] = useState(() => (item ? draftFrom(item) : null))
  const [confirmDelete, setConfirmDelete] = useState(false)
  if (!item || !variant || !bakugan || !draft) return null

  const fields = draftToFields(draft)
  const isLast = data.ownedItems.filter((o) => o.variant_id === variant.id && o.finish === item.finish).length === 1
  const title = `${bakugan.name} ${attributeInfo(variant.attribute).label}`

  function save() {
    if (!fields) return
    updateOwnedItem(itemId, fields)
    onClose()
  }

  return (
    <BottomSheet title={title} onClose={onClose}>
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
                <span className="muted small">Cały Bakugan ma status „Dodatkowy” (zmienisz w szczegółach).</span>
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
        {confirmDelete ? (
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
        )}
      </div>
      {confirmDelete && isLast && item.finish === 'standard' && (
        <p className="error small">
          To ostatnia pozycja Standard tego wariantu: wróci do brakujących, a odcinki z nim stracą zaliczenie.
        </p>
      )}
      <Link className="detail-link" to={`/bakugan/${bakugan.id}`} onClick={onClose}>
        Szczegóły Bakugana ›
      </Link>
    </BottomSheet>
  )
}
