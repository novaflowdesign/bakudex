import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { DataProvider } from '../data/DataProvider'
import { ImagesProvider } from '../images/ImagesProvider'

const tabs = [
  { to: '/', label: 'Serie' },
  { to: '/dex', label: 'Dex' },
  { to: '/collection', label: 'Kolekcja' },
  { to: '/favorites', label: 'Ulubione' },
]

function isTabActive(to: string, pathname: string) {
  // "Serie" also covers /series/... and episode screens.
  if (to === '/') return pathname === '/' || pathname.startsWith('/series')
  return pathname.startsWith(to)
}

export function AppLayout() {
  const { pathname } = useLocation()

  // Router does not reset scroll; start each screen at the top.
  useEffect(() => window.scrollTo(0, 0), [pathname])

  return (
    // DataProvider lives inside the authenticated layout: data loads after
    // login and is dropped from memory on logout (the layout unmounts).
    <DataProvider>
      <ImagesProvider>
        <div className="layout">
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
            {tabs.map((t) => (
              <NavLink
                key={t.to}
                to={t.to}
                className={`tabbar__item${isTabActive(t.to, pathname) ? ' tabbar__item--active' : ''}`}
              >
                {t.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </ImagesProvider>
    </DataProvider>
  )
}
