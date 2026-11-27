export const inr = (n) => `₹${Math.round(Number(n) || 0).toLocaleString('en-IN')}`

export function km(meters) {
  if (meters == null) return ''
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`
  const v = meters / 1000
  return `${v < 10 ? v.toFixed(1) : Math.round(v)} km`
}

export function mins(seconds) {
  const m = Math.max(1, Math.round((seconds || 0) / 60))
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  return `${h} hr ${m % 60} min`
}

export function dateTime(d) {
  if (!d) return ''
  return new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}

export function shortAddress(a = '') {
  return a.split(',').slice(0, 2).join(',').trim()
}

export function fullName(p) {
  if (!p?.fullname) return ''
  return `${p.fullname.firstname || ''} ${p.fullname.lastname || ''}`.trim()
}

export function initials(p) {
  if (!p?.fullname) return '?'
  return `${(p.fullname.firstname || '?')[0]}${(p.fullname.lastname || '')[0] || ''}`.toUpperCase()
}

export function grams(g) {
  if (!g) return '0 g'
  return g >= 1000 ? `${(g / 1000).toFixed(1)} kg` : `${Math.round(g)} g`
}
