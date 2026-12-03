import { describe, expect, it } from 'vitest'
import { computeProgress, participation, percent } from './computeProgress'
import { world } from './fixtures'
import type { EpisodeRow, ProgressData, SeriesRow } from './types'

const ep = (data: ProgressData, e: EpisodeRow, type?: Parameters<typeof computeProgress>[2]) =>
  computeProgress({ kind: 'episode', episodeId: e.id }, data, type)
const series = (data: ProgressData, s: SeriesRow, type?: Parameters<typeof computeProgress>[2]) =>
  computeProgress({ kind: 'series', seriesId: s.id }, data, type)
const overall = (data: ProgressData, type?: Parameters<typeof computeProgress>[2]) =>
  computeProgress({ kind: 'overall' }, data, type)

/** Episode with Mantris Darkus + Mantris Pyrus — base for cases 1, 2, 4. */
function mantrisEpisode() {
  const w = world()
  const s = w.series(52)
  const ep1 = w.episode(s, 1)
  const mantris = w.bakugan('Mantris')
  w.appear(ep1, mantris, 'darkus')
  w.appear(ep1, mantris, 'pyrus')
  return { w, s, ep1, mantris }
}

describe('Przypadki testowe z CLAUDE.md', () => {
  it('1. dodanie Mantris Haos (spoza odcinka) podnosi set, master odcinka bez zmian', () => {
    const { w, s, ep1, mantris } = mantrisEpisode()
    expect(series(w.data, s).set).toEqual({ owned: 0, total: 1 })

    w.own(mantris, 'haos')

    expect(series(w.data, s).set).toEqual({ owned: 1, total: 1 })
    expect(overall(w.data).set).toEqual({ owned: 1, total: 1 })
    expect(ep(w.data, ep1).master).toEqual({ owned: 0, total: 2 })
    expect(series(w.data, s).masterSet).toEqual({ owned: 0, total: 2 })
  })

  it('2. dodanie Mantris Pyrus podnosi set i master (odcinek 1/2, warianty serii i ogółem)', () => {
    const { w, s, ep1, mantris } = mantrisEpisode()

    w.own(mantris, 'pyrus')

    expect(series(w.data, s).set).toEqual({ owned: 1, total: 1 })
    expect(overall(w.data).set).toEqual({ owned: 1, total: 1 })
    expect(ep(w.data, ep1).master).toEqual({ owned: 1, total: 2 })
    expect(series(w.data, s).masterSet).toEqual({ owned: 1, total: 2 })
    expect(overall(w.data).masterSet).toEqual({ owned: 1, total: 2 })
    // 1/2 is not complete, so no completed episodes yet
    expect(series(w.data, s).completedEpisodes).toEqual({ owned: 0, total: 52 })
  })

  it('3. Mantris w 5 odcinkach serii liczy się jako 1 Bakugan', () => {
    const w = world()
    const s = w.series(52)
    const mantris = w.bakugan('Mantris')
    for (let n = 1; n <= 5; n++) w.appear(w.episode(s, n), mantris, 'darkus')

    expect(series(w.data, s).set).toEqual({ owned: 0, total: 1 })
    expect(series(w.data, s).masterSet).toEqual({ owned: 0, total: 1 })
  })

  it('4. Mantris Darkus jako ciekawostka → master odcinka 1/1, ciekawostki 1 (posiadane 0)', () => {
    const { w, ep1, mantris } = mantrisEpisode()
    w.own(mantris, 'pyrus')

    w.variant(mantris, 'darkus').status = 'curiosity'

    const p = ep(w.data, ep1)
    expect(p.master).toEqual({ owned: 1, total: 1 })
    expect(p.curiosities).toEqual({ owned: 0, total: 1 })
    expect(p.status).toBe('completed')
  })

  it('5. wariant not_released nie występuje w żadnym mianowniku ani w ciekawostkach', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const mantris = w.bakugan('Mantris')
    const dragonoid = w.bakugan('Dragonoid')
    w.appear(ep1, mantris, 'darkus').status = 'not_released'
    w.appear(ep1, dragonoid, 'pyrus')

    expect(ep(w.data, ep1).master).toEqual({ owned: 0, total: 1 })
    expect(ep(w.data, ep1).curiosities).toEqual({ owned: 0, total: 0 })
    const sp = series(w.data, s)
    expect(sp.set).toEqual({ owned: 0, total: 1 }) // only Dragonoid
    expect(sp.masterSet).toEqual({ owned: 0, total: 1 })
    expect(sp.curiosities).toEqual({ owned: 0, total: 0 })
  })

  it('6. Bakugan curiosity wypada z setu i master setu, jego warianty trafiają do ciekawostek', () => {
    const { w, s, ep1, mantris } = mantrisEpisode()
    w.own(mantris, 'pyrus')

    mantris.status = 'curiosity'

    expect(ep(w.data, ep1).master).toEqual({ owned: 0, total: 0 })
    expect(ep(w.data, ep1).curiosities).toEqual({ owned: 1, total: 2 })
    const sp = series(w.data, s)
    expect(sp.set).toEqual({ owned: 0, total: 0 })
    expect(sp.masterSet).toEqual({ owned: 0, total: 0 })
    expect(sp.curiosities).toEqual({ owned: 1, total: 2 })
  })

  it('7. dwa egzemplarze Mantris Darkus liczą się jako jeden', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const mantris = w.bakugan('Mantris')
    w.appear(ep1, mantris, 'darkus')

    w.own(mantris, 'darkus', 'standard')
    w.own(mantris, 'darkus', 'translucent')

    expect(ep(w.data, ep1).master).toEqual({ owned: 1, total: 1 })
    expect(series(w.data, s).set).toEqual({ owned: 1, total: 1 })
    expect(series(w.data, s).masterSet).toEqual({ owned: 1, total: 1 })
  })

  it('tylko Translucent: liczy się do Base setu, ale nie do Master setu (Translucent = Dodatkowe)', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const mantris = w.bakugan('Mantris')
    w.appear(ep1, mantris, 'darkus')
    w.own(mantris, 'darkus', 'translucent')

    expect(series(w.data, s).set).toEqual({ owned: 1, total: 1 })
    expect(ep(w.data, ep1).master).toEqual({ owned: 0, total: 1 })
    expect(ep(w.data, ep1).status).toBe('in_progress')
    expect(series(w.data, s).masterSet).toEqual({ owned: 0, total: 1 })
  })

  it('8. Battle Gear nie wpływa na liczniki typu bakugan', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const mantris = w.bakugan('Mantris')
    const gear = w.bakugan('JetKor', { type: 'battle_gear' })
    w.appear(ep1, mantris, 'darkus')
    w.appear(ep1, gear, 'haos')
    w.own(gear, 'haos')

    expect(ep(w.data, ep1).master).toEqual({ owned: 0, total: 1 })
    expect(series(w.data, s).set).toEqual({ owned: 0, total: 1 })

    expect(ep(w.data, ep1, 'battle_gear').master).toEqual({ owned: 1, total: 1 })
    expect(series(w.data, s, 'battle_gear').set).toEqual({ owned: 1, total: 1 })
    expect(series(w.data, s, 'trap').set).toEqual({ owned: 0, total: 0 })
  })

  it('9. odcinek bez wystąpień ma status „nieuzupełniony”', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)

    expect(ep(w.data, ep1).status).toBe('unfilled')
    expect(series(w.data, s).completedEpisodes).toEqual({ owned: 0, total: 52 })
  })

  it('10. Dragonoid Pyrus + Mantris Darkus, posiadam oba → odcinek 100%, master set serii 2/2, zaliczone odcinki 1/52', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const dragonoid = w.bakugan('Dragonoid')
    const mantris = w.bakugan('Mantris')
    w.appear(ep1, dragonoid, 'pyrus')
    w.appear(ep1, mantris, 'darkus')
    w.own(dragonoid, 'pyrus')
    w.own(mantris, 'darkus')

    const p = ep(w.data, ep1)
    expect(p.master).toEqual({ owned: 2, total: 2 })
    expect(percent(p.master)).toBe(100)
    expect(p.status).toBe('completed')
    expect(series(w.data, s).masterSet).toEqual({ owned: 2, total: 2 })
    expect(series(w.data, s).completedEpisodes).toEqual({ owned: 1, total: 52 })
  })

  it('11. odcinek obejrzany bez liczonych wariantów jest zaliczony', () => {
    const w = world()
    const s = w.series(52)
    const empty = w.episode(s, 1, { watched: true })
    const onlyCuriosity = w.episode(s, 2, { watched: true })
    const onlyNotReleased = w.episode(s, 3, { watched: true })
    const mantris = w.bakugan('Mantris')
    w.appear(onlyCuriosity, mantris, 'darkus').status = 'curiosity'
    w.appear(onlyNotReleased, mantris, 'haos').status = 'not_released'

    expect(ep(w.data, empty).status).toBe('completed')
    expect(ep(w.data, onlyCuriosity).status).toBe('completed')
    expect(ep(w.data, onlyNotReleased).status).toBe('completed')
    expect(series(w.data, s).completedEpisodes).toEqual({ owned: 3, total: 52 })
  })

  it('12. ten sam wariant w odc. 1 i 2, odc. 2 ma jeszcze nieposiadany wariant → zaliczony tylko odc. 1', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const ep2 = w.episode(s, 2)
    const mantris = w.bakugan('Mantris')
    const tigrerra = w.bakugan('Tigrerra')
    w.appear(ep1, mantris, 'darkus')
    w.appear(ep2, mantris, 'darkus')
    w.appear(ep2, tigrerra, 'haos')
    w.own(mantris, 'darkus')

    expect(ep(w.data, ep1).status).toBe('completed')
    expect(ep(w.data, ep2).status).toBe('in_progress')
    expect(ep(w.data, ep2).master).toEqual({ owned: 1, total: 2 })
    expect(series(w.data, s).masterSet).toEqual({ owned: 1, total: 2 })
    expect(series(w.data, s).completedEpisodes).toEqual({ owned: 1, total: 52 })
  })
})

