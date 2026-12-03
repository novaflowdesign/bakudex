import { useState } from 'react'
import { useAttributeIconUrl, useFirstImageUrl } from '../images/imagesContext'
import { useDesktop } from '../lib/useDesktop'
import { attributeInfo } from '../lib/labels'
import type { Attribute } from '../progress/types'

type Path = string | null | undefined

/**
 * Icon of a Bakugan / variant / copy. Shows the first available photo of
 * `paths` (e.g. [variant, Bakugan]), framed in the attribute colour, with the
 * attribute symbol in the corner. Without a photo: attribute-coloured tile
 * with the initial. Missing variants are greyed out and faded.
 */
export function VariantThumb({
  name,
  attribute,
  owned,
  size: baseSize = 44,
  paths = [],
}: {
  name: string
  attribute?: Attribute
  owned: boolean
  size?: number
  paths?: readonly Path[]
}) {
  // Desktop: list and grid icons are drawn 1.5× bigger (small inline ones stay).
  const desktop = useDesktop()
  const size = desktop && baseSize >= 40 ? Math.round(baseSize * 1.5) : baseSize
  const url = useFirstImageUrl(paths)
  const iconUrl = useAttributeIconUrl(attribute)
  const [broken, setBroken] = useState<string | null>(null)
  const info = attribute ? attributeInfo(attribute) : null
  const photo = url && url !== broken ? url : null
  const badge = info && size >= 32 && (photo || iconUrl)
  // Corner badge: a fixed circle, the symbol centred inside it.
  const badgeSize = Math.round(Math.min(30, Math.max(16, size * 0.3)))

  return (
    <span
      className={`thumb${owned ? '' : ' thumb--missing'}${photo ? ' thumb--photo' : ''}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        background: photo ? undefined : (info?.color ?? 'var(--surface-2)'),
        color: info?.ink ?? 'var(--text)',
        borderColor: info?.color ?? 'var(--border)',
      }}
      aria-hidden
    >
      {photo ? (
        <img src={photo} alt="" loading="lazy" decoding="async" onError={() => setBroken(photo)} />
      ) : (
        name.charAt(0).toUpperCase()
      )}
      {badge && (
        <span className="thumb__badge" style={{ width: badgeSize, height: badgeSize }}>
          <AttributeIcon attribute={attribute!} size={badgeSize - 4} fallback="dot" />
        </span>
      )}
    </span>
  )
}

/** Uploaded attribute symbol; without one: a coloured dot, or nothing. */
export function AttributeIcon({
  attribute,
  size = 16,
  fallback = 'none',
}: {
  attribute: Attribute
  size?: number
  fallback?: 'dot' | 'none'
}) {
  const url = useAttributeIconUrl(attribute)
  if (url) return <img className="attr-icon" src={url} width={size} height={size} alt="" />
  if (fallback === 'none') return null
  const dot = Math.round(size * 0.55)
  return (
    <span className="attr-icon attr-icon--dot" style={{ width: size, height: size }}>
      <span
        style={{
          width: dot,
          height: dot,
          background: attributeInfo(attribute).color,
        }}
      />
    </span>
  )
}

export function AttributeTag({ attribute }: { attribute: Attribute }) {
  const info = attributeInfo(attribute)
  return (
    <span className="attr-tag" style={{ color: info.color }}>
      <AttributeIcon attribute={attribute} size={14} />
      {info.label}
    </span>
  )
}

/** Label with the attribute symbol, for coloured attribute buttons. */
export function AttributeLabel({ attribute }: { attribute: Attribute }) {
  const iconUrl = useAttributeIconUrl(attribute)
  return (
    <span className="attr-label">
      {/* Dark disc behind the symbol: the button has the same colour as the symbol itself. */}
      {iconUrl && (
        <span className="attr-label__icon">
          <img className="attr-icon" src={iconUrl} width={20} height={20} alt="" />
        </span>
      )}
      {attributeInfo(attribute).label}
    </span>
  )
}
