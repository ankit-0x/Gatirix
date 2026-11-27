// Mirrors backend/utils/geo.js (client-side copy used by the demo auto-driver and ETAs)
const R = 6371000
const toRad = (d) => (d * Math.PI) / 180
const toDeg = (r) => (r * 180) / Math.PI

export function haversine(a, b) {
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function bearing(a, b) {
  const y = Math.sin(toRad(b.lng - a.lng)) * Math.cos(toRad(b.lat))
  const x = Math.cos(toRad(a.lat)) * Math.sin(toRad(b.lat)) - Math.sin(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng))
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

export function makePath(points) {
  const cum = [0]
  for (let i = 1; i < points.length; i++) {
    cum.push(cum[i - 1] + haversine({ lat: points[i - 1][0], lng: points[i - 1][1] }, { lat: points[i][0], lng: points[i][1] }))
  }
  return { points, cum, total: cum.length ? cum[cum.length - 1] : 0 }
}

export function pointAt(path, d) {
  const { points, cum, total } = path
  if (!points.length) return null
  const P = (i) => ({ lat: points[i][0], lng: points[i][1] })
  if (points.length === 1) return { ...P(0), heading: 0, done: true }
  if (d <= 0) return { ...P(0), heading: bearing(P(0), P(1)), done: false }
  if (d >= total) {
    const n = points.length
    return { ...P(n - 1), heading: bearing(P(n - 2), P(n - 1)), done: true }
  }
  let lo = 0
  let hi = cum.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (cum[mid] <= d) lo = mid
    else hi = mid
  }
  const t = (d - cum[lo]) / (cum[lo + 1] - cum[lo] || 1)
  const a = P(lo)
  const b = P(lo + 1)
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t, heading: bearing(a, b), done: false }
}

/** Rough remaining-time estimate from straight-line distance and current speed */
export function etaMinutes(from, to, speedMps = 0) {
  if (!from || !to) return null
  const meters = haversine(from, to) * 1.25
  const v = Math.min(40, Math.max(5, speedMps || 0))
  return Math.max(1, Math.round(meters / v / 60))
}
