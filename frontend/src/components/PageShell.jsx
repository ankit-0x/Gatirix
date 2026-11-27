import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import AppMenu from './AppMenu'
import { Logo } from './ui'
import { navFor } from './layout/nav'

/**
 * Standard page chrome for the non-map screens:
 *  - sticky glass header with back button, title and menu
 *  - inline nav on desktop, bottom tab bar on phones
 */
export default function PageShell({ title, children, right, wide = false }) {
  const navigate = useNavigate()
  const { role } = useAuth()
  const [menu, setMenu] = useState(false)
  const items = navFor(role)

  return (
    <div className="min-h-dvh bg-bg">
      <a href="#content" className="skip-link">Skip to content</a>
      <header className="glass sticky top-0 z-20 border-b border-line">
        <div className={`mx-auto flex items-center gap-3 px-4 py-3 safe-t ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
          <button type="button" onClick={() => navigate(-1)} aria-label="Go back" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-xl md:hidden">
            <i className="ri-arrow-left-line" aria-hidden="true" />
          </button>
          <Link to="/" aria-label="Gatirix home" className="hidden md:block">
            <Logo size={32} />
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-xl md:ml-4 md:text-2xl">{title}</h1>
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {items.map(([to, icon, activeIcon, label]) => (
              <NavLink key={to} to={to} className={({ isActive }) => `flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${isActive ? 'bg-brand text-brand-ink' : 'hover:bg-surface-2'}`}>
                {({ isActive }) => (
                  <>
                    <i className={isActive ? activeIcon : icon} aria-hidden="true" /> {label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
          {right}
          <button type="button" onClick={() => setMenu(true)} aria-label="Open menu" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-xl">
            <i className="ri-menu-line" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main id="content" className={`mx-auto px-4 pb-28 pt-6 md:pb-16 ${wide ? 'max-w-5xl' : 'max-w-3xl'}`}>
        {children}
      </main>

      <nav aria-label="Bottom navigation" className="glass fixed inset-x-0 bottom-0 z-20 border-t border-line pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-4">
          {items.map(([to, icon, activeIcon, label]) => (
            <li key={to}>
              <NavLink to={to} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-ink' : 'text-muted'}`}>
                {({ isActive }) => (
                  <>
                    <span className={`grid h-8 w-14 place-items-center rounded-full text-xl transition ${isActive ? 'bg-brand text-brand-ink' : ''}`}>
                      <i className={isActive ? activeIcon : icon} aria-hidden="true" />
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <AppMenu open={menu} onClose={() => setMenu(false)} />
    </div>
  )
}
