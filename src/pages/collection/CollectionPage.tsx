import { useMemo, useState, type ReactNode } from 'react'
import { VariantSheet } from '../../components/VariantSheet'
import { AttributeIcon, AttributeTag, VariantThumb } from '../../components/VariantThumb'
import {
  collectionEntries,
  filterCollection,
  NO_FILTERS,
  summarize,
  type CollectionFilters,
  type CollectionSort,
  type Finish,
} from '../../collection/collection'
import { useData } from '../../data/dataContext'
import { ATTRIBUTES, TYPE_SECTION_LABELS } from '../../lib/labels'
import { formatPrice } from '../../lib/price'
import type { Attribute, BakuganType } from '../../progress/types'
import { AddOwnedSheet } from './AddOwnedSheet'

const TYPES = Object.keys(TYPE_SECTION_LABELS) as BakuganType[]
const FINISHES: { id: Finish; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'translucent', label: 'Translucent' },
]

function toggled<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  return next
}

export function CollectionPage() {
  const { data } = useData()
  const [filters, setFilters] = useState<CollectionFilters>(NO_FILTERS)
  const [sort, setSort] = useState<CollectionSort>('newest')
  const [openVariant, setOpenVariant] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  const entries = useMemo(() => collectionEntries(data), [data])
  const visible = useMemo(() => filterCollection(data, entries, filters, sort), [data, entries, filters, sort])
  const summary = summarize(visible)
  const filtered =
    filters.attributes.size + filters.types.size + filters.finishes.size > 0 || filters.series !== null
  const series = [...data.series].sort((a, b) => a.sort_order - b.sort_order)

  return (
    <section>
      <h1 className="page-title">Kolekcja</h1>

      <div className="summary">
        <div>
          <div className="summary__big">{summary.items}</div>
          <div className="muted small">egzemplarzy</div>
        </div>
        <div>
          <div className="summary__big">{summary.uniqueVariants}</div>
          <div className="muted small">wariantów</div>
        </div>
        <div>
          <div className="summary__big">{formatPrice(summary.totalPrice)}</div>
          <div className="muted small">suma cen</div>
        </div>
      </div>

      <div className="chips" aria-label="Atrybut">
        {ATTRIBUTES.map((a) => (
          <Chip
            key={a.id}
            on={filters.attributes.has(a.id)}
            color={a.color}
            ink={a.ink}
            onClick={() => setFilters({ ...filters, attributes: toggled(filters.attributes, a.id as Attribute) })}
          >
            <AttributeIcon attribute={a.id} size={16} />
            {a.label}
          </Chip>
        ))}
      </div>
      <div className="chips" aria-label="Typ i wykończenie">
        {TYPES.map((t) => (
          <Chip key={t} on={filters.types.has(t)} onClick={() => setFilters({ ...filters, types: toggled(filters.types, t) })}>
            {TYPE_SECTION_LABELS[t]}
          </Chip>
        ))}
        {FINISHES.map((f) => (
          <Chip
            key={f.id}
            on={filters.finishes.has(f.id)}
            onClick={() => setFilters({ ...filters, finishes: toggled(filters.finishes, f.id) })}
          >
            {f.label}
          </Chip>
        ))}
      </div>
      <div className="filter-row">
        <select
          aria-label="Seria"
          value={filters.series ?? ''}
          onChange={(e) => setFilters({ ...filters, series: e.target.value || null })}
        >
          <option value="">Wszystkie serie</option>
          {series.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
          <option value="outside">Spoza anime</option>
        </select>
        <select aria-label="Sortowanie" value={sort} onChange={(e) => setSort(e.target.value as CollectionSort)}>
          <option value="newest">Najnowsze</option>
          <option value="name">Nazwa</option>
          <option value="price">Cena</option>
        </select>
        {filtered && (
          <button className="btn btn--small" onClick={() => setFilters(NO_FILTERS)}>
            Wyczyść
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="muted empty">
          {entries.length === 0
            ? 'Kolekcja jest pusta. Dodaj egzemplarz przyciskiem + albo tickiem na ekranie odcinka.'
            : 'Brak egzemplarzy dla wybranych filtrów.'}
        </p>
      ) : (
        <ul className="owned-grid">
          {visible.map(({ item, variant, bakugan }) => (
            <li key={item.id}>
              <button className="owned-tile" onClick={() => setOpenVariant(variant.id)}>
                <span className="owned-tile__thumb">
                  <VariantThumb
                    name={bakugan.name}
                    attribute={variant.attribute}
                    owned
                    size={64}
                    paths={[item.image_path, variant.image_path, bakugan.image_path]}
                  />
                  {item.finish === 'translucent' && (
                    <span className="finish-badge" title="Translucent">
                      T
                    </span>
                  )}
                </span>
                <span className="owned-tile__name">{bakugan.name}</span>
                <span className="small">
                  <AttributeTag attribute={variant.attribute} />
                </span>
                {item.price !== null && <span className="muted small">{formatPrice(item.price)}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      <button className="fab" onClick={() => setAdding(true)} aria-label="Dodaj egzemplarz">
        +
      </button>

      {openVariant && <VariantSheet variantId={openVariant} onClose={() => setOpenVariant(null)} />}
      {adding && <AddOwnedSheet onClose={() => setAdding(false)} />}
    </section>
  )
}

function Chip({
  on,
  color,
  ink = '#fff',
  onClick,
  children,
}: {
  on: boolean
  color?: string
  ink?: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      className={`chip${on ? ' chip--on' : ''}`}
      aria-pressed={on}
      style={on && color ? { background: color, borderColor: color, color: ink } : color ? { borderColor: color } : undefined}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
