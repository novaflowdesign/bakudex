import { useState } from 'react'
import { useData, type ImageTable } from '../data/dataContext'
import { useImages, useImageUrl } from '../images/imagesContext'
import { fullPath, type ImageKind } from '../images/paths'
import { usePhotoUpload } from '../images/usePhotoUpload'
import { BottomSheet } from './BottomSheet'

const IMAGE_KIND: Record<ImageTable, ImageKind> = {
  series: 'series',
  bakugans: 'bakugans',
  variants: 'variants',
  owned_items: 'owned',
}

/** Photos of the Bakugan itself are sharpened a little; copies and series are not. */
const SHARPEN_TABLES: ReadonlySet<ImageTable> = new Set(['bakugans', 'variants'])

/** Large preview of a photo with change / remove. */
export function PhotoSheet({
  title,
  table,
  id,
  path,
  hint,
  onClose,
}: {
  title: string
  table: ImageTable
  id: string
  path: string | null
  hint?: string
  onClose: () => void
}) {
  const { setImage } = useData()
  const [confirmRemove, setConfirmRemove] = useState(false)
  const { pick, busy } = usePhotoUpload((image) => setImage(table, id, image), IMAGE_KIND[table], {
    sharpen: SHARPEN_TABLES.has(table),
  })
  const { failed } = useImages()
  const full = useImageUrl(path ? fullPath(path) : null)
  const thumb = useImageUrl(path)
  const url = path && !failed.has(fullPath(path)) ? (full ?? thumb) : thumb

  return (
    <BottomSheet title={title} onClose={onClose}>
      {path ? (
        <div className="photo-preview">{url ? <img src={url} alt={title} /> : <span className="muted">Wczytywanie…</span>}</div>
      ) : (
        <p className="muted">{hint ?? 'Brak zdjęcia.'}</p>
      )}
      <div className="sheet__actions">
        <FileButton
          label={busy ? 'Przetwarzanie…' : path ? 'Zmień zdjęcie' : 'Wybierz zdjęcie'}
          disabled={busy}
          onFile={pick}
          primary
        />
        {path &&
          (confirmRemove ? (
            <button
              className="btn btn--danger"
              onClick={() => {
                setImage(table, id, null)
                setConfirmRemove(false)
              }}
            >
              Na pewno? Usuń zdjęcie
            </button>
          ) : (
            <button className="btn btn--ghost-danger" onClick={() => setConfirmRemove(true)}>
              Usuń zdjęcie
            </button>
          ))}
      </div>
    </BottomSheet>
  )
}

/** Button that opens the file picker (on phones: camera or gallery). */
export function FileButton({
  label,
  onFile,
  disabled,
  primary,
  small,
}: {
  label: string
  onFile: (file: File) => void
  disabled?: boolean
  primary?: boolean
  small?: boolean
}) {
  return (
    <label
      className={`btn${primary ? ' btn--primary' : ''}${small ? ' btn--small' : ''}${disabled ? ' btn--disabled' : ''}`}
    >
      {label}
      <input
        type="file"
        accept="image/*"
        hidden
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // allow picking the same file again
          if (file) onFile(file)
        }}
      />
    </label>
  )
}

