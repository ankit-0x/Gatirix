import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import { useToast } from '../context/ToastContext'
import { useGeolocation } from '../hooks/useGeolocation'
import { useSheetPadding } from '../hooks/useSheetPadding'
import { useRoute } from '../hooks/useRoute'
import { useChat } from '../hooks/useChat'

import { etaMinutes } from '../lib/geo'
import { inr, km } from '../lib/format'
import MapView from '../components/MapView'
import AppMenu from '../components/AppMenu'
import { Avatar, Button, FullScreenLoader, IconButton, Sheet, StarInput } from '../components/ui'
import OfferCard from '../components/captain/OfferCard'
import TripPanel from '../components/captain/TripPanel'
import ChatModal from '../components/ride/ChatModal'
import SafetyModal from '../components/ride/SafetyModal'

export default function CaptainHome() {
  const { account, refresh } = useAuth()
  const { socket, connected } = useSocket()
  const toast = useToast()
  const padding = useSheetPadding()
  const { pos, error: geoError } = useGeolocation({ watch: true })

  const [online, setOnline] = useState(!!account?.isOnline)
  const [toggling, setToggling] = useState(false)
  const [ride, setRide] = useState(null)
  const [booting, setBooting] = useState(true)
  const [offers, setOffers] = useState([])
  const [accepting, setAccepting] = useState(false)
  const [stats, setStats] = useState(null)
  const [zones, setZones] = useState([])
  const [showZones, setShowZones] = useState(true)
  const [menu, setMenu] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [safetyOpen, setSafetyOpen] = useState(false)
  const [stars, setStars] = useState(0)
  const [rated, setRated] = useState(false)
  const [focus, setFocus] = useState(null)

  const dismissed = useRef(new Set())
  const rideIdRef = useRef(null)
  rideIdRef.current = ride?._id
  const live = ride && ['accepted', 'arrived', 'ongoing'].includes(ride.status)
  const chat = useChat(live ? ride._id : null, 'captain', chatOpen)

  // ----- routes 
const approach = useRoute(pos, ride?.pickup, { enabled: ride?.status === 'accepted', refreshMs: 25000 })
 const myPos = pos

  // ----- data loading -----
  const loadStats = useCallback(() => api.get('/captains/earnings').then((r) => setStats(r.data)).catch(() => {}), [])
  const loadActive = useCallback(async () => {
    try {
      const { data } = await api.get('/rides/active')
      setRide(data.ride)
    } catch {
      /* ignore */
    } finally {
      setBooting(false)
    }
  }, [])
  const loadOffers = useCallback(async () => {
    try {
      const { data } = await api.get('/rides/offers')
      setOffers((prev) => {
        const ids = new Set(prev.map((o) => o._id))
        return [...prev, ...data.offers.filter((o) => !ids.has(o._id) && !dismissed.current.has(o._id))]
      })
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    loadActive()
    loadStats()
    refresh().then((c) => c && setOnline(!!c.isOnline)).catch(() => {})
  }, [loadActive, loadStats, refresh])

  useEffect(() => {
    if (online && !ride) loadOffers()
  }, [online, ride, loadOffers])

  // ----- realtime events -----
  useEffect(() => {
    if (!socket) return undefined
    const onOffer = (o) => {
      if (dismissed.current.has(o._id)) return
      setOffers((prev) => (prev.some((x) => x._id === o._id) ? prev : [...prev, o]))
    }
    const onWithdrawn = ({ rideId }) => setOffers((prev) => prev.filter((o) => o._id !== rideId))
    const onUpdate = (r) => {
      if (r.notice) toast(r.notice, 'info')
      if (r.status === 'cancelled' || r.status === 'expired') {
        if (r._id === rideIdRef.current) {
          setRide(null)
         
        }
        return
      }
      setRide(r)
      if (r.status === 'completed') loadStats()
    }
    const onReleased = () => {
      setRide(null)
     
    }
    socket.on('ride:offer', onOffer)
    socket.on('ride:offer-withdrawn', onWithdrawn)
    socket.on('ride:update', onUpdate)
    socket.on('ride:released', onReleased)
    socket.on('connect', loadActive)
    return () => {
      socket.off('ride:offer', onOffer)
      socket.off('ride:offer-withdrawn', onWithdrawn)
      socket.off('ride:update', onUpdate)
      socket.off('ride:released', onReleased)
      socket.off('connect', loadActive)
    }
  }, [socket, toast, loadStats, loadActive])

  // ----- stream my GPS to riders (throttled, with a heartbeat) -----
  const lastEmit = useRef(0)
  const latest = useRef(null)
  latest.current = myPos
  useEffect(() => {
    if (!socket || !connected || !online || !myPos) return
    const now = Date.now()
    if (now - lastEmit.current < 1200) return
    lastEmit.current = now
    socket.emit('captain:location', { lat: myPos.lat, lng: myPos.lng, heading: myPos.heading || 0, speed: myPos.speed || 0 })
  }, [socket, connected, online, myPos])
  useEffect(() => {
    if (!socket || !online) return undefined
    const id = setInterval(() => {
      const p = latest.current
      if (p && socket.connected) socket.emit('captain:location', { lat: p.lat, lng: p.lng, heading: p.heading || 0, speed: p.speed || 0 })
    }, 10000)
    return () => clearInterval(id)
  }, [socket, online])

  // The server marks a captain offline if their socket stays gone for 30s. When the connection
  // returns, re-assert "online" so ride offers keep flowing and the toggle never lies.
  useEffect(() => {
    if (!socket || !connected || !online) return
    const p = latest.current
    api
      .patch('/captains/status', p ? { online: true, lat: p.lat, lng: p.lng } : { online: true })
      .catch(() => {})
  }, [socket, connected, online])

  // ----- demand heat-zones -----
  useEffect(() => {
    if (!online || ride || !pos) {
      setZones([])
      return undefined
    }
    let alive = true
    const run = () => api.get('/captains/demand', { params: { lat: pos.lat, lng: pos.lng } }).then((r) => alive && setZones(r.data.zones)).catch(() => {})
    run()
    const id = setInterval(run, 60000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [online, ride, pos?.lat?.toFixed(2), pos?.lng?.toFixed(2)]) // eslint-disable-line react-hooks/exhaustive-deps

  // ----- actions -----
  const toggleOnline = async () => {
    if (!online && !pos) return toast('Waiting for your location…', 'info')
    setToggling(true)
    try {
      const body = online ? { online: false } : { online: true, lat: pos.lat, lng: pos.lng }
      await api.patch('/captains/status', body)
      setOnline(!online)
      if (online) setOffers([])
      toast(online ? 'You are offline' : 'You are online. Requests will appear here.', online ? 'info' : 'success')
    } catch (e) {
      toast(errMsg(e), 'error')
    } finally {
      setToggling(false)
    }
  }

  const accept = async (offer) => {
    setAccepting(true)
    try {
      const { data } = await api.post(`/rides/${offer._id}/accept`)
      setRide(data.ride)
      setOffers([])
      setRated(false)
      setStars(0)
    } catch (e) {
      toast(errMsg(e), 'error')
      setOffers((prev) => prev.filter((o) => o._id !== offer._id))
    } finally {
      setAccepting(false)
    }
  }

  const skip = (offer, expired) => {
    dismissed.current.add(offer._id)
    setOffers((prev) => prev.filter((o) => o._id !== offer._id))
    if (!expired) api.post(`/rides/${offer._id}/skip`).catch(() => {})
  }

  const rateRider = async () => {
    if (!stars) return toast('Choose a rating first', 'error')
    try {
      await api.post(`/rides/${ride._id}/rate`, { stars })
      setRated(true)
      toast('Thanks for rating!', 'success')
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  const backOnline = () => {
    setRide(null)

    loadStats()
  }

  const eta = live ? etaMinutes(myPos, ride.status === 'ongoing' ? ride.destination : ride.pickup, myPos?.speed) : null
  const mapRoute =
    ride?.status === 'accepted'
      ? approach?.coordinates
      : ride?.status === 'ongoing' || ride?.status === 'arrived'
        ? ride?.route
        : null
  const fitKey = [ride?._id, ride?.status, approach?.coordinates?.length, online].join('|')
  const offer = offers[0]
  const driverMarker = useMemo(
    () => (myPos ? { lat: myPos.lat, lng: myPos.lng, heading: myPos.heading || 0 } : null),
    [myPos]
  )

  if (booting) return <FullScreenLoader label="Loading your dashboard…" />

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-bg">
      {/* MAP LAYER — isolated so Leaflet's z-indexes can't escape */}
      <div className="absolute inset-0 z-0 isolate">
        <MapView
          pickup={live ? ride.pickup : offer?.pickup}
          destination={live ? ride.destination : offer?.destination}
          driver={driverMarker}
          route={mapRoute}
          zones={online && !ride && showZones ? zones : null}
          padding={padding}
          fitKey={fitKey + (offer ? offer._id : '')}
          focus={focus}
          follow={!!live}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-4 safe-t">
        <IconButton
          icon="ri-menu-line"
          label="Open menu"
          onClick={() => setMenu(true)}
          className="pointer-events-auto"
        />
        <button
          onClick={toggleOnline}
          disabled={toggling || !!ride}
          aria-pressed={online}
          className={`pointer-events-auto flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-bold shadow-card transition active:scale-95 disabled:opacity-70 ${
            online ? 'border-transparent bg-brand text-brand-ink' : 'glass border-line text-ink'
          }`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${online ? 'bg-success' : 'bg-muted'} ${
              online ? 'animate-pulse' : ''
            }`}
          />
          {online ? 'Online' : 'Offline'}
        </button>
        <div className="pointer-events-auto flex items-center gap-2">
          <Link
            to="/earnings"
            className="glass flex h-11 items-center gap-1.5 rounded-full border border-line px-4 text-sm font-bold shadow-card"
          >
            <i className="ri-money-rupee-circle-fill text-success" aria-hidden="true" />
            {inr(stats?.today?.earnings || 0)}
          </Link>
          {pos && (
            <IconButton
              icon="ri-crosshair-2-line"
              label="My location"
              onClick={() => setFocus({ lat: myPos.lat, lng: myPos.lng, zoom: 15 })}
              className="hidden sm:grid"
            />
          )}
        </div>
      </div>

      {!ride && !offer && (
        <Sheet maxH="max-h-[70dvh]">
          {online ? (
            <div className="text-center">
              <div className="relative mx-auto my-3 grid h-24 w-24 place-items-center">
                {[0, 0.8].map((d) => (
                  <span
                    key={d}
                    className="absolute inset-0 rounded-full border-2 border-accent"
                    style={{ animation: `radar 2.4s ease-out ${d}s infinite` }}
                  />
                ))}
                <span className="grid h-14 w-14 place-items-center rounded-full bg-accent text-2xl text-accent-ink">
                  <i className="ri-steering-2-fill" aria-hidden="true" />
                </span>
              </div>
              <h2 className="text-xl font-extrabold">You are online</h2>
              <p className="mt-1 text-sm text-muted">Looking for ride requests near you…</p>
              {pos?.fallback && (
  <p className="mt-2 rounded-xl bg-brand/20 px-3 py-2 text-xs font-semibold text-ink">
    {geoError || 'Using a default location'}. Enable GPS for accurate requests.
  </p>
)}
              {!connected && <p className="mt-2 text-xs font-semibold text-danger">Reconnecting to the server…</p>}
              <label className="mt-4 flex items-center justify-between rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold">
                <span>
                  <i className="ri-fire-fill text-accent" aria-hidden="true" /> Show high-demand zones
                </span>
                <input
                  type="checkbox"
                  checked={showZones}
                  onChange={(e) => setShowZones(e.target.checked)}
                  className="h-5 w-5 accent-[#DF6951]"
                />
              </label>
              
              <Button variant="soft" onClick={toggleOnline} loading={toggling} className="mt-3 w-full">
                Go offline
              </Button>
            </div>
          ) : (
            <div>
              <div className="mb-4 flex items-center gap-3">
                <Avatar person={account} size={52} tone="bg-accent text-accent-ink" />
                <div>
                  <p className="text-sm text-muted">Welcome back,</p>
                  <p className="text-xl font-extrabold">{account?.fullname?.firstname}</p>
                </div>
              </div>
              <div className="mb-4 grid grid-cols-3 gap-2 text-center">
                {[
                  ['Today', inr(stats?.today?.earnings || 0)],
                  ['Trips', stats?.today?.trips ?? 0],
                  ['Rating', stats?.rating ?? 'New'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-surface-2 py-3">
                    <p className="text-lg font-extrabold">{v}</p>
                    <p className="text-xs text-muted">{k}</p>
                  </div>
                ))}
              </div>
              <Button variant="accent" onClick={toggleOnline} loading={toggling} className="w-full text-lg">
                <i className="ri-flashlight-fill" aria-hidden="true" /> Go online
              </Button>
              <p className="mt-2 text-center text-xs text-muted">
                {account?.vehicle?.color} {account?.vehicle?.model} · {account?.vehicle?.plate}
              </p>
            </div>
          )}
        </Sheet>
      )}

      {!ride && offer && (
        <Sheet maxH="max-h-[90dvh]">
          <OfferCard offer={offer} onAccept={accept} onSkip={skip} accepting={accepting} />
          {offers.length > 1 && (
            <p className="mt-2 text-center text-xs text-muted">
              +{offers.length - 1} more request{offers.length > 2 ? 's' : ''} waiting
            </p>
          )}
        </Sheet>
      )}

      {live && (
        <Sheet>
          <TripPanel
            ride={ride}
            eta={eta}
            unread={chat.unread}
            onChat={() => setChatOpen(true)}
            onSafety={() => setSafetyOpen(true)}
            onRide={setRide}
          />
        </Sheet>
      )}

      {ride?.status === 'completed' && (
        <Sheet>
          <div className="text-center">
            <div className="mx-auto mb-2 grid h-16 w-16 animate-pop place-items-center rounded-full bg-success/15 text-4xl text-success">
              <i className="ri-check-double-line" aria-hidden="true" />
            </div>
            <h2 className="text-2xl font-extrabold">Ride completed</h2>
            <p className="mt-2 text-5xl font-extrabold">{inr(ride.earning)}</p>
            <p className="text-sm text-muted">
              earned · {km(ride.distance)} trip{' '}
              {ride.paymentMethod === 'cash' ? `· collect ${inr(ride.fare)} cash` : '· paid by wallet'}
            </p>
            {!rated && !ride.ratingByCaptain ? (
              <div className="mt-4 border-t border-line pt-4">
                <p className="mb-2 font-bold">Rate {ride.user?.fullname?.firstname}</p>
                <StarInput value={stars} onChange={setStars} />
                <Button variant="soft" onClick={rateRider} className="mt-3 w-full">
                  Submit rating
                </Button>
              </div>
            ) : null}
            <Button variant="accent" onClick={backOnline} className="mt-4 w-full text-lg">
              Back to requests
            </Button>
          </div>
        </Sheet>
      )}

      <AppMenu open={menu} onClose={() => setMenu(false)} />
      {live && (
        <ChatModal
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          chat={chat}
          role="captain"
          partnerName={ride.user?.fullname?.firstname}
        />
      )}
      {ride && (
        <SafetyModal
          open={safetyOpen}
          onClose={() => setSafetyOpen(false)}
          ride={ride}
          role="captain"
          position={myPos}
        />
      )}
    </div>
  )
}