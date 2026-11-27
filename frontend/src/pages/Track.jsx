import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { io } from 'socket.io-client'
import { api, API_URL, errMsg } from '../lib/api'
import MapView from '../components/MapView'
import { Avatar, Logo, Sheet, Spinner, Stars } from '../components/ui'
import { useSheetPadding } from '../hooks/useSheetPadding'
import { etaMinutes } from '../lib/geo'
import { shortAddress } from '../lib/format'
import { STATUS_LABEL, VEHICLE_META } from '../lib/constants'

/** Public page: anyone with the link can follow a trip live. No login, no personal data beyond first names. */
export default function Track() {
  const { token } = useParams()
  const padding = useSheetPadding()
  const [trip, setTrip] = useState(null)
  const [loc, setLoc] = useState(null)
  const [error, setError] = useState('')
  const loaded = useRef(false) // lets background polls fail quietly once the trip has loaded

  useEffect(() => {
    let alive = true
    loaded.current = false
    const load = () =>
      api
        .get(`/track/${token}`)
        .then((r) => {
          if (!alive) return
          loaded.current = true
          setTrip(r.data.trip)
          setError('')
        })
        .catch((e) => {
          if (alive && !loaded.current) setError(errMsg(e, 'This trip link is not valid'))
        })
    load()
    const poll = setInterval(load, 20000)

    const s = io(API_URL, { transports: ['websocket', 'polling'] })
    s.on('connect', () => s.emit('track:join', { token }))
    s.on('track:update', (t) => alive && setTrip(t))
    s.on('track:location', (l) => alive && setLoc(l))
    return () => {
      alive = false
      clearInterval(poll)
      s.removeAllListeners()
      s.disconnect()
    }
  }, [token])

  const driver = useMemo(() => {
    if (loc) return { lat: loc.lat, lng: loc.lng, heading: loc.heading, speed: loc.speed }
    const l = trip?.captain?.location
    return l ? { lat: l.lat, lng: l.lng, heading: trip.captain.heading } : null
  }, [loc, trip])

  if (error) {
    return (
      <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-bg p-6 text-center">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-cream" aria-hidden="true" />
        <div className="relative max-w-md animate-rise">
          <Logo size={44} className="mb-6" />
          <i className="ri-link-unlink text-6xl text-emph" aria-hidden="true" />
          <h1 className="mt-3 text-3xl">{error}</h1>
          <p className="mt-2 text-muted">Ask the rider to share their trip link again.</p>
          <Link to="/" className="mt-8 inline-flex min-h-12 items-center rounded-xl bg-brand px-6 font-bold text-brand-ink shadow-cta">Go to Gatirix</Link>
        </div>
      </main>
    )
  }

  if (!trip) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg"><Spinner className="h-8 w-8 text-emph" /></div>
    )
  }

  const ended = ['completed', 'cancelled', 'expired'].includes(trip.status)
  const eta = driver ? etaMinutes(driver, trip.status === 'ongoing' ? trip.destination : trip.pickup, driver.speed) : null
  const c = trip.captain
  const meta = VEHICLE_META[trip.vehicleType]

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-bg">
      <div className="absolute inset-0 z-0 isolate">
        <MapView pickup={trip.pickup} destination={trip.destination} driver={driver} route={trip.route} padding={padding} fitKey={`${trip.status}-${!!trip.route}`} follow={trip.status === 'ongoing'} />
      </div>
      <header className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 safe-t">
        <Link to="/" aria-label="Gatirix home" className="glass rounded-full border border-line px-3 py-2 shadow-card"><Logo size={26} /></Link>
        <span className="glass flex items-center gap-2 rounded-full border border-line px-4 py-2 text-xs font-bold shadow-card" role="status">
          <span className={`h-2 w-2 rounded-full ${ended ? 'bg-muted' : 'animate-pulse bg-success'}`} aria-hidden="true" />{ended ? 'Trip ended' : 'LIVE'}
        </span>
      </header>

      <Sheet maxH="max-h-[60dvh]">
        <p className="text-xs font-bold uppercase tracking-wide text-emph">{trip.riderFirstName} is travelling</p>
        <h1 className="mb-3 text-2xl">{STATUS_LABEL[trip.status] || trip.status}{!ended && eta ? ` · ~${eta} min` : ''}</h1>
        {c ? (
          <div className="mb-3 flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
            <Avatar person={{ fullname: { firstname: c.firstName, lastname: '' } }} size={46} />
            <div className="min-w-0 flex-1"><p className="font-bold">{c.firstName}</p><Stars value={c.rating} /><p className="truncate text-xs text-muted">{c.vehicle?.color} {c.vehicle?.model}</p></div>
            <div className="text-right"><p className="rounded-lg border-2 border-ink px-2 py-1 text-sm font-bold tracking-wider">{c.vehicle?.plate}</p><p className="mt-1 text-xs text-muted"><i className={meta?.icon} aria-hidden="true" /> {meta?.tagline}</p></div>
          </div>
        ) : (
          <p className="mb-3 rounded-2xl bg-surface-2 p-3 text-sm text-muted">{ended ? 'This trip has ended.' : 'Waiting for a captain to be assigned…'}</p>
        )}
        <div className="space-y-2 rounded-2xl bg-surface-2 p-4 text-sm">
          <p className="flex gap-2"><i className="ri-map-pin-fill" aria-hidden="true" /><span className="font-semibold">{shortAddress(trip.pickup.address)}</span></p>
          <p className="flex gap-2"><i className="ri-stop-fill text-accent" aria-hidden="true" /><span className="font-semibold">{shortAddress(trip.destination.address)}</span></p>
        </div>
        <p className="mt-3 text-center text-xs text-muted">Shared securely via Gatirix · location updates every few seconds</p>
      </Sheet>
    </div>
  )
}
