import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../data/dataContext'
import type { Bakugan, OwnedItem, Variant } from '../data/types'
import { attributeInfo } from '../lib/labels'
import { usePhotoUpload } from '../images/usePhotoUpload'
import { formatPrice } from '../lib/price'
import { BottomSheet } from './BottomSheet'
import { draftFrom, draftToFields } from './ownedDraft'
import { FinishTag } from './FinishIcon'
import { OwnedFields } from './OwnedFields'
import { FileButton } from './PhotoSheet'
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
          variant={variant}
          bakugan={bakugan}
          isLast={items.length === 1}
          onDone={() => setEditingId(null)}
        />
      ) : (
        <>
          <div className="variant-head">
            <VariantThumb
              name={bakugan.name}
              attribute={variant.attribute}
              owned={items.length > 0}
              size={56}
              paths={[variant.image_path, bakugan.image_path]}
            />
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
                  <VariantThumb
                    name={bakugan.name}
                    attribute={variant.attribute}
                    owned
                    size={36}
                    paths={[item.image_path, variant.image_path, bakugan.image_path]}
                  />
                  <span className="copy-row__main">
                    <FinishTag finish={item.finish} />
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

function ItemEditor({
  item,
  variant,
  bakugan,
  isLast,
  onDone,
}: {
  item: OwnedItem
  variant: Variant
  bakugan: Bakugan
  isLast: boolean
  onDone: () => void
}) {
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
      <ItemPhoto item={item} variant={variant} bakugan={bakugan} />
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

/** Own photo of a copy. Saved at once (independent of the form's Zapisz). */
/**
 * Photo of a copy. Shows the same picture as its collection tile: the copy's own
 * photo, otherwise the variant's, otherwise the Bakugan's.
 */
function ItemPhoto({ item, variant, bakugan }: { item: OwnedItem; variant: Variant; bakugan: Bakugan }) {
  const { setImage } = useData()
  const { pick, busy } = usePhotoUpload((image) => setImage('owned_items', item.id, image), 'owned')
  const [confirmRemove, setConfirmRemove] = useState(false)
  return (
    <div className="item-photo">
      <VariantThumb
        name={bakugan.name}
        attribute={variant.attribute}
        owned
        size={72}
        paths={[item.image_path, variant.image_path, bakugan.image_path]}
      />
      <div className="item-photo__actions">
        <span className="muted small">
          {item.image_path
            ? 'Własne zdjęcie tej pozycji'
            : variant.image_path
              ? 'Zdjęcie wariantu. Możesz dodać własne zdjęcie tej pozycji.'
              : bakugan.image_path
                ? 'Zdjęcie Bakugana. Możesz dodać własne zdjęcie tej pozycji.'
                : 'Brak zdjęcia.'}
        </span>
        <FileButton
          small
          label={busy ? 'Przetwarzanie…' : item.image_path ? 'Zmień zdjęcie' : 'Dodaj własne zdjęcie'}
          disabled={busy}
          onFile={pick}
        />
        {item.image_path &&
          (confirmRemove ? (
            <button
              className="btn btn--small btn--danger"
              onClick={() => {
                setImage('owned_items', item.id, null)
                setConfirmRemove(false)
              }}
            >
              Na pewno?
            </button>
          ) : (
            <button className="btn btn--small btn--ghost-danger" onClick={() => setConfirmRemove(true)}>
              Usuń zdjęcie
            </button>
          ))}
      </div>
    </div>
  )
}
