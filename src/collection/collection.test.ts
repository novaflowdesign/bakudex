import { describe, expect, it } from 'vitest'
import type { AppData, Bakugan, OwnedItem, Variant } from '../data/types'
import type { Attribute, BakuganType } from '../progress/types'
import { collectionEntries, filterCollection, NO_FILTERS, summarize, type CollectionFilters } from './collection'

// Small hand-built dataset: 2 series, 3 Bakugans, a few copies.
function fixture() {
  let seq = 0
  const ts = () => `2026-01-01T00:00:${String(++seq).padStart(2, '0')}Z`
  const base = { user_id: 'u', created_at: '' }

  const data: AppData = { series: [], episodes: [], bakugans: [], variants: [], appearances: [], ownedItems: [] }
  data.series.push({ ...base, id: 'bb', name: 'BB', sort_order: 1, episode_count: 52, image_path: null })
  data.series.push({ ...base, id: 'nv', name: 'NV', sort_order: 2, episode_count: 52, image_path: null })
  data.episodes.push({ ...base, id: 'bb1', series_id: 'bb', number: 1, title: null, watched: false })
  data.episodes.push({ ...base, id: 'nv1', series_id: 'nv', number: 1, title: null, watched: false })

  const bakugan = (name: string, type: BakuganType = 'bakugan'): Bakugan => {
    const b: Bakugan = { ...base, id: name, name, type, status: 'active', image_path: null, notes: null }
    data.bakugans.push(b)
    return b
  }
  const variant = (b: Bakugan, attribute: Attribute): Variant => {
    const v: Variant = {
      ...base,
      id: `${b.id}:${attribute}`,
      bakugan_id: b.id,
      attribute,
      status: 'to_collect',
      image_path: null,
      is_favorite: false,
      notes: null,
    }
    data.variants.push(v)
    return v
  }
  const own = (v: Variant, finish: OwnedItem['finish'] = 'standard', price: number | null = null) =>
    data.ownedItems.push({
      ...base,
      id: `item${++seq}`,
      variant_id: v.id,
      g_power: null,
      finish,
      price,
      notes: null,
      image_path: null,
      created_at: ts(),
    })
  const appear = (episodeId: string, v: Variant) =>
    data.appearances.push({ ...base, id: `a${++seq}`, episode_id: episodeId, variant_id: v.id, note: null })

  const mantris = bakugan('Mantris')
  const drago = bakugan('Dragonoid')
  const gear = bakugan('JetKor', 'battle_gear')
  const md = variant(mantris, 'darkus')
  const mh = variant(mantris, 'haos')
  const dp = variant(drago, 'pyrus')
  const jg = variant(gear, 'haos')
  appear('bb1', md)
  appear('nv1', dp)
  // mh and jg never appear in the anime

  own(md, 'standard', 20)
  own(md, 'translucent', 35.5)
  own(mh, 'standard', null)
  own(dp, 'standard', 100)
  own(jg, 'standard', 15)

  return { data, entries: collectionEntries(data) }
}

const names = (es: ReturnType<typeof filterCollection>) =>
  es.map((e) => `${e.bakugan.name} ${e.variant.attribute} ${e.item.finish}`)
const filters = (f: Partial<CollectionFilters>): CollectionFilters => ({ ...NO_FILTERS, ...f })

describe('filterCollection', () => {
  it('bez filtrów: wszystkie egzemplarze, najnowsze pierwsze', () => {
    const { data, entries } = fixture()
    expect(names(filterCollection(data, entries, NO_FILTERS, 'newest'))).toEqual([
      'JetKor haos standard',
      'Dragonoid pyrus standard',
      'Mantris haos standard',
      'Mantris darkus translucent',
      'Mantris darkus standard',
    ])
  })

  it('OR w grupie, AND między grupami', () => {
    const { data, entries } = fixture()
    const f = filters({ attributes: new Set(['darkus', 'haos']), finishes: new Set(['standard']) })
    expect(names(filterCollection(data, entries, f, 'name'))).toEqual([
      'JetKor haos standard',
      'Mantris darkus standard',
      'Mantris haos standard',
    ])
  })

  it('typ', () => {
    const { data, entries } = fixture()
    expect(names(filterCollection(data, entries, filters({ types: new Set(['battle_gear']) }), 'name'))).toEqual([
      'JetKor haos standard',
    ])
  })

  it('seria: warianty, które wystąpiły w odcinkach tej serii', () => {
    const { data, entries } = fixture()
    expect(names(filterCollection(data, entries, filters({ series: 'bb' }), 'name'))).toEqual([
      'Mantris darkus standard',
      'Mantris darkus translucent',
    ])
    expect(names(filterCollection(data, entries, filters({ series: 'nv' }), 'name'))).toEqual([
      'Dragonoid pyrus standard',
    ])
  })

  it('spoza anime: warianty bez żadnego wystąpienia', () => {
    const { data, entries } = fixture()
    expect(names(filterCollection(data, entries, filters({ series: 'outside' }), 'name'))).toEqual([
      'JetKor haos standard',
      'Mantris haos standard',
    ])
  })

  it('sortowanie po cenie: najdroższe pierwsze, bez ceny na końcu', () => {
    const { data, entries } = fixture()
    expect(filterCollection(data, entries, NO_FILTERS, 'price').map((e) => e.item.price)).toEqual([
      100,
      35.5,
      20,
      15,
      null,
    ])
  })
})

describe('summarize', () => {
  it('liczy egzemplarze, unikalne warianty i sumę cen (bez ceny = 0)', () => {
    const { entries } = fixture()
    expect(summarize(entries)).toEqual({ items: 5, uniqueVariants: 4, totalPrice: 170.5 })
  })

  it('pusta kolekcja', () => {
    expect(summarize([])).toEqual({ items: 0, uniqueVariants: 0, totalPrice: 0 })
  })
})
