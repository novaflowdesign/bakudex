import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Segmented } from '../../components/Segmented'
import { AttributeTag, VariantThumb } from '../../components/VariantThumb'
import { useData } from '../../data/dataContext'
import {
  curiosityVariants,
  favoriteVariants,
  formatEpisodeRefs,
  translucentItems,
  type TranslucentEntry,
  type VariantEntry,
} from '../../lists/lists'
import { FinishIcon } from '../../components/FinishIcon'
import { formatPrice } from '../../lib/price'

type Tab = 'favorites' | 'curiosities'

/** Favourites and curiosities. No percentages, by design. */
export function FavoritesPage() {
  const { data } = useData()
  const [tab, setTab] = useState<Tab>('favorites')
  const favorites = useMemo(() => favoriteVariants(data), [data])
  const curiosities = useMemo(() => curiosityVariants(data), [data])
  const translucent = useMemo(() => translucentItems(data), [data])
  const list = tab === 'favorites' ? favorites : curiosities
  const extraCount = curiosities.length + translucent.length

  return (
    <section>
      <h1 className="page-title">Ulubione</h1>
      <Segmented
        label="Lista"
        value={tab}
        options={{ favorites: `Ulubione (${favorites.length})`, curiosities: `Dodatkowe (${extraCount})` }}
        onChange={setTab}
      />

      {tab === 'curiosities' && translucent.length > 0 && (
        <>
          <h2 className="section-title">Translucent</h2>
          <ul className="appearance-list">
            {translucent.map((e) => (
              <TranslucentRow key={e.item.id} entry={e} />
            ))}
          </ul>
          {curiosities.length > 0 && <h2 className="section-title">Z anime</h2>}
        </>
      )}

      {tab === 'curiosities' && translucent.length > 0 && curiosities.length === 0 ? null : list.length === 0 ? (
        <p className="muted empty">
          {tab === 'favorites'
            ? 'Brak ulubionych. Oznacz wariant gwiazdką ☆ w odcinku albo w szczegółach Bakugana.'
            : 'Brak dodatkowych. Status „Dodatkowy” ustawisz w odcinku albo w szczegółach Bakugana.'}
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
  const detail = showEpisodes ? formatEpisodeRefs(episodes) : null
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

function TranslucentRow({ entry }: { entry: TranslucentEntry }) {
  const { item, variant, bakugan } = entry
  return (
    <li className="appearance">
      <Link className="appearance__main" to={`/bakugan/${bakugan.id}`}>
        <VariantThumb
          name={bakugan.name}
          attribute={variant.attribute}
          owned
          paths={[item.image_path, variant.image_path, bakugan.image_path]}
        />
        <span className="appearance__text">
          <span className="appearance__name">{bakugan.name}</span>
          <span className="small">
            <AttributeTag attribute={variant.attribute} /> · <FinishIcon finish="translucent" size={12} /> Translucent
            {item.price !== null && <span className="muted"> · {formatPrice(item.price)}</span>}
          </span>
          {item.notes && <span className="muted small ellipsis">{item.notes}</span>}
        </span>
      </Link>
    </li>
  )
}
