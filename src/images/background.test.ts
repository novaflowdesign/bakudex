import { describe, expect, it } from 'vitest'
import { sharpen, whitenBackground, type Pixels } from './background'

type RGBA = [number, number, number, number]

/** w×h image filled with `bg`, with a `fg` square in the middle (side = size). */
function image(w: number, h: number, bg: RGBA, fg?: RGBA, size = 0): Pixels {
  const data = new Uint8ClampedArray(w * h * 4)
  const x0 = (w - size) >> 1
  const y0 = (h - size) >> 1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const inside = fg && x >= x0 && x < x0 + size && y >= y0 && y < y0 + size
      data.set(inside ? fg : bg, (y * w + x) * 4)
    }
  }
  return { data, width: w, height: h }
}

const px = (p: Pixels, x: number, y: number) => [...p.data.slice((y * p.width + x) * 4, (y * p.width + x) * 4 + 4)]

const GREY: RGBA = [120, 125, 130, 255]
const RED: RGBA = [220, 40, 40, 255]
const WHITE: RGBA = [255, 255, 255, 255]

describe('whitenBackground', () => {
  it('jednolite tło → białe, Bakugan w środku bez zmian', () => {
    const p = image(40, 40, GREY, RED, 16)
    expect(whitenBackground(p)).toMatchObject({ changed: true })
    expect(px(p, 0, 0)).toEqual(WHITE)
    expect(px(p, 39, 39)).toEqual(WHITE)
    expect(px(p, 20, 20)).toEqual(RED)
  })

  it('tło z lekkim szumem / gradientem też jest zamieniane', () => {
    const p = image(40, 40, GREY, RED, 16)
    for (let i = 0; i < p.data.length; i += 4) {
      if (p.data[i] === GREY[0]) {
        const shift = ((i / 4) % 40) - 20 // ±20 across the row
        p.data[i] += shift
        p.data[i + 1] += shift
        p.data[i + 2] += shift
      }
    }
    expect(whitenBackground(p).changed).toBe(true)
    expect(px(p, 0, 5)).toEqual(WHITE)
    expect(px(p, 39, 5)).toEqual(WHITE)
  })

  it('białe tło zostaje bez zmian', () => {
    const p = image(20, 20, [250, 250, 250, 255], RED, 8)
    const before = [...p.data]
    expect(whitenBackground(p)).toEqual({ changed: false, reason: 'white' })
    expect([...p.data]).toEqual(before)
  })

  it('przezroczyste tło → białe', () => {
    const p = image(20, 20, [0, 0, 0, 0], RED, 8)
    expect(whitenBackground(p)).toMatchObject({ changed: true })
    expect(px(p, 0, 0)).toEqual(WHITE)
    expect(px(p, 10, 10)).toEqual(RED)
  })

  it('niejednolite tło (np. biurko) zostaje bez zmian', () => {
    const p = image(20, 20, GREY, RED, 8)
    for (let x = 0; x < 20; x += 2) {
      p.data.set([20, 200, 60, 255], x * 4) // top edge: alternating colours
      p.data.set([20, 60, 200, 255], (19 * 20 + x) * 4)
      p.data.set([200, 200, 20, 255], (x * 20) * 4)
      p.data.set([200, 20, 200, 255], (x * 20 + 19) * 4)
    }
    const before = [...p.data]
    expect(whitenBackground(p)).toEqual({ changed: false, reason: 'not_uniform' })
    expect([...p.data]).toEqual(before)
  })

  it('cały obrazek w jednym kolorze (brak Bakugana) zostaje bez zmian', () => {
    const p = image(20, 20, GREY)
    expect(whitenBackground(p)).toEqual({ changed: false, reason: 'no_subject' })
    expect(px(p, 10, 10)).toEqual(GREY)
  })

  it('kolor podobny do tła wewnątrz Bakugana (otoczony innym kolorem) nie jest zamalowany', () => {
    // grey bg, red ring, grey hole inside the ring
    const p = image(40, 40, GREY, RED, 20)
    for (let y = 16; y < 24; y++) for (let x = 16; x < 24; x++) p.data.set(GREY, (y * 40 + x) * 4)
    whitenBackground(p)
    expect(px(p, 20, 20)).toEqual(GREY)
    expect(px(p, 0, 0)).toEqual(WHITE)
  })

  it('czarne tło: brak ciemnej obwódki na krawędzi (piksele pół na pół z tłem)', () => {
    const BLACK: RGBA = [0, 0, 0, 255]
    const p = image(40, 40, BLACK, RED, 16)
    // 1 px anti-aliased outline: 50% red + 50% black around the square
    const MIX: RGBA = [110, 20, 20, 255]
    for (let i = 11; i <= 28; i++) {
      for (const [x, y] of [[i, 11], [i, 28], [11, i], [28, i]]) p.data.set(MIX, (y * 40 + x) * 4)
    }
    whitenBackground(p)
    const edge = px(p, 11, 20)
    // was dark (110,20,20); now a light red between red and white, not black
    expect(edge[0]).toBeGreaterThan(200)
    expect(edge[1]).toBeGreaterThan(100)
    expect(px(p, 20, 20)).toEqual(RED) // inside untouched
    expect(px(p, 0, 0)).toEqual(WHITE)
  })
})

describe('sharpen', () => {
  it('jednolity obraz bez zmian', () => {
    const p = image(10, 10, GREY)
    const before = [...p.data]
    sharpen(p, 0.5)
    expect([...p.data]).toEqual(before)
  })

  it('zwiększa kontrast na krawędzi', () => {
    const p = image(20, 20, [100, 100, 100, 255], [200, 200, 200, 255], 10)
    sharpen(p, 0.5)
    expect(px(p, 5, 10)[0]).toBeGreaterThan(200) // bright side of the edge gets brighter
    expect(px(p, 4, 10)[0]).toBeLessThan(100) // dark side gets darker
  })
})
