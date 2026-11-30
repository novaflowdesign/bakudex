import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthProvider'
import { LoginPage } from './auth/LoginPage'
import { RequireAuth } from './auth/RequireAuth'
import { AppLayout } from './components/AppLayout'
import { Placeholder } from './pages/Placeholder'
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
            <Route index element={<Placeholder title="Serie" />} />
            <Route path="dex" element={<Placeholder title="Dex" />} />
            <Route path="collection" element={<Placeholder title="Kolekcja" />} />
            <Route path="favorites" element={<Placeholder title="Ulubione" />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </AuthProvider>
  )
}
