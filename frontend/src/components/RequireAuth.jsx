import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { FullScreenLoader } from './ui'

/** role: 'user' | 'captain' | undefined (any logged-in account) */
export default function RequireAuth({ role }) {
  const { account, role: current, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <FullScreenLoader />
  if (!account) return <Navigate to={role === 'captain' ? '/captain-login' : '/login'} replace state={{ from: loc.pathname }} />
  if (role && current !== role) return <Navigate to={current === 'captain' ? '/captain-home' : '/home'} replace />
  return <Outlet />
}
