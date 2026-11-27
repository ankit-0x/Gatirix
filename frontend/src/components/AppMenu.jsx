import { Link, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useFocusTrap } from '../hooks/useFocusTrap'
import { Avatar, Logo } from './ui'
import { navFor } from './layout/nav'
import { fullName } from '../lib/format'

export default function AppMenu({ open, onClose }) {
  const { account, role, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const loc = useLocation()
  const navigate = useNavigate()
  const ref = useFocusTrap(open, onClose)
  const items = navFor(role)

  if (!open) return null
  return (
    <div className="fixed inset-0 z-[1400] animate-fade-in bg-ink/55 backdrop-blur-sm" onClick={onClose}>
      <nav
        ref={ref}
        tabIndex={-1}
        aria-label="Main menu"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-[86%] max-w-xs animate-sheet-in flex-col bg-surface p-5 text-ink shadow-sheet outline-none safe-t"
      >
        <div className="mb-6 flex items-center justify-between">
          <Logo size={34} />
          <button type="button" onClick={onClose} aria-label="Close menu" className="grid h-9 w-9 place-items-center rounded-full bg-surface-2">
            <i className="ri-close-line text-lg" aria-hidden="true" />
          </button>
        </div>
        <div className="mb-6 flex items-center gap-3 rounded-2xl bg-cream p-3">
          <Avatar person={account} tone={role === 'captain' ? 'bg-accent text-accent-ink' : 'bg-brand text-brand-ink'} />
          <div className="min-w-0">
            <p className="truncate font-bold">{fullName(account)}</p>
            <p className="truncate text-xs text-muted">{account?.email}</p>
          </div>
        </div>
        <ul className="flex-1 space-y-1">
          {items.map(([to, icon, activeIcon, label]) => {
            const active = loc.pathname === to
            return (
              <li key={to}>
                <Link to={to} onClick={onClose} aria-current={active ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-4 py-3.5 font-semibold transition ${active ? 'bg-brand/25' : 'hover:bg-surface-2'}`}>
                  <i className={`${active ? activeIcon : icon} text-xl`} aria-hidden="true" /> {label}
                </Link>
              </li>
            )
          })}
        </ul>
        <button type="button" onClick={toggle} className="mb-1 flex items-center gap-3 rounded-xl px-4 py-3.5 font-semibold hover:bg-surface-2">
          <i className={`${dark ? 'ri-sun-line' : 'ri-moon-line'} text-xl`} aria-hidden="true" /> {dark ? 'Light mode' : 'Dark mode'}
        </button>
        <button
          type="button"
          onClick={async () => {
            await logout()
            navigate('/', { replace: true })
          }}
          className="flex items-center gap-3 rounded-xl px-4 py-3.5 font-semibold text-danger hover:bg-danger/10"
        >
          <i className="ri-logout-box-r-line text-xl" aria-hidden="true" /> Log out
        </button>
      </nav>
    </div>
  )
}
