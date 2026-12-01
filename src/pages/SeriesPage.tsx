import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { PhotoSheet } from '../components/PhotoSheet'
import { CountLabel, Donut, ProgressBar } from '../components/progress'
import { SeriesArt } from '../components/SeriesArt'
import { TypeCounter } from '../components/TypeCounter'
import { useData } from '../data/dataContext'
import { episodeLabel } from '../lib/labels'
import { computeProgress } from '../progress/computeProgress'
import { extraTypes, useSettings } from '../settings/settings'

export function SeriesPage() {
  const { seriesId } = useParams()
  const { data } = useData()
  const series = data.series.find((s) => s.id === seriesId)
  const [photoOpen, setPhotoOpen] = useState(false)
  const settings = useSettings()

  const view = useMemo(() => {
    if (!series) return null
    const progress = computeProgress({ kind: 'series', seriesId: series.id }, data)
    const episodes = data.episodes
      .filter((e) => e.series_id === series.id)
      .sort((a, b) => a.number - b.number)
      .map((e) => ({ episode: e, progress: computeProgress({ kind: 'episode', episodeId: e.id }, data) }))
    const extra = extraTypes(settings).map((type) => ({
      type,
      progress: computeProgress({ kind: 'series', seriesId: series.id }, data, type),
    }))
    return { progress, episodes, extra }
  }, [data, series, settings])

  if (!series || !view) return <Navigate to="/" replace />
  const { progress, episodes } = view

  return (
    <section>
      <Link to="/" className="back-link">
        ‹ Serie
      </Link>
      <div className="series-head">
        <button className="thumb-btn" onClick={() => setPhotoOpen(true)} aria-label="Obrazek serii">
          <SeriesArt series={series} size={56} />
          {!series.image_path && <span className="thumb-btn__add">+ obrazek</span>}
        </button>
        <h1 className="page-title">{series.name}</h1>
      </div>
      {photoOpen && (
        <PhotoSheet
          title={`${series.name}: obrazek`}
          table="series"
          id={series.id}
          path={series.image_path}
          hint="Obrazek pojawi się na kafelku serii na ekranie startowym."
          onClose={() => setPhotoOpen(false)}
        />
      )}

      <div className={`hero${progress.isComplete ? ' hero--complete' : ''}`}>
        <div>
          <div className="hero__count">
            <CountLabel counter={progress.set} />
          </div>
          <div className="muted">Set · unikalne Bakugany</div>
        </div>
        <Donut counter={progress.set} complete={progress.isComplete} />
      </div>

      <div className="stat-bars">
        <div className="stat">
          <div className="stat__row">
            <span>Master set</span>
            <span className="muted small">
              zaliczone odcinki <CountLabel counter={progress.masterSet} />
            </span>
          </div>
          <ProgressBar counter={progress.masterSet} />
        </div>
        <div className="stat">
          <div className="stat__row">
            <span>Warianty z anime</span>
            <CountLabel counter={progress.animeVariants} className="small" />
          </div>
          <ProgressBar counter={progress.animeVariants} />
        </div>
        {view.extra.map((x) => (
          <div key={x.type} className="stat">
            <TypeCounter type={x.type} counter={x.progress.set} complete={x.progress.isComplete} />
            <TypeCounter type={x.type} label="zaliczone odcinki" counter={x.progress.masterSet} />
          </div>
        ))}
        <div className="muted small stat__footer">
          <span>
            obejrzane {progress.watched.owned}/{progress.watched.total}
          </span>
          {progress.curiosities.total > 0 && (
            <span>
              Ciekawostki: {progress.curiosities.total} (posiadane {progress.curiosities.owned})
            </span>
          )}
        </div>
      </div>

      <ul className="episode-list">
        {episodes.map(({ episode, progress: ep }) => (
          <li key={episode.id}>
            <Link
              to={`/series/${series.id}/episode/${episode.number}`}
              className={`episode-row episode-row--${ep.status}`}
            >
              <span className="episode-row__num">{episode.number}</span>
              <span className="episode-row__main">
                <span className="episode-row__title">
                  {episodeLabel(episode.number, episode.title)}
                  {episode.watched && (
                    <span className="watched-dot" title="Obejrzany" aria-label="obejrzany">
                      ●
                    </span>
                  )}
                </span>
                {ep.status === 'unfilled' ? (
                  <span className="muted small">nieuzupełniony</span>
                ) : ep.master.total === 0 ? (
                  <span className="muted small">
                    {ep.status === 'completed' ? 'zaliczony · nic do zebrania' : 'nic do zebrania'}
                  </span>
                ) : (
                  <ProgressBar counter={ep.master} complete={ep.status === 'completed'} />
                )}
              </span>
              <span className="episode-row__count">
                {ep.status === 'completed' && <span className="tick tick--on small-tick">✓</span>}
                {ep.status !== 'unfilled' && ep.master.total > 0 && <CountLabel counter={ep.master} />}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
