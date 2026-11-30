export function MissingConfig() {
  return (
    <main className="center-screen">
      <div>
        <h1>Brak konfiguracji Supabase</h1>
        <p className="muted">
          Skopiuj <code>.env.example</code> do <code>.env.local</code> i uzupełnij
          VITE_SUPABASE_URL oraz VITE_SUPABASE_ANON_KEY.
        </p>
      </div>
    </main>
  )
}
