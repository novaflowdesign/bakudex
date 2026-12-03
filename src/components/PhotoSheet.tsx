import { useState } from 'react'
import { useData, type ImageTable } from '../data/dataContext'
import { useImages, useImageUrl } from '../images/imagesContext'
import { fullPath, type ImageKind } from '../images/paths'
import { whiteBackgroundVersion, type WhitenSkip } from '../images/resize'
import { usePhotoUpload } from '../images/usePhotoUpload'
import { BottomSheet } from './BottomSheet'

const IMAGE_KIND: Record<ImageTable, ImageKind> = {
  series: 'series',
  bakugans: 'bakugans',
  variants: 'variants',
  owned_items: 'owned',
}

/** Photos of the Bakugan itself get the white-background option and sharpening; copies and series do not. */
const WHITEN_TABLES: ReadonlySet<ImageTable> = new Set(['bakugans', 'variants'])

interface Review {
  original: Blob
  /** Null when the background could not be turned white (see `skip`). */
  white: Blob | null
  skip?: WhitenSkip
  originalUrl: string
  whiteUrl: string | null
  useWhite: boolean
}

const SKIP_REASON: Record<WhitenSkip, string> = {
  white: 'Tło jest już białe, nie ma czego wycinać.',
  not_uniform:
    'Nie da się wyciąć tła automatycznie: przy krawędziach zdjęcia tło jest niejednolite (np. biurko, kilka kolorów). Najlepiej działa zdjęcie na jednolitym tle.',
  no_subject: 'Nie da się wyciąć tła: całe zdjęcie ma prawie jeden kolor.',
}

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
  const { setImage, notify } = useData()
  const [confirmRemove, setConfirmRemove] = useState(false)
  const { pick, busy } = usePhotoUpload((image) => setImage(table, id, image), IMAGE_KIND[table], {
    sharpen: WHITEN_TABLES.has(table),
  })
  const [review, setReview] = useState<Review | null>(null)
  const [checking, setChecking] = useState(false)
  const { failed } = useImages()
  const full = useImageUrl(path ? fullPath(path) : null)
  const thumb = useImageUrl(path)
  const url = path && !failed.has(fullPath(path)) ? (full ?? thumb) : thumb

  function closeReview() {
    if (review) for (const u of [review.originalUrl, review.whiteUrl]) if (u) URL.revokeObjectURL(u)
    setReview(null)
  }

  async function choose(file: File) {
    if (!WHITEN_TABLES.has(table)) return pick(file)
    setChecking(true)
    try {
      // Always show the preview, so it is clear whether the background was cut.
      const { blob: white, skip } = await whiteBackgroundVersion(file)
      setReview({
        original: file,
        white,
        skip,
        originalUrl: URL.createObjectURL(file),
        whiteUrl: white && URL.createObjectURL(white),
        useWhite: !!white,
      })
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Nie udało się przetworzyć zdjęcia.')
    } finally {
      setChecking(false)
    }
  }

  if (review) {
    return (
      <BottomSheet title={title} onClose={onClose}>
        <div className="photo-preview photo-preview--white">
          <img src={review.useWhite && review.whiteUrl ? review.whiteUrl : review.originalUrl} alt={title} />
        </div>
        <label className={`switch${review.white ? '' : ' switch--disabled'}`}>
          <input
            type="checkbox"
            checked={review.useWhite}
            disabled={!review.white}
            onChange={(e) => setReview({ ...review, useWhite: e.target.checked })}
          />
          <span className="switch__track" aria-hidden />
          <span>Białe tło</span>
        </label>
        <p className="muted small">
          {review.white
            ? 'Tło zostało zamienione na białe. Jeśli wycięło kawałek Bakugana, wyłącz przełącznik i zapisz oryginał.'
            : SKIP_REASON[review.skip ?? 'not_uniform']}
        </p>
        <div className="sheet__actions">
          <button
            className="btn btn--primary"
            disabled={busy}
            onClick={async () => {
              await pick(review.useWhite && review.white ? review.white : review.original)
              closeReview()
            }}
          >
            {busy ? 'Przetwarzanie…' : 'Zapisz'}
          </button>
          <button className="btn" onClick={closeReview}>
            Anuluj
          </button>
        </div>
      </BottomSheet>
    )
  }

  return (
    <BottomSheet title={title} onClose={onClose}>
      {path ? (
        <div className="photo-preview">{url ? <img src={url} alt={title} /> : <span className="muted">Wczytywanie…</span>}</div>
      ) : (
        <p className="muted">{hint ?? 'Brak zdjęcia.'}</p>
      )}
      <div className="sheet__actions">
        <FileButton
          label={busy || checking ? 'Przetwarzanie…' : path ? 'Zmień zdjęcie' : 'Wybierz zdjęcie'}
          disabled={busy || checking}
          onFile={choose}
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

