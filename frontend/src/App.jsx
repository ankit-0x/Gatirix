import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import RequireAuth from './components/RequireAuth'
import NetworkBanner from './components/NetworkBanner'
import ErrorBoundary from './components/ErrorBoundary'
import { FullScreenLoader } from './components/ui'
import { NotFoundPage } from './pages/ErrorPages'

// Every page is code-split so the first paint stays small (Leaflet only loads on map screens)
const Landing = lazy(() => import('./pages/Landing'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const Home = lazy(() => import('./pages/Home'))
const CaptainHome = lazy(() => import('./pages/CaptainHome'))
const History = lazy(() => import('./pages/History'))
const Wallet = lazy(() => import('./pages/Wallet'))
const Profile = lazy(() => import('./pages/Profile'))
const Earnings = lazy(() => import('./pages/Earnings'))
const Track = lazy(() => import('./pages/Track'))

export default function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<FullScreenLoader />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<AuthPage role="user" mode="login" />} />
          <Route path="/signup" element={<AuthPage role="user" mode="signup" />} />
          <Route path="/captain-login" element={<AuthPage role="captain" mode="login" />} />
          <Route path="/captain-signup" element={<AuthPage role="captain" mode="signup" />} />
          <Route path="/track/:token" element={<Track />} />

          <Route element={<RequireAuth role="user" />}>
            <Route path="/home" element={<Home />} />
            <Route path="/wallet" element={<Wallet />} />
          </Route>
          <Route element={<RequireAuth role="captain" />}>
            <Route path="/captain-home" element={<CaptainHome />} />
            <Route path="/earnings" element={<Earnings />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route path="/history" element={<History />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
      <NetworkBanner />
    </ErrorBoundary>
  )
}
