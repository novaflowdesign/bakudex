import { useCallback } from 'react'
import { BakuganPicker } from '../../components/BakuganPicker'
import { useData } from '../../data/dataContext'

/** Manual entry of an appearance: no confirmation step. */
export function AddAppearance({ episodeId }: { episodeId: string }) {
  const { data, addAppearance, notify } = useData()

  // Attributes of a Bakugan already present in this episode.
  const doneAttributes = useCallback(
    (bakuganId: string) => {
      const inEpisode = new Set(
        data.appearances.filter((a) => a.episode_id === episodeId).map((a) => a.variant_id),
      )
      return new Set(
        data.variants.filter((v) => v.bakugan_id === bakuganId && inEpisode.has(v.id)).map((v) => v.attribute),
      )
    },
    [data.appearances, data.variants, episodeId],
  )

  return (
    <BakuganPicker
      placeholder="Dodaj Bakugana…"
      doneAttributes={doneAttributes}
      onPick={(bakugan, attribute) => {
        if (!addAppearance({ episodeId, bakugan, attribute })) notify('Ten wariant już jest w odcinku.')
      }}
    />
  )
}
