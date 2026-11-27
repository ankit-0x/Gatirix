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
import { useConfig } from '../hooks/useConfig'
import { etaMinutes } from '../lib/geo'
import { inr } from '../lib/format'
import MapView from '../components/MapView'
import AppMenu from '../components/AppMenu'
import { Button, FullScreenLoader, IconButton, Modal, Sheet } from '../components/ui'
import LocationField from '../components/ride/LocationField'
import ChooseRide from '../components/ride/ChooseRide'
import SearchingPanel from '../components/ride/SearchingPanel'
import DriverPanel from '../components/ride/DriverPanel'
import CompletePanel from '../components/ride/CompletePanel'
import ChatModal from '../components/ride/ChatModal'
import SafetyModal from '../components/ride/SafetyModal'
import SplitFare from '../components/ride/SplitFare'

const LIVE = ['accepted', 'arrived', 'ongoing']

export default function Home() {
  const { account, refresh } = useAuth()
  const { socket } = useSocket()
  const toast = useToast()
  const config = useConfig()
  const padding = useSheetPadding()
  const { pos, error: geoError } = useGeolocation()

  const [ride, setRide] = useState(null)
  const [booting, setBooting] = useState(true)
  const [driverLoc, setDriverLoc] = useState(null)

  const [pickup, setPickup] = useState(null)
  const [destination, setDestination] = useState(null)
  const [step, setStep] = useState('plan')
  const [quote, setQuote] = useState(null)
  const [quoting, setQuoting] = useState(false)
  const [quoteError, setQuoteError] = useState('')
  const [vehicle, setVehicle] = useState('car')
  const [payment, setPayment] = useState('cash')
  const [promoText, setPromoText] = useState('')
  const [promoApplied, setPromoApplied] = useState('')
  const [prefs, setPrefs] = useState([])
  const [booking, setBooking] = useState(false)

  const [menu, setMenu] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const [safetyOpen, setSafetyOpen] = useState(false)
  const [splitOpen, setSplitOpen] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [focus, setFocus] = useState(null)

  const rideIdRef = useRef(null)
  rideIdRef.current = ride?._id
  const chat = useChat(ride && LIVE.includes(ride.status) ? ride._id : null, 'user', chatOpen)

  // ---------- restore / sync the active ride ----------
  const syncActive = useCallback(async () => {
    try {
      const { data } = await api.get('/rides/active')
      setRide(data.ride)
    } catch {
      /* keep what we have */
    } finally {
      setBooting(false)
    }
  }, [])

  useEffect(() => {
    syncActive()
  }, [syncActive])

  useEffect(() => {
    if (!socket) return undefined
    const onUpdate = (r) => {
      if (r.notice) toast(r.notice, 'info')
      if (r.status === 'cancelled' || r.status === 'expired') {
        if (!r.notice && r.status === 'cancelled') toast('Ride cancelled', 'info')
        setRide(null)
        setStep('plan')
        refresh().catch(() => {})
        return
      }
      setRide(r)
      if (r.status === 'accepted' && rideIdRef.current !== r._id) toast('Captain found! 🎉', 'success')
      if (r.status === 'completed') refresh().catch(() => {})
    }
    const onLoc = (l) => {
      if (l.rideId === rideIdRef.current) setDriverLoc(l)
    }
    socket.on('ride:update', onUpdate)
    socket.on('captain:location', onLoc)
    socket.on('connect', syncActive)
    return () => {
      socket.off('ride:update', onUpdate)
      socket.off('captain:location', onLoc)
      socket.off('connect', syncActive)
    }
  }, [socket, toast, refresh, syncActive])

  useEffect(() => {
    setDriverLoc(null)
  }, [ride?._id])

  // ---------- default pickup = where I am ----------
  const locateMe = useCallback(async () => {
    if (!pos) return
    setFocus({ lat: pos.lat, lng: pos.lng, zoom: 15 })
    try {
      const { data } = await api.get('/maps/reverse', { params: { lat: pos.lat, lng: pos.lng } })
      setPickup({ address: data.label, lat: pos.lat, lng: pos.lng, current: true })
    } catch {
      setPickup({ address: 'My location', lat: pos.lat, lng: pos.lng, current: true })
    }
  }, [pos])

  const didInit = useRef(false)
  useEffect(() => {
    if (pos && !didInit.current && !pickup) {
      didInit.current = true
      locateMe()
    }
  }, [pos, pickup, locateMe])

  // ---------- fare quote ----------
  useEffect(() => {
    if (step !== 'choose' || !pickup || !destination) return undefined
    let alive = true
    setQuoting(true)
    setQuoteError('')
    api
      .post('/rides/quote', { pickup, destination, promoCode: promoApplied })
      .then(({ data }) => {
        if (!alive) return
        setQuote(data)
        if (data.promoError) toast(data.promoError, 'error')
        setVehicle((v) => (data.fares[v]?.available ? v : Object.values(data.fares).find((f) => f.available)?.type || v))
      })
      .catch((e) => alive && setQuoteError(errMsg(e)))
      .finally(() => alive && setQuoting(false))
    return () => {
      alive = false
    }
  }, [step, pickup, destination, promoApplied, toast])

  // never leave "wallet" selected when the balance cannot cover the chosen fare
  const chosenTotal = quote?.fares?.[vehicle]?.total
  const walletShort = chosenTotal != null && (account?.walletBalance || 0) < chosenTotal
  useEffect(() => {
    if (walletShort) setPayment((p) => (p === 'wallet' ? 'cash' : p))
  }, [walletShort])

  const applyPromo = (code) => {
    const next = (typeof code === 'string' ? code : promoText).trim().toUpperCase()
    if (!next) return toast('Enter a promo code first', 'info')
    setPromoText(next)
    setPromoApplied(next)
  }

  const goChoose = () => {
    if (!pickup || !destination) return toast('Choose pickup and destination', 'info')
    if (Math.abs(pickup.lat - destination.lat) < 0.001 && Math.abs(pickup.lng - destination.lng) < 0.001) return toast('Pickup and destination are the same place', 'error')
    setQuote(null)
    setStep('choose')
  }

  const book = async () => {
    setBooking(true)
    try {
      const { data } = await api.post('/rides', {
        pickup: { address: pickup.address, lat: pickup.lat, lng: pickup.lng },
        destination,
        vehicleType: vehicle,
        paymentMethod: payment,
        promoCode: quote?.promo?.code || '',
        preferences: prefs,
      })
      setRide(data.ride)
    } catch (e) {
      toast(errMsg(e), 'error')
      if (e.response?.status === 409) syncActive()
    } finally {
      setBooking(false)
    }
  }

  const cancel = async () => {
    setCancelling(true)
    try {
      await api.post(`/rides/${ride._id}/cancel`, { reason: 'Cancelled by rider' })
      setConfirmCancel(false)
    } catch (e) {
      toast(errMsg(e), 'error')
      setConfirmCancel(false)
      syncActive()
    } finally {
      setCancelling(false)
    }
  }

  const finish = () => {
    setRide(null)
    setDestination(null)
    setQuote(null)
    setPromoApplied('')
    setPromoText('')
    setPrefs([])
    setStep('plan')
  }

  // ---------- what the map shows ----------
  const driverPos = useMemo(() => {
    if (driverLoc) return { lat: driverLoc.lat, lng: driverLoc.lng, heading: driverLoc.heading, speed: driverLoc.speed }
    const l = ride?.captain?.location
    return l ? { lat: l.lat, lng: l.lng, heading: ride.captain.heading || 0 } : null
  }, [driverLoc, ride])

  const approach = useRoute(driverPos, ride?.pickup, { enabled: ride?.status === 'accepted' || ride?.status === 'arrived', refreshMs: 25000 })

  const live = ride && LIVE.includes(ride.status)
  let mapRoute = null
  if (!ride && step === 'choose') mapRoute = quote?.route
  else if (ride?.status === 'accepted' || ride?.status === 'arrived') mapRoute = approach?.coordinates
  else if (ride?.status === 'ongoing' || ride?.status === 'searching') mapRoute = ride.route

  const eta = live
    ? etaMinutes(driverPos, ride.status === 'ongoing' ? ride.destination : ride.pickup, driverPos?.speed)
    : null

  const fitKey = [ride?._id, ride?.status, step, quote?.route?.length, approach?.coordinates?.length, !!destination].join('|')
  const showDest = !!(ride ? ride.destination : destination)
  const mapPickup = ride ? ride.pickup : pickup
  const mapDest = ride ? ride.destination : destination

  if (booting) return <FullScreenLoader label="Getting things ready…" />

  const saved = account?.savedPlaces || []

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-bg">
      {/* MAP LAYER — isolated so Leaflet's z-indexes can't escape */}
      <div className="absolute inset-0 z-0 isolate">
        <MapView
          pickup={mapPickup}
          destination={showDest ? mapDest : null}
          me={!ride && pos && !pos.fallback ? pos : null}
          driver={live ? driverPos : null}
          route={mapRoute}
          padding={padding}
          fitKey={fitKey}
          focus={focus}
          follow={ride?.status === 'ongoing' || ride?.status === 'accepted'}
          pulsePickup={ride?.status === 'searching'}
        />
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 safe-t">
        <IconButton icon="ri-menu-line" label="Open menu" onClick={() => setMenu(true)} className="pointer-events-auto" />
        <div className="pointer-events-auto flex items-center gap-2">
          <Link to="/wallet" className="glass flex h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-bold shadow-card">
            <i className="ri-wallet-3-fill text-emph" aria-hidden="true" />
            {inr(account?.walletBalance)}
          </Link>
          {!ride && <IconButton icon="ri-crosshair-2-line" label="My location" onClick={locateMe} />}
        </div>
      </div>

      {geoError && !ride && pos?.fallback && (
        <p role="status" className="glass absolute left-1/2 top-[7.25rem] z-20 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-line px-4 py-2 text-center text-xs font-semibold shadow-card">
          {geoError}. Showing a default area; search your pickup below.
        </p>
      )}

      {!ride && step === 'plan' && (
        <Sheet maxH="max-h-[88dvh]">
          <p className="text-sm font-semibold text-emph">Hi {account?.fullname?.firstname} 👋</p>
          <h1 className="mb-4 text-3xl">Where to?</h1>
          <div className="space-y-2">
            <LocationField
              icon="ri-checkbox-blank-circle-fill"
              iconClass="text-ink text-xs"
              placeholder="Pickup location"
              value={pickup}
              onSelect={setPickup}
              near={pos}
              savedPlaces={saved}
              onUseCurrent={pos ? locateMe : null}
            />
            <LocationField
              icon="ri-stop-fill"
              iconClass="text-accent"
              placeholder="Where are you going?"
              value={destination}
              onSelect={setDestination}
              near={pickup || pos}
              savedPlaces={saved}
            />
          </div>
          {saved.length > 0 && (
            <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
              {saved.map((p) => (
                <button
                  key={p._id}
                  onClick={() => setDestination({ address: p.address, lat: p.lat, lng: p.lng })}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-surface-2 px-3.5 py-2 text-sm font-semibold"
                >
                  <i
                    className={
                      /home/i.test(p.label)
                        ? 'ri-home-4-fill text-emph'
                        : /work|office/i.test(p.label)
                          ? 'ri-briefcase-fill text-emph'
                          : 'ri-bookmark-fill text-emph'
                    }
                  />
                  {p.label}
                </button>
              ))}
            </div>
          )}
          <Button onClick={goChoose} disabled={!pickup || !destination} className="mt-4 w-full text-lg">
            See ride options
          </Button>
        </Sheet>
      )}

      {!ride && step === 'choose' && pickup && destination && (
        <Sheet maxH="max-h-[90dvh]">
          <ChooseRide
            pickup={pickup}
            destination={destination}
            quote={quote}
            loading={quoting}
            error={quoteError}
            vehicle={vehicle}
            setVehicle={setVehicle}
            payment={payment}
            setPayment={setPayment}
            promoText={promoText}
            setPromoText={setPromoText}
            onApplyPromo={applyPromo}
            prefs={prefs}
            setPrefs={setPrefs}
            walletBalance={account?.walletBalance || 0}
            onBook={book}
            booking={booking}
            onBack={() => setStep('plan')}
            promos={config?.promos}
          />
        </Sheet>
      )}

      {ride?.status === 'searching' && (
        <Sheet>
          <SearchingPanel ride={ride} onCancel={() => setConfirmCancel(true)} cancelling={cancelling} />
        </Sheet>
      )}

      {live && (
        <Sheet>
          <DriverPanel
            ride={ride}
            eta={eta}
            unread={chat.unread}
            onChat={() => setChatOpen(true)}
            onSafety={() => setSafetyOpen(true)}
            onShare={() => setSafetyOpen(true)}
            onSplit={() => setSplitOpen(true)}
            onCancel={() => setConfirmCancel(true)}
            cancelling={cancelling}
          />
        </Sheet>
      )}

      {ride?.status === 'completed' && (
        <Sheet maxH="max-h-[92dvh]">
          <CompletePanel ride={ride} onDone={finish} onSplit={() => setSplitOpen(true)} />
        </Sheet>
      )}

      <AppMenu open={menu} onClose={() => setMenu(false)} />
      {live && (
        <ChatModal
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          chat={chat}
          role="user"
          partnerName={ride.captain?.fullname?.firstname}
        />
      )}
      {ride && <SafetyModal open={safetyOpen} onClose={() => setSafetyOpen(false)} ride={ride} role="user" position={driverPos || pos} />}
      {ride && <SplitFare open={splitOpen} onClose={() => setSplitOpen(false)} fare={ride.fare} />}

      <Modal open={confirmCancel} onClose={() => setConfirmCancel(false)} title="Cancel this ride?">
        <p className="mb-4 text-sm text-muted">
          {ride && ride.status !== 'searching'
            ? 'Your captain is already on the way. If you cancel more than 2 minutes after they accepted, a ₹25 cancellation fee may be charged to your wallet.'
            : 'We will stop looking for a captain.'}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="soft" onClick={() => setConfirmCancel(false)}>
            Keep ride
          </Button>
          <Button variant="danger" onClick={cancel} loading={cancelling}>
            Yes, cancel
          </Button>
        </div>
      </Modal>
    </div>
  )
}