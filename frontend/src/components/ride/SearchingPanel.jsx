import { useEffect, useState } from 'react'
import { Button } from '../ui'
import { inr, km, shortAddress } from '../../lib/format'
import { VEHICLE_META } from '../../lib/constants'

export default function SearchingPanel({ ride, onCancel, cancelling }) {
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    const t0 = new Date(ride.createdAt).getTime()
    const tick = () => setSecs(Math.max(0, Math.floor((Date.now() - t0) / 1000)))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [ride.createdAt, ride._id])
  const meta = VEHICLE_META[ride.vehicleType]

  return (
    <div className="text-center">
      <div className="relative mx-auto my-4 grid h-36 w-36 place-items-center">
        {[0, 0.6, 1.2].map((d) => (
          <span key={d} className="absolute inset-0 rounded-full border-2 border-brand/60" style={{ animation: `radar 2.4s ease-out ${d}s infinite` }} />
        ))}
        <span className="grid h-16 w-16 place-items-center rounded-full text-3xl shadow-lg" style={{ background: meta.bg, color: meta.fg }}>
          <i className={meta.icon} aria-hidden="true" />
        </span>
      </div>
      <h2 className="text-2xl font-extrabold">Finding your captain…</h2>
      <p className="mt-1 text-sm text-muted">Contacting nearby captains · {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</p>
      {ride.surgeMultiplier > 1 && <p className="mt-2 inline-block rounded-full bg-brand/20 px-3 py-1 text-xs font-bold text-ink">{ride.surgeMultiplier}x demand pricing applied</p>}

      <div className="mt-5 space-y-2 rounded-2xl bg-surface-2 p-4 text-left text-sm">
        <p className="flex gap-2"><i className="ri-map-pin-fill text-ink" aria-hidden="true" /><span className="font-semibold">{shortAddress(ride.pickup.address)}</span></p>
        <p className="flex gap-2"><i className="ri-stop-fill text-ink" aria-hidden="true" /><span className="font-semibold">{shortAddress(ride.destination.address)}</span></p>
        <p className="flex justify-between border-t border-line pt-2 text-muted"><span>{km(ride.distance)} · {ride.paymentMethod === 'wallet' ? 'Wallet' : 'Cash'}</span><b className="text-ink">{inr(ride.fare)}</b></p>
      </div>
      <Button variant="danger" onClick={onCancel} loading={cancelling} className="mt-4 w-full">Cancel request</Button>
    </div>
  )
}
