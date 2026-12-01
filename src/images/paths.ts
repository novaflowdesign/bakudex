import { ATTRIBUTES } from '../lib/labels'
import type { Attribute } from '../progress/types'

/** Folder inside the user's directory in the `images` bucket. */
export type ImageKind = 'series' | 'bakugans' | 'variants' | 'owned' | 'attributes'

// Layout: "<user_id>/<kind>/<uuid>.webp" (thumbnail, stored in `image_path`)
// and "<user_id>/<kind>/<uuid>_full.webp" (larger preview, path derived).
// The storage policies require the first folder to be the user's id.
// Names are unique per upload, so a replaced photo never hits a stale cache.

export function newImagePath(userId: string, kind: ImageKind, ext: string, prefix?: string): string {
  return `${userId}/${kind}/${prefix ? `${prefix}-` : ''}${crypto.randomUUID()}.${ext}`
}

/** Path of the larger preview that belongs to a thumbnail path. */
export function fullPath(thumbPath: string): string {
  return thumbPath.replace(/(\.[a-z0-9]+)$/i, '_full$1')
}

/** Both files of a stored image (thumbnail + preview); empty for no image. */
export function imageFiles(path: string | null | undefined): string[] {
  return path ? [path, fullPath(path)] : []
}

export function extensionFor(mime: string): string {
  if (mime === 'image/webp') return 'webp'
  if (mime === 'image/jpeg') return 'jpg'
  return 'png'
}

export interface StoredFile {
  name: string
  created_at: string | null
}

const ATTRIBUTE_IDS = new Set<string>(ATTRIBUTES.map((a) => a.id))

/**
 * Attribute icons live at "<user_id>/attributes/<attribute>-<uuid>.<ext>".
 * Picks the newest file per attribute; older ones are reported as stale.
 */
export function latestAttributeIcons(
  folder: string,
  files: readonly StoredFile[],
): { icons: Partial<Record<Attribute, string>>; stale: string[] } {
  const icons: Partial<Record<Attribute, string>> = {}
  const stale: string[] = []
  const sorted = [...files].sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
  for (const f of sorted) {
    const attr = /^([a-z]+)-/.exec(f.name)?.[1]
    if (!attr || !ATTRIBUTE_IDS.has(attr)) continue
    const path = `${folder}/${f.name}`
    if (icons[attr as Attribute]) stale.push(path)
    else icons[attr as Attribute] = path
  }
  return { icons, stale }
}
