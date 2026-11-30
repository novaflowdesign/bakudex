import type { PostgrestError } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from '../auth/authContext'
import { supabase } from '../lib/supabase'
import type { Attribute } from '../progress/types'
import {
  DataContext,
  type BakuganRef,
  type DataActions,
  type DataContextValue,
  type OwnedItemFields,
} from './dataContext'
import { fetchAllData } from './fetchAll'
import type { AppData, Appearance, Bakugan, OwnedItem, Variant } from './types'

// How writes work (optimistic updates):
// 1. The change is applied to the in-memory data immediately, so every counter
//    on screen updates at once, even with a slow connection.
// 2. The matching Supabase write is appended to a serial queue. Order matters:
//    an appearance must not be inserted before the variant it points to.
// 3. If a write fails, we show a toast and reload everything from the server.
//    The server stays the source of truth, and we avoid hand-written undo logic.
// IDs are generated in the browser, so optimistic rows already have final ids.

type Write = () => PromiseLike<{ error: PostgrestError | null }>

const now = () => new Date().toISOString()

interface Resolved {
  variant: Variant
  newBakugan?: Bakugan
  newVariant?: Variant
  /** Inserts for the new rows, in FK order (Bakugan before variant). */
  writes: Write[]
}

/** Find-or-create the Bakugan (case-insensitive name) and its variant for `attribute`. */
function resolveVariant(d: AppData, ref: BakuganRef, attribute: Attribute, userId: string): Resolved | null {
  const writes: Write[] = []
  let bakugan: Bakugan | undefined
  let newBakugan: Bakugan | undefined

  if ('id' in ref) {
    bakugan = d.bakugans.find((b) => b.id === ref.id)
  } else {
    const name = ref.name.trim()
    bakugan = d.bakugans.find((b) => b.name.toLowerCase() === name.toLowerCase())
    if (!bakugan && name) {
      const row: Bakugan = {
        id: crypto.randomUUID(),
        user_id: userId,
        name,
        type: ref.type,
        status: 'active',
        image_path: null,
        notes: null,
        created_at: now(),
      }
      bakugan = newBakugan = row
      writes.push(() => supabase.from('bakugans').insert({ id: row.id, name: row.name, type: row.type }))
    }
  }
  if (!bakugan) return null

  const bakuganId = bakugan.id
  let variant = d.variants.find((v) => v.bakugan_id === bakuganId && v.attribute === attribute)
  let newVariant: Variant | undefined
  if (!variant) {
    const row: Variant = {
      id: crypto.randomUUID(),
      user_id: userId,
      bakugan_id: bakuganId,
      attribute,
      status: 'to_collect',
      image_path: null,
      is_favorite: false,
      notes: null,
      created_at: now(),
    }
    variant = newVariant = row
    writes.push(() => supabase.from('variants').insert({ id: row.id, bakugan_id: bakuganId, attribute }))
  }
  return { variant, newBakugan, newVariant, writes }
}

function withResolved(d: AppData, r: Resolved): AppData {
  return {
    ...d,
    bakugans: r.newBakugan ? [...d.bakugans, r.newBakugan] : d.bakugans,
    variants: r.newVariant ? [...d.variants, r.newVariant] : d.variants,
  }
}

function newOwnedItem(variantId: string, fields: Partial<OwnedItemFields>, userId: string): OwnedItem {
  return {
    id: crypto.randomUUID(),
    user_id: userId,
    variant_id: variantId,
    g_power: null, // column kept in DB, not used by the app
    finish: fields.finish ?? 'standard',
    price: fields.price ?? null,
    notes: fields.notes ?? null,
    image_path: null,
    created_at: now(),
  }
}

const ownedItemInsert = (o: OwnedItem) => ({
  id: o.id,
  variant_id: o.variant_id,
  finish: o.finish,
  price: o.price,
  notes: o.notes,
})