describe('Decyzje doprecyzowujące specyfikację', () => {
  it('nieobejrzany odcinek z samymi ciekawostkami nie jest zaliczony (w toku, nie „nieuzupełniony”)', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    w.appear(ep1, w.bakugan('Mantris'), 'darkus').status = 'curiosity'

    expect(ep(w.data, ep1).status).toBe('in_progress')
    expect(ep(w.data, ep1).master).toEqual({ owned: 0, total: 0 })
  })

  it('zaliczenie liczone osobno per typ: odcinek z samymi Bakuganami w widoku Battle Gear', () => {
    const w = world()
    const s = w.series(52)
    const watched = w.episode(s, 1, { watched: true })
    const notWatched = w.episode(s, 2)
    const mantris = w.bakugan('Mantris')
    w.appear(watched, mantris, 'darkus')
    w.appear(notWatched, mantris, 'darkus')

    // nothing to collect for battle_gear: completed only when watched
    expect(ep(w.data, watched, 'battle_gear').status).toBe('completed')
    // has appearances (of another type) → not "unfilled"
    expect(ep(w.data, notWatched, 'battle_gear').status).toBe('in_progress')
    // for bakugan type both are just missing Mantris
    expect(ep(w.data, watched).status).toBe('in_progress')
    expect(series(w.data, s, 'battle_gear').completedEpisodes).toEqual({ owned: 1, total: 52 })
    expect(series(w.data, s).completedEpisodes).toEqual({ owned: 0, total: 52 })
  })

  it('Bakugan widziany tylko jako ciekawostka nie wchodzi do setu', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    w.appear(ep1, w.bakugan('Mantris'), 'darkus').status = 'curiosity'

    expect(series(w.data, s).set).toEqual({ owned: 0, total: 0 })
    expect(series(w.data, s).curiosities).toEqual({ owned: 0, total: 1 })
  })

  it('Bakugan wchodzi do setu, jeśli choć jeden jego wariant w zakresie się liczy', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const mantris = w.bakugan('Mantris')
    w.appear(ep1, mantris, 'darkus').status = 'curiosity'
    w.appear(ep1, mantris, 'pyrus')

    expect(series(w.data, s).set).toEqual({ owned: 0, total: 1 })
  })

  it('not_released ma pierwszeństwo przed curiosity na obu poziomach', () => {
    const w = world()
    const b1 = w.bakugan('A', { status: 'curiosity' })
    const b2 = w.bakugan('B', { status: 'not_released' })
    const b3 = w.bakugan('C')
    expect(participation(b1, w.variant(b1, 'aquos', 'not_released'))).toBe('excluded')
    expect(participation(b2, w.variant(b2, 'aquos', 'curiosity'))).toBe('excluded')
    expect(participation(b2, w.variant(b2, 'haos'))).toBe('excluded')
    expect(participation(b1, w.variant(b1, 'haos'))).toBe('curiosity')
    expect(participation(b3, w.variant(b3, 'haos', 'curiosity'))).toBe('curiosity')
    expect(participation(b3, w.variant(b3, 'pyrus'))).toBe('counted')
  })

  it('Bakugan not_released wyklucza wszystkie warianty, także z ciekawostek', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const b = w.bakugan('Prototype', { status: 'not_released' })
    w.appear(ep1, b, 'darkus')
    w.appear(ep1, b, 'haos').status = 'curiosity'

    const sp = series(w.data, s)
    expect(sp.set.total).toBe(0)
    expect(sp.masterSet.total).toBe(0)
    expect(sp.curiosities.total).toBe(0)
  })

  it('egzemplarz wariantu-ciekawostki zalicza Bakugana do setu (licznik setu: dowolny egzemplarz)', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const mantris = w.bakugan('Mantris')
    w.appear(ep1, mantris, 'pyrus')
    w.own(mantris, 'darkus').status = 'curiosity'

    expect(series(w.data, s).set).toEqual({ owned: 1, total: 1 })
    expect(ep(w.data, ep1).master).toEqual({ owned: 0, total: 1 })
  })
})

