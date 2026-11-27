import { useEffect, useState } from 'react'
import { api } from '../lib/api'

let cached = null
let pending = null

export function useConfig() {
  const [cfg, setCfg] = useState(cached)
  useEffect(() => {
    if (cached) return
    pending = pending || api.get('/config').then((r) => (cached = r.data)).catch(() => null)
    pending.then((c) => c && setCfg(c))
  }, [])
  return cfg
}
