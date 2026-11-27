import { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/api'
import { useDebounce } from '../../hooks/useDebounce'
import { Spinner } from '../ui'

/** Address input with live suggestions, saved places and "use my location" */
export default function LocationField({ icon, iconClass = 'text-emph', placeholder, value, onSelect, near, savedPlaces = [], onUseCurrent, autoFocus = false }) {
  const [text, setText] = useState(value?.address || '')
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const typed = useRef(false)
  const debounced = useDebounce(text, 350)

  useEffect(() => {
    typed.current = false
    setText(value?.address || '')
  }, [value?.address, value?.lat, value?.lng])

  useEffect(() => {
    if (!typed.current || debounced.trim().length < 2) {
      setResults([])
      return undefined
    }
    let alive = true
    setLoading(true)
    api
      .get('/maps/suggest', { params: { q: debounced.trim(), ...(near ? { lat: near.lat, lng: near.lng } : {}) } })
      .then((r) => alive && setResults(r.data))
      .catch(() => alive && setResults([]))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [debounced, near?.lat, near?.lng]) // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (place) => {
    typed.current = false
    setText(place.address)
    setResults([])
    setOpen(false)
    onSelect({ address: place.address, lat: place.lat, lng: place.lng })
  }

  const showSaved = open && text.trim().length < 2 && (savedPlaces.length > 0 || onUseCurrent)

  return (
    <div className="relative">
      <div className={`flex items-center gap-3 rounded-2xl bg-surface-2 px-4 transition focus-within:ring-2 focus-within:ring-brand`}>
        <i className={`${icon} text-lg ${iconClass}`} aria-hidden="true" />
        <input
          value={text}
          autoFocus={autoFocus}
          onFocus={(e) => {
            setOpen(true)
            e.target.select()
          }}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onChange={(e) => {
            typed.current = true
            setText(e.target.value)
            setOpen(true)
          }}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          className="h-12 min-w-0 flex-1 bg-transparent font-semibold outline-none placeholder:font-medium placeholder:text-muted"
        />
        {loading ? <Spinner className="h-4 w-4 text-muted" /> : text && (
          <button type="button" aria-label="Clear" onMouseDown={(e) => e.preventDefault()} onClick={() => { typed.current = true; setText(''); setResults([]) }} className="text-muted">
            <i className="ri-close-circle-fill text-lg" aria-hidden="true" />
          </button>
        )}
      </div>

      {open && (showSaved || results.length > 0 || (typed.current && !loading && debounced.trim().length >= 2 && results.length === 0)) && (
        <ul className="mt-2 max-h-60 overflow-y-auto rounded-2xl border border-line bg-surface p-1 shadow-lg">
          {showSaved && onUseCurrent && (
            <li>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setOpen(false); onUseCurrent() }} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-surface-2">
                <i className="ri-crosshair-2-line text-lg text-emph" aria-hidden="true" />
                <span className="font-semibold">Use my current location</span>
              </button>
            </li>
          )}
          {showSaved &&
            savedPlaces.map((p) => (
              <li key={p._id}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(p)} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-surface-2">
                  <i className={`${/home/i.test(p.label) ? 'ri-home-4-line' : /work|office/i.test(p.label) ? 'ri-briefcase-line' : 'ri-bookmark-line'} text-lg text-muted`} />
                  <span className="min-w-0">
                    <span className="block font-bold">{p.label}</span>
                    <span className="block truncate text-xs text-muted">{p.address}</span>
                  </span>
                </button>
              </li>
            ))}
          {results.map((r, i) => (
            <li key={`${r.lat}-${r.lng}-${i}`}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose({ address: r.label, lat: r.lat, lng: r.lng })} className="flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left hover:bg-surface-2">
                <i className="ri-map-pin-2-line mt-0.5 text-lg text-muted" aria-hidden="true" />
                <span className="text-sm font-semibold leading-snug">{r.label}</span>
              </button>
            </li>
          ))}
          {typed.current && !loading && debounced.trim().length >= 2 && results.length === 0 && (
            <li className="px-3 py-4 text-center text-sm text-muted">No places found. Try a landmark or area name.</li>
          )}
        </ul>
      )}
    </div>
  )
}
