import { describe, expect, it } from 'vitest'
import type { AppData, Bakugan, Variant } from '../data/types'
import type { Attribute, BakuganType } from '../progress/types'
import { computeDex, DEFAULT_DEX_FILTERS, type DexFilters } from './dex'

function fixture() {
  let seq = 0
  const ts = () => `2026-01-01T00:00:${String(++seq).padStart(2, '0')}Z`
  const base = { user_id: 'u', created_at: '' }
  const data: AppData = { series: [], episodes: [], bakugans: [], variants: [], appearances: [], ownedItems: [] }
  // Inserted out of order on purpose: sort_order decides.
  data.series.push({ ...base, id: 'nv', name: 'New Vestroia', sort_order: 2, episode_count: 52, image_path: null })
  data.series.push({ ...base, id: 'bb', name: 'Battle Brawlers', sort_order: 1, episode_count: 52, image_path: null })
  for (const [id, series_id, number] of [
    ['bb1', 'bb', 1],
    ['bb2', 'bb', 2],
    ['nv1', 'nv', 1],
  ] as const) {
    data.episodes.push({ ...base, id, series_id, number, title: null, watched: false })
  }

  const bakugan = (name: string, opts: Partial<Bakugan> = {}): Bakugan => {
    const b: Bakugan = {
      ...base,
      id: name,
      name,
      type: 'bakugan' as BakuganType,
      status: 'active',
      image_path: null,
      notes: null,
      ...opts,
    }
    data.bakugans.push(b)
    return b
  }
  const variant = (b: Bakugan, attribute: Attribute, opts: Partial<Variant> = {}): Variant => {
    const v: Variant = {
      ...base,
      id: `${b.id}:${attribute}`,
      bakugan_id: b.id,
      attribute,
      status: 'to_collect',
      image_path: null,
      is_favorite: false,
      notes: null,
      ...opts,
    }
    data.variants.push(v)
    return v
  }
  const appear = (episodeId: string, v: Variant) =>
    data.appearances.push({ ...base, id: `a${++seq}`, episode_id: episodeId, variant_id: v.id, note: null, created_at: ts() })
  const own = (v: Variant, finish: 'standard' | 'translucent' = 'standard') =>
    data.ownedItems.push({
      ...base,
      id: `o${++seq}`,
      variant_id: v.id,
      g_power: null,
      finish,
      price: null,
      notes: null,
      image_path: null,
    })

  return { data, bakugan, variant, appear, own }
}

const filters = (f: Partial<DexFilters>): DexFilters => ({ ...DEFAULT_DEX_FILTERS, ...f })
const names = (view: ReturnType<typeof computeDex>) =>
  view.groups.map((g) => `${g.title}: ${g.entries.map((e) => `${e.number ?? '-'} ${e.bakugan.name}`).join(', ')}`)

