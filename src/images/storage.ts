import { supabase } from '../lib/supabase'
import { imageFiles } from './paths'

export const BUCKET = 'images'

/** Uploads files in order; stops at the first error. */
export async function uploadFiles(files: { path: string; blob: Blob }[]): Promise<{ error: unknown }> {
  for (const f of files) {
    const { error } = await supabase.storage.from(BUCKET).upload(f.path, f.blob, {
      contentType: f.blob.type,
      // Names are unique per upload, so the content never changes.
      cacheControl: '31536000',
      upsert: false,
    })
    if (error) return { error }
  }
  return { error: null }
}

/**
 * Best-effort removal of images (thumbnail + preview). Never reports an error:
 * a leftover file only costs a few KB, while failing here would roll back
 * an otherwise successful change.
 */
export async function removeImageFiles(paths: (string | null | undefined)[]): Promise<{ error: null }> {
  const files = paths.flatMap(imageFiles)
  if (files.length > 0) {
    const { error } = await supabase.storage.from(BUCKET).remove(files)
    if (error) console.warn('Image cleanup failed', error)
  }
  return { error: null }
}
