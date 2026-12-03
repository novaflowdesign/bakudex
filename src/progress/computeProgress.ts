import type {
  AggregateProgress,
  BakuganRow,
  BakuganType,
  Counter,
  EpisodeProgress,
  EpisodeRow,
  EpisodeScope,
  EpisodeStatus,
  OverallScope,
  ProgressData,
  ProgressScope,
  SeriesScope,
  VariantRow,
} from './types'

/**
 * How a variant participates in progress, combining Bakugan and variant status:
 * - `not_released` on either level → excluded everywhere (incl. curiosities)
 * - otherwise `curiosity` on either level → curiosity (shown, never counted)
 * - otherwise → counted
 */
export type Participation = 'counted' | 'curiosity' | 'excluded'

export function participation(bakugan: BakuganRow, variant: VariantRow): Participation {
  if (bakugan.status === 'not_released' || variant.status === 'not_released') return 'excluded'
  if (bakugan.status === 'curiosity' || variant.status === 'curiosity') return 'curiosity'
  return 'counted'
}

/**
 * Translucent copies are "Dodatkowe": they never appeared in the anime, so they
 * count for the base set (owning the Bakugan) but not for any master set.
 */
export const isStandard = (o: { finish: string }) => o.finish === 'standard'

/** Whole percent, rounded down (99.6% must not show as 100%). `null` when there is nothing to count. */
export function percent(counter: Counter): number | null {
  if (counter.total === 0) return null
  return Math.floor((counter.owned / counter.total) * 100)
}

// ---------------------------------------------------------------------------
// Index: lookup maps built once per call. Data is small (hundreds of rows),
// so rebuilding is cheap and keeps the functions pure and stateless.
// ---------------------------------------------------------------------------

interface ResolvedVariant {
  variant: VariantRow
  bakugan: BakuganRow
  participation: Participation
}

interface Index {
  episodeById: Map<string, EpisodeRow>
  /** episode id → unique variants appearing in it (all types, all statuses) */
  variantsByEpisode: Map<string, ResolvedVariant[]>
  /** Variants owned as Standard: only these count for master sets (Translucent never appeared in the anime). */
  ownedVariantIds: Set<string>
  /** Bakugans owned in any attribute (any variant, also outside the anime) */
  ownedBakuganIds: Set<string>
}

function buildIndex(data: ProgressData): Index {
  const bakuganById = new Map(data.bakugans.map((b) => [b.id, b]))
  const variantById = new Map(data.variants.map((v) => [v.id, v]))

  const variantsByEpisode = new Map<string, ResolvedVariant[]>()
  const seen = new Set<string>()
  for (const a of data.appearances) {
    const key = `${a.episode_id}|${a.variant_id}`
    if (seen.has(key)) continue // same variant counts once per episode
    seen.add(key)

    const variant = variantById.get(a.variant_id)
    const bakugan = variant && bakuganById.get(variant.bakugan_id)
    if (!variant || !bakugan) continue // dangling reference: ignore

    const list = variantsByEpisode.get(a.episode_id) ?? []
    list.push({ variant, bakugan, participation: participation(bakugan, variant) })
    variantsByEpisode.set(a.episode_id, list)
  }

  const ownedVariantIds = new Set(data.ownedItems.filter(isStandard).map((o) => o.variant_id))
  // Base set: any copy of the Bakugan, any attribute, any finish.
  const ownedBakuganIds = new Set<string>()
  for (const id of new Set(data.ownedItems.map((o) => o.variant_id))) {
    const v = variantById.get(id)
    if (v) ownedBakuganIds.add(v.bakugan_id)
  }

  return {
    episodeById: new Map(data.episodes.map((e) => [e.id, e])),
    variantsByEpisode,
    ownedVariantIds,
    ownedBakuganIds,
  }
}

// ---------------------------------------------------------------------------
// Episode
// ---------------------------------------------------------------------------

