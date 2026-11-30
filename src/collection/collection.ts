import type { AppData, Bakugan, OwnedItem, Variant } from '../data/types'
import type { Attribute, BakuganType } from '../progress/types'

export type Finish = OwnedItem['finish']

export interface CollectionEntry {
  item: OwnedItem
  variant: Variant
  bakugan: Bakugan
}

/** `null` = all series; `'outside'` = variants never seen in any episode. */
export type SeriesFilter = string | 'outside' | null

export interface CollectionFilters {
  attributes: ReadonlySet<Attribute>
  types: ReadonlySet<BakuganType>
  finishes: ReadonlySet<Finish>
  series: SeriesFilter
}

export type CollectionSort = 'newest' | 'name' | 'price'

export const NO_FILTERS: CollectionFilters = {
  attributes: new Set(),
  types: new Set(),
  finishes: new Set(),
  series: null,
}

export function collectionEntries(data: AppData): CollectionEntry[] {
  const variantById = new Map(data.variants.map((v) => [v.id, v]))
  const bakuganById = new Map(data.bakugans.map((b) => [b.id, b]))
  const entries: CollectionEntry[] = []
  for (const item of data.ownedItems) {
    const variant = variantById.get(item.variant_id)
    const bakugan = variant && bakuganById.get(variant.bakugan_id)
    if (variant && bakugan) entries.push({ item, variant, bakugan })
  }
  return entries
}

/** Variant ids seen in a series (or in any episode, for `'outside'`). */
function variantIdsForSeries(data: AppData, series: string | 'outside'): Set<string> {
  const episodeIds =
    series === 'outside'
      ? null
      : new Set(data.episodes.filter((e) => e.series_id === series).map((e) => e.id))
  return new Set(
    data.appearances
      .filter((a) => episodeIds === null || episodeIds.has(a.episode_id))
      .map((a) => a.variant_id),
  )
}

/**
 * Filters: OR within a group (Darkus or Haos), AND between groups
 * (… and Translucent). An empty group does not filter.
 */
export function filterCollection(
  data: AppData,
  entries: readonly CollectionEntry[],
  filters: CollectionFilters,
  sort: CollectionSort,
): CollectionEntry[] {
  const seriesVariants = filters.series === null ? null : variantIdsForSeries(data, filters.series)
  const matchesSeries = (variantId: string) =>
    seriesVariants === null ||
    (filters.series === 'outside' ? !seriesVariants.has(variantId) : seriesVariants.has(variantId))

  const result = entries.filter(
    (e) =>
      (filters.attributes.size === 0 || filters.attributes.has(e.variant.attribute)) &&
      (filters.types.size === 0 || filters.types.has(e.bakugan.type)) &&
      (filters.finishes.size === 0 || filters.finishes.has(e.item.finish)) &&
      matchesSeries(e.variant.id),
  )

  const byName = (a: CollectionEntry, b: CollectionEntry) =>
    a.bakugan.name.localeCompare(b.bakugan.name, 'pl') || a.variant.attribute.localeCompare(b.variant.attribute)
  const byNewest = (a: CollectionEntry, b: CollectionEntry) => b.item.created_at.localeCompare(a.item.created_at)

  switch (sort) {
    case 'newest':
      return result.sort(byNewest)
    case 'name':
      return result.sort(byName)
    case 'price':
      // Most expensive first; items without a price at the end.
      return result.sort((a, b) => (b.item.price ?? -1) - (a.item.price ?? -1) || byName(a, b))
  }
}

export interface CollectionSummary {
  items: number
  uniqueVariants: number
  totalPrice: number
}

export function summarize(entries: readonly CollectionEntry[]): CollectionSummary {
  return {
    items: entries.length,
    uniqueVariants: new Set(entries.map((e) => e.variant.id)).size,
    totalPrice: entries.reduce((sum, e) => sum + Number(e.item.price ?? 0), 0),
  }
}
