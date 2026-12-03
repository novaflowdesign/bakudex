import { describe, expect, it } from 'vitest'
import type { AppData, Bakugan, Variant } from '../data/types'
import type { Attribute } from '../progress/types'
import { curiosityVariants, favoriteVariants, formatEpisodeRefs, seriesShort, translucentItems } from './lists'

function fixture() {
  const base = { user_id: 'u', created_at: '' }
  const data: AppData = { series: [], episodes: [], bakugans: [], variants: [], appearances: [], ownedItems: [] }
  data.series.push({ ...base, id: 'nv', name: 'New Vestroia', sort_order: 2, episode_count: 52, image_path: null })
  data.series.push({ ...base, id: 'bb', name: 'Battle Brawlers', sort_order: 1, episode_count: 52, image_path: null })
  const ep = (series: string, number: number) => {
    const id = `${series}${number}`
    data.episodes.push({ ...base, id, series_id: series, number, title: null, watched: false })
    return id
  }
  const bakugan = (name: string, status: Bakugan['status'] = 'active'): Bakugan => {
    const b: Bakugan = { ...base, id: name, name, type: 'bakugan', status, image_path: null, notes: null }
    data.bakugans.push(b)
    return b
  }
  const variant = (b: Bakugan, attribute: Attribute, patch: Partial<Variant> = {}): Variant => {
    const v: Variant = {
      ...base,
      id: `${b.id}:${attribute}`,
      bakugan_id: b.id,
      attribute,
      status: 'to_collect',
      image_path: null,
      is_favorite: false,
      notes: null,
      ...patch,
    }
    data.variants.push(v)
    return v
  }
  let seq = 0
  const appear = (episodeId: string, v: Variant) =>
    data.appearances.push({ ...base, id: `a${++seq}`, episode_id: episodeId, variant_id: v.id, note: null })
  const own = (v: Variant, finish: 'standard' | 'translucent' = 'standard', created_at = '') =>
    data.ownedItems.push({
      ...base,
      created_at,
      id: `o${++seq}`,
      variant_id: v.id,
      g_power: null,
      finish,
      price: null,
      notes: null,
      image_path: null,
    })
  return { data, ep, bakugan, variant, appear, own }
}

describe('curiosityVariants', () => {
  it('ciekawostki z wariantu i z całego Bakugana, z odcinkami w kolejności serii', () => {
    const f = fixture()
    const mantris = f.bakugan('Mantris')
    const proto = f.bakugan('Prototype', 'curiosity')
    const md = f.variant(mantris, 'darkus', { status: 'curiosity' })
    const mp = f.variant(mantris, 'pyrus')
    const ph = f.variant(proto, 'haos')
    f.appear(f.ep('nv', 12), md)
    f.appear(f.ep('bb', 7), md)
    f.appear(f.ep('bb', 3), md)
    f.appear(f.ep('bb', 5), ph)
    f.appear(f.ep('bb', 1), mp) // counted, not a curiosity
    f.own(ph)

    const result = curiosityVariants(f.data)
    expect(result.map((e) => e.variant.id)).toEqual(['Mantris:darkus', 'Prototype:haos'])
    expect(formatEpisodeRefs(result[0].episodes)).toBe('BB 3, 7 · NV 12')
    expect(result[1].owned).toBe(true)
  })

  it('pomija not_released (ma pierwszeństwo) i warianty bez wystąpień', () => {
    const f = fixture()
    const b = f.bakugan('X', 'curiosity')
    f.appear(f.ep('bb', 1), f.variant(b, 'aquos', { status: 'not_released' }))
    f.variant(b, 'haos') // curiosity by Bakugan, but never seen in the anime
    expect(curiosityVariants(f.data)).toEqual([])
  })
})

describe('favoriteVariants', () => {
  it('tylko z gwiazdką; najpierw widziane w anime, potem reszta po nazwie', () => {
    const f = fixture()
    const zz = f.bakugan('Zzz')
    const aa = f.bakugan('Aaa')
    const drago = f.bakugan('Dragonoid')
    f.variant(zz, 'haos', { is_favorite: true })
    f.variant(aa, 'haos', { is_favorite: true })
    const dp = f.variant(drago, 'pyrus', { is_favorite: true })
    f.variant(drago, 'darkus') // not a favourite
    f.appear(f.ep('bb', 2), dp)

    expect(favoriteVariants(f.data).map((e) => e.variant.id)).toEqual(['Dragonoid:pyrus', 'Aaa:haos', 'Zzz:haos'])
  })
})

describe('seriesShort', () => {
  it('inicjały nazwy serii', () => {
    expect(seriesShort({ name: 'Battle Brawlers' })).toBe('BB')
    expect(seriesShort({ name: 'Gundalian Invaders' })).toBe('GI')
  })
})

describe('translucentItems', () => {
  it('tylko egzemplarze Translucent, najnowsze pierwsze', () => {
    const { data, bakugan, variant, own } = fixture()
    const m = variant(bakugan('Mantris'), 'darkus')
    const d = variant(bakugan('Dragonoid'), 'pyrus')
    own(m, 'standard', '2026-01-01')
    own(m, 'translucent', '2026-01-02')
    own(d, 'translucent', '2026-01-03')
    expect(translucentItems(data).map((e) => `${e.bakugan.name} ${e.variant.attribute}`)).toEqual([
      'Dragonoid pyrus',
      'Mantris darkus',
    ])
  })
})
