import { useAuth } from '../auth/authContext'
import { supabase } from '../lib/supabase'

export function SettingsPage() {
  const { session } = useAuth()
  return (
    <section>
      <h2>Ustawienia</h2>
      <p className="muted">Zalogowano jako {session?.user.email}</p>
      <button className="btn" onClick={() => supabase.auth.signOut()}>
        Wyloguj się
      </button>
    </section>
  )
}
