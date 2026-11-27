import { useEffect, useRef, useState } from 'react'
import { DEFAULT_CENTER } from '../lib/constants'

/**
 * Live device position. Falls back to DEFAULT_CENTER (flagged `fallback: true`) when the
 * browser has no GPS or the user denies permission - so the app is always usable.
 */
export function useGeolocation({ watch = false } = {}) {
  const [pos, setPos] = useState(null)
  const [error, setError] = useState(null)
  const fallbackUsed = useRef(false)

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Location is not supported on this device')
      setPos({ ...DEFAULT_CENTER, fallback: true })
      return undefined
    }
    const ok = (p) => {
      fallbackUsed.current = false
      setError(null)
      setPos({ lat: p.coords.latitude, lng: p.coords.longitude, heading: p.coords.heading || 0, speed: p.coords.speed || 0, accuracy: p.coords.accuracy })
    }
    const fail = (e) => {
      setError(e.code === 1 ? 'Location permission denied' : 'Could not get your location')
      if (!fallbackUsed.current) {
        fallbackUsed.current = true
        setPos((prev) => prev || { ...DEFAULT_CENTER, fallback: true })
      }
    }
    const opts = { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    if (watch) {
      const id = navigator.geolocation.watchPosition(ok, fail, opts)
      return () => navigator.geolocation.clearWatch(id)
    }
    navigator.geolocation.getCurrentPosition(ok, fail, opts)
    return undefined
  }, [watch])

  return { pos, error }
}
