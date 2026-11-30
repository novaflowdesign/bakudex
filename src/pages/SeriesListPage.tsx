import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CountLabel, ProgressBar } from '../components/progress'
import { useData } from '../data/dataContext'
import { computeProgress } from '../progress/computeProgress'

export function SeriesListPage() {
  const { data } = useData()

  const tiles = useMemo(
    () =>
      [...data.series]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((s) => ({ series: s, progress: computeProgress({ kind: 'series', seriesId: s.id }, data) })),
    [data],
  )

  return (
    <section>
      <h1 className="page-title">Serie</h1>
      <ul className="tile-list">
        {tiles.map(({ series, progress }) => (
          <li key={series.id}>
            <Link to={`/series/${series.id}`} className={`tile${progress.isComplete ? ' tile--complete' : ''}`}>
              <div className="tile__art" aria-hidden>
                {series.name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')}
              </div>
              <div className="tile__body">
                <div className="tile__head">
                  <span className="tile__name">{series.name}</span>
                  {progress.isComplete && (
                    <span className="badge-star" aria-label="Ukończona">
                      ★
                    </span>
                  )}
                </div>
                <div className="tile__count">
                  <CountLabel counter={progress.set} />
                  <span className="muted small">Bakuganów</span>
                </div>
                <ProgressBar counter={progress.set} complete={progress.isComplete} />
                <div className="muted small">
                  obejrzane {progress.watched.owned}/{progress.watched.total}
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
