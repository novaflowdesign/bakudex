export interface Pixels {
  /** RGBA, row by row (as in canvas ImageData). */
  data: Uint8ClampedArray
  width: number
  height: number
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
