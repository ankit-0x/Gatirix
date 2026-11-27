import { useState } from 'react'
import { api, errMsg } from '../../lib/api'
import { Button, Modal } from '../ui'
import { useToast } from '../../context/ToastContext'

/** Safety toolkit: share live trip link, SOS alert, emergency call */
export default function SafetyModal({ open, onClose, ride, role, position }) {
  const toast = useToast()
  const [sending, setSending] = useState(false)
  const link = ride?.shareToken ? `${window.location.origin}/track/${ride.shareToken}` : ''

  const share = async () => {
    const text = `Follow my Gatirix trip live: ${link}`
    try {
      if (navigator.share) await navigator.share({ title: 'My live trip', text, url: link })
      else {
        await navigator.clipboard.writeText(link)
        toast('Trip link copied. Send it to someone you trust.', 'success')
      }
    } catch (e) {
      if (e?.name !== 'AbortError') toast('Could not share. Copy the link manually.', 'error')
    }
  }

  const sos = async () => {
    if (!window.confirm('Send a safety alert for this ride? The other person is notified and the alert is logged.')) return
    setSending(true)
    try {
      await api.post(`/rides/${ride._id}/sos`, position ? { lat: position.lat, lng: position.lng } : {})
      toast('Safety alert sent. If you are in danger, call 112 now.', 'success')
      onClose()
    } catch (e) {
      toast(errMsg(e), 'error')
    } finally {
      setSending(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Safety toolkit">
      <div className="space-y-3">
        {role === 'user' && link && (
          <div className="rounded-2xl bg-surface-2 p-4">
            <p className="font-bold"><i className="ri-share-forward-fill text-emph" aria-hidden="true" /> Share live trip</p>
            <p className="mb-3 mt-1 text-sm text-muted">Friends and family can watch your ride on a map, no app or login needed. The link stops working a few hours after the trip.</p>
            <div className="flex gap-2">
              <Button onClick={share} className="flex-1"><i className="ri-send-plane-fill" aria-hidden="true" /> Share link</Button>
              <a href={`https://wa.me/?text=${encodeURIComponent(`Follow my Gatirix trip live: ${link}`)}`} target="_blank" rel="noreferrer" className="grid h-12 w-12 place-items-center rounded-2xl bg-[#25D366] text-2xl text-white" aria-label="Share on WhatsApp">
                <i className="ri-whatsapp-line" aria-hidden="true" />
              </a>
            </div>
          </div>
        )}
        <a href="tel:112" className="flex items-center gap-3 rounded-2xl bg-surface-2 p-4 font-bold">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-danger/15 text-xl text-danger"><i className="ri-phone-fill" aria-hidden="true" /></span>
          <span>Call emergency services (112)</span>
        </a>
        <Button variant="danger" onClick={sos} loading={sending} className="w-full">
          <i className="ri-alarm-warning-fill" aria-hidden="true" /> Send SOS alert
        </Button>
      </div>
    </Modal>
  )
}
