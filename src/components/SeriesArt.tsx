import { useState } from 'react'
import type { Series } from '../data/types'
import { useImageUrl } from '../images/imagesContext'

/** Series tile picture, or the initials on a gradient. */
/** `fill`: stretches to the full height of the series tile, flush with its left edge. */
export function SeriesArt({ series, size = 72, fill }: { series: Series; size?: number; fill?: boolean }) {
  const url = useImageUrl(series.image_path)
  const [broken, setBroken] = useState<string | null>(null)
  const photo = url && url !== broken ? url : null
  return (
    <span
      className={`tile__art${photo ? ' tile__art--photo' : ''}${fill ? ' tile__art--fill' : ''}`}
      style={fill ? undefined : { width: size, height: size }}
      aria-hidden
    >
      {photo ? (
        <img src={photo} alt="" loading="lazy" decoding="async" onError={() => setBroken(photo)} />
      ) : (
        series.name
          .split(' ')
          .map((w) => w[0])
          .join('')
      )}
    </span>
  )
}
