import { createContext, useContext, useEffect } from 'react'
import type { PreparedImage } from '../data/dataContext'
import type { Attribute } from '../progress/types'
import type { ImageKind } from './paths'

export interface ImagesContextValue {
  /** Known displayable URLs (signed or local previews of fresh uploads), by path. */
  urls: ReadonlyMap<string, string>
  /** Paths that could not be signed (missing file); callers fall back. */
  failed: ReadonlySet<string>
  /** Asks for a signed URL; requests are batched. Idempotent. */
  request(path: string): void
  /**
   * Resizes the photo and reserves a path. The thumbnail is visible at once
   * (local preview); `upload` sends the files and is run by the data queue.
   */
  prepare(
    file: Blob,
    kind: ImageKind,
    options?: { full?: boolean; prefix?: string; sharpen?: boolean },
  ): Promise<PreparedImage>
  /** Uploaded attribute symbols (thumbnail paths). */
  attributeIcons: Partial<Record<Attribute, string>>
  setAttributeIcon(attribute: Attribute, file: Blob | null): Promise<void>
}

export const ImagesContext = createContext<ImagesContextValue | null>(null)

export function useImages(): ImagesContextValue {
  const ctx = useContext(ImagesContext)
  if (!ctx) throw new Error('useImages must be used inside <ImagesProvider>')
  return ctx
}

/** Displayable URL for a stored path, or undefined (none / still loading / missing). */
export function useImageUrl(path: string | null | undefined): string | undefined {
  const { urls, request } = useImages()
  useEffect(() => {
    if (path) request(path)
  }, [path, request])
  return path ? urls.get(path) : undefined
}

/** First available image of a fallback chain, e.g. [variant, Bakugan]. */
export function useFirstImageUrl(paths: readonly (string | null | undefined)[]): string | undefined {
  const { failed } = useImages()
  return useImageUrl(paths.find((p) => p && !failed.has(p)))
}

export function useAttributeIconUrl(attribute: Attribute | undefined): string | undefined {
  const { attributeIcons } = useImages()
  return useImageUrl(attribute ? attributeIcons[attribute] : undefined)
}
