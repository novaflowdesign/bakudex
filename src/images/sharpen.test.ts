import { describe, expect, it } from 'vitest'
import { sharpen, type Pixels } from './sharpen'

/** w×h image of colour `bg` with a `fg` square of side `size` in the middle. */
function image(w: number, h: number, bg: number, fg = bg, size = 0): Pixels {
  const data = new Uint8ClampedArray(w * h * 4)
  const x0 = (w - size) >> 1
  const y0 = (h - size) >> 1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v = x >= x0 && x < x0 + size && y >= y0 && y < y0 + size ? fg : bg
      data.set([v, v, v, 255], (y * w + x) * 4)
    }
  }
  return { data, width: w, height: h }
}

const at = (p: Pixels, x: number, y: number) => p.data[(y * p.width + x) * 4]

describe('sharpen', () => {
  it('jednolity obraz bez zmian', () => {
    const p = image(10, 10, 120)
    const before = [...p.data]
    sharpen(p, 0.5)
    expect([...p.data]).toEqual(before)
  })

  it('zwiększa kontrast na krawędzi', () => {
    const p = image(20, 20, 100, 200, 10)
    sharpen(p, 0.5)
    expect(at(p, 5, 10)).toBeGreaterThan(200) // bright side of the edge gets brighter
    expect(at(p, 4, 10)).toBeLessThan(100) // dark side gets darker
  })
})
