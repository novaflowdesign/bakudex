import type { AppData, Bakugan, OwnedItem, Series, Variant } from '../data/types'
import { participation } from '../progress/computeProgress'

export interface EpisodeRef {
  seriesId: string
  /** Short series label, e.g. "BB" for Battle Brawlers. */
  seriesShort: string
  number: number
}

export interface VariantEntry {
  variant: Variant
  bakugan: Bakugan
  owned: boolean
  /** Episodes where the variant appears, in series / episode order. */
  episodes: EpisodeRef[]
}

export const seriesShort = (s: Pick<Series, 'name'>) =>
  s.name
    .split(/\s+/)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')

function buildEntries(data: AppData, variants: readonly Variant[]): VariantEntry[] {
  const bakuganById = new Map(data.bakugans.map((b) => [b.id, b]))
  const seriesById = new Map(data.series.map((s) => [s.id, s]))
  const episodeById = new Map(data.episodes.map((e) => [e.id, e]))
  const owned = new Set(data.ownedItems.map((o) => o.variant_id))

  const episodesByVariant = new Map<string, EpisodeRef[]>()
  for (const a of data.appearances) {
    const ep = episodeById.get(a.episode_id)
    const series = ep && seriesById.get(ep.series_id)
    if (!ep || !series) continue
    const list = episodesByVariant.get(a.variant_id) ?? []
    list.push({ seriesId: series.id, seriesShort: seriesShort(series), number: ep.number })
    episodesByVariant.set(a.variant_id, list)
  }
  const order = (r: EpisodeRef) => (seriesById.get(r.seriesId)?.sort_order ?? 0) * 10_000 + r.number

  const entries: VariantEntry[] = []
  for (const variant of variants) {
    const bakugan = bakuganById.get(variant.bakugan_id)
    if (!bakugan) continue
    const episodes = (episodesByVariant.get(variant.id) ?? []).sort((a, b) => order(a) - order(b))
    entries.push({ variant, bakugan, owned: owned.has(variant.id), episodes })
  }
  // First seen in the anime first; never-seen variants at the end, by name.
  return entries.sort((a, b) => {
    const ea = a.episodes[0]
    const eb = b.episodes[0]
    if (ea && eb) return order(ea) - order(eb) || a.bakugan.name.localeCompare(b.bakugan.name, 'pl')
    if (ea || eb) return ea ? -1 : 1
    return a.bakugan.name.localeCompare(b.bakugan.name, 'pl')
  })
}

/** Variants marked with a star. */
export function favoriteVariants(data: AppData): VariantEntry[] {
  return buildEntries(
    data,
    data.variants.filter((v) => v.is_favorite),
  )
}

/**
 * Curiosities from all episodes: variants with at least one appearance whose
 * combined status (Bakugan + variant) is `curiosity`. not_released wins, as in progress.
 */
export function curiosityVariants(data: AppData): VariantEntry[] {
  const bakuganById = new Map(data.bakugans.map((b) => [b.id, b]))
  const seen = new Set(data.appearances.map((a) => a.variant_id))
  return buildEntries(
    data,
    data.variants.filter((v) => {
      const b = bakuganById.get(v.bakugan_id)
      return b && seen.has(v.id) && participation(b, v) === 'curiosity'
    }),
  )
}

/** "BB 3, 7 · NV 12" */
export function formatEpisodeRefs(refs: readonly EpisodeRef[]): string {
  const groups: { short: string; numbers: number[] }[] = []
  for (const r of refs) {
    const last = groups.at(-1)
    if (last && last.short === r.seriesShort) last.numbers.push(r.number)
    else groups.push({ short: r.seriesShort, numbers: [r.number] })
  }
  return groups.map((g) => `${g.short} ${g.numbers.join(', ')}`).join(' · ')
}

export interface TranslucentEntry {
  item: OwnedItem
  variant: Variant
  bakugan: Bakugan
}

/** Translucent copies: always "Dodatkowe" (they never appeared in the anime). Newest first. */
export function translucentItems(data: AppData): TranslucentEntry[] {
  const variantById = new Map(data.variants.map((v) => [v.id, v]))
  const bakuganById = new Map(data.bakugans.map((b) => [b.id, b]))
  const result: TranslucentEntry[] = []
  for (const item of data.ownedItems) {
    if (item.finish !== 'translucent') continue
    const variant = variantById.get(item.variant_id)
    const bakugan = variant && bakuganById.get(variant.bakugan_id)
    if (variant && bakugan) result.push({ item, variant, bakugan })
  }
  return result.sort((a, b) => b.item.created_at.localeCompare(a.item.created_at))
}
