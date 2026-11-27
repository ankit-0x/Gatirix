import { useEffect, useState } from 'react'

/** Space the map should keep free for the bottom sheet (mobile) or side card (desktop) */
export function useSheetPadding() {
  const calc = () => {
    const w = window.innerWidth
    const h = window.innerHeight
    return w >= 768 ? { left: 470, bottom: 40, top: 90 } : { left: 24, bottom: Math.round(h * 0.5), top: 90 }
  }
  const [pad, setPad] = useState(calc)
  useEffect(() => {
    const on = () => setPad(calc())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return pad
}
