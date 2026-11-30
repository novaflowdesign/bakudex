import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { LoginPage } from './auth/LoginPage'
import { RequireAuth } from './auth/RequireAuth'
import { AppLayout } from './components/AppLayout'
import { BakuganPage } from './pages/bakugan/BakuganPage'
import { CollectionPage } from './pages/collection/CollectionPage'
import { EpisodePage } from './pages/episode/EpisodePage'
import { FavoritesPage } from './pages/favorites/FavoritesPage'
import { Placeholder } from './pages/Placeholder'
import { SeriesListPage } from './pages/SeriesListPage'
import { SeriesPage } from './pages/SeriesPage'
import { SettingsPage } from './pages/SettingsPage'

// HashRouter: GitHub Pages has no URL rewrites, so deep links like
// /bakudex/series/123 would 404 on refresh. With a hash (/bakudex/#/series/123)
// the server always serves index.html and React Router handles the rest.
export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route index element={<SeriesListPage />} />
            <Route path="series/:seriesId" element={<SeriesPage />} />
            <Route path="series/:seriesId/episode/:number" element={<EpisodePage />} />
            <Route path="dex" element={<Placeholder title="Dex" />} />
            <Route path="collection" element={<CollectionPage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="bakugan/:bakuganId" element={<BakuganPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  )
}
