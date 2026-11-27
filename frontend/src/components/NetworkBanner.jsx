import { useEffect, useState } from 'react'
import { useSocket } from '../context/SocketContext'
import { useAuth } from '../context/AuthContext'

/** Slim banner that appears when the device is offline or the live connection drops. */
export default function NetworkBanner() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  const { connected } = useSocket()
  const { token } = useAuth()

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  // only flag a dropped live connection after a short grace period (avoids a flash on first load)
  const [lost, setLost] = useState(false)
  useEffect(() => {
    if (connected || !token) {
      setLost(false)
      return undefined
    }
    const t = setTimeout(() => setLost(true), 4000)
    return () => clearTimeout(t)
  }, [connected, token])

  const offline = !online
  const reconnecting = online && lost
  if (!offline && !reconnecting) return null

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+4.25rem)] z-[1900] flex justify-center px-4">
      <p className="flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-xs sm:text-sm font-semibold text-bg shadow-sheet">
        <i className={offline ? 'ri-wifi-off-line' : 'ri-loop-right-line animate-spin'} aria-hidden="true" />
        {offline ? 'You are offline. Check your connection.' : 'Reconnecting to live updates…'}
      </p>
    </div>
  )
}
