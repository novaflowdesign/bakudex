import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/authContext'
import { useData, type PreparedImage } from '../data/dataContext'
import { supabase } from '../lib/supabase'
import type { Attribute } from '../progress/types'
import { ImagesContext, type ImagesContextValue } from './imagesContext'
import { extensionFor, fullPath, latestAttributeIcons, newImagePath } from './paths'
import { encodeImage } from './resize'
import { BUCKET, removeImageFiles, uploadFiles } from './storage'
import { freshEntries, loadUrlCache, saveUrlCache, SIGN_TTL_SECONDS } from './urlCache'

const THUMB_SIZE = 256
const FULL_SIZE = 1024
const SIGN_BATCH = 200

const initialCache = () => freshEntries(loadUrlCache(), Date.now())

/**
 * Photos: signed URLs for the private bucket, local previews of fresh uploads,
 * and the attribute symbols (stored only in Storage, no table).
 */
export function ImagesProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const userId = session?.user.id ?? ''
  const { notify } = useData()

  // Signed URLs saved by a previous session (still valid ones only).
  const [initial] = useState(initialCache)
  const cache = useRef(initial)
  const [urls, setUrls] = useState<ReadonlyMap<string, string>>(
    () => new Map([...initial].map(([p, e]) => [p, e.url])),
  )
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set())
  const [attributeIcons, setAttributeIcons] = useState<Partial<Record<Attribute, string>>>({})

  // Paths already resolved, failed, in flight or waiting: never requested twice.
  // Mutable set kept for the provider's lifetime (never replaced).
  const [known] = useState(() => new Set(initial.keys()))
  const pending = useRef(new Set<string>())
  const timer = useRef<number | undefined>(undefined)

  const flush = useCallback(async () => {
    timer.current = undefined
    const paths = [...pending.current]
    pending.current.clear()
    for (let i = 0; i < paths.length; i += SIGN_BATCH) {
      const batch = paths.slice(i, i + SIGN_BATCH)
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(batch, SIGN_TTL_SECONDS)
      if (error || !data) {
        console.warn('Signing failed', error)
        for (const p of batch) known.delete(p) // retry on next request
        continue
      }
      const expiresAt = Date.now() + SIGN_TTL_SECONDS * 1000
      const signed = new Map<string, string>()
      const missing: string[] = []
      for (const item of data) {
        if (item.path && item.signedUrl && !item.error) signed.set(item.path, item.signedUrl)
        else if (item.path) missing.push(item.path)
      }
      for (const [p, url] of signed) cache.current.set(p, { url, expiresAt })
      setUrls((prev) => new Map([...prev, ...signed]))
      if (missing.length) setFailed((prev) => new Set([...prev, ...missing]))
    }
    cache.current = freshEntries(cache.current, Date.now())
    saveUrlCache(cache.current)
  }, [known])

  const request = useCallback(
    (path: string) => {
      if (known.has(path)) return
      known.add(path)
      pending.current.add(path)
      // Batch all thumbnails rendered in the same tick into one request.
      if (timer.current === undefined) timer.current = window.setTimeout(flush, 0)
    },
    [flush, known],
  )

  const showLocal = useCallback(
    (path: string, blob: Blob) => {
      known.add(path)
      const url = URL.createObjectURL(blob)
      setUrls((prev) => new Map(prev).set(path, url))
    },
    [known],
  )

  const prepare = useCallback<ImagesContextValue['prepare']>(
    async (file, kind, { full = true, prefix, sharpen } = {}) => {
      const { type, blobs } = await encodeImage(file, full ? [THUMB_SIZE, FULL_SIZE] : [THUMB_SIZE], { sharpen })
      const path = newImagePath(userId, kind, extensionFor(type), prefix)
      const files = [{ path, blob: blobs[0] }]
      if (full) files.push({ path: fullPath(path), blob: blobs[1] })
      for (const f of files) showLocal(f.path, f.blob)
      const prepared: PreparedImage = { path, upload: () => uploadFiles(files) }
      return prepared
    },
    [showLocal, userId],
  )

  // Attribute symbols: list the folder once.
  const iconsRef = useRef(attributeIcons)
  useEffect(() => {
    if (!userId) return
    const folder = `${userId}/attributes`
    supabase.storage
      .from(BUCKET)
      .list(folder, { limit: 100 })
      .then(({ data, error }) => {
        if (error || !data) return console.warn('Listing attribute icons failed', error)
        const { icons, stale } = latestAttributeIcons(folder, data)
        iconsRef.current = icons
        setAttributeIcons(icons)
        if (stale.length) removeImageFiles(stale)
      })
  }, [userId])

  const setAttributeIcon = useCallback<ImagesContextValue['setAttributeIcon']>(
    async (attribute, file) => {
      const old = iconsRef.current[attribute]
      const apply = (path: string | undefined) => {
        iconsRef.current = { ...iconsRef.current, [attribute]: path }
        setAttributeIcons(iconsRef.current)
      }
      if (file) {
        const image = await prepare(file, 'attributes', { full: false, prefix: attribute })
        apply(image.path)
        const { error } = await image.upload()
        if (error) {
          console.error(error)
          apply(old)
          notify('Nie udało się wysłać ikonki.')
          return
        }
      } else {
        apply(undefined)
      }
      if (old) await removeImageFiles([old])
    },
    [notify, prepare],
  )

  const value = useMemo<ImagesContextValue>(
    () => ({ urls, failed, request, prepare, attributeIcons, setAttributeIcon }),
    [urls, failed, request, prepare, attributeIcons, setAttributeIcon],
  )
  return <ImagesContext.Provider value={value}>{children}</ImagesContext.Provider>
}
