import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { PhotoSheet } from '../../components/PhotoSheet'
import { Segmented, StarButton } from '../../components/Segmented'
import { PositionSheet } from '../../components/PositionSheet'
import { AttributeIcon, AttributeLabel, VariantThumb } from '../../components/VariantThumb'
import { useData } from '../../data/dataContext'
import type { Bakugan, OwnedItem, Variant } from '../../data/types'
import {
  ATTRIBUTES,
  attributeInfo,
  BAKUGAN_STATUS_LABELS,
  shownBakuganStatus,
  shownVariantStatus,
  TYPE_LABELS,
  VARIANT_STATUS_LABELS,
  FINISH_LABELS,
} from '../../lib/labels'
import { parsePrice, priceToInput } from '../../lib/price'
import { seriesShort } from '../../lists/lists'
import type { Attribute } from '../../progress/types'
import { CloseButton } from '../../components/CloseButton'
import { FinishIcon, FinishTag } from '../../components/FinishIcon'

const ATTRIBUTE_ORDER = new Map(ATTRIBUTES.map((a, i) => [a.id, i]))

export function BakuganPage() {
  const { bakuganId } = useParams()
  const navigate = useNavigate()
  const { data, updateBakugan, deleteBakugan, notify } = useData()
  const [openItem, setOpenItem] = useState<string | null>(null)
  const [addingVariant, setAddingVariant] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [photoOpen, setPhotoOpen] = useState(false)

  const bakugan = data.bakugans.find((b) => b.id === bakuganId)

  const view = useMemo(() => {
    if (!bakugan) return null
    const variants = data.variants
      .filter((v) => v.bakugan_id === bakugan.id)
      .sort((a, b) => ATTRIBUTE_ORDER.get(a.attribute)! - ATTRIBUTE_ORDER.get(b.attribute)!)
    const variantById = new Map(variants.map((v) => [v.id, v]))
    // Positions (owned copies) per variant: Standard first, then by order of entry.
    const itemsByVariant = new Map<string, OwnedItem[]>()
    for (const o of data.ownedItems) {
      if (!variantById.has(o.variant_id)) continue
      const list = itemsByVariant.get(o.variant_id) ?? []
      list.push(o)
      itemsByVariant.set(o.variant_id, list)
    }
    for (const list of itemsByVariant.values()) {
      list.sort((a, b) =>
        a.finish === b.finish ? a.created_at.localeCompare(b.created_at) : a.finish === 'standard' ? -1 : 1,
      )
    }

    // Episodes with this Bakugan, grouped by series, each with the attributes seen.
    const episodeById = new Map(data.episodes.map((e) => [e.id, e]))
    const byEpisode = new Map<string, Set<Attribute>>()
    for (const a of data.appearances) {
      const v = variantById.get(a.variant_id)
      if (!v) continue
      const set = byEpisode.get(a.episode_id) ?? new Set()
      set.add(v.attribute)
      byEpisode.set(a.episode_id, set)
    }
    const groups = [...data.series]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((s) => ({
        series: s,
        episodes: [...byEpisode.entries()]
          .map(([id, attrs]) => ({ episode: episodeById.get(id)!, attrs }))
          .filter((x) => x.episode && x.episode.series_id === s.id)
          .sort((a, b) => a.episode.number - b.episode.number),
      }))
      .filter((g) => g.episodes.length > 0)

    return { variants, itemsByVariant, groups }
  }, [bakugan, data])

  if (!bakugan || !view) return <Navigate to="/" replace />
  const totalOwned = [...view.itemsByVariant.values()].reduce((a, b) => a + b.length, 0)
  const missingAttributes = ATTRIBUTES.filter((a) => !view.variants.some((v) => v.attribute === a.id))

  return (
    <section>
      <button className="back-link" onClick={() => navigate(-1)}>
        ‹ Wstecz
      </button>

      <div className="bakugan-head">
        <button className="thumb-btn" onClick={() => setPhotoOpen(true)} aria-label="Zdjęcie Bakugana">
          <VariantThumb name={bakugan.name} owned={totalOwned > 0} size={72} paths={[bakugan.image_path]} />
          {!bakugan.image_path && <span className="thumb-btn__add">+ zdjęcie</span>}
        </button>
        <div className="bakugan-head__main">
          <NameEditor key={bakugan.id} bakugan={bakugan} />
          <span className="muted small">
            {TYPE_LABELS[bakugan.type]} · posiadane egzemplarze: {totalOwned}
          </span>
        </div>
      </div>

      <div className="form">
        <div className="field">
          Typ
          <Segmented
            label="Typ"
            value={bakugan.type}
            options={TYPE_LABELS}
            onChange={(type) => updateBakugan(bakugan.id, { type })}
          />
        </div>
        <div className="field">
          Status Bakugana
          <Segmented
            label="Status Bakugana"
            value={shownBakuganStatus(bakugan.status)}
            options={BAKUGAN_STATUS_LABELS}
            onChange={(status) => updateBakugan(bakugan.id, { status })}
          />
          <span className="muted small">
            {bakugan.status === 'active'
              ? 'Liczy się do procentów zgodnie ze statusami wariantów.'
              : 'Wszystkie warianty trafiają do Dodatkowych i nie liczą się do procentów.'}
          </span>
        </div>
      </div>

      <h2 className="section-title">Warianty</h2>
      {view.variants.length === 0 && <p className="muted">Brak wariantów.</p>}
      <ul className="variant-list">
        {view.variants.map((v) => (
          <VariantRow
            key={v.id}
            variant={v}
            bakugan={bakugan}
            items={view.itemsByVariant.get(v.id) ?? []}
            onOpenItem={setOpenItem}
          />
        ))}
      </ul>
      {missingAttributes.length > 0 &&
        (addingVariant ? (
          <AddVariant
            bakuganId={bakugan.id}
            attributes={missingAttributes.map((a) => a.id)}
            onDone={() => setAddingVariant(false)}
          />
        ) : (
          <button className="btn btn--block btn--outline" onClick={() => setAddingVariant(true)}>
            + Wariant
          </button>
        ))}

      <h2 className="section-title">Wystąpienia</h2>
      {view.groups.length === 0 ? (
        <p className="muted">Nie wystąpił w żadnym odcinku.</p>
      ) : (
        view.groups.map((g) => (
          <div key={g.series.id} className="appear-group">
            <div className="small muted">{g.series.name}</div>
            <div className="ep-chips">
              {g.episodes.map(({ episode, attrs }) => (
                <Link
                  key={episode.id}
                  className="ep-chip"
                  to={`/series/${g.series.id}/episode/${episode.number}`}
                  title={`${seriesShort(g.series)} ${episode.number}`}
                >
                  {episode.number}
                  <span className="ep-chip__dots" aria-hidden>
                    {[...attrs].map((a) => (
                      <AttributeIcon key={a} attribute={a} size={12} fallback="dot" />
                    ))}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ))
      )}

      <div className="form notes-section">
        <NotesEditor
          key={`notes-${bakugan.id}`}
          label="Notatka"
          value={bakugan.notes}
          onSave={(notes) => updateBakugan(bakugan.id, { notes })}
        />
      </div>

      <div className="danger-zone">
        {confirmDelete ? (
          <button
            className="btn btn--danger"
            onClick={() => {
              if (deleteBakugan(bakugan.id)) {
                notify(`Usunięto: ${bakugan.name}`)
                navigate(-1)
              } else {
                notify('Najpierw usuń posiadane egzemplarze tego Bakugana.')
                setConfirmDelete(false)
              }
            }}
          >
            Na pewno? Usuń z wariantami i wystąpieniami
          </button>
        ) : (
          <button className="btn btn--ghost-danger" onClick={() => setConfirmDelete(true)}>
            Usuń Bakugana
          </button>
        )}
      </div>

      {openItem && <PositionSheet key={openItem} itemId={openItem} mode="edit" onClose={() => setOpenItem(null)} />}
      {photoOpen && (
        <PhotoSheet
          title={`${bakugan.name}: zdjęcie`}
          table="bakugans"
          id={bakugan.id}
          path={bakugan.image_path}
          hint="Zdjęcie Bakugana jest ikonką wszystkich wariantów, które nie mają własnego zdjęcia."
          onClose={() => setPhotoOpen(false)}
        />
      )}
    </section>
  )
}

function VariantRow({
  variant,
  bakugan,
  items,
  onOpenItem,
}: {
  variant: Variant
  bakugan: Bakugan
  items: OwnedItem[]
  onOpenItem: (itemId: string) => void
}) {
  const { updateVariant, addOwnedItem } = useData()
  const [photoOpen, setPhotoOpen] = useState(false)
  const info = attributeInfo(variant.attribute)
  return (
    <li className="variant-card">
      <div className="variant-card__top">
        <button className="thumb-btn" onClick={() => setPhotoOpen(true)} aria-label={`Zdjęcie ${info.label}`}>
          <VariantThumb
            name={bakugan.name}
            attribute={variant.attribute}
            owned={items.length > 0}
            size={48}
            paths={[variant.image_path, bakugan.image_path]}
          />
        </button>
        <span className="variant-card__attr" style={{ color: info.color }}>
          <AttributeIcon attribute={variant.attribute} size={18} />
          {info.label}
        </span>
        <StarButton
          on={variant.is_favorite}
          onToggle={() => updateVariant(variant.id, { is_favorite: !variant.is_favorite })}
        />
      </div>
      <Segmented
        label={`Status ${info.label}`}
        small
        value={shownVariantStatus(variant.status)}
        options={VARIANT_STATUS_LABELS}
        onChange={(status) => updateVariant(variant.id, { status })}
      />
      {items.length > 0 && (
        <ul className="positions">
          {items.map((item) => (
            <PositionRow key={item.id} item={item} onMore={() => onOpenItem(item.id)} />
          ))}
        </ul>
      )}
      <div className="positions__add">
        <span className="muted small">{items.length === 0 ? 'Nie masz tego wariantu.' : 'Dodaj pozycję:'}</span>
        {(['standard', 'translucent'] as const).map((finish) => (
          <button key={finish} className="btn btn--small" onClick={() => addOwnedItem(variant.id, { finish })}>
            + <FinishIcon finish={finish} size={16} /> {FINISH_LABELS[finish]}
          </button>
        ))}
      </div>
      {photoOpen && (
        <PhotoSheet
          title={`${bakugan.name} ${info.label}: zdjęcie`}
          table="variants"
          id={variant.id}
          path={variant.image_path}
          hint={
            bakugan.image_path
              ? 'Wariant używa teraz zdjęcia Bakugana. Możesz dodać zdjęcie tego konkretnego wariantu.'
              : 'Brak zdjęcia wariantu.'
          }
          onClose={() => setPhotoOpen(false)}
        />
      )}
    </li>
  )
}

function AddVariant({
  bakuganId,
  attributes,
  onDone,
}: {
  bakuganId: string
  attributes: Attribute[]
  onDone: () => void
}) {
  const { addVariant } = useData()
  return (
    <div className="add-box">
      <div className="add-box__selected">
        <span className="muted small">Wariant bez wystąpienia i bez egzemplarza, np. do ulubionych:</span>
        <CloseButton onClick={onDone} label="Anuluj" />
      </div>
      <div className="attr-grid">
        {attributes.map((id) => {
          const a = attributeInfo(id)
          return (
            <button
              key={id}
              className="attr-btn"
              style={{ background: a.color, color: a.ink }}
              onClick={() => {
                addVariant(bakuganId, id)
                onDone()
              }}
            >
              <AttributeLabel attribute={id} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

function NameEditor({ bakugan }: { bakugan: Bakugan }) {
  const { data, updateBakugan } = useData()
  const [value, setValue] = useState(bakugan.name)
  const [editing, setEditing] = useState(false)

  const trimmed = value.trim()
  const duplicate = data.bakugans.some((b) => b.id !== bakugan.id && b.name.toLowerCase() === trimmed.toLowerCase())
  const error = !trimmed ? 'Nazwa nie może być pusta.' : duplicate ? 'Bakugan o tej nazwie już istnieje.' : null

  function commit() {
    if (error) return
    if (trimmed !== bakugan.name) updateBakugan(bakugan.id, { name: trimmed })
    setEditing(false)
  }

  if (!editing) {
    return (
      <button className="title-btn title-btn--left" onClick={() => setEditing(true)} aria-label="Zmień nazwę">
        {bakugan.name} <span className="muted small">✎</span>
      </button>
    )
  }
  return (
    <div>
      <input
        autoFocus
        value={value}
        aria-invalid={!!error}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
          if (e.key === 'Escape') {
            setValue(bakugan.name)
            setEditing(false)
          }
        }}
        onBlur={() => {
          if (error) {
            setValue(bakugan.name)
            setEditing(false)
          } else commit()
        }}
      />
      {error && <span className="error small">{error}</span>}
    </div>
  )
}

/** Textarea that saves on blur, only when the value changed. */
function NotesEditor({
  label,
  placeholder,
  value,
  onSave,
  compact,
}: {
  label?: string
  placeholder?: string
  value: string | null
  onSave: (value: string | null) => void
  compact?: boolean
}) {
  const [draft, setDraft] = useState(value ?? '')
  const field = (
    <textarea
      rows={compact ? 1 : 2}
      className={compact ? 'textarea--compact' : undefined}
      placeholder={placeholder}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const next = draft.trim() || null
        if (next !== value) onSave(next)
      }}
    />
  )
  return label ? (
    <label className="field">
      {label}
      {field}
    </label>
  ) : (
    field
  )
}

/**
 * One owned copy (position): finish, price and note editable in place,
 * saved when leaving the field. "›" opens the copy panel (photo, delete).
 */
function PositionRow({ item, onMore }: { item: OwnedItem; onMore: () => void }) {
  const { updateOwnedItem } = useData()
  const [price, setPrice] = useState(priceToInput(item.price))
  const [notes, setNotes] = useState(item.notes ?? '')
  const parsed = parsePrice(price)
  return (
    <li className="position">
      <div className="position__top">
        <FinishTag finish={item.finish} />
        {item.finish === 'translucent' && <span className="muted small">Dodatkowy</span>}
        <span className="position__spacer" />
        <button className="position__more" onClick={onMore} aria-label="Edytuj pozycję (status, wykończenie, usuwanie)">
          ›
        </button>
      </div>
      <label className="position__price">
        <input
          type="text"
          inputMode="decimal"
          placeholder="Cena"
          value={price}
          aria-label="Cena (zł)"
          aria-invalid={parsed === undefined}
          onChange={(e) => setPrice(e.target.value)}
          onBlur={() => {
            if (parsed !== undefined && parsed !== item.price) updateOwnedItem(item.id, { price: parsed })
          }}
        />
        <span className="muted small">zł</span>
      </label>
      {parsed === undefined && <span className="error small">Wpisz kwotę, np. 49,99</span>}
      <input
        type="text"
        className="position__note"
        placeholder="Notatka"
        value={notes}
        aria-label="Notatka"
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => {
          const next = notes.trim() || null
          if (next !== item.notes) updateOwnedItem(item.id, { notes: next })
        }}
      />
    </li>
  )
}
