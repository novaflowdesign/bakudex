import { createClient } from '@supabase/supabase-js'
import { supabaseAnonKey, supabaseUrl } from './env'

// Single shared client. Typed DB schema (database.types.ts) is added once the
// project is linked: `npm run db:types`.
//
// flowType 'pkce': auth redirects (e.g. password reset) return `?code=...` in the
// query string instead of tokens in `#...`, which would clash with HashRouter.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
