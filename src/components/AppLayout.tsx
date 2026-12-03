import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { DataProvider } from '../data/DataProvider'
import { ImagesProvider } from '../images/ImagesProvider'
import { AddOwnedSheet } from '../pages/collection/AddOwnedSheet'
import { AddBallIcon, CollectionIcon, DexIcon, SeriesIcon, StarIcon } from './TabIcons'

const tabs: { to: string; label: string; icon: ReactNode }[] = [
  { to: '/', label: 'Serie', icon: <SeriesIcon /> },
  { to: '/dex', label: 'Dex', icon: <DexIcon /> },
  { to: '/collection', label: 'Kolekcja', icon: <CollectionIcon /> },
  { to: '/favorites', label: 'Ulubione', icon: <StarIcon /> },
]

function isTabActive(to: string, pathname: string) {
  // "Serie" also covers /series/... and episode screens.
  if (to === '/') return pathname === '/' || pathname.startsWith('/series')
  return pathname.startsWith(to)
}

export function AppLayout() {
  const { pathname } = useLocation()
  const [adding, setAdding] = useState(false)

  // Router does not reset scroll; start each screen at the top.
  // Braces matter: newer browsers return a Promise from scrollTo, and React
  // would call a returned value as the effect's cleanup (crash on navigation).
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    // DataProvider lives inside the authenticated layout: data loads after
    // login and is dropped from memory on logout (the layout unmounts).
    <DataProvider>
      <ImagesProvider>
        <div className="layout">
          {/* Desktop (≥ 900px): side menu instead of the top bar and the bottom tab bar. */}
          <aside className="sidebar">
            <div className="sidebar__brand">Bakudex</div>
            <button className="sidebar__add" onClick={() => setAdding(true)}>
              <AddBallIcon size={40} />
              <span>Dodaj do kolekcji</span>
            </button>
            <nav className="sidebar__nav">
              {tabs.map((t) => (
                <SideItem key={t.to} {...t} active={isTabActive(t.to, pathname)} />
              ))}
            </nav>
            <Link
              to="/settings"
              className={`sidebar__item sidebar__settings${pathname.startsWith('/settings') ? ' sidebar__item--active' : ''}`}
            >
              <span className="sidebar__gear" aria-hidden>
                ⚙︎
              </span>
              <span>Ustawienia</span>
            </Link>
          </aside>
          <header className="topbar">
            <span className="topbar__title">Bakudex</span>
            <Link to="/settings" className="icon-btn" aria-label="Ustawienia">
              ⚙︎
            </Link>
          </header>
          <main className="content">
            <Outlet />
          </main>
          <nav className="tabbar">
            {tabs.slice(0, 2).map((t) => (
              <Tab key={t.to} {...t} active={isTabActive(t.to, pathname)} />
            ))}
            <div className="tabbar__center">
              <button className="add-ball" onClick={() => setAdding(true)} aria-label="Dodaj Bakugana do kolekcji">
                <AddBallIcon size={54} />
              </button>
            </div>
            {tabs.slice(2).map((t) => (
              <Tab key={t.to} {...t} active={isTabActive(t.to, pathname)} />
            ))}
          </nav>
          {adding && <AddOwnedSheet onClose={() => setAdding(false)} />}
        </div>
      </ImagesProvider>
    </DataProvider>
  )
}

function Tab({ to, label, icon, active }: { to: string; label: string; icon: ReactNode; active: boolean }) {
  return (
    <NavLink to={to} className={`tabbar__item${active ? ' tabbar__item--active' : ''}`}>
      {icon}
      <span>{label}</span>
    </NavLink>
  )
}

function SideItem({ to, label, icon, active }: { to: string; label: string; icon: ReactNode; active: boolean }) {
  return (
    <NavLink to={to} className={`sidebar__item${active ? ' sidebar__item--active' : ''}`}>
      {icon}
      <span>{label}</span>
    </NavLink>
  )
}
