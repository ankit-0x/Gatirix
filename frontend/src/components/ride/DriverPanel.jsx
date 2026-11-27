import { Avatar, Button, Stars } from '../ui'
import { inr, fullName, shortAddress } from '../../lib/format'
import { VEHICLE_META } from '../../lib/constants'

export default function DriverPanel({ ride, eta, unread, onChat, onSafety, onSplit, onCancel, onShare, cancelling }) {
  const c = ride.captain
  const status = ride.status
  const meta = VEHICLE_META[ride.vehicleType]
  const headline =
    status === 'accepted' ? (eta ? `Captain arrives in ~${eta} min` : 'Captain is on the way') : status === 'arrived' ? 'Your captain has arrived' : eta ? `Reaching destination in ~${eta} min` : 'You are on your way'

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold leading-tight">{headline}</h2>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${status === 'ongoing' ? 'bg-success/15 text-success' : 'bg-brand/20 text-emph'}`}>
          {status === 'ongoing' ? 'On trip' : status === 'arrived' ? 'Arrived' : 'En route'}
        </span>
      </div>

      {(status === 'accepted' || status === 'arrived') && ride.otp && (
        <div className="mb-4 flex items-center justify-between rounded-2xl bg-accent p-4 text-accent-ink">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide opacity-70">Share this OTP to start</p>
            <p className="text-xs opacity-70">Only with your captain, at pickup</p>
          </div>
          <div className="flex gap-1.5" aria-label={`OTP ${ride.otp.split('').join(' ')}`}>
            {ride.otp.split('').map((d, i) => (
              <span key={i} className="grid h-11 w-9 place-items-center rounded-lg bg-white/70 text-2xl font-extrabold">{d}</span>
            ))}
          </div>
        </div>
      )}

      {c && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
          <Avatar person={c} size={52} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-extrabold">{fullName(c)}</p>
            <div className="flex items-center gap-2 text-sm text-muted">
              <Stars value={c.rating} />
            </div>
            <p className="truncate text-sm text-muted">{c.vehicle?.color} {c.vehicle?.model}</p>
          </div>
          <div className="text-right">
            <p className="rounded-lg border-2 border-ink px-2 py-1 text-sm font-extrabold tracking-wider">{c.vehicle?.plate}</p>
            <p className="mt-1 text-xs text-muted"><i className={meta.icon} aria-hidden="true" /> {meta.tagline.split(' ')[0]}</p>
          </div>
        </div>
      )}

      <div className="mb-4 grid grid-cols-4 gap-2 text-center text-xs font-bold">
        {c?.phone ? (
          <a href={`tel:${c.phone}`} className="rounded-2xl bg-surface-2 py-3"><i className="ri-phone-fill block text-xl text-success" aria-hidden="true" />Call</a>
        ) : (
          <button disabled className="rounded-2xl bg-surface-2 py-3 opacity-40"><i className="ri-phone-fill block text-xl" aria-hidden="true" />Call</button>
        )}
        <button onClick={onChat} className="relative rounded-2xl bg-surface-2 py-3">
          <i className="ri-chat-3-fill block text-xl text-emph" aria-hidden="true" />Chat
          {unread > 0 && <span className="absolute right-3 top-2 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[10px] text-white">{unread}</span>}
        </button>
        <button onClick={onShare} className="rounded-2xl bg-surface-2 py-3"><i className="ri-share-forward-fill block text-xl text-sky" aria-hidden="true" />Share</button>
        <button onClick={onSafety} className="rounded-2xl bg-danger/10 py-3 text-danger"><i className="ri-shield-check-fill block text-xl" aria-hidden="true" />Safety</button>
      </div>

      <div className="space-y-2 rounded-2xl bg-surface-2 p-4 text-sm">
        <p className="flex gap-2"><i className="ri-map-pin-fill text-ink" aria-hidden="true" /><span className="font-semibold">{shortAddress(ride.pickup.address)}</span></p>
        <p className="flex gap-2"><i className="ri-stop-fill" aria-hidden="true" /><span className="font-semibold">{shortAddress(ride.destination.address)}</span></p>
        <div className="flex items-center justify-between border-t border-line pt-2">
          <span className="text-muted">{ride.paymentMethod === 'wallet' ? 'Wallet' : 'Cash'}{ride.discount > 0 ? ` · ${ride.promoCode} applied` : ''}</span>
          <span className="flex items-center gap-3">
            <button onClick={onSplit} className="text-xs font-bold text-emph">Split fare</button>
            <b className="text-base">{inr(ride.fare)}</b>
          </span>
        </div>
      </div>

      {status !== 'ongoing' && (
        <Button variant="danger" onClick={onCancel} loading={cancelling} className="mt-3 w-full">Cancel ride</Button>
      )}
    </div>
  )
}
