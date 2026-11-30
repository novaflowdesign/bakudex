import { Link, NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: '/', label: 'Serie', end: true },
  { to: '/dex', label: 'Dex', end: false },
  { to: '/collection', label: 'Kolekcja', end: false },
  { to: '/favorites', label: 'Ulubione', end: false },
]

export function AppLayout() {
  return (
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
            end={t.end}
            className={({ isActive }) => `tabbar__item${isActive ? ' tabbar__item--active' : ''}`}
          >
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
