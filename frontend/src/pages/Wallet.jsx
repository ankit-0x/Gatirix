import { useCallback, useEffect, useState } from 'react'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import PageShell from '../components/PageShell'
import { Button, EmptyState, ErrorState, Skeleton, TextField } from '../components/ui'
import { dateTime, inr } from '../lib/format'

const AMOUNTS = [100, 200, 500, 1000]

function loadRazorpay() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve()
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = resolve
    s.onerror = () => reject(new Error('Could not load the payment window'))
    document.body.appendChild(s)
    return undefined
  })
}

export default function Wallet() {
  const { account, refresh } = useAuth()
  const toast = useToast()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [amount, setAmount] = useState('200')
  const [busy, setBusy] = useState(false)

  const value = Math.floor(Number(amount))
  const amountError = amount !== '' && (!value || value < 10 || value > 5000) ? 'Enter an amount between ₹10 and ₹5000' : ''

  const load = useCallback(async () => {
    setError('')
    try {
      const r = await api.get('/wallet')
      setData(r.data)
    } catch (e) {
      setError(errMsg(e))
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const done = async (msg) => {
    toast(msg, 'success')
    await Promise.all([load(), refresh().catch(() => {})])
  }

 const addMoney = async () => {
  if (!data?.onlinePayments) return toast('Online payments are not configured', 'error')
  if (!value || amountError) return toast('Enter an amount between ₹10 and ₹5000', 'error')
  setBusy(true)
  try {
    await loadRazorpay()
    const { data: o } = await api.post('/wallet/razorpay/order', { amount: value })
    const rzp = new window.Razorpay({
      key: o.keyId,
      amount: o.amount,
      currency: o.currency,
      order_id: o.orderId,
      name: 'Gatirix',
      description: 'Wallet top-up',
      prefill: {
        name: `${account?.fullname?.firstname || ''} ${account?.fullname?.lastname || ''}`.trim(),
        email: account?.email,
        contact: account?.phone,
      },
      theme: { color: '#F1A501' },
      handler: async (resp) => {
        try {
          await api.post('/wallet/razorpay/verify', resp)
          await done('Payment successful. Wallet updated.')
        } catch (e) {
          toast(errMsg(e), 'error')
        } finally {
          setBusy(false)
        }
      },
      modal: { ondismiss: () => setBusy(false) },
    })
    rzp.on('payment.failed', () => {
      toast('Payment failed. You were not charged.', 'error')
      setBusy(false)
    })
    rzp.open()
    // NOTE: do not reset busy here — the modal is still open
  } catch (e) {
    toast(e.message && !e.response ? e.message : errMsg(e), 'error')
    setBusy(false)
  }
}

  return (
    <PageShell title="Wallet">
      <div className="relative overflow-hidden rounded-[28px] bg-panel p-7 text-white shadow-sheet">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-brand/30 blur-2xl" aria-hidden="true" />
        <div className="absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-accent/30 blur-2xl" aria-hidden="true" />
        <p className="relative text-sm font-semibold text-white/70">Gatirix balance</p>
        <p className="relative mt-1 font-display text-5xl font-bold text-brand">{inr(data ? data.balance : account?.walletBalance)}</p>
        <p className="relative mt-4 flex items-center gap-2 text-xs text-white/70"><i className="ri-shield-check-fill" aria-hidden="true" /> Use it for rides and tips. Instant, cashless, no hidden charges.</p>
      </div>

      <section className="mt-5 rounded-3xl border border-line bg-surface p-5 shadow-card">
        <h2 className="text-lg">Add money</h2>
        {data && !data.onlinePayments ? (
          <p className="mt-3 flex items-start gap-2 rounded-2xl bg-brand/20 p-3 text-sm font-medium">
            <i className="ri-information-line mt-0.5" aria-hidden="true" /> Online payments are not configured. Wallet top-ups are disabled until Razorpay keys are added to the server.
          </p>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-4 gap-2" role="group" aria-label="Quick amounts">
              {AMOUNTS.map((a) => (
                <button key={a} type="button" onClick={() => setAmount(String(a))} aria-pressed={Number(amount) === a} className={`rounded-xl border-2 py-3 text-sm font-bold transition ${Number(amount) === a ? 'border-ink bg-brand/25' : 'border-transparent bg-surface-2'}`}>₹{a}</button>
              ))}
            </div>
            <TextField label="Custom amount" type="number" inputMode="numeric" min={10} max={5000} value={amount} onChange={(e) => setAmount(e.target.value)} error={amountError} className="mt-3" />
            <Button onClick={addMoney} loading={busy} disabled={!data || !!amountError || !value} className="mt-4 w-full">Add {inr(value || 0)}</Button>
          </>
        )}
      </section>

      <h2 className="mb-3 mt-8 text-xl">Transactions</h2>
      {error && <ErrorState message={error} onRetry={load} />}
      {!data && !error && <div className="space-y-2" aria-busy="true">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16" />)}</div>}
      {data && data.transactions.length === 0 && <EmptyState icon="ri-exchange-funds-line" title="No transactions yet" text="Top-ups, ride payments and tips will be listed here." />}
      {data && data.transactions.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface shadow-card">
          {data.transactions.map((t) => (
            <li key={t._id} className="flex items-center gap-3 p-4">
              <span className={`grid h-10 w-10 place-items-center rounded-full text-lg ${t.type === 'credit' ? 'bg-success/15 text-success' : 'bg-accent/15 text-emph'}`} aria-hidden="true"><i className={t.type === 'credit' ? 'ri-arrow-down-line' : 'ri-arrow-up-line'} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{t.reason}</p><p className="text-xs text-muted">{dateTime(t.createdAt)}</p></div>
              <p className={`font-bold ${t.type === 'credit' ? 'text-success' : ''}`}><span className="sr-only">{t.type === 'credit' ? 'Credit' : 'Debit'} </span>{t.type === 'credit' ? '+' : '-'}{inr(t.amount)}</p>
            </li>
          ))}
        </ul>
      )}
    </PageShell>
  )
}
