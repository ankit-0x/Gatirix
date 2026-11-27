import { useState } from 'react'
import { Button, Chip, Spinner } from '../ui'
import FareBreakdown from './FareBreakdown'
import { inr, km, mins, shortAddress } from '../../lib/format'
import { VEHICLE_META, PREFERENCE_META } from '../../lib/constants'

export default function ChooseRide({ pickup, destination, quote, loading, error, vehicle, setVehicle, payment, setPayment, promoText, setPromoText, onApplyPromo, prefs, setPrefs, walletBalance, onBook, booking, onBack, promos = [] }) {
  const [details, setDetails] = useState(false)
  const selected = quote?.fares?.[vehicle]
  const walletOk = selected ? walletBalance >= selected.total : true
  const togglePref = (k) => setPrefs((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))

  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <button onClick={onBack} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full bg-surface-2 text-xl">
          <i className="ri-arrow-left-line" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h2 className="text-xl font-extrabold leading-tight">Choose a ride</h2>
          <p className="truncate text-xs text-muted">
            {shortAddress(pickup.address)} → {shortAddress(destination.address)}
          </p>
        </div>
      </div>

      {loading && !quote && (
        <div className="space-y-3 py-2">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton h-20" />)}
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-danger/10 p-4 text-sm font-semibold text-danger">
          {error}
        </div>
      )}

      {quote && (
        <>
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-muted">
            <i className="ri-route-line" aria-hidden="true" /> {km(quote.distance.value)} · {mins(quote.duration.value)}
            {quote.approx && <span className="rounded-full bg-brand/20 px-2 py-0.5 text-[11px] text-ink">estimated route</span>}
            {loading && <Spinner className="h-3 w-3" />}
          </p>

          {quote.surge.multiplier > 1 && (
            <div className="mb-3 flex items-start gap-2 rounded-2xl bg-brand/20 p-3 text-sm">
              <i className="ri-flashlight-fill text-lg text-brand" aria-hidden="true" />
              <p><b>{quote.surge.multiplier}x pricing</b> · {quote.surge.reason || 'High demand'}. Your fare is locked once you book.</p>
            </div>
          )}

          <ul className="space-y-2">
            {Object.values(quote.fares).map((f) => {
              const meta = VEHICLE_META[f.type]
              const active = vehicle === f.type
              return (
                <li key={f.type}>
                  <button
                    type="button"
                    disabled={!f.available}
                    onClick={() => setVehicle(f.type)}
                    aria-pressed={active}
                    className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[0.99] disabled:opacity-45 ${active ? 'border-brand bg-brand/15' : 'border-transparent bg-surface-2'}`}
                  >
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-2xl" style={{ background: meta.bg, color: meta.fg }}>
                      <i className={meta.icon} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 font-extrabold">
                        {f.name}
                        <span className="flex items-center gap-0.5 text-xs font-semibold text-muted"><i className="ri-user-3-fill" aria-hidden="true" />{f.capacity}</span>
                      </span>
                      <span className="block truncate text-xs text-muted">
                        {f.available ? `${f.etaMin} min away · ${meta.tagline}` : 'No captains nearby'}
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="block text-lg font-extrabold">{inr(f.total)}</span>
                      {f.breakdown.discount > 0 && <span className="block text-[11px] font-bold text-success">-{inr(f.breakdown.discount)} promo</span>}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>

          <button type="button" onClick={() => setDetails((d) => !d)} className="mt-3 flex w-full items-center justify-between rounded-xl px-1 py-2 text-sm font-bold text-emph">
            Fare details <i className={details ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'} aria-hidden="true" />
          </button>
          {details && selected && <div className="mb-3 animate-fade-in"><FareBreakdown b={selected.breakdown} /></div>}

          <p className="mb-2 mt-2 text-xs font-bold uppercase tracking-wide text-muted">Ride preferences</p>
          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {Object.entries(PREFERENCE_META).map(([k, m]) => (
              <Chip key={k} icon={m.icon} active={prefs.includes(k)} onClick={() => togglePref(k)}>{m.label}</Chip>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            <div className="flex flex-1 items-center gap-2 rounded-2xl bg-surface-2 px-3">
              <i className="ri-coupon-3-line text-muted" aria-hidden="true" />
              <input value={promoText} onChange={(e) => setPromoText(e.target.value.toUpperCase())} placeholder="Promo code" aria-label="Promo code" maxLength={20} className="h-12 min-w-0 flex-1 bg-transparent font-semibold uppercase outline-none placeholder:normal-case placeholder:font-medium placeholder:text-muted" />
            </div>
            <Button variant="soft" onClick={onApplyPromo} className="px-4">Apply</Button>
          </div>
          {quote.promo && <p className="mt-2 text-sm font-semibold text-success"><i className="ri-checkbox-circle-fill" aria-hidden="true" /> {quote.promo.code} applied · {quote.promo.description}</p>}
          {quote.promoError && <p className="mt-2 text-sm font-semibold text-danger">{quote.promoError}</p>}
          {!quote.promo && !quote.promoError && promos.length > 0 && (
            <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
              {promos.map((p) => (
                <button key={p.code} onClick={() => { setPromoText(p.code); onApplyPromo(p.code) }} className="whitespace-nowrap rounded-full border border-dashed border-emph/50 px-3 py-1 text-xs font-bold text-emph">{p.code}</button>
              ))}
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2">
            {[['cash', 'ri-money-rupee-circle-line', 'Cash'], ['wallet', 'ri-wallet-3-line', `Wallet · ${inr(walletBalance)}`]].map(([k, icon, label]) => (
              <button key={k} type="button" disabled={k === 'wallet' && !walletOk} onClick={() => setPayment(k)} aria-pressed={payment === k} className={`flex items-center justify-center gap-2 rounded-2xl border-2 px-3 py-3 text-sm font-bold transition disabled:opacity-40 ${payment === k ? 'border-brand bg-brand/15 text-emph' : 'border-transparent bg-surface-2'}`}>
                <i className={`${icon} text-lg`} /> <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
          {!walletOk && <p className="mt-1 text-xs text-muted">Wallet balance is lower than this fare. Add money from the Wallet page.</p>}

          <Button onClick={onBook} loading={booking} disabled={!selected?.available} className="mt-4 w-full text-lg">
            Book {selected?.name} · {selected ? inr(selected.total) : ''}
          </Button>
        </>
      )}
    </div>
  )
}
