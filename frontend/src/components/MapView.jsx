import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useTheme } from '../context/ThemeContext'
import { DEFAULT_CENTER } from '../lib/constants'

// CARTO basemap key (build-time and public by design). Without it we fall back to OpenStreetMap tiles.
// VITE_CARTO_API_KEY is accepted as an alias of the original VITE_CART_API_KEY name.
const CARTO_KEY = import.meta.env.VITE_CART_API_KEY || import.meta.env.VITE_CARTO_API_KEY

// --- Tile sources --------------------------------------------------------
const CARTO_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors ' +
  '&copy; <a href="https://carto.com/attributions">CARTO</a>'

const OSM_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

// Documented raster URL (no {s} subdomain). One key covers raster + vector.
const cartoRasterUrl = (dark) =>
  `https://basemaps.cartocdn.com/rastertiles/${
    dark ? 'dark_all' : 'light_all'
  }/{z}/{x}/{y}{r}.png?key=${CARTO_KEY}`

const makeTileLayer = (dark) => {
  if (CARTO_KEY) {
    return L.tileLayer(cartoRasterUrl(dark), {
      attribution: CARTO_ATTR,
      maxZoom: 20,
      // {r} -> '@2x' only when detectRetina is true.
      // Uncomment to enable retina tiles (note: doubles monthly tile requests).
      // detectRetina: true,
    })
  }
  return L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: OSM_ATTR,
    subdomains: 'abc',
    maxZoom: 19,
  })
}

