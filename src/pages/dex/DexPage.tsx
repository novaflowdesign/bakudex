import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Chip } from '../../components/Chip'
import { CountLabel, Donut, ProgressBar } from '../../components/progress'
import { Segmented } from '../../components/Segmented'
import { AttributeIcon, VariantThumb } from '../../components/VariantThumb'
import { useData } from '../../data/dataContext'
import { computeDex, DEFAULT_DEX_FILTERS, type DexEntry, type DexFilters } from '../../dex/dex'
import { ATTRIBUTES, TYPE_LABELS } from '../../lib/labels'
import type { Attribute } from '../../progress/types'

// Filters survive going into a Bakugan and back (module state, per session).
let lastFilters: DexFilters = DEFAULT_DEX_FILTERS

function toggled<T>(set: ReadonlySet<T>, value: T): Set<T> {
  const next = new Set(set)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  return next
}

export function DexPage() {
  const { data } = useData()
  const [filters, setFiltersState] = useState(lastFilters)
  const setFilters = (f: DexFilters) => {
    lastFilters = f
    setFiltersState(f)
  }
  const dex = useMemo(() => computeDex(data, filters), [data, filters])
  const series = [...data.series].sort((a, b) => a.sort_order - b.sort_order)
  const filtered =
    filters.query.trim() !== '' || filters.series !== null || filters.attributes.size > 0 || filters.favoritesOnly
  const caughtAll = dex.caught.total > 0 && dex.caught.owned === dex.caught.total

  return (
    <section>
      <h1 className="page-title">Dex</h1>

      <div className={`hero dex-summary${caughtAll ? ' hero--complete' : ''}`}>
        <div className="dex-summary__stats">
          <div className="stat">
            <div className="stat__row">
              <span>Złapane</span>
              <CountLabel counter={dex.caught} />
            </div>
            <ProgressBar counter={dex.caught} complete={caughtAll} />
          </div>
          <div className="stat">
            <div className="stat__row">
              <span>Skompletowane</span>
              <CountLabel counter={dex.complete} />
            </div>
            <ProgressBar
              counter={dex.complete}
              complete={dex.complete.total > 0 && dex.complete.owned === dex.complete.total}
            />
          </div>
        </div>
        <Donut counter={dex.caught} complete={caughtAll} size={84} />
      </div>

      <input
        type="search"
        className="dex-search"
        placeholder="Szukaj Bakugana…"
        value={filters.query}
        onChange={(e) => setFilters({ ...filters, query: e.target.value })}
      />
      <Segmented
        label="Typ"
        small
        value={filters.type}
        options={TYPE_LABELS}
        onChange={(type) => setFilters({ ...filters, type })}
      />
      <div className="chips" aria-label="Atrybut i ulubione">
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
        <Chip on={filters.favoritesOnly} onClick={() => setFilters({ ...filters, favoritesOnly: !filters.favoritesOnly })}>
          ★ Ulubione
        </Chip>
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
        </select>
        {filtered && (
          <button
            className="btn btn--small"
            onClick={() => setFilters({ ...DEFAULT_DEX_FILTERS, type: filters.type })}
          >
            Wyczyść
          </button>
        )}
      </div>

      {dex.groups.length === 0 && (
        <p className="muted empty">
          {filtered ? 'Brak wyników dla wybranych filtrów.' : 'Brak wpisów tego typu. Dodaj wystąpienia w odcinkach.'}
        </p>
      )}

      {dex.groups.map((g) => (
        <div key={g.seriesId ?? 'outside'} className="dex-group">
          <h2 className="dex-group__title">
            <span>{g.title}</span>
            {g.caught.total > 0 ? (
              <CountLabel counter={g.caught} className="small" />
            ) : (
              <span className="muted small">{g.entries.length}</span>
            )}
          </h2>
          <ul className="dex-grid">
            {g.entries.map((e) => (
              <DexTile key={e.bakugan.id} entry={e} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

const KIND_LABEL: Partial<Record<DexEntry['kind'], string>> = {
  curiosity: 'ciekawostka',
  not_released: 'nie wydano',
}

function DexTile({ entry }: { entry: DexEntry }) {
  const { bakugan, number, caught, complete, dots, kind, imagePaths } = entry
  return (
    <li>
      <Link className={`dex-tile${complete ? ' dex-tile--complete' : ''}`} to={`/bakugan/${bakugan.id}`}>
        <span className="dex-tile__num">{number !== null ? `#${number}` : ''}</span>
        {complete && (
          <span className="dex-tile__star" aria-label="Skompletowany">
            ★
          </span>
        )}
        <VariantThumb name={bakugan.name} owned={caught} size={64} paths={imagePaths} />
        <span className="dex-tile__name">{bakugan.name}</span>
        {dots.length > 0 && (
          <span className="dex-tile__dots" aria-hidden>
            {dots.map((d) => (
              <span key={d.attribute} className={d.owned ? undefined : 'dex-dot--missing'}>
                <AttributeIcon attribute={d.attribute} size={14} fallback="dot" />
              </span>
            ))}
          </span>
        )}
        {KIND_LABEL[kind] && <span className="muted dex-tile__kind">{KIND_LABEL[kind]}</span>}
      </Link>
    </li>
  )
}
