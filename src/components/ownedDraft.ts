import type { OwnedItemFields } from '../data/dataContext'
import { parsePrice, priceToInput } from '../lib/price'

/** Form state: price kept as typed text until saved. */
export interface OwnedDraft {
  finish: OwnedItemFields['finish']
  price: string
  notes: string
}

export const emptyDraft: OwnedDraft = { finish: 'standard', price: '', notes: '' }

export function draftFrom(item: OwnedItemFields): OwnedDraft {
  return { finish: item.finish, price: priceToInput(item.price), notes: item.notes ?? '' }
}

/** Validated fields, or null when the price is invalid. */
export function draftToFields(draft: OwnedDraft): OwnedItemFields | null {
  const price = parsePrice(draft.price)
  if (price === undefined) return null
  return { finish: draft.finish, price, notes: draft.notes.trim() || null }
}