describe('computeDex', () => {
  it('grupy wg serii debiutu, numeracja: seria → odcinek → kolejność dodania', () => {
    const { data, bakugan, variant, appear } = fixture()
    const tigrerra = bakugan('Tigrerra')
    const drago = bakugan('Dragonoid')
    const gorem = bakugan('Gorem')
    const elfin = bakugan('Elfin')
    appear('nv1', variant(elfin, 'aquos'))
    appear('bb2', variant(gorem, 'subterra'))
    appear('bb1', variant(drago, 'pyrus'))
    appear('bb1', variant(tigrerra, 'haos')) // same episode, added later
    appear('nv1', variant(drago, 'darkus')) // later appearance does not move the debut
    bakugan('Preyas Angelo') // never in the anime

    expect(names(computeDex(data))).toEqual([
      'Battle Brawlers: 1 Dragonoid, 2 Tigrerra, 3 Gorem',
      'New Vestroia: 4 Elfin',
      'Spoza anime: - Preyas Angelo',
    ])
  })

  it('Złapane = dowolny egzemplarz (także spoza anime); Skompletowane = wszystkie liczone warianty z anime', () => {
    const { data, bakugan, variant, appear, own } = fixture()
    const mantris = bakugan('Mantris')
    const md = variant(mantris, 'darkus')
    const mp = variant(mantris, 'pyrus')
    appear('bb1', md)
    appear('bb1', mp)
    own(variant(mantris, 'haos')) // only a non-anime variant
    const drago = bakugan('Dragonoid')
    const dp = variant(drago, 'pyrus')
    appear('bb1', dp)
    own(dp)

    let dex = computeDex(data)
    expect(dex.caught).toEqual({ owned: 2, total: 2 })
    expect(dex.complete).toEqual({ owned: 1, total: 2 })
    expect(dex.groups[0].caught).toEqual({ owned: 2, total: 2 })

    own(md)
    own(mp)
    dex = computeDex(data)
    expect(dex.complete).toEqual({ owned: 2, total: 2 })
  })

  it('wariant-ciekawostka nie blokuje skompletowania', () => {
    const { data, bakugan, variant, appear, own } = fixture()
    const mantris = bakugan('Mantris')
    const md = variant(mantris, 'darkus')
    appear('bb1', md)
    appear('bb1', variant(mantris, 'pyrus', { status: 'curiosity' }))
    own(md)
    const entry = computeDex(data).groups[0].entries[0]
    expect(entry.complete).toBe(true)
    expect(entry.dots.map((d) => d.attribute)).toEqual(['pyrus', 'darkus'])
  })

  it('Bakugan z samymi ciekawostkami: widoczny z numerem, poza licznikami', () => {
    const { data, bakugan, variant, appear, own } = fixture()
    const v = variant(bakugan('Hynoid', { status: 'curiosity' }), 'darkus')
    appear('bb1', v)
    own(v)
    const dex = computeDex(data)
    expect(dex.groups[0].entries[0]).toMatchObject({ kind: 'curiosity', number: 1, caught: true, complete: false })
    expect(dex.caught).toEqual({ owned: 0, total: 0 })
    expect(dex.complete).toEqual({ owned: 0, total: 0 })
  })

  it('not_released: widoczny, bez numeru, poza licznikami; kolejne numery bez dziury', () => {
    const { data, bakugan, variant, appear } = fixture()
    appear('bb1', variant(bakugan('Fake', { status: 'not_released' }), 'pyrus'))
    appear('bb2', variant(bakugan('Gorem'), 'subterra'))
    const dex = computeDex(data)
    expect(names(dex)).toEqual(['Battle Brawlers: - Fake, 1 Gorem'])
    expect(dex.groups[0].entries[0].kind).toBe('not_released')
    expect(dex.groups[0].entries[0].dots).toEqual([])
    expect(dex.caught.total).toBe(1)
  })

  it('bez filtrów Złapane = set ogółem', () => {
    const { data, bakugan, variant, appear, own } = fixture()
    const a = variant(bakugan('A'), 'pyrus')
    const b = variant(bakugan('B'), 'aquos')
    appear('bb1', a)
    appear('nv1', b)
    appear('nv1', a)
    own(a)
    expect(computeDex(data).caught).toEqual({ owned: 1, total: 2 })
  })

  it('typy mają osobną numerację i liczniki', () => {
    const { data, bakugan, variant, appear } = fixture()
    appear('bb1', variant(bakugan('Drago'), 'pyrus'))
    appear('bb1', variant(bakugan('JetKor', { type: 'battle_gear' }), 'haos'))
    expect(names(computeDex(data, filters({ type: 'battle_gear' })))).toEqual(['Battle Brawlers: 1 JetKor'])
    expect(computeDex(data).caught.total).toBe(1)
  })

  it('filtry: nazwa, seria (dowolne wystąpienie), atrybut (OR), ulubione; numery się nie zmieniają', () => {
    const { data, bakugan, variant, appear } = fixture()
    const drago = bakugan('Dragonoid')
    appear('bb1', variant(drago, 'pyrus'))
    appear('nv1', variant(drago, 'darkus'))
    const elfin = bakugan('Elfin')
    appear('nv1', variant(elfin, 'aquos', { is_favorite: true }))
    variant(bakugan('Preyas'), 'aquos')

    expect(names(computeDex(data, filters({ query: 'elf' })))).toEqual(['New Vestroia: 2 Elfin'])
    expect(names(computeDex(data, filters({ series: 'nv' })))).toEqual([
      'Battle Brawlers: 1 Dragonoid',
      'New Vestroia: 2 Elfin',
    ])
    expect(names(computeDex(data, filters({ attributes: new Set(['aquos', 'darkus']) })))).toEqual([
      'Battle Brawlers: 1 Dragonoid',
      'New Vestroia: 2 Elfin',
      'Spoza anime: - Preyas',
    ])
    expect(names(computeDex(data, filters({ favoritesOnly: true })))).toEqual(['New Vestroia: 2 Elfin'])
    expect(computeDex(data, filters({ favoritesOnly: true })).caught).toEqual({ owned: 0, total: 1 })
  })

  it('ikonka: zdjęcie Bakugana, potem zdjęcie wariantu', () => {
    const { data, bakugan, variant, appear } = fixture()
    const b = bakugan('A')
    appear('bb1', variant(b, 'pyrus'))
    appear('bb1', variant(b, 'aquos', { image_path: 'u/variants/x.webp' }))
    expect(computeDex(data).groups[0].entries[0].imagePaths).toEqual([null, 'u/variants/x.webp'])
  })

  it('tylko Translucent: złapany, ale nie skompletowany (Master set liczy Standard)', () => {
    const { data, bakugan, variant, appear, own } = fixture()
    const v = variant(bakugan('Mantris'), 'darkus')
    appear('bb1', v)
    own(v, 'translucent')
    const dex = computeDex(data)
    expect(dex.groups[0].entries[0]).toMatchObject({ caught: true, complete: false })
    expect(dex.groups[0].entries[0].dots).toEqual([{ attribute: 'darkus', owned: false }])
    expect(dex.caught).toEqual({ owned: 1, total: 1 })
    expect(dex.complete).toEqual({ owned: 0, total: 1 })
  })
})
