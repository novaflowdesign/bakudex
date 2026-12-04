import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Bakugan, Variant } from '../data/types'
import { useData } from '../data/dataContext'
import { StarButton } from './Segmented'
import { AttributeTag, VariantThumb } from './VariantThumb'

type Path = string | null | undefined

/**
 * Read-only header shown first when a Bakugan is tapped (collection tile,
 * episode row / tick): big photo, name, attribute, star, status, note.
 */
export function PreviewCard({
  bakugan,
  variant,
  owned,
  paths,
  curiosity,
  details,
  note,
}: {
  bakugan: Bakugan
  variant: Variant
  owned: boolean
  paths: readonly Path[]
  /** Shown as „Dodatkowy” instead of „Aktywny”. */
  curiosity: boolean
  /** Extra facts next to the status (finish, price, …). */
  details?: ReactNode
  note: string | null
}) {
  const { updateVariant } = useData()
  return (
    <div className="preview">
      <VariantThumb name={bakugan.name} attribute={variant.attribute} owned={owned} size={120} paths={paths} />
      <div className="preview__head">
        <div className="preview__title">
          <span className="preview__name">{bakugan.name}</span>
          <AttributeTag attribute={variant.attribute} />
        </div>
        <StarButton
          on={variant.is_favorite}
          onToggle={() => updateVariant(variant.id, { is_favorite: !variant.is_favorite })}
        />
      </div>
      <div className="preview__meta">
        <span className={`status-pill${curiosity ? ' status-pill--extra' : ''}`}>
          {curiosity ? 'Dodatkowy' : 'Aktywny'}
        </span>
        {details}
      </div>
      {note ? <p className="preview__note">{note}</p> : <p className="muted small preview__note--empty">Brak notatki.</p>}
    </div>
  )
}

/** "Edytuj Bakugana" as a button-like box leading to the full Bakugan page. */
export function EditBakuganButton({ bakuganId, onClose }: { bakuganId: string; onClose: () => void }) {
  return (
    <Link className="btn btn--link" to={`/bakugan/${bakuganId}`} onClick={onClose}>
      Edytuj Bakugana
    </Link>
  )
}
