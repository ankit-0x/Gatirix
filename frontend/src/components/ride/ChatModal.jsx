import { useEffect, useRef, useState } from 'react'
import { Modal, Spinner } from '../ui'

const QUICK = {
  user: ['I am at the pickup point', 'Please wait 2 minutes', 'Thank you!'],
  captain: ['I am on my way', 'I have arrived', 'Please share the OTP'],
}

export default function ChatModal({ open, onClose, chat, role, partnerName }) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const endRef = useRef(null)

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [open, chat.messages.length])

  const send = async (t) => {
    const body = (t ?? text).trim()
    if (!body || sending) return
    setSending(true)
    setErr('')
    const res = await chat.send(body)
    setSending(false)
    if (res.ok) setText('')
    else setErr(res.message || 'Message failed')
  }

  return (
    <Modal open={open} onClose={onClose} title={`Chat with ${partnerName || 'your ' + (role === 'user' ? 'captain' : 'rider')}`}>
      <div className="mb-3 h-64 space-y-2 overflow-y-auto rounded-2xl bg-surface-2 p-3">
        {chat.messages.length === 0 && <p className="py-12 text-center text-sm text-muted">No messages yet. Say hello 👋</p>}
        {chat.messages.map((m, i) => {
          const mine = m.from === role
          return (
            <div key={i} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <p className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm font-medium ${mine ? 'rounded-br-md bg-brand text-brand-ink' : 'rounded-bl-md bg-surface'}`}>{m.text}</p>
            </div>
          )
        })}
        <div ref={endRef} />
      </div>
      <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
        {QUICK[role].map((q) => (
          <button key={q} onClick={() => send(q)} className="whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-xs font-semibold">{q}</button>
        ))}
      </div>
      {err && <p className="mb-2 text-sm font-semibold text-danger">{err}</p>}
      <div className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} maxLength={500} placeholder="Type a message" aria-label="Message" className="h-12 min-w-0 flex-1 rounded-2xl bg-surface-2 px-4 outline-none focus:ring-2 focus:ring-brand" />
        <button onClick={() => send()} disabled={sending || !text.trim()} aria-label="Send" className="grid h-12 w-12 place-items-center rounded-2xl bg-brand text-xl text-brand-ink disabled:opacity-50">
          {sending ? <Spinner className="h-4 w-4" /> : <i className="ri-send-plane-2-fill" aria-hidden="true" />}
        </button>
      </div>
    </Modal>
  )
}
