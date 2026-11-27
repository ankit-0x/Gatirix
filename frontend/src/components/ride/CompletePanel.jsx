import { useState } from 'react'
import { api, errMsg } from '../../lib/api'
import { Avatar, Button, StarInput } from '../ui'
import FareBreakdown from './FareBreakdown'
import { inr, fullName, grams, km } from '../../lib/format'
import { useToast } from '../../context/ToastContext'

const TIPS = [0, 10, 20, 50]

export default function CompletePanel({ ride, onDone, onSplit }) {
  const toast = useToast()
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [tip, setTip] = useState(0)
  const [busy, setBusy] = useState(false)
  const [details, setDetails] = useState(false)
  const c = ride.captain
  const rated = !!ride.ratingByUser

  const submit = async () => {
    if (!stars) return toast('Please choose a star rating', 'error')
    setBusy(true)
    try {
      const { data } = await api.post(`/rides/${ride._id}/rate`, { stars, comment, tip })
      if (data.tipSkipped) toast('Thanks! Your wallet balance was too low for the tip.', 'info')
      else toast(data.tip ? `Thanks! ₹${data.tip} tip sent 💜` : 'Thanks for your feedback!', 'success')
      onDone()
    } catch (e) {
      toast(errMsg(e), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="text-center">
      <div className="mx-auto mb-2 grid h-16 w-16 animate-pop place-items-center rounded-full bg-success/15 text-4xl text-success"><i className="ri-check-line" aria-hidden="true" /></div>
      <h2 className="text-2xl font-extrabold">You have arrived!</h2>
      <p className="mt-1 text-4xl font-extrabold">{inr(ride.fare)}</p>
      <p className="text-sm text-muted">
        {ride.paymentMethod === 'wallet' ? 'Paid from Gatirix wallet' : 'Pay your captain in cash'} · {km(ride.distance)}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 text-left">
        <div className="rounded-2xl bg-success/10 p-3">
          <p className="text-xs font-bold uppercase text-success"><i className="ri-leaf-fill" aria-hidden="true" /> Trip footprint</p>
          <p className="text-lg font-extrabold">{grams(ride.co2Grams)} <span className="text-xs font-semibold text-muted">CO₂e</span></p>
          {ride.co2SavedGrams > 0 && <p className="text-xs text-muted">{grams(ride.co2SavedGrams)} less than a petrol car</p>}
        </div>
        <button onClick={onSplit} className="rounded-2xl bg-brand/20 p-3 text-left">
          <p className="text-xs font-bold uppercase text-emph"><i className="ri-group-fill" aria-hidden="true" /> Split fare</p>
          <p className="text-sm font-bold">Share the cost with friends</p>
        </button>
      </div>

      <button onClick={() => setDetails((d) => !d)} className="mt-3 text-sm font-bold text-emph">{details ? 'Hide' : 'View'} receipt</button>
      {details && <div className="mt-2 animate-fade-in text-left"><FareBreakdown b={ride.fareBreakdown} /></div>}

      {!rated ? (
        <div className="mt-4 border-t border-line pt-4">
          <div className="mb-2 flex items-center justify-center gap-2">
            {c && <Avatar person={c} size={36} />}
            <p className="font-bold">Rate {c ? fullName(c) : 'your captain'}</p>
          </div>
          <StarInput value={stars} onChange={setStars} />
          {stars > 0 && (
            <div className="mt-3 animate-fade-in">
              <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={300} rows={2} placeholder="Anything to add? (optional)" aria-label="Comment" className="w-full resize-none rounded-2xl bg-surface-2 p-3 text-sm outline-none focus:ring-2 focus:ring-brand" />
              <p className="mb-2 mt-3 text-xs font-bold uppercase tracking-wide text-muted">Add a tip</p>
              <div className="flex justify-center gap-2">
                {TIPS.map((t) => (
                  <button key={t} onClick={() => setTip(t)} aria-pressed={tip === t} className={`rounded-full border-2 px-4 py-2 text-sm font-bold ${tip === t ? 'border-brand bg-brand/20 text-emph' : 'border-line'}`}>{t === 0 ? 'No tip' : `₹${t}`}</button>
                ))}
              </div>
            </div>
          )}
          <Button onClick={submit} loading={busy} className="mt-4 w-full">Submit</Button>
          <button onClick={onDone} className="mt-2 py-2 text-sm font-semibold text-muted">Skip for now</button>
        </div>
      ) : (
        <Button onClick={onDone} className="mt-5 w-full">Done</Button>
      )}
    </div>
  )
}
