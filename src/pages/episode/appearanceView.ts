import type { AppData, Appearance, Bakugan, Variant } from '../../data/types'
import { isStandard, participation, type Participation } from '../../progress/computeProgress'

/** An appearance joined with its variant and Bakugan, ready for display. */
export interface AppearanceView {
  appearance: Appearance
  variant: Variant
  bakugan: Bakugan
  participation: Participation
  /** Owned as Standard (what counts for the episode). */
  owned: boolean
  /** Owned only as Translucent (shown as a hint; does not count). */
  translucentOnly: boolean
}

/** Appearances of one episode, in order of entry. */
export function episodeAppearances(data: AppData, episodeId: string): AppearanceView[] {
  const variantById = new Map(data.variants.map((v) => [v.id, v]))
  const bakuganById = new Map(data.bakugans.map((b) => [b.id, b]))
  const ownedVariantIds = new Set(data.ownedItems.filter(isStandard).map((o) => o.variant_id))
  const anyOwnedVariantIds = new Set(data.ownedItems.map((o) => o.variant_id))

  const result: AppearanceView[] = []
  for (const appearance of data.appearances) {
    if (appearance.episode_id !== episodeId) continue
    const variant = variantById.get(appearance.variant_id)
    const bakugan = variant && bakuganById.get(variant.bakugan_id)
    if (!variant || !bakugan) continue
    result.push({
      appearance,
      variant,
      bakugan,
      participation: participation(bakugan, variant),
      owned: ownedVariantIds.has(variant.id),
      translucentOnly: !ownedVariantIds.has(variant.id) && anyOwnedVariantIds.has(variant.id),
    })
  }
  return result
}
