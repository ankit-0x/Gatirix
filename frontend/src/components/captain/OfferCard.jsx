import { useEffect, useRef, useState } from 'react'
import { Avatar, Button, Stars } from '../ui'
import { inr, km, mins, shortAddress } from '../../lib/format'
import { PREFERENCE_META, VEHICLE_META } from '../../lib/constants'

const WINDOW = 30

export default function OfferCard({ offer, onAccept, onSkip, accepting }) {
  const [left, setLeft] = useState(WINDOW)
  const skippedRef = useRef(false)

  useEffect(() => {
    setLeft(WINDOW)
    skippedRef.current = false
    const id = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) {
          clearInterval(id)
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [offer._id])

  useEffect(() => {
    if (left <= 0 && !skippedRef.current) {
      skippedRef.current = true
      onSkip(offer, true)
    }
  }, [left]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="animate-pop">
      <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={left} aria-valuemax={WINDOW}>
        <div className="h-full rounded-full bg-accent transition-all duration-1000 ease-linear" style={{ width: `${(left / WINDOW) * 100}%` }} />
      </div>
      <div className="mb-3 flex items-center justify-between">
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-accent-ink"><i className={VEHICLE_META[offer.vehicleType]?.icon} aria-hidden="true" /> NEW REQUEST · {left}s</span>
        <span className="text-xs font-bold text-muted">{offer.paymentMethod === 'wallet' ? 'Wallet (prepaid)' : 'Cash'}</span>
      </div>
      <div className="mb-4 text-center">
        <p className="text-5xl font-extrabold">{inr(offer.earning)}</p>
        <p className="text-sm text-muted">your earning · fare {inr(offer.fare)}</p>
      </div>
      <div className="mb-3 flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
        <Avatar person={offer.rider} size={40} />
        <p className="flex-1 font-bold">{offer.rider?.fullname?.firstname || 'Rider'}</p>
        <Stars value={offer.rider?.rating} />
      </div>
      <div className="space-y-2 rounded-2xl bg-surface-2 p-4 text-sm">
        <p className="flex gap-2"><i className="ri-map-pin-fill text-ink" aria-hidden="true" /><span><b>{km(offer.pickupDistance)} away</b> · {shortAddress(offer.pickup.address)}</span></p>
        <p className="flex gap-2"><i className="ri-stop-fill" aria-hidden="true" /><span><b>{km(offer.distance)} · {mins(offer.duration)}</b> · {shortAddress(offer.destination.address)}</span></p>
      </div>
      {offer.preferences?.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {offer.preferences.map((p) => (
            <span key={p} className="rounded-full bg-brand/20 px-3 py-1 text-xs font-bold text-emph"><i className={PREFERENCE_META[p]?.icon} aria-hidden="true" /> {PREFERENCE_META[p]?.label}</span>
          ))}
        </div>
      )}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <Button variant="soft" onClick={() => onSkip(offer, false)} disabled={accepting}>Skip</Button>
        <Button variant="accent" onClick={() => onAccept(offer)} loading={accepting} className="col-span-2 text-lg">Accept</Button>
      </div>
    </div>
  )
}
