import { attributeInfo } from '../lib/labels'
import type { Attribute } from '../progress/types'

/**
 * Placeholder icon until photos arrive (stage 5): attribute-coloured circle
 * with the Bakugan's initial. Missing variants are greyed out and faded.
 */
export function VariantThumb({
  name,
  attribute,
  owned,
  size = 44,
}: {
  name: string
  attribute: Attribute
  owned: boolean
  size?: number
}) {
  const info = attributeInfo(attribute)
  return (
    <span
      className={`thumb${owned ? '' : ' thumb--missing'}`}
      style={{ width: size, height: size, background: info.color, color: info.ink }}
      aria-hidden
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
}

export function AttributeTag({ attribute }: { attribute: Attribute }) {
  const info = attributeInfo(attribute)
  return (
    <span className="attr-tag" style={{ color: info.color }}>
      {info.label}
    </span>
  )
}
