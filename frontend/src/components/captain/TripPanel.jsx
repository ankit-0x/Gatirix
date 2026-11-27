import { useState } from 'react'
import { api, errMsg } from '../../lib/api'
import { Avatar, Button, Stars } from '../ui'
import { inr, km, fullName, shortAddress } from '../../lib/format'
import { PREFERENCE_META } from '../../lib/constants'
import { useToast } from '../../context/ToastContext'

const navLink = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`

export default function TripPanel({ ride, eta, unread, onChat, onSafety, onRide}) {
  const toast = useToast()
  const [busy, setBusy] = useState('')
  const [otp, setOtp] = useState('')
  const rider = ride.user
  const s = ride.status

  const call = async (key, path, body) => {
    setBusy(key)
    try {
      const { data } = await api.post(`/rides/${ride._id}/${path}`, body)
      onRide(data.ride)
      return true
    } catch (e) {
      toast(errMsg(e), 'error')
      return false
    } finally {
      setBusy('')
    }
  }

  const cancel = async () => {
    if (!window.confirm('Cancel this ride? The rider will be matched with another captain.')) return
    setBusy('cancel')
    try {
      await api.post(`/rides/${ride._id}/cancel`, { reason: 'Cancelled by captain' })
    } catch (e) {
      toast(errMsg(e), 'error')
    } finally {
      setBusy('')
    }
  }

  const target = s === 'ongoing' ? ride.destination : ride.pickup

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-xl font-extrabold leading-tight">
          {s === 'accepted' ? `Pick up ${rider?.fullname?.firstname || 'rider'}` : s === 'arrived' ? 'Waiting for rider' : 'Drop-off in progress'}
        </h2>
        {eta ? <span className="shrink-0 rounded-full bg-brand/20 px-3 py-1 text-xs font-bold text-emph">~{eta} min</span> : null}
      </div>

      <div className="mb-3 flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
        <Avatar person={rider} size={44} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-extrabold">{fullName(rider)}</p>
          <Stars value={rider?.rating} />
        </div>
        <button onClick={onChat} className="relative grid h-11 w-11 place-items-center rounded-full bg-brand/20 text-xl text-emph" aria-label="Chat with rider">
          <i className="ri-chat-3-fill" aria-hidden="true" />
          {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">{unread}</span>}
        </button>
        {rider?.phone ? <a href={`tel:${rider.phone}`} className="grid h-11 w-11 place-items-center rounded-full bg-success/15 text-xl text-success" aria-label="Call rider"><i className="ri-phone-fill" aria-hidden="true" /></a> : null}
      </div>

      <div className="mb-3 space-y-2 rounded-2xl bg-surface-2 p-4 text-sm">
        <p className="flex gap-2"><i className="ri-map-pin-fill text-ink" aria-hidden="true" /><span className="font-semibold">{shortAddress(ride.pickup.address)}</span></p>
        <p className="flex gap-2"><i className="ri-stop-fill" aria-hidden="true" /><span className="font-semibold">{shortAddress(ride.destination.address)}</span></p>
        <p className="flex justify-between border-t border-line pt-2 text-muted"><span>{km(ride.distance)} · {ride.paymentMethod === 'wallet' ? 'Prepaid' : 'Collect cash'}</span><b className="text-ink">{ride.paymentMethod === 'wallet' ? 'Paid' : inr(ride.fare)}</b></p>
      </div>

      {ride.preferences?.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {ride.preferences.map((p) => <span key={p} className="rounded-full bg-brand/20 px-3 py-1 text-xs font-bold text-emph"><i className={PREFERENCE_META[p]?.icon} aria-hidden="true" /> {PREFERENCE_META[p]?.label}</span>)}
        </div>
      )}

      {s === 'arrived' && (
        <div className="mb-3">
          <label htmlFor="otp" className="mb-1 block text-sm font-bold">Enter the rider’s 4-digit OTP</label>
          <input id="otp" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" autoComplete="one-time-code" placeholder="••••" className="h-14 w-full rounded-2xl bg-surface-2 text-center text-3xl font-extrabold tracking-[0.6em] outline-none focus:ring-2 focus:ring-brand" />
        </div>
      )}

      <div className="mb-3 grid grid-cols-2 gap-2 text-center text-xs font-bold">
  <a href={navLink(target)} target="_blank" rel="noreferrer" className="rounded-2xl bg-surface-2 py-3">
    <i className="ri-navigation-fill block text-xl text-sky" aria-hidden="true" />Navigate
  </a>
  <button onClick={onSafety} className="rounded-2xl bg-danger/10 py-3 text-danger">
    <i className="ri-shield-check-fill block text-xl" aria-hidden="true" />Safety
  </button>
</div>

      {s === 'accepted' && <Button variant="accent" onClick={() => call('arrived', 'arrived')} loading={busy === 'arrived'} className="w-full text-lg">I have arrived</Button>}
      {s === 'arrived' && <Button variant="accent" onClick={() => otp.length === 4 ? call('start', 'start', { otp }) : toast('Enter the 4-digit OTP', 'error')} loading={busy === 'start'} className="w-full text-lg">Start ride</Button>}
      {s === 'ongoing' && <Button variant="success" onClick={() => call('complete', 'complete')} loading={busy === 'complete'} className="w-full text-lg">Complete ride</Button>}
      {(s === 'accepted' || s === 'arrived') && <Button variant="danger" onClick={cancel} loading={busy === 'cancel'} className="mt-2 w-full">Cancel ride</Button>}
    </div>
  )
}
