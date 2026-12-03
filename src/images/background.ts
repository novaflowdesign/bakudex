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
/** Looser tolerance for pixels right next to the background (anti-aliased outline). */
const GROW_TOLERANCE = 2 * TOLERANCE
const GROW_PASSES = 2
/** Width (px) of the outline band that gets cleaned of the old background colour. */
const RING = 3

function touches(mask: Uint8Array, px: number, width: number, n: number): boolean {
  const x = px % width
  return !!(
    (x > 0 && mask[px - 1]) ||
    (x < width - 1 && mask[px + 1]) ||
    (px >= width && mask[px - width]) ||
    (px + width < n && mask[px + width])
  )
}

/** Mean colour of subject pixels at least RING px from the background, within a small window. */
function innerColour(
  data: Uint8ClampedArray,
  ring: Uint8Array,
  px: number,
  width: number,
  height: number,
): number[] | null {
  const x0 = px % width
  const y0 = (px / width) | 0
  const R = RING + 1
  let r = 0
  let g = 0
  let b = 0
  let count = 0
  for (let y = Math.max(0, y0 - R); y <= Math.min(height - 1, y0 + R); y++) {
    for (let x = Math.max(0, x0 - R); x <= Math.min(width - 1, x0 + R); x++) {
      const q = y * width + x
      if (ring[q] < RING) continue
      r += data[q * 4]
      g += data[q * 4 + 1]
      b += data[q * 4 + 2]
      count++
    }
  }
  return count ? [r / count, g / count, b / count] : null
}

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

  // 4. Grow into the outline: pixels next to the background that are still
  //    fairly close to its colour are mostly background (anti-aliased edge).
  for (let pass = 0; pass < GROW_PASSES; pass++) {
    const grown: number[] = []
    for (let px = 0; px < n; px++) {
      if (mask[px] || !touches(mask, px, width, n)) continue
      if (dist(data, px * 4, ref) <= GROW_TOLERANCE) grown.push(px)
    }
    for (const px of grown) mask[px] = 1
    tail += grown.length
  }

  // 5. Distance (in pixels, up to RING) from the background for the subject.
  const ring = new Uint8Array(n).fill(255)
  head = 0
  let qt = 0
  for (let px = 0; px < n; px++) {
    if (mask[px]) {
      ring[px] = 0
      queue[qt++] = px
    }
  }
  while (head < qt) {
    const px = queue[head++]
    if (ring[px] >= RING) continue
    const x = px % width
    for (const q of [x > 0 ? px - 1 : -1, x < width - 1 ? px + 1 : -1, px - width, px + width]) {
      if (q < 0 || q >= n || ring[q] !== 255) continue
      ring[q] = ring[px] + 1
      queue[qt++] = q
    }
  }

  // 6. Decontaminate the outline: an edge pixel is a mix P = a·F + (1−a)·B of
  //    the subject colour F (taken from pixels a bit further inside) and the old
  //    background B. Swap the background share for white: P + (1−a)·(255 − B).
  //    This removes the dark (or coloured) halo left by e.g. a black background.
  const out = new Uint8ClampedArray(data)
  for (let px = 0; px < n; px++) {
    const i = px * 4
    if (mask[px]) {
      out[i] = out[i + 1] = out[i + 2] = 255
      continue
    }
    if (ring[px] >= RING) continue
    const F = innerColour(data, ring, px, width, height)
    const P = [data[i], data[i + 1], data[i + 2]]
    let a: number
    const fb = F ? [F[0] - ref[0], F[1] - ref[1], F[2] - ref[2]] : null
    const fbLen2 = fb ? fb[0] * fb[0] + fb[1] * fb[1] + fb[2] * fb[2] : 0
    if (fb && fbLen2 > 400) {
      const pb = [P[0] - ref[0], P[1] - ref[1], P[2] - ref[2]]
      a = (pb[0] * fb[0] + pb[1] * fb[1] + pb[2] * fb[2]) / fbLen2
    } else {
      // Subject colour unknown or same as background: use distance only.
      a = dist(data, i, ref) / (3 * TOLERANCE)
    }
    a = Math.min(1, Math.max(0, a))
    for (let c = 0; c < 3; c++) out[i + c] = P[c] + (1 - a) * (255 - ref[c])
  }
  data.set(out)
  return { changed: true, filled: tail / n }
}

/**
 * Light sharpening (unsharp mask with a 3×3 cross kernel), in place.
 * `amount` 0..1; edges of the image are left as they are.
 */
export function sharpen(p: Pixels, amount: number): void {
  const { data, width, height } = p
  const src = new Uint8ClampedArray(data)
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4
      for (let c = 0; c < 3; c++) {
        const v = src[i + c]
        const blur = (src[i - 4 + c] + src[i + 4 + c] + src[i - width * 4 + c] + src[i + width * 4 + c]) / 4
        data[i + c] = v + amount * (v - blur)
      }
    }
  }
}
