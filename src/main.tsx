import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { MissingConfig } from './components/MissingConfig'
import { isSupabaseConfigured } from './lib/env'
import { installStableSafeArea } from './lib/safeArea'

installStableSafeArea()

// Load the app (and the Supabase client) only when config is present,
// so a missing .env.local shows a clear message instead of a blank page.
const App = lazy(() => import('./App'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isSupabaseConfigured ? (
      <Suspense fallback={<div className="center-screen muted">Ładowanie…</div>}>
        <App />
      </Suspense>
    ) : (
      <MissingConfig />
    )}
  </StrictMode>,
)
