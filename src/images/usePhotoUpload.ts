import { useState } from 'react'
import { useData, type PreparedImage } from '../data/dataContext'
import { useImages } from './imagesContext'
import type { ImageKind } from './paths'

/** Resizes a picked file and hands the prepared image over; errors become a toast. */
export function usePhotoUpload(
  onReady: (image: PreparedImage) => void,
  kind: ImageKind,
  options: { sharpen?: boolean } = {},
) {
  const { prepare } = useImages()
  const { notify } = useData()
  const [busy, setBusy] = useState(false)
  async function pick(file: Blob) {
    setBusy(true)
    try {
      onReady(await prepare(file, kind, options))
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Nie udało się przetworzyć zdjęcia.')
    } finally {
      setBusy(false)
    }
  }
  return { pick, busy }
}
