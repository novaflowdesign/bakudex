import { useState } from 'react'
import type { Series } from '../data/types'
import { useImageUrl } from '../images/imagesContext'

/** Series tile picture, or the initials on a gradient. */
export function SeriesArt({ series, size = 72 }: { series: Series; size?: number }) {
  const url = useImageUrl(series.image_path)
  const [broken, setBroken] = useState<string | null>(null)
  const photo = url && url !== broken ? url : null
  return (
    <span className={`tile__art${photo ? ' tile__art--photo' : ''}`} style={{ width: size, height: size }} aria-hidden>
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
