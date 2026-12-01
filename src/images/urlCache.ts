// Signed URLs are cached in localStorage, so the same URL is reused across app
// starts and the browser can serve the image from its HTTP cache instead of
// downloading it again (a new signature = a new URL = a cache miss).

export interface CachedUrl {
  url: string
  /** Epoch ms */
  expiresAt: number
}

export type UrlCache = Map<string, CachedUrl>

/** Validity of a signed URL. */
export const SIGN_TTL_SECONDS = 7 * 24 * 3600
/** Re-sign when less than this is left, so a URL never expires while on screen. */
export const REFRESH_MARGIN_MS = 24 * 3600 * 1000

const KEY = 'bakudex:signed-urls'

export function isFresh(entry: CachedUrl | undefined, now: number): entry is CachedUrl {
  return !!entry && entry.expiresAt - now > REFRESH_MARGIN_MS
}

export function freshEntries(cache: UrlCache, now: number): UrlCache {
  return new Map([...cache].filter(([, e]) => isFresh(e, now)))
}

export function serializeCache(cache: UrlCache): string {
  return JSON.stringify(Object.fromEntries(cache))
}

export function parseCache(raw: string | null): UrlCache {
  if (!raw) return new Map()
  try {
    const obj = JSON.parse(raw) as Record<string, CachedUrl>
    return new Map(
      Object.entries(obj).filter(([, e]) => typeof e?.url === 'string' && typeof e?.expiresAt === 'number'),
    )
  } catch {
    return new Map()
  }
}

// Storage access can throw (private mode, blocked site data): the cache is
// only an optimisation, so failures are ignored.
export function loadUrlCache(): UrlCache {
  try {
    return parseCache(localStorage.getItem(KEY))
  } catch {
    return new Map()
  }
}

export function saveUrlCache(cache: UrlCache): void {
  try {
    localStorage.setItem(KEY, serializeCache(cache))
  } catch {
    // ignore
  }
}

export function clearUrlCache(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}
