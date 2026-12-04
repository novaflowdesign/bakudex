import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { CountLabel, ProgressBar } from '../../components/progress'
import { AttributeTag, VariantThumb } from '../../components/VariantThumb'
import { FinishIcon } from '../../components/FinishIcon'
import { TypeCounter } from '../../components/TypeCounter'
import { PositionSheet } from '../../components/PositionSheet'
import { useData } from '../../data/dataContext'
import { attributeInfo, episodeLabel, TYPE_SECTION_LABELS } from '../../lib/labels'
import { computeProgress } from '../../progress/computeProgress'
import { extraTypes, useSettings } from '../../settings/settings'
import type { BakuganType } from '../../progress/types'
import { AddAppearance } from './AddAppearance'
import { AppearanceSheet } from './AppearanceSheet'
import { ImportSheet } from './ImportSheet'
import { episodeAppearances, type AppearanceView } from './appearanceView'

const TYPES: BakuganType[] = ['bakugan', 'battle_gear', 'trap']

export function EpisodePage() {
  const { seriesId, number } = useParams()
  const { data, setEpisodeWatched, addOwnedItem, notify } = useData()
  const [openItem, setOpenItem] = useState<AppearanceView | null>(null)
  const [importOpen, setImportOpen] = useState(false)
  const [openPosition, setOpenPosition] = useState<string | null>(null)
  const settings = useSettings()

  const series = data.series.find((s) => s.id === seriesId)
  const episode = data.episodes.find((e) => e.series_id === seriesId && e.number === Number(number))

  const view = useMemo(() => {
    if (!episode) return null
    const items = episodeAppearances(data, episode.id)
    return {
      progress: computeProgress({ kind: 'episode', episodeId: episode.id }, data),
      countedByType: TYPES.map((type) => ({
        type,
        items: items.filter((i) => i.participation === 'counted' && i.bakugan.type === type),
      })).filter((g) => g.items.length > 0),
      curiosities: items.filter((i) => i.participation === 'curiosity'),
      excluded: items.filter((i) => i.participation === 'excluded'),
      extra: extraTypes(settings).map((type) => ({
        type,
        progress: computeProgress({ kind: 'episode', episodeId: episode.id }, data, type),
      })),
    }
  }, [data, episode, settings])

  if (!series || !episode || !view) return <Navigate to={series ? `/series/${series.id}` : '/'} replace />

  const { progress } = view
  const hasPrev = episode.number > 1
  const hasNext = episode.number < series.episode_count
  const base = `/series/${series.id}/episode`

  function quickOwn(item: AppearanceView) {
    addOwnedItem(item.variant.id)
    notify(`Dodano do kolekcji: ${item.bakugan.name} ${attributeInfo(item.variant.attribute).label}`)
  }

  return (
    <section>
      <Link to={`/series/${series.id}`} className="back-link">
        ‹ {series.name}
      </Link>

      <div className="episode-nav">
        {hasPrev ? (
          <Link className="icon-btn" to={`${base}/${episode.number - 1}`} aria-label="Poprzedni odcinek">
            ‹
          </Link>
        ) : (
          <span className="icon-btn" />
        )}
        <div className="episode-nav__title">
          <div className="muted small">Odcinek {episode.number}</div>
          <EpisodeTitle key={episode.id} episodeId={episode.id} number={episode.number} title={episode.title} />
        </div>
        {hasNext ? (
          <Link className="icon-btn" to={`${base}/${episode.number + 1}`} aria-label="Następny odcinek">
            ›
          </Link>
        ) : (
          <span className="icon-btn" />
        )}
      </div>

      <div className="split">
        <div className="split__side">
          <div className={`hero hero--compact${progress.status === 'completed' ? ' hero--complete' : ''}`}>
            <div className="hero__main">
              <div className="stat__row">
                <span>Master set odcinka</span>
                {progress.status === 'unfilled' ? (
                  <span className="muted small">nieuzupełniony</span>
                ) : (
                  <CountLabel counter={progress.master} />
                )}
              </div>
              <ProgressBar counter={progress.master} complete={progress.status === 'completed'} />
              {view.extra.map((x) => (
                <TypeCounter
                  key={x.type}
                  type={x.type}
                  counter={x.progress.master}
                  complete={x.progress.status === 'completed'}
                />
              ))}
            </div>
            <label className="switch">
              <input
                type="checkbox"
                checked={episode.watched}
                onChange={(e) => setEpisodeWatched(episode.id, e.target.checked)}
              />
              <span className="switch__track" aria-hidden />
              <span>Obejrzany</span>
            </label>
          </div>

          <AddAppearance episodeId={episode.id} />
          <button className="btn btn--block btn--outline" onClick={() => setImportOpen(true)}>
            Wykryj Bakugany w tekście
          </button>
        </div>

        <div className="split__main">
          {view.countedByType.length === 0 && <p className="muted empty">Brak Bakuganów do zebrania w tym odcinku.</p>}

          {view.countedByType.map((group) => (
            <div key={group.type}>
              {(view.countedByType.length > 1 || group.type !== 'bakugan') && (
                <h2 className="section-title">{TYPE_SECTION_LABELS[group.type]}</h2>
              )}
              <ul className="appearance-list">
                {group.items.map((item) => (
                  <AppearanceRow
                    key={item.appearance.id}
                    item={item}
                    onOpen={() => setOpenItem(item)}
                    onQuickOwn={() => quickOwn(item)}
                    onOpenOwned={() =>
                      // The tick means "owned as Standard": open that position.
                      setOpenPosition(
                        data.ownedItems.find((o) => o.variant_id === item.variant.id && o.finish === 'standard')?.id ??
                          null,
                      )
                    }
                  />
                ))}
              </ul>
            </div>
          ))}

          {view.curiosities.length > 0 && (
            <>
              <h2 className="section-title">Dodatkowe</h2>
              <ul className="appearance-list">
                {view.curiosities.map((item) => (
                  <AppearanceRow key={item.appearance.id} item={item} onOpen={() => setOpenItem(item)} />
                ))}
              </ul>
            </>
          )}

          {view.excluded.length > 0 && (
            <>
              <h2 className="section-title">Niewydane</h2>
              <ul className="appearance-list">
                {view.excluded.map((item) => (
                  <AppearanceRow key={item.appearance.id} item={item} onOpen={() => setOpenItem(item)} />
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {openItem && <AppearanceSheet item={openItem} onClose={() => setOpenItem(null)} />}
      {openPosition && <PositionSheet key={openPosition} itemId={openPosition} onClose={() => setOpenPosition(null)} />}
      {importOpen && <ImportSheet episodeId={episode.id} onClose={() => setImportOpen(false)} />}
    </section>
  )
}

function AppearanceRow({
  item,
  onOpen,
  onQuickOwn,
  onOpenOwned,
}: {
  item: AppearanceView
  onOpen: () => void
  /** Only for counted variants; curiosities have no tick. */
  onQuickOwn?: () => void
  /** Filled tick: opens owned copies (no accidental removal). */
  onOpenOwned?: () => void
}) {
  return (
    <li className="appearance">
      <button className="appearance__main" onClick={onOpen}>
        <VariantThumb
          name={item.bakugan.name}
          attribute={item.variant.attribute}
          owned={item.owned}
          paths={[item.variant.image_path, item.bakugan.image_path]}
        />
        <span className="appearance__text">
          <span className="appearance__name">{item.bakugan.name}</span>
          <span className="small">
            <AttributeTag attribute={item.variant.attribute} />
            {item.translucentOnly && (
              <span className="muted translucent-hint">
                {' '}
                · masz <FinishIcon finish="translucent" size={12} /> Translucent
              </span>
            )}
            {item.appearance.note && <span className="muted"> · {item.appearance.note}</span>}
          </span>
        </span>
      </button>
      {onQuickOwn &&
        (item.owned ? (
          <button className="tick tick--on" onClick={onOpenOwned} aria-label="Posiadany: edytuj pozycję">
            ✓
          </button>
        ) : (
          <button className="tick" onClick={onQuickOwn} aria-label="Dodaj do kolekcji" />
        ))}
      {!onQuickOwn && item.owned && <span className="muted small">posiadany</span>}
    </li>
  )
}

function EpisodeTitle({ episodeId, number, title }: { episodeId: string; number: number; title: string | null }) {
  const { setEpisodeTitle } = useData()
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(title ?? '')

  function commit() {
    setEditing(false)
    const next = value.trim() || null
    if (next !== title) setEpisodeTitle(episodeId, next)
  }

  if (editing) {
    return (
      <input
        className="title-input"
        autoFocus
        placeholder="Tytuł odcinka"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
          if (e.key === 'Escape') {
            setValue(title ?? '')
            setEditing(false)
          }
        }}
      />
    )
  }
  return (
    <button className="title-btn" onClick={() => setEditing(true)} aria-label="Edytuj tytuł">
      {episodeLabel(number, title)} <span className="muted small">✎</span>
    </button>
  )
}
