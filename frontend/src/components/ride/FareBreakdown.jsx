import { inr } from '../../lib/format'

export default function FareBreakdown({ b }) {
  if (!b) return null
  const rows = [
    ['Base fare', b.base],
    ['Distance', b.distance],
    ['Time', b.time],
    b.minFareTopUp > 0 && ['Minimum fare adjustment', b.minFareTopUp],
    b.surgeAmount > 0 && [`Demand surge (${b.surgeMultiplier}x)`, b.surgeAmount],
    ['Booking fee', b.bookingFee],
    ['Taxes (5% GST)', b.tax],
  ].filter(Boolean)
  return (
    <dl className="space-y-2 rounded-2xl bg-surface-2 p-4 text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between">
          <dt className="text-muted">{k}</dt>
          <dd className="font-semibold">{inr(v)}</dd>
        </div>
      ))}
      {b.discount > 0 && (
        <div className="flex justify-between text-success">
          <dt>Promo discount</dt>
          <dd className="font-bold">-{inr(b.discount)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-line pt-2 text-base">
        <dt className="font-bold">Total</dt>
        <dd className="font-extrabold">{inr(b.total)}</dd>
      </div>
    </dl>
  )
}
