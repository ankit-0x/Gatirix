import { useCallback, useEffect, useState } from 'react'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'
import FareBreakdown from '../components/ride/FareBreakdown'
import { Badge, Button, EmptyState, ErrorState, Skeleton, Stars } from '../components/ui'
import { dateTime, fullName, grams, inr, km, mins, shortAddress } from '../lib/format'
import { STATUS_LABEL, VEHICLE_META } from '../lib/constants'

const TONE = { completed: 'success', cancelled: 'danger', expired: 'brand' }

export default function History() {
  const { role } = useAuth()
  const isCaptain = role === 'captain'
  const [rides, setRides] = useState([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null)

  const load = useCallback(async (p) => {
    setLoading(true)
    setError('')
    try {
      const { data } = await api.get('/rides/history', { params: { page: p, limit: 10 } })
      setRides((prev) => (p === 1 ? data.rides : [...prev, ...data.rides]))
      setPage(data.page)
      setPages(data.pages)
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load(1)
  }, [load])

  return (
    <PageShell title={isCaptain ? 'Completed trips' : 'My rides'}>
      {error && <ErrorState message={error} onRetry={() => load(1)} />}
      {loading && rides.length === 0 && !error && (
        <div className="space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-28" />)}</div>
      )}
      {!loading && !error && rides.length === 0 && (
        <EmptyState icon="ri-route-line" title="No rides yet" text={isCaptain ? 'Completed trips will show up here.' : 'Your past rides will appear here once you take your first trip.'} />
      )}

      <ul className="space-y-3">
        {rides.map((r) => {
          const expanded = open === r._id
          const other = isCaptain ? r.user : r.captain
          const meta = VEHICLE_META[r.vehicleType]
          return (
            <li key={r._id} className="overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
              <button type="button" onClick={() => setOpen(expanded ? null : r._id)} aria-expanded={expanded} className="flex w-full items-start gap-3 p-4 text-left">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-xl" style={{ background: meta?.bg, color: meta?.fg }} aria-hidden="true"><i className={meta?.icon} aria-hidden="true" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{shortAddress(r.destination.address)}</span>
                  <span className="block truncate text-xs text-muted">from {shortAddress(r.pickup.address)}</span>
                  <span className="mt-1 block text-xs text-muted">{dateTime(r.createdAt)}</span>
                </span>
                <span className="text-right">
                  <span className="block font-display text-lg font-bold">{r.status === 'completed' ? inr(isCaptain ? r.earning : r.fare) : '—'}</span>
                  <Badge tone={TONE[r.status]} className="mt-1">{STATUS_LABEL[r.status]}</Badge>
                </span>
              </button>
              {expanded && (
                <div className="animate-fade-in space-y-3 border-t border-line bg-surface-2/50 p-4 text-sm">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[[km(r.distance), 'Distance'], [mins(r.duration), 'Est. time'], [grams(r.co2Grams), 'CO₂e']].map(([v, l]) => (
                      <div key={l} className="rounded-xl bg-surface p-2"><p className="font-bold">{v}</p><p className="text-xs text-muted">{l}</p></div>
                    ))}
                  </div>
                  <p className="flex gap-2"><i className="ri-map-pin-fill text-ink" aria-hidden="true" />{r.pickup.address}</p>
                  <p className="flex gap-2"><i className="ri-stop-fill text-accent" aria-hidden="true" />{r.destination.address}</p>
                  {other?.fullname && (
                    <p className="flex items-center gap-2 text-muted"><i className="ri-user-3-line" aria-hidden="true" />{isCaptain ? 'Rider' : 'Captain'}: <b className="text-ink">{fullName(other)}</b> <Stars value={other.rating} /></p>
                  )}
                  {!isCaptain && r.status === 'completed' && <FareBreakdown b={r.fareBreakdown} />}
                  {isCaptain && r.status === 'completed' && (
                    <p className="rounded-xl bg-surface p-3">Fare {inr(r.fare)} · You earned <b>{inr(r.earning)}</b>{r.tip ? ` + ${inr(r.tip)} tip` : ''} · {r.paymentMethod}</p>
                  )}
                  {r.status === 'completed' && r.ratingByUser && (
                    <p className="text-muted">Rider rating: <Stars value={r.ratingByUser.stars} />{r.ratingByUser.comment ? ` “${r.ratingByUser.comment}”` : ''}</p>
                  )}
                  {r.cancelReason && r.status !== 'completed' && <p className="text-muted">Reason: {r.cancelReason}{r.cancellationFee ? ` · fee ${inr(r.cancellationFee)}` : ''}</p>}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {page < pages && !error && <Button variant="soft" onClick={() => load(page + 1)} loading={loading} className="mt-5 w-full">Load more</Button>}
    </PageShell>
  )
}