// --- Icons ---------------------------------------------------------------
const pinIcon = (cls) =>
  L.divIcon({
    className: '',
    html: `<div class="gx-pin ${cls}"><i></i></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  })

const carIcon = () =>
  L.divIcon({
    className: '',
    html:
      '<div class="gx-car"><div><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l7 19-7-4-7 4z"/></svg></div></div>',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  })

/**
 * Thin wrapper around Leaflet. All props are optional:
 *   pickup/destination/me/driver = {lat,lng}
 *   route = [[lat,lng]...]
 *   zones = [{lat,lng,count}]
 * fitKey: change it to re-fit the view to everything visible.
 * focus:  {lat,lng,zoom} to fly somewhere.
 */
export default function MapView({
  pickup,
  destination,
  me,
  driver,
  route,
  zones,
  padding,
  fitKey,
  focus,
  follow = false,
  pulsePickup = false,
}) {
  const { dark } = useTheme()
  const elRef = useRef(null)
  const mapRef = useRef(null)
  const tileRef = useRef(null)
  const layers = useRef({
    pickup: null,
    destination: null,
    me: null,
    driver: null,
    routeCase: null,
    route: null,
    zones: null,
  })
  const anim = useRef({ raf: 0 })

  // ---- create map once --------------------------------------------------
  useEffect(() => {
    const start = me || pickup || DEFAULT_CENTER
    const map = L.map(elRef.current, {
      zoomControl: false,
      zoomSnap: 0.5,
      worldCopyJump: true,
    }).setView([start.lat, start.lng], 14)

    mapRef.current = map

    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(elRef.current)

    const refs = layers.current
    const animation = anim.current

    return () => {
      ro.disconnect()
      cancelAnimationFrame(animation.raf)
      map.remove()
      mapRef.current = null
      tileRef.current = null
      Object.keys(refs).forEach((k) => (refs[k] = null))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- tiles follow the theme -------------------------------------------
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    if (tileRef.current) map.removeLayer(tileRef.current)
    tileRef.current = makeTileLayer(dark).addTo(map)
  }, [dark])

  // ---- simple point markers --------------------------------------------
  const syncPoint = (key, pos, cls, extra = '') => {
    const map = mapRef.current
    if (!map) return
    const refs = layers.current
    if (!pos) {
      if (refs[key]) map.removeLayer(refs[key])
      refs[key] = null
      return
    }
    const icon = pinIcon(`${cls} ${extra}`)
    if (!refs[key]) {
      refs[key] = L.marker([pos.lat, pos.lng], {
        icon,
        interactive: false,
        keyboard: false,
      }).addTo(map)
    } else {
      refs[key].setLatLng([pos.lat, pos.lng])
      refs[key].setIcon(icon)
    }
  }

  useEffect(
    () => syncPoint('pickup', pickup, 'pickup', pulsePickup ? 'pulse' : ''),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pickup?.lat, pickup?.lng, pulsePickup]
  )
  useEffect(
    () => syncPoint('destination', destination, 'drop'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [destination?.lat, destination?.lng]
  )
  useEffect(
    () => syncPoint('me', me, 'me'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [me?.lat, me?.lng]
  )

  // ---- driver marker: glide between fixes & rotate to heading -----------
  useEffect(() => {
    const map = mapRef.current
    const refs = layers.current
    if (!map) return

    if (!driver) {
      if (refs.driver) map.removeLayer(refs.driver)
      refs.driver = null
      return
    }

    const rotate = () => {
      const inner = refs.driver?.getElement()?.querySelector('.gx-car > div')
      if (inner) inner.style.transform = `rotate(${driver.heading || 0}deg)`
    }

    if (!refs.driver) {
      refs.driver = L.marker([driver.lat, driver.lng], {
        icon: carIcon(),
        interactive: false,
        keyboard: false,
        zIndexOffset: 1000,
      }).addTo(map)
      setTimeout(rotate, 0)
    } else {
      cancelAnimationFrame(anim.current.raf)
      const from = refs.driver.getLatLng()
      const to = { lat: driver.lat, lng: driver.lng }
      const t0 = performance.now()
      const DURATION = 900

      const step = (now) => {
        const t = Math.min(1, (now - t0) / DURATION)
        if (!refs.driver) return
        refs.driver.setLatLng([
          from.lat + (to.lat - from.lat) * t,
          from.lng + (to.lng - from.lng) * t,
        ])
        if (t < 1) anim.current.raf = requestAnimationFrame(step)
      }
      anim.current.raf = requestAnimationFrame(step)
      rotate()
    }

    if (follow && !map.getBounds().pad(-0.25).contains([driver.lat, driver.lng])) {
      map.panTo([driver.lat, driver.lng], { animate: true, duration: 0.8 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driver?.lat, driver?.lng, driver?.heading, follow])

  // ---- route line -------------------------------------------------------
  useEffect(() => {
    const map = mapRef.current
    const refs = layers.current
    if (!map) return
    if (refs.route) map.removeLayer(refs.route)
    if (refs.routeCase) map.removeLayer(refs.routeCase)
    refs.route = refs.routeCase = null
    if (route && route.length > 1) {
      refs.routeCase = L.polyline(route, {
        color: dark ? '#0E1135' : '#fff',
        weight: 10,
        opacity: 0.55,
        lineCap: 'round',
        interactive: false,
      }).addTo(map)
      refs.route = L.polyline(route, {
        color: dark ? '#F1A501' : '#181E4B',
        weight: 5,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
        interactive: false,
      }).addTo(map)
    }
  }, [route, dark])

  // ---- demand zones -----------------------------------------------------
  useEffect(() => {
    const map = mapRef.current
    const refs = layers.current
    if (!map) return
    if (refs.zones) map.removeLayer(refs.zones)
    refs.zones = null
    if (zones && zones.length) {
      const group = L.layerGroup()
      zones.forEach((z) => {
        const c = L.circle([z.lat, z.lng], {
          radius: 450 + Math.min(z.count, 10) * 40,
          color: '#F1A501',
          weight: 2,
          fillColor: '#F1A501',
          fillOpacity: 0.28,
          interactive: false,
        })
        c.bindTooltip(`${z.count}`, {
          permanent: true,
          direction: 'center',
          className: 'gx-zone-tip',
        })
        group.addLayer(c)
      })
      refs.zones = group.addTo(map)
    }
  }, [zones])

  // ---- fit everything into the free area of the screen -----------------
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const pts = []
    if (route && route.length > 1) pts.push(...route)
    ;[pickup, destination, driver].forEach((p) => p && pts.push([p.lat, p.lng]))
    if (!pts.length) return

    const pad = padding || { left: 24, bottom: 40, top: 90 }
    map.invalidateSize()
    map.fitBounds(L.latLngBounds(pts), {
      paddingTopLeft: [pad.left + 24, pad.top],
      paddingBottomRight: [40, pad.bottom + 20],
      maxZoom: 17,
      animate: true,
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey, padding?.left, padding?.bottom])

  // ---- fly to a point on demand ----------------------------------------
  useEffect(() => {
    const map = mapRef.current
    if (map && focus) {
      map.flyTo([focus.lat, focus.lng], focus.zoom || 15, { duration: 0.9 })
    }
  }, [focus])

  return (
    <div
      ref={elRef}
      className="h-full w-full"
      role="application"
      aria-label="Map"
    />
  )
}