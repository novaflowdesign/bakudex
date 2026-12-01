import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Segmented } from '../../components/Segmented'
import { AttributeTag, VariantThumb } from '../../components/VariantThumb'
import { useData } from '../../data/dataContext'
import { curiosityVariants, favoriteVariants, formatEpisodeRefs, type VariantEntry } from '../../lists/lists'

type Tab = 'favorites' | 'curiosities'

/** Favourites and curiosities. No percentages, by design. */
export function FavoritesPage() {
  const { data } = useData()
  const [tab, setTab] = useState<Tab>('favorites')
  const favorites = useMemo(() => favoriteVariants(data), [data])
  const curiosities = useMemo(() => curiosityVariants(data), [data])
  const list = tab === 'favorites' ? favorites : curiosities

  return (
    <section>
      <h1 className="page-title">Ulubione</h1>
      <Segmented
        label="Lista"
        value={tab}
        options={{ favorites: `Ulubione (${favorites.length})`, curiosities: `Ciekawostki (${curiosities.length})` }}
        onChange={setTab}
      />

      {list.length === 0 ? (
        <p className="muted empty">
          {tab === 'favorites'
            ? 'Brak ulubionych. Oznacz wariant gwiazdką ☆ w odcinku albo w szczegółach Bakugana.'
            : 'Brak ciekawostek. Status „Ciekawostka” ustawisz w odcinku albo w szczegółach Bakugana.'}
        </p>
      ) : (
        <ul className="appearance-list list-top">
          {list.map((e) => (
            <EntryRow key={e.variant.id} entry={e} showEpisodes={tab === 'curiosities'} />
          ))}
        </ul>
      )}
    </section>
  )
}

function EntryRow({ entry, showEpisodes }: { entry: VariantEntry; showEpisodes: boolean }) {
  const { variant, bakugan, owned, episodes } = entry
  const detail = showEpisodes ? formatEpisodeRefs(episodes) : variant.notes
  return (
    <li className="appearance">
      <Link className="appearance__main" to={`/bakugan/${bakugan.id}`}>
        <VariantThumb
          name={bakugan.name}
          attribute={variant.attribute}
          owned={owned}
          paths={[variant.image_path, bakugan.image_path]}
        />
        <span className="appearance__text">
          <span className="appearance__name">{bakugan.name}</span>
          <span className="small">
            <AttributeTag attribute={variant.attribute} />
            {owned && <span className="owned-mark"> · posiadany</span>}
          </span>
          {detail && <span className="muted small ellipsis">{detail}</span>}
        </span>
      </Link>
      {variant.is_favorite && (
        <span className="star star--on" aria-label="Ulubiony">
          ★
        </span>
      )}
    </li>
  )
}
