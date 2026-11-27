import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'

/** Fetches a driving route between two points and refreshes it periodically */
export function useRoute(from, to, { refreshMs = 0, enabled = true } = {}) {
  const [route, setRoute] = useState(null)
  const fromKey = from ? `${from.lat.toFixed(3)},${from.lng.toFixed(3)}` : ''
  const toKey = to ? `${to.lat.toFixed(4)},${to.lng.toFixed(4)}` : ''
  const fromRef = useRef(from)
  fromRef.current = from

  useEffect(() => {
    const origin = fromRef.current
    if (!enabled || !origin || !to) {
      setRoute(null)
      return undefined
    }
    let alive = true
    const run = () =>
      api
        .post('/maps/route', { origin: { lat: fromRef.current.lat, lng: fromRef.current.lng }, destination: { lat: to.lat, lng: to.lng } })
        .then((r) => alive && setRoute(r.data))
        .catch(() => {})
    run()
    const t = refreshMs ? setInterval(run, refreshMs) : null
    return () => {
      alive = false
      if (t) clearInterval(t)
    }
    // from is intentionally keyed coarsely so we do not refetch on every GPS tick
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, fromKey ? 'y' : 'n', toKey, refreshMs])

  return route
}
