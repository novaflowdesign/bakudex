import { createContext, useContext } from 'react'
import type { Attribute, BakuganType } from '../progress/types'
import type { AppData } from './types'

export type BakuganRef = { id: string } | { name: string; type: BakuganType }

export interface DataActions {
  /** Find-or-create Bakugan and variant, then add the appearance. Returns false if it was already there. */
  addAppearance(input: { episodeId: string; bakugan: BakuganRef; attribute: Attribute }): boolean
  removeAppearance(appearanceId: string): void
  setAppearanceNote(appearanceId: string, note: string | null): void
  setEpisodeWatched(episodeId: string, watched: boolean): void
  setEpisodeTitle(episodeId: string, title: string | null): void
  /** Quick add: a copy with default fields (details filled in later). */
  addOwnedItem(variantId: string): void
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
