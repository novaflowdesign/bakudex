import type { Tables } from '../lib/database.types'

export type Series = Tables<'series'>
export type Episode = Tables<'episodes'>
export type Bakugan = Tables<'bakugans'>
export type Variant = Tables<'variants'>
export type Appearance = Tables<'appearances'>
export type OwnedItem = Tables<'owned_items'>

/** Full in-memory copy of the user's data. Structurally satisfies `ProgressData`. */
export interface AppData {
  series: Series[]
  episodes: Episode[]
  bakugans: Bakugan[]
  variants: Variant[]
  appearances: Appearance[]
  ownedItems: OwnedItem[]
}
