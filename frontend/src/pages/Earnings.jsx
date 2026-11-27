import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, errMsg } from '../lib/api'
import PageShell from '../components/PageShell'
import { ErrorState, Skeleton, Stars } from '../components/ui'
import { inr } from '../lib/format'

export default function Earnings() {
  const [d, setD] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setError('')
    api.get('/captains/earnings').then((r) => setD(r.data)).catch((e) => setError(errMsg(e)))
  }, [])
  useEffect(() => {
    load()
  }, [load])

  const max = d ? Math.max(1, ...d.series.map((s) => s.earnings)) : 1

  return (
    <PageShell title="Earnings">
      {error && <ErrorState message={error} onRetry={load} />}
      {!d && !error && <div className="space-y-3" aria-busy="true"><Skeleton className="h-40" /><Skeleton className="h-64" /></div>}
      {d && (
        <>
          <div className="relative overflow-hidden rounded-[28px] bg-panel p-7 text-white shadow-sheet">
            <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-brand/25 blur-2xl" aria-hidden="true" />
            <p className="relative text-sm font-semibold text-white/70">Today</p>
            <p className="relative font-display text-5xl font-bold text-brand">{inr(d.today.earnings)}</p>
            <p className="relative mt-1 text-sm text-white/70">{d.today.trips} trip{d.today.trips === 1 ? '' : 's'} completed</p>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[['This week', inr(d.week.earnings)], ['All time', inr(d.total.earnings)], ['Trips', d.total.trips]].map(([k, v]) => (
              <div key={k} className="rounded-2xl border border-line bg-surface p-3 shadow-card"><p className="font-display text-lg font-bold">{v}</p><p className="text-xs text-muted">{k}</p></div>
            ))}
          </div>

          <section className="mt-4 rounded-3xl border border-line bg-surface p-5 shadow-card">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg">Last 7 days</h2><Stars value={d.rating} /></div>
            <div className="flex h-48 items-end gap-2 sm:gap-3" role="img" aria-label={`Earnings for the last 7 days: ${d.series.map((s) => `${s.label} ${Math.round(s.earnings)} rupees`).join(', ')}`}>
              {d.series.map((s, i) => (
                <div key={s.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[10px] font-bold text-muted">{s.earnings ? Math.round(s.earnings) : ''}</span>
                  <div className={`w-full rounded-t-xl transition-all duration-700 ${i === d.series.length - 1 ? 'bg-accent' : 'bg-brand'}`} style={{ height: `${Math.max(3, (s.earnings / max) * 78)}%` }} />
                  <span className="text-xs font-semibold text-muted">{s.label}</span>
                </div>
              ))}
            </div>
          </section>

          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-cream p-4 text-sm"><i className="ri-information-line mt-0.5" aria-hidden="true" /><span>You keep 85% of every fare and 100% of tips. <Link to="/history" className="font-bold text-emph underline-offset-4 hover:underline">View trips</Link></span></p>
        </>
      )}
    </PageShell>
  )
}
