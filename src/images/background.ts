// White background for Bakugan photos (variant A: simple flood fill, no AI).
// Works for photos on a fairly uniform background (wiki, shop listings).
// Photos with a textured background (desk, carpet) are left as they are.

export interface Pixels {
  /** RGBA, row by row (as in canvas ImageData). */
  data: Uint8ClampedArray
  width: number
  height: number
}

export type WhitenResult =
  /** Background replaced with white (or transparency flattened onto white). */
  | { changed: true; filled: number }
  /** Nothing to do: already white, textured background, or no clear subject. */
  | { changed: false; reason: 'white' | 'not_uniform' | 'no_subject' }

/** Max RGB distance from the background colour that still counts as background. */
const TOLERANCE = 42
/** All channels at least this bright = already white. */
const WHITE_MIN = 235
/** Share of edge pixels that must match the background colour. */
const MIN_UNIFORM_EDGE = 0.6
/** If (almost) everything matches, there is no subject to keep. */
const MAX_FILLED = 0.97

function dist(d: Uint8ClampedArray, i: number, ref: readonly number[]): number {
  const r = d[i] - ref[0]
  const g = d[i + 1] - ref[1]
  const b = d[i + 2] - ref[2]
  return Math.sqrt(r * r + g * g + b * b)
}

function median(values: number[]): number {
  values.sort((a, b) => a - b)
  return values[values.length >> 1]
}

/**
 * Replaces a uniform background (touching the edges) with white, in place.
 * Transparent pixels are always flattened onto white. A background that is
 * already white is left alone.
 */
export function whitenBackground(p: Pixels): WhitenResult {
  const { data, width, height } = p
  const n = width * height

  // 1. Transparency → white (iPhone icons and the app's tiles need an opaque photo).
  let hadTransparency = false
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]
    if (a === 255) continue
    if (a < 250) hadTransparency = true
    const k = a / 255
    data[i] = data[i] * k + 255 * (1 - k)
    data[i + 1] = data[i + 1] * k + 255 * (1 - k)
    data[i + 2] = data[i + 2] * k + 255 * (1 - k)
    data[i + 3] = 255
  }
  const flattenedOnly = (reason: 'white' | 'not_uniform' | 'no_subject'): WhitenResult =>
    hadTransparency ? { changed: true, filled: 0 } : { changed: false, reason }

  // 2. Background colour = median of the edge pixels.
  const edge: number[] = []
  for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x)
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1)
  const ref = [0, 1, 2].map((c) => median(edge.map((px) => data[px * 4 + c])))

  if (ref.every((v) => v >= WHITE_MIN)) return flattenedOnly('white')

  const matching = edge.filter((px) => dist(data, px * 4, ref) <= TOLERANCE)
  if (matching.length / edge.length < MIN_UNIFORM_EDGE) return flattenedOnly('not_uniform')

  // 3. Flood fill from the edges through background-coloured pixels only,
  //    so a subject of a similar colour inside is not reached unless it touches the background.
  const mask = new Uint8Array(n)
  const queue = new Int32Array(n)
  let head = 0
  let tail = 0
  for (const px of matching) {
    if (!mask[px]) {
      mask[px] = 1
      queue[tail++] = px
    }
  }
  while (head < tail) {
    const px = queue[head++]
    const x = px % width
    const neighbours = [x > 0 ? px - 1 : -1, x < width - 1 ? px + 1 : -1, px - width, px + width]
    for (const q of neighbours) {
      if (q < 0 || q >= n || mask[q]) continue
      if (dist(data, q * 4, ref) <= TOLERANCE) {
        mask[q] = 1
        queue[tail++] = q
      }
    }
  }
  if (tail / n > MAX_FILLED) return flattenedOnly('no_subject')

  // 4. Paint the background white; soften the subject's outline a little
  //    (pixels next to the background that are still close to its colour).
  for (let px = 0; px < n; px++) {
    const i = px * 4
    if (mask[px]) {
      data[i] = data[i + 1] = data[i + 2] = 255
      continue
    }
    const x = px % width
    const nearBackground =
      (x > 0 && mask[px - 1]) || (x < width - 1 && mask[px + 1]) || mask[px - width] || mask[px + width]
    if (!nearBackground) continue
    const d = dist(data, i, ref)
    if (d >= 2 * TOLERANCE) continue
    const k = ((2 * TOLERANCE - d) / TOLERANCE) * 0.5 // 0..0.5 toward white
    data[i] += (255 - data[i]) * k
    data[i + 1] += (255 - data[i + 1]) * k
    data[i + 2] += (255 - data[i + 2]) * k
  }
  return { changed: true, filled: tail / n }
}
