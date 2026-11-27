import { useState } from 'react'
import { Modal } from '../ui'
import { inr } from '../../lib/format'

export default function SplitFare({ open, onClose, fare }) {
  const [n, setN] = useState(2)
  const each = Math.ceil(fare / n)
  const msg = `Gatirix ride split: total ${inr(fare)} between ${n} of us, ${inr(each)} each. Please pay me back 🙏`
  return (
    <Modal open={open} onClose={onClose} title="Split the fare">
      <p className="mb-4 text-sm text-muted">Travelling with friends? Divide the fare and send everyone their share.</p>
      <div className="mb-4 flex items-center justify-center gap-6">
        <button onClick={() => setN((v) => Math.max(2, v - 1))} aria-label="Fewer people" className="grid h-12 w-12 place-items-center rounded-full bg-surface-2 text-2xl"><i className="ri-subtract-line" aria-hidden="true" /></button>
        <div className="text-center"><p className="text-4xl font-extrabold">{n}</p><p className="text-xs text-muted">people</p></div>
        <button onClick={() => setN((v) => Math.min(8, v + 1))} aria-label="More people" className="grid h-12 w-12 place-items-center rounded-full bg-surface-2 text-2xl"><i className="ri-add-line" aria-hidden="true" /></button>
      </div>
      <div className="mb-4 rounded-2xl bg-brand/20 p-4 text-center">
        <p className="text-sm font-semibold text-muted">Each person pays</p>
        <p className="text-3xl font-extrabold text-emph">{inr(each)}</p>
      </div>
      <a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#25D366] font-bold text-white">
        <i className="ri-whatsapp-line text-xl" aria-hidden="true" /> Send on WhatsApp
      </a>
    </Modal>
  )
}
