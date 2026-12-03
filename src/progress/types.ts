import type { Database } from '../lib/database.types'

type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']

export type BakuganType = Database['public']['Enums']['bakugan_type']
export type Attribute = Database['public']['Enums']['attribute']

// Input rows are slices of the real DB rows (same snake_case names), so rows
// fetched from Supabase can be passed in directly, with no mapping layer.
export type SeriesRow = Pick<Row<'series'>, 'id' | 'episode_count'>
export type EpisodeRow = Pick<Row<'episodes'>, 'id' | 'series_id' | 'watched'>
export type BakuganRow = Pick<Row<'bakugans'>, 'id' | 'type' | 'status'>
export type VariantRow = Pick<Row<'variants'>, 'id' | 'bakugan_id' | 'status'>
export type AppearanceRow = Pick<Row<'appearances'>, 'episode_id' | 'variant_id'>
export type OwnedItemRow = Pick<Row<'owned_items'>, 'variant_id' | 'finish'>

export interface ProgressData {
  series: readonly SeriesRow[]
  episodes: readonly EpisodeRow[]
  bakugans: readonly BakuganRow[]
  variants: readonly VariantRow[]
  appearances: readonly AppearanceRow[]
  ownedItems: readonly OwnedItemRow[]
}

export type EpisodeScope = { kind: 'episode'; episodeId: string }
export type SeriesScope = { kind: 'series'; seriesId: string }
export type OverallScope = { kind: 'overall' }
export type ProgressScope = EpisodeScope | SeriesScope | OverallScope

/** "X of Y". Percent is derived separately (see `percent`). */
export interface Counter {
  owned: number
  total: number
}

/**
 * - `unfilled`: no appearances at all (any type) and not watched → "nieuzupełniony"
 * - `completed`: all counted variants owned, or watched with nothing to collect
 * - `in_progress`: everything else
 */
export type EpisodeStatus = 'unfilled' | 'in_progress' | 'completed'

export interface EpisodeProgress {
  /** Exact variants from this episode (counted ones only). */
  master: Counter
  /** "Dodatkowe: N (posiadane M)" (status `curiosity`, shown in the UI as "Dodatkowe"). */
  curiosities: Counter
  status: EpisodeStatus
}

export interface AggregateProgress {
  /** Unique Bakugans, owned in any attribute. */
  set: Counter
  /** Master set: unique counted anime variants, owned in exactly that attribute. */
  masterSet: Counter
  /** Completed episodes / episode_count (not shown at series level; episodes are marked in the list). */
  completedEpisodes: Counter
  curiosities: Counter
  /** Watched episodes / episode_count (owned = watched). */
  watched: Counter
  /** Set is 100% (and non-empty). */
  isComplete: boolean
}
