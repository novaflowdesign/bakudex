import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import type { AppData } from './types'

// Supabase returns at most 1000 rows per request by default, so a plain
// select() would silently truncate large tables. We page with range().
const PAGE_SIZE = 1000

type PageResult<T> = PromiseLike<{ data: T[] | null; error: PostgrestError | null }>

async function fetchPaged<T>(page: (from: number, to: number) => PageResult<T>): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE_SIZE) return rows
  }
}

// Stable ordering (created_at, then id) is required for correct paging.
// It is also the order of entry, which the UI uses for appearance lists.
export async function fetchAllData(): Promise<AppData> {
  const [series, episodes, bakugans, variants, appearances, ownedItems] = await Promise.all([
    fetchPaged((f, t) => supabase.from('series').select('*').order('sort_order').order('id').range(f, t)),
    fetchPaged((f, t) =>
      supabase.from('episodes').select('*').order('series_id').order('number').range(f, t),
    ),
    fetchPaged((f, t) => supabase.from('bakugans').select('*').order('created_at').order('id').range(f, t)),
    fetchPaged((f, t) => supabase.from('variants').select('*').order('created_at').order('id').range(f, t)),
    fetchPaged((f, t) =>
      supabase.from('appearances').select('*').order('created_at').order('id').range(f, t),
    ),
    fetchPaged((f, t) =>
      supabase.from('owned_items').select('*').order('created_at').order('id').range(f, t),
    ),
  ])
  return { series, episodes, bakugans, variants, appearances, ownedItems }
}