export function DataProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth()
  const userId = session?.user.id ?? ''

  const [data, setData] = useState<AppData | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  // Mirror of `data` that is updated synchronously, so rapid taps see the
  // result of the previous tap before React re-renders (no duplicate inserts).
  const dataRef = useRef<AppData | null>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const toastTimer = useRef<number | undefined>(undefined)

  const notify = useCallback((message: string) => {
    setToast(message)
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 3500)
  }, [])

  const replace = useCallback((next: AppData) => {
    dataRef.current = next
    setData(next)
  }, [])

  const load = useCallback(async () => {
    try {
      replace(await fetchAllData())
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : String(e))
    }
  }, [replace])

  useEffect(() => {
    load()
  }, [load])

  const update = useCallback(
    (fn: (d: AppData) => AppData) => {
      if (dataRef.current) replace(fn(dataRef.current))
    },
    [replace],
  )

  const enqueue = useCallback(
    (writes: Write[]) => {
      queue.current = queue.current.then(async () => {
        try {
          for (const write of writes) {
            const { error } = await write()
            if (error) throw error
          }
        } catch (e) {
          console.error(e)
          notify('Nie udało się zapisać zmian. Dane zostały odświeżone.')
          try {
            replace(await fetchAllData())
          } catch {
            // keep current state; the next successful write or reload fixes it
          }
        }
      })
    },
    [notify, replace],
  )

  const actions = useMemo<DataActions>(
    () => ({
      addAppearance({ episodeId, bakugan: ref, attribute }) {
        const d = dataRef.current
        const resolved = d && resolveVariant(d, ref, attribute, userId)
        if (!d || !resolved) return false

        const variantId = resolved.variant.id
        if (d.appearances.some((a) => a.episode_id === episodeId && a.variant_id === variantId)) {
          return false
        }

        const appearance: Appearance = {
          id: crypto.randomUUID(),
          user_id: userId,
          episode_id: episodeId,
          variant_id: variantId,
          note: null,
          created_at: now(),
        }
        update((d) => ({ ...withResolved(d, resolved), appearances: [...d.appearances, appearance] }))
        enqueue([
          ...resolved.writes,
          () =>
            supabase
              .from('appearances')
              .insert({ id: appearance.id, episode_id: episodeId, variant_id: variantId }),
        ])
        return true
      },

      removeAppearance(appearanceId) {
        update((d) => ({ ...d, appearances: d.appearances.filter((a) => a.id !== appearanceId) }))
        enqueue([() => supabase.from('appearances').delete().eq('id', appearanceId)])
      },

      setAppearanceNote(appearanceId, note) {
        update((d) => ({
          ...d,
          appearances: d.appearances.map((a) => (a.id === appearanceId ? { ...a, note } : a)),
        }))
        enqueue([() => supabase.from('appearances').update({ note }).eq('id', appearanceId)])
      },

      setEpisodeWatched(episodeId, watched) {
        update((d) => ({
          ...d,
          episodes: d.episodes.map((e) => (e.id === episodeId ? { ...e, watched } : e)),
        }))
        enqueue([() => supabase.from('episodes').update({ watched }).eq('id', episodeId)])
      },

      setEpisodeTitle(episodeId, title) {
        update((d) => ({
          ...d,
          episodes: d.episodes.map((e) => (e.id === episodeId ? { ...e, title } : e)),
        }))
        enqueue([() => supabase.from('episodes').update({ title }).eq('id', episodeId)])
      },

      addOwnedItem(variantId, fields = {}) {
        const item = newOwnedItem(variantId, fields, userId)
        update((d) => ({ ...d, ownedItems: [...d.ownedItems, item] }))
        enqueue([() => supabase.from('owned_items').insert(ownedItemInsert(item))])
        return item.id
      },

      addOwnedItemFor({ bakugan: ref, attribute, fields }) {
        const d = dataRef.current
        const resolved = d && resolveVariant(d, ref, attribute, userId)
        if (!resolved) return null
        const item = newOwnedItem(resolved.variant.id, fields ?? {}, userId)
        update((d) => ({ ...withResolved(d, resolved), ownedItems: [...d.ownedItems, item] }))
        enqueue([...resolved.writes, () => supabase.from('owned_items').insert(ownedItemInsert(item))])
        return resolved.variant.id
      },

      updateOwnedItem(itemId, patch) {
        update((d) => ({
          ...d,
          ownedItems: d.ownedItems.map((o) => (o.id === itemId ? { ...o, ...patch } : o)),
        }))
        enqueue([() => supabase.from('owned_items').update(patch).eq('id', itemId)])
      },

      removeOwnedItem(itemId) {
        update((d) => ({ ...d, ownedItems: d.ownedItems.filter((o) => o.id !== itemId) }))
        enqueue([() => supabase.from('owned_items').delete().eq('id', itemId)])
      },

      updateBakugan(bakuganId, patch) {
        update((d) => ({
          ...d,
          bakugans: d.bakugans.map((b) => (b.id === bakuganId ? { ...b, ...patch } : b)),
        }))
        enqueue([() => supabase.from('bakugans').update(patch).eq('id', bakuganId)])
      },

      deleteBakugan(bakuganId) {
        const d = dataRef.current
        if (!d) return false
        const variantIds = new Set(d.variants.filter((v) => v.bakugan_id === bakuganId).map((v) => v.id))
        // The DB blocks this too (owned_items ON DELETE RESTRICT); check first for a clear message.
        if (d.ownedItems.some((o) => variantIds.has(o.variant_id))) return false
        update((d) => ({
          ...d,
          bakugans: d.bakugans.filter((b) => b.id !== bakuganId),
          variants: d.variants.filter((v) => !variantIds.has(v.id)),
          appearances: d.appearances.filter((a) => !variantIds.has(a.variant_id)),
        }))
        // Variants and appearances go with it via ON DELETE CASCADE.
        enqueue([() => supabase.from('bakugans').delete().eq('id', bakuganId)])
        return true
      },

      addVariant(bakuganId, attribute) {
        const d = dataRef.current
        const resolved = d && resolveVariant(d, { id: bakuganId }, attribute, userId)
        if (!resolved) return null
        if (resolved.newVariant) {
          update((d) => withResolved(d, resolved))
          enqueue(resolved.writes)
        }
        return resolved.variant.id
      },

      updateVariant(variantId, patch) {
        update((d) => ({
          ...d,
          variants: d.variants.map((v) => (v.id === variantId ? { ...v, ...patch } : v)),
        }))
        enqueue([() => supabase.from('variants').update(patch).eq('id', variantId)])
      },
    }),
    [enqueue, update, userId],
  )

  const value = useMemo<DataContextValue | null>(
    () => (data ? { data, notify, ...actions } : null),
    [data, notify, actions],
  )

  if (loadError) {
    return (
      <div className="center-screen">
        <div>
          <p className="error">Nie udało się wczytać danych: {loadError}</p>
          <button
            className="btn"
            onClick={() => {
              setLoadError(null)
              load()
            }}
          >
            Spróbuj ponownie
          </button>
        </div>
      </div>
    )
  }
  if (!value) return <div className="center-screen muted">Wczytywanie kolekcji…</div>

  return (
    <DataContext.Provider value={value}>
      {children}
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </DataContext.Provider>
  )
}
