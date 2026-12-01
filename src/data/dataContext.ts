import { createContext, useContext } from 'react'
import type { Attribute, BakuganType } from '../progress/types'
import type { AppData, Bakugan, OwnedItem, Variant } from './types'

export type BakuganRef = { id: string } | { name: string; type: BakuganType }

/** Editable fields of an owned copy (G-power is deliberately not tracked). */
export type OwnedItemFields = Pick<OwnedItem, 'finish' | 'price' | 'notes'>

export type BakuganPatch = Partial<Pick<Bakugan, 'name' | 'type' | 'status' | 'notes'>>
export type VariantPatch = Partial<Pick<Variant, 'status' | 'is_favorite' | 'notes'>>

/** Tables with an `image_path` column. */
export type ImageTable = 'series' | 'bakugans' | 'variants' | 'owned_items'

/** A resized photo with a reserved path; `upload` sends its files. */
export interface PreparedImage {
  path: string
  upload(): Promise<{ error: unknown }>
}

export interface DataActions {
  /** Find-or-create Bakugan and variant, then add the appearance. Returns false if it was already there. */
  addAppearance(input: { episodeId: string; bakugan: BakuganRef; attribute: Attribute }): boolean
  removeAppearance(appearanceId: string): void
  setAppearanceNote(appearanceId: string, note: string | null): void
  setEpisodeWatched(episodeId: string, watched: boolean): void
  setEpisodeTitle(episodeId: string, title: string | null): void
  /** Adds a copy of an existing variant (quick add: no fields). Returns the new item id. */
  addOwnedItem(variantId: string, fields?: Partial<OwnedItemFields>): string
  /** Adds a copy, creating the Bakugan / variant if needed. Returns the variant id. */
  addOwnedItemFor(input: {
    bakugan: BakuganRef
    attribute: Attribute
    fields?: Partial<OwnedItemFields>
  }): string | null
  updateOwnedItem(itemId: string, patch: Partial<OwnedItemFields>): void
  removeOwnedItem(itemId: string): void
  updateBakugan(bakuganId: string, patch: BakuganPatch): void
  /** Deletes the Bakugan with its variants and appearances. False if any copy is owned. */
  deleteBakugan(bakuganId: string): boolean
  /** Creates a variant without appearance or copy (e.g. to mark it as favourite). Returns its id. */
  addVariant(bakuganId: string, attribute: Attribute): string | null
  updateVariant(variantId: string, patch: VariantPatch): void
  /** Sets (after uploading) or clears a photo; the previous files are removed. */
  setImage(table: ImageTable, id: string, image: PreparedImage | null): void
}

export interface DataContextValue extends DataActions {
  data: AppData
  notify(message: string): void
}

export const DataContext = createContext<DataContextValue | null>(null)

export function useData(): DataContextValue {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside <DataProvider>')
  return ctx
}
