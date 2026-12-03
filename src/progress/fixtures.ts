// Test-only builder: lets tests read like the cases in CLAUDE.md.
//   const w = world()
//   const s = w.series(52)
//   const ep1 = w.episode(s, 1)
//   const mantris = w.bakugan('Mantris')
//   w.appear(ep1, mantris, 'darkus')
//   w.own(mantris, 'pyrus')
// Rows are plain mutable objects, so a test can flip a status
// (`w.variant(mantris, 'darkus').status = 'curiosity'`) and recompute.

import type {
  Attribute,
  BakuganRow,
  BakuganType,
  EpisodeRow,
  ProgressData,
  SeriesRow,
  VariantRow,
} from './types'

interface BakuganOpts {
  type?: BakuganType
  status?: BakuganRow['status']
}

export function world() {
  const data = {
    series: [] as SeriesRow[],
    episodes: [] as EpisodeRow[],
    bakugans: [] as BakuganRow[],
    variants: [] as VariantRow[],
    appearances: [] as ProgressData['appearances'][number][],
    ownedItems: [] as ProgressData['ownedItems'][number][],
  }
  let seq = 0
  const id = (prefix: string) => `${prefix}-${++seq}`

  const api = {
    data: data as ProgressData,

    series(episodeCount: number): SeriesRow {
      const s = { id: id('series'), episode_count: episodeCount }
      data.series.push(s)
      return s
    },

    episode(series: SeriesRow, _number: number, opts: { watched?: boolean } = {}): EpisodeRow {
      const e = { id: id('ep'), series_id: series.id, watched: opts.watched ?? false }
      data.episodes.push(e)
      return e
    },

    bakugan(name: string, opts: BakuganOpts = {}): BakuganRow {
      const b = { id: id(name), type: opts.type ?? 'bakugan', status: opts.status ?? 'active' }
      data.bakugans.push(b)
      return b
    },

    /** Get-or-create, like the app: a variant is created on first use of the pair. */
    variant(bakugan: BakuganRow, attribute: Attribute, status?: VariantRow['status']): VariantRow {
      const vid = `${bakugan.id}:${attribute}`
      let v = data.variants.find((x) => x.id === vid)
      if (!v) {
        v = { id: vid, bakugan_id: bakugan.id, status: 'to_collect' }
        data.variants.push(v)
      }
      if (status) v.status = status
      return v
    },

    appear(episode: EpisodeRow, bakugan: BakuganRow, attribute: Attribute): VariantRow {
      const v = api.variant(bakugan, attribute)
      data.appearances.push({ episode_id: episode.id, variant_id: v.id })
      return v
    },

    own(bakugan: BakuganRow, attribute: Attribute, finish: 'standard' | 'translucent' = 'standard'): VariantRow {
      const v = api.variant(bakugan, attribute)
      data.ownedItems.push({ variant_id: v.id, finish })
      return v
    },
  }
  return api
}