describe('Przypadki brzegowe', () => {
  it('dwa warianty tego samego Bakugana: 1 w secie, 2 w wariantach z anime', () => {
    const { w, s, mantris } = mantrisEpisode()
    w.own(mantris, 'darkus')

    const sp = series(w.data, s)
    expect(sp.set).toEqual({ owned: 1, total: 1 })
    expect(sp.masterSet).toEqual({ owned: 1, total: 2 })
  })

  it('wystąpienia z innej serii nie mieszają się, ogółem sumuje oba', () => {
    const w = world()
    const bb = w.series(52)
    const nv = w.series(52)
    const mantris = w.bakugan('Mantris')
    const drago = w.bakugan('Dragonoid')
    w.appear(w.episode(bb, 1), mantris, 'darkus')
    w.appear(w.episode(nv, 1), drago, 'pyrus')
    w.own(drago, 'pyrus')

    expect(series(w.data, bb).set).toEqual({ owned: 0, total: 1 })
    expect(series(w.data, nv).set).toEqual({ owned: 1, total: 1 })
    expect(series(w.data, nv).completedEpisodes).toEqual({ owned: 1, total: 52 })

    const o = overall(w.data)
    expect(o.set).toEqual({ owned: 1, total: 2 })
    expect(o.completedEpisodes).toEqual({ owned: 1, total: 104 })
  })

  it('ten sam Bakugan w dwóch seriach liczy się ogółem raz', () => {
    const w = world()
    const bb = w.series(52)
    const nv = w.series(52)
    const mantris = w.bakugan('Mantris')
    w.appear(w.episode(bb, 1), mantris, 'darkus')
    w.appear(w.episode(nv, 1), mantris, 'haos')

    expect(overall(w.data).set).toEqual({ owned: 0, total: 1 })
    expect(overall(w.data).masterSet).toEqual({ owned: 0, total: 2 })
  })

  it('zduplikowane wystąpienie w tym samym odcinku liczy się raz', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const mantris = w.bakugan('Mantris')
    w.appear(ep1, mantris, 'darkus')
    w.appear(ep1, mantris, 'darkus')

    expect(ep(w.data, ep1).master).toEqual({ owned: 0, total: 1 })
  })

  it('dopisanie brakującego wariantu do zaliczonego odcinka cofa zaliczenie odcinka', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    const mantris = w.bakugan('Mantris')
    w.appear(ep1, mantris, 'darkus')
    w.own(mantris, 'darkus')
    expect(series(w.data, s).completedEpisodes.owned).toBe(1)

    w.appear(ep1, w.bakugan('Tigrerra'), 'haos')
    expect(series(w.data, s).completedEpisodes.owned).toBe(0)
  })

  it('postęp oglądania: obejrzane / episode_count, niezależnie od typu', () => {
    const w = world()
    const s = w.series(52)
    w.episode(s, 1, { watched: true })
    w.episode(s, 2, { watched: true })
    w.episode(s, 3)

    expect(series(w.data, s).watched).toEqual({ owned: 2, total: 52 })
    expect(series(w.data, s, 'trap').watched).toEqual({ owned: 2, total: 52 })
  })

  it('isComplete: set 100% i niepusty', () => {
    const { w, s, mantris } = mantrisEpisode()
    expect(series(w.data, s).isComplete).toBe(false)
    w.own(mantris, 'haos')
    expect(series(w.data, s).isComplete).toBe(true)

    const empty = world()
    expect(series(empty.data, empty.series(52)).isComplete).toBe(false)
  })

  it('percent: null przy pustym mianowniku, zaokrąglanie w dół', () => {
    expect(percent({ owned: 0, total: 0 })).toBeNull()
    expect(percent({ owned: 1, total: 2 })).toBe(50)
    expect(percent({ owned: 2, total: 3 })).toBe(66)
    expect(percent({ owned: 199, total: 200 })).toBe(99)
    expect(percent({ owned: 3, total: 3 })).toBe(100)
  })

  it('wystąpienie wskazujące na nieistniejący wariant jest ignorowane', () => {
    const w = world()
    const s = w.series(52)
    const ep1 = w.episode(s, 1)
    ;(w.data.appearances as { episode_id: string; variant_id: string }[]).push({
      episode_id: ep1.id,
      variant_id: 'missing',
    })

    expect(ep(w.data, ep1).master).toEqual({ owned: 0, total: 0 })
  })

  it('nieznany odcinek lub seria rzuca błąd', () => {
    const w = world()
    expect(() => computeProgress({ kind: 'episode', episodeId: 'x' }, w.data)).toThrow()
    expect(() => computeProgress({ kind: 'series', seriesId: 'x' }, w.data)).toThrow()
  })
})
