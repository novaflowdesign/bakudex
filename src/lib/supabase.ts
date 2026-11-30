import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { supabaseAnonKey, supabaseUrl } from './env'

// Single shared client, typed with the DB schema. After changing migrations,
// regenerate types with `npm run db:types`.
//
// flowType 'pkce': auth redirects (e.g. password reset) return `?code=...` in the
// query string instead of tokens in `#...`, which would clash with HashRouter.
export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