function episodeProgress(index: Index, episode: EpisodeRow, type: BakuganType): EpisodeProgress {
  const all = index.variantsByEpisode.get(episode.id) ?? []
  const ofType = all.filter((r) => r.bakugan.type === type)

  const master = countVariants(index, ofType.filter((r) => r.participation === 'counted'))
  const curiosities = countVariants(index, ofType.filter((r) => r.participation === 'curiosity'))

  return { master, curiosities, status: episodeStatus(episode, all.length > 0, master) }
}

function episodeStatus(episode: EpisodeRow, hasAnyAppearance: boolean, master: Counter): EpisodeStatus {
  // "Unfilled" looks at all types: an episode with only Bakugans is not
  // "unfilled" in the Battle Gear view, it just has nothing to collect there.
  if (!hasAnyAppearance && !episode.watched) return 'unfilled'
  // Nothing to collect (for this type) → completed only once watched.
  if (master.total === 0) return episode.watched ? 'completed' : 'in_progress'
  return master.owned === master.total ? 'completed' : 'in_progress'
}

function countVariants(index: Index, rows: readonly ResolvedVariant[]): Counter {
  const ids = new Set(rows.map((r) => r.variant.id))
  let owned = 0
  for (const id of ids) if (index.ownedVariantIds.has(id)) owned++
  return { owned, total: ids.size }
}

// ---------------------------------------------------------------------------
// Series / overall
// ---------------------------------------------------------------------------

function aggregateProgress(
  index: Index,
  episodes: readonly EpisodeRow[],
  episodeCount: number,
  type: BakuganType,
): AggregateProgress {
  const counted: ResolvedVariant[] = []
  const curiosity: ResolvedVariant[] = []
  let completedEpisodes = 0
  let watchedEpisodes = 0

  for (const ep of episodes) {
    if (ep.watched) watchedEpisodes++
    if (episodeProgress(index, ep, type).status === 'completed') completedEpisodes++

    for (const r of index.variantsByEpisode.get(ep.id) ?? []) {
      if (r.bakugan.type !== type) continue
      if (r.participation === 'counted') counted.push(r)
      else if (r.participation === 'curiosity') curiosity.push(r)
    }
  }

  // Set is built from counted variants only: a Bakugan seen in scope solely as a
  // curiosity / not_released variant does not enter the denominator.
  const bakuganIds = new Set(counted.map((r) => r.bakugan.id))
  let ownedBakugans = 0
  for (const id of bakuganIds) if (index.ownedBakuganIds.has(id)) ownedBakugans++
  const set = { owned: ownedBakugans, total: bakuganIds.size }

  return {
    set,
    masterSet: countVariants(index, counted),
    completedEpisodes: { owned: completedEpisodes, total: episodeCount },
    curiosities: countVariants(index, curiosity),
    watched: { owned: watchedEpisodes, total: episodeCount },
    isComplete: set.total > 0 && set.owned === set.total,
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Computes progress for a scope, separately per type (default: `bakugan`).
 * Pure: depends only on its arguments. See "Logika postępu" in CLAUDE.md.
 */
export function computeProgress(scope: EpisodeScope, data: ProgressData, type?: BakuganType): EpisodeProgress
export function computeProgress(
  scope: SeriesScope | OverallScope,
  data: ProgressData,
  type?: BakuganType,
): AggregateProgress
export function computeProgress(
  scope: ProgressScope,
  data: ProgressData,
  type: BakuganType = 'bakugan',
): EpisodeProgress | AggregateProgress {
  const index = buildIndex(data)

  switch (scope.kind) {
    case 'episode': {
      const episode = index.episodeById.get(scope.episodeId)
      if (!episode) throw new Error(`Episode not found: ${scope.episodeId}`)
      return episodeProgress(index, episode, type)
    }
    case 'series': {
      const series = data.series.find((s) => s.id === scope.seriesId)
      if (!series) throw new Error(`Series not found: ${scope.seriesId}`)
      const episodes = data.episodes.filter((e) => e.series_id === series.id)
      return aggregateProgress(index, episodes, series.episode_count, type)
    }
    case 'overall': {
      const total = data.series.reduce((sum, s) => sum + s.episode_count, 0)
      return aggregateProgress(index, data.episodes, total, type)
    }
  }
}
