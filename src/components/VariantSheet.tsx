import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../data/dataContext'
import type { OwnedItem } from '../data/types'
import { attributeInfo } from '../lib/labels'
import { formatPrice } from '../lib/price'
import { BottomSheet } from './BottomSheet'
import { draftFrom, draftToFields } from './ownedDraft'
import { OwnedFields } from './OwnedFields'
import { VariantThumb } from './VariantThumb'

/**
 * Owned copies of one variant: list, edit, add another, delete.
 * Opened from a filled tick (episode) or a collection tile.
 */
export function VariantSheet({ variantId, onClose }: { variantId: string; onClose: () => void }) {
  const { data, addOwnedItem } = useData()
  const [editingId, setEditingId] = useState<string | null>(null)

  const variant = data.variants.find((v) => v.id === variantId)
  const bakugan = variant && data.bakugans.find((b) => b.id === variant.bakugan_id)
  if (!variant || !bakugan) return null

  const items = data.ownedItems.filter((o) => o.variant_id === variantId)
  const editing = items.find((o) => o.id === editingId)
  const title = `${bakugan.name} ${attributeInfo(variant.attribute).label}`

  return (
    <BottomSheet title={title} onClose={onClose}>
      {editing ? (
        <ItemEditor
          key={editing.id}
          item={editing}
          isLast={items.length === 1}
          onDone={() => setEditingId(null)}
        />
      ) : (
        <>
          <div className="variant-head">
            <VariantThumb name={bakugan.name} attribute={variant.attribute} owned={items.length > 0} size={56} />
            <span className="muted">
              {items.length === 0
                ? 'Nie masz egzemplarza tego wariantu.'
                : `Posiadane egzemplarze: ${items.length}`}
            </span>
          </div>
          <ul className="copy-list">
            {items.map((item, i) => (
              <li key={item.id}>
                <button className="copy-row" onClick={() => setEditingId(item.id)}>
                  <span className="copy-row__num">#{i + 1}</span>
                  <span className="copy-row__main">
                    <span>{item.finish === 'translucent' ? 'Translucent' : 'Standard'}</span>
                    {item.notes && <span className="muted small">{item.notes}</span>}
                  </span>
                  <span className="copy-row__price">{item.price !== null ? formatPrice(item.price) : '—'}</span>
                  <span className="muted" aria-hidden>
                    ›
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="sheet__actions">
            <button className="btn" onClick={() => setEditingId(addOwnedItem(variantId))}>
              + Dodaj {items.length === 0 ? 'egzemplarz' : 'kolejny egzemplarz'}
            </button>
          </div>
          <Link className="detail-link" to={`/bakugan/${bakugan.id}`} onClick={onClose}>
            Szczegóły Bakugana ›
          </Link>
        </>
      )}
    </BottomSheet>
  )
}

function ItemEditor({ item, isLast, onDone }: { item: OwnedItem; isLast: boolean; onDone: () => void }) {
  const { updateOwnedItem, removeOwnedItem } = useData()
  const [draft, setDraft] = useState(() => draftFrom(item))
  const [confirmDelete, setConfirmDelete] = useState(false)
  const fields = draftToFields(draft)

  function save() {
    if (!fields) return
    updateOwnedItem(item.id, fields)
    onDone()
  }

  return (
    <>
      <OwnedFields draft={draft} onChange={setDraft} />
      <div className="sheet__actions">
        <button className="btn btn--primary" disabled={!fields} onClick={save}>
          Zapisz
        </button>
        <button className="btn" onClick={onDone}>
          Anuluj
        </button>
        {confirmDelete ? (
          <button
            className="btn btn--danger"
            onClick={() => {
              removeOwnedItem(item.id)
              onDone()
            }}
          >
            Na pewno? Usuń
          </button>
        ) : (
          <button className="btn btn--ghost-danger" onClick={() => setConfirmDelete(true)}>
            Usuń egzemplarz
          </button>
        )}
      </div>
      {confirmDelete && isLast && (
        <p className="error small">
          To ostatni egzemplarz: wariant wróci do brakujących, a odcinki z nim stracą zaliczenie.
        </p>
      )}
    </>
  )
}
