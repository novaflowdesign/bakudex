import type { AppData, Bakugan, Series, Variant } from '../data/types'
import { ATTRIBUTES } from '../lib/labels'
import { isStandard, participation } from '../progress/computeProgress'
import type { Attribute, BakuganType, Counter } from '../progress/types'

/**
 * - `counted`: has at least one counted anime variant → in Złapane / Skompletowane
 * - `curiosity`: seen in the anime, but only as curiosities → shown, not counted
 * - `not_released`: Bakugan (or all its anime variants) not released → shown, not counted, no number
 * - `outside`: never seen in the anime → shown in "Spoza anime", not counted
 */
export type DexKind = 'counted' | 'curiosity' | 'not_released' | 'outside'

export interface DexVariantDot {
  attribute: Attribute
  owned: boolean
}

export interface DexEntry {
  bakugan: Bakugan
  kind: DexKind
  /** Debut order within the type (series → episode → order of entry); null without a number. */
  number: number | null
  /** Series of the first appearance; null for `outside`. */
  debutSeriesId: string | null
  /** Owns a copy of any variant (also outside the anime). */
  caught: boolean
  /** Owns every counted anime variant (only for `counted`). */
  complete: boolean
  /** Anime variants that are not excluded, in attribute order. */
  dots: DexVariantDot[]
  /** Icon fallback chain: Bakugan photo, then a variant photo. */
  imagePaths: (string | null)[]
}

export interface DexGroup {
  /** Series id, or null for "Spoza anime". */
  seriesId: string | null
  title: string
  entries: DexEntry[]
  caught: Counter
}

export interface DexFilters {
  type: BakuganType
  query: string
  /** Appeared in this series (anywhere, not only debut). */
  series: string | null
  /** OR: has a variant in any of these attributes. Empty = all. */
  attributes: ReadonlySet<Attribute>
  favoritesOnly: boolean
}

export const DEFAULT_DEX_FILTERS: DexFilters = {
  type: 'bakugan',
  query: '',
  series: null,
  attributes: new Set(),
  favoritesOnly: false,
}

export interface DexView {
  groups: DexGroup[]
  /** Counted Bakugans owned in any attribute (= overall set without filters). */
  caught: Counter
  /** Counted Bakugans with all counted anime variants owned. */
  complete: Counter
}

const ATTRIBUTE_ORDER = new Map(ATTRIBUTES.map((a, i) => [a.id, i]))

type DebutKey = [seriesOrder: number, episodeNumber: number, createdAt: string]

function earlier(a: DebutKey, b: DebutKey): boolean {
  if (a[0] !== b[0]) return a[0] < b[0]
  if (a[1] !== b[1]) return a[1] < b[1]
  return a[2] < b[2]
}

