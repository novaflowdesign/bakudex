import { sharpen, whitenBackground } from './background'

/** Scales (width, height) so the longer side is at most `max`. Never upscales. */
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

interface Decoded {
  source: CanvasImageSource
  width: number
  height: number
  close(): void
}

async function decode(file: Blob): Promise<Decoded> {
  try {
    // Respects EXIF orientation (phone photos) in current browsers.
    const bmp = await createImageBitmap(file)
    return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() }
  } catch {
    const url = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.src = url
      await img.decode()
      return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} }
    } finally {
      URL.revokeObjectURL(url)
    }
  }
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), type, quality),
  )
}

/**
 * Resizes an image in the browser (no paid Supabase transformations).
 * Returns one blob per requested max size, all of the same type: WebP, or
 * PNG on browsers that cannot encode WebP (transparency is kept either way).
 * The whole picture is kept (no cropping); the UI shows it with `contain`.
 */
export async function encodeImage(
  file: Blob,
  sizes: number[],
  options: { sharpen?: boolean } = {},
): Promise<{ type: string; blobs: Blob[] }> {
  let decoded: Decoded
  try {
    decoded = await decode(file)
  } catch {
    throw new Error('Nie udało się odczytać zdjęcia (nieobsługiwany format?).')
  }
  try {
    const blobs: Blob[] = []
    let type = 'image/webp'
    for (const max of sizes) {
      const { width, height } = fitWithin(decoded.width, decoded.height, max)
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas niedostępny.')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(decoded.source, 0, 0, width, height)
      if (options.sharpen) {
        // After downscaling: a bit stronger for the small thumbnail.
        const pixels = ctx.getImageData(0, 0, width, height)
        sharpen(pixels, max <= 256 ? 0.45 : 0.3)
        ctx.putImageData(pixels, 0, 0)
      }
      const blob = await toBlob(canvas, type, max <= 256 ? 0.85 : 0.82)
      // Browsers without WebP encoding silently return PNG.
      type = blob.type
      blobs.push(blob)
    }
    return { type, blobs }
  } finally {
    decoded.close()
  }
}

/** Working size for background processing (same as the large preview). */
const WHITEN_MAX = 1024

/** Why the background could not be turned white. */
export type WhitenSkip = 'white' | 'not_uniform' | 'no_subject'

/**
 * Version of the photo with the background turned white (see `whitenBackground`),
 * as a lossless PNG ready for `encodeImage`. `blob` is null when nothing changes,
 * with the reason (already white, textured background, no clear subject).
 */
export async function whiteBackgroundVersion(
  file: Blob,
): Promise<{ blob: Blob; skip?: undefined } | { blob: null; skip: WhitenSkip }> {
  let decoded: Decoded
  try {
    decoded = await decode(file)
  } catch {
    throw new Error('Nie udało się odczytać zdjęcia (nieobsługiwany format?).')
  }
  try {
    const { width, height } = fitWithin(decoded.width, decoded.height, WHITEN_MAX)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return { blob: null, skip: 'not_uniform' }
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(decoded.source, 0, 0, width, height)
    const pixels = ctx.getImageData(0, 0, width, height)
    const result = whitenBackground(pixels)
    if (!result.changed) return { blob: null, skip: result.reason }
    ctx.putImageData(pixels, 0, 0)
    return { blob: await toBlob(canvas, 'image/png', 1) }
  } finally {
    decoded.close()
  }
}
