// Supabase config comes from Vite env vars (.env.local locally, GitHub Secrets in CI).
// Only the anon / publishable key is allowed here — it is public by design,
// data is protected by RLS. The service_role key must never reach the frontend.
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? ''
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

export const isSupabaseConfigured = supabaseUrl !== '' && supabaseAnonKey !== ''
