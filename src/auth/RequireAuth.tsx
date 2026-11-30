import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from './authContext'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) return <div className="center-screen muted">Ładowanie…</div>
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return children
}