/** All Dex entries of one type, with numbers assigned before any filtering. */
export function dexEntries(data: AppData, type: BakuganType): (DexEntry & { debut: DebutKey | null; seriesIds: Set<string> })[] {
  const seriesById = new Map(data.series.map((s) => [s.id, s]))
  const episodeById = new Map(data.episodes.map((e) => [e.id, e]))
  const variantsByBakugan = new Map<string, Variant[]>()
  for (const v of data.variants) {
    const list = variantsByBakugan.get(v.bakugan_id) ?? []
    list.push(v)
    variantsByBakugan.set(v.bakugan_id, list)
  }
  // Caught: any copy (also Translucent). Complete / dots: Standard copies, as in master sets.
  const anyOwnedVariantIds = new Set(data.ownedItems.map((o) => o.variant_id))
  const ownedVariantIds = new Set(data.ownedItems.filter(isStandard).map((o) => o.variant_id))

  // Per variant: earliest appearance and the series it appeared in.
  const debutByVariant = new Map<string, DebutKey>()
  const seriesByVariant = new Map<string, Set<string>>()
  for (const a of data.appearances) {
    const ep = episodeById.get(a.episode_id)
    const s = ep && seriesById.get(ep.series_id)
    if (!ep || !s) continue
    const key: DebutKey = [s.sort_order, ep.number, a.created_at]
    const prev = debutByVariant.get(a.variant_id)
    if (!prev || earlier(key, prev)) debutByVariant.set(a.variant_id, key)
    const set = seriesByVariant.get(a.variant_id) ?? new Set()
    set.add(s.id)
    seriesByVariant.set(a.variant_id, set)
  }
  const seriesIdByOrder = new Map(data.series.map((s) => [s.sort_order, s.id]))

  const entries = data.bakugans
    .filter((b) => b.type === type)
    .map((bakugan) => {
      const variants = variantsByBakugan.get(bakugan.id) ?? []
      const anime = variants.filter((v) => debutByVariant.has(v.id))
      const notExcluded = anime.filter((v) => participation(bakugan, v) !== 'excluded')
      const counted = anime.filter((v) => participation(bakugan, v) === 'counted')

      let debut: DebutKey | null = null
      const seriesIds = new Set<string>()
      for (const v of anime) {
        const key = debutByVariant.get(v.id)!
        if (!debut || earlier(key, debut)) debut = key
        for (const s of seriesByVariant.get(v.id) ?? []) seriesIds.add(s)
      }

      const kind: DexKind =
        anime.length === 0
          ? 'outside'
          : counted.length > 0
            ? 'counted'
            : notExcluded.length > 0
              ? 'curiosity'
              : 'not_released'

      const sorted = [...notExcluded].sort(
        (a, b) => ATTRIBUTE_ORDER.get(a.attribute)! - ATTRIBUTE_ORDER.get(b.attribute)!,
      )
      const withPhoto = [...sorted, ...variants].find((v) => v.image_path)

      return {
        bakugan,
        kind,
        number: null as number | null,
        debutSeriesId: debut ? (seriesIdByOrder.get(debut[0]) ?? null) : null,
        caught: variants.some((v) => anyOwnedVariantIds.has(v.id)),
        complete: kind === 'counted' && counted.every((v) => ownedVariantIds.has(v.id)),
        dots: sorted.map((v) => ({ attribute: v.attribute, owned: ownedVariantIds.has(v.id) })),
        imagePaths: [bakugan.image_path, withPhoto?.image_path ?? null],
        debut,
        seriesIds,
      }
    })

  // Debut order; Bakugans outside the anime last, by name.
  entries.sort((a, b) => {
    if (a.debut && b.debut) return earlier(a.debut, b.debut) ? -1 : earlier(b.debut, a.debut) ? 1 : 0
    if (a.debut) return -1
    if (b.debut) return 1
    return a.bakugan.name.localeCompare(b.bakugan.name, 'pl')
  })
  let n = 0
  for (const e of entries) if (e.kind === 'counted' || e.kind === 'curiosity') e.number = ++n
  return entries
}

function matches(data: AppData, e: ReturnType<typeof dexEntries>[number], f: DexFilters): boolean {
  if (f.query.trim() && !e.bakugan.name.toLowerCase().includes(f.query.trim().toLowerCase())) return false
  if (f.series && !e.seriesIds.has(f.series)) return false
  if (f.attributes.size > 0 || f.favoritesOnly) {
    const variants = data.variants.filter((v) => v.bakugan_id === e.bakugan.id)
    if (f.attributes.size > 0 && !variants.some((v) => f.attributes.has(v.attribute))) return false
    if (f.favoritesOnly && !variants.some((v) => v.is_favorite)) return false
  }
  return true
}

function count(entries: readonly DexEntry[], pick: (e: DexEntry) => boolean): Counter {
  const counted = entries.filter((e) => e.kind === 'counted')
  return { owned: counted.filter(pick).length, total: counted.length }
}

/** Dex grid: entries grouped by debut series, with Złapane / Skompletowane for the filtered list. */
export function computeDex(data: AppData, filters: DexFilters = DEFAULT_DEX_FILTERS): DexView {
  const visible = dexEntries(data, filters.type).filter((e) => matches(data, e, filters))
  const series: (Series | null)[] = [...data.series].sort((a, b) => a.sort_order - b.sort_order)
  series.push(null)

  const groups = series
    .map((s) => {
      const entries = visible.filter((e) => e.debutSeriesId === (s?.id ?? null))
      return { seriesId: s?.id ?? null, title: s?.name ?? 'Spoza anime', entries, caught: count(entries, (e) => e.caught) }
    })
    .filter((g) => g.entries.length > 0)

  return {
    groups,
    caught: count(visible, (e) => e.caught),
    complete: count(visible, (e) => e.complete),
  }
}
