import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { InfoButton, InfoText } from '../components/Info'
import { PhotoSheet } from '../components/PhotoSheet'
import { CountLabel, Donut, ProgressBar } from '../components/progress'
import { SeriesArt } from '../components/SeriesArt'
import { TypeCounter } from '../components/TypeCounter'
import { useData } from '../data/dataContext'
import { episodeLabel, TYPE_SECTION_LABELS } from '../lib/labels'
import { computeProgress } from '../progress/computeProgress'
import { extraTypes, useSettings } from '../settings/settings'

export function SeriesPage() {
  const { seriesId } = useParams()
  const { data } = useData()
  const series = data.series.find((s) => s.id === seriesId)
  const [photoOpen, setPhotoOpen] = useState(false)
  const [info, setInfo] = useState<'base' | 'master' | null>(null)
  const toggleInfo = (which: 'base' | 'master') => setInfo(info === which ? null : which)
  const settings = useSettings()

  const view = useMemo(() => {
    if (!series) return null
    const progress = computeProgress({ kind: 'series', seriesId: series.id }, data)
    const episodes = data.episodes
      .filter((e) => e.series_id === series.id)
      .sort((a, b) => a.number - b.number)
      .map((e) => ({
        episode: e,
        progress: computeProgress({ kind: 'episode', episodeId: e.id }, data),
      }))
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

      <div className="split">
        <div className="split__side">
          <div className={`series-card${progress.isComplete ? ' series-card--complete' : ''}`}>
            <div className="series-card__top">
              <div className="series-card__main">
                <div className="info-label series-card__label">
                  Base set
                  <InfoButton open={info === 'base'} onClick={() => toggleInfo('base')} label="Base set" />
                </div>
                <BigCount owned={progress.set.owned} total={progress.set.total} />
                <div className="muted small">Bakugany z serii</div>
                {info === 'base' && (
                  <InfoText>
                    Liczone są poszczególne Bakugany z tej serii. Wystarczy, że masz danego Bakugana w dowolnej domenie
                    (atrybucie), także innej niż w anime.
                  </InfoText>
                )}
              </div>
              <Donut counter={progress.set} complete={progress.isComplete} />
            </div>
            <div className="stat series-card__section">
              <div className="stat__row">
                <span>
                  <span className="info-label series-card__label">
                    Master set
                    <InfoButton open={info === 'master'} onClick={() => toggleInfo('master')} label="Master set" />
                  </span>
                  <span className="muted small series-card__sub">Bakugany z anime</span>
                </span>
                <span className="series-card__count">
                  <strong>{progress.masterSet.owned}</strong>
                  <span className="muted"> z {progress.masterSet.total}</span>
                </span>
              </div>
              {info === 'master' && (
                <InfoText>
                  Liczone są Bakugany w tej samej domenie (atrybucie), w której wystąpiły w anime. Jeśli Bakugan pojawił
                  się w kilku domenach, każda liczy się osobno. Ten sam wariant z kilku odcinków liczy się raz.
                </InfoText>
              )}
              <ProgressBar
                counter={progress.masterSet}
                complete={progress.masterSet.total > 0 && progress.masterSet.owned === progress.masterSet.total}
              />
            </div>
            {view.extra.map((x) => (
              <div key={x.type} className="stat series-card__section">
                <TypeCounter
                  type={x.type}
                  label={`${TYPE_SECTION_LABELS[x.type]} · base set`}
                  counter={x.progress.set}
                  complete={x.progress.isComplete}
                />
                <TypeCounter
                  type={x.type}
                  label={`${TYPE_SECTION_LABELS[x.type]} · master set`}
                  counter={x.progress.masterSet}
                />
              </div>
            ))}
            <div className="muted small stat__footer series-card__section">
              <span>
                obejrzane {progress.watched.owned}/{progress.watched.total}
              </span>
              {progress.curiosities.total > 0 && (
                <span>
                  Dodatkowe: {progress.curiosities.total} (posiadane {progress.curiosities.owned})
                </span>
              )}
            </div>
          </div>
        </div>

        <ul className="episode-list split__main">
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
      </div>
    </section>
  )
}

/** "12 z 40": owned large, total smaller and muted. */
function BigCount({ owned, total }: { owned: number; total: number }) {
  return (
    <div className="series-card__big">
      <strong>{owned}</strong>
      <span className="muted"> z {total}</span>
    </div>
  )
}
