export const DEFAULT_CENTER = {
  lat: Number(import.meta.env.VITE_DEFAULT_LAT) || 28.6139,
  lng: Number(import.meta.env.VITE_DEFAULT_LNG) || 77.209,
}

// bg / fg are brand-palette pairs chosen to stay readable in light and dark mode
export const VEHICLE_META = {
  bike: { icon: 'ri-motorbike-fill', tagline: 'Fastest through traffic', bg: '#F1A501', fg: '#181E4B' },
  auto: { icon: 'ri-taxi-wifi-fill', tagline: 'Affordable everyday rides', bg: '#019BC4', fg: '#FFFFFF' },
  car: { icon: 'ri-car-fill', tagline: 'Comfortable AC cabs', bg: '#FFF1DA', fg: '#181E4B' },
  xl: { icon: 'ri-bus-2-fill', tagline: 'Extra space for groups', bg: '#DF6951', fg: '#181E4B' },
}

export const PREFERENCE_META = {
  quiet: { icon: 'ri-volume-mute-line', label: 'Quiet ride' },
  ac: { icon: 'ri-temp-cold-line', label: 'AC on' },
  luggage: { icon: 'ri-suitcase-3-line', label: 'Luggage help' },
  pet: { icon: 'ri-bear-smile-line', label: 'Pet friendly' },
}

export const STATUS_LABEL = {
  searching: 'Finding your ride',
  accepted: 'Captain on the way',
  arrived: 'Captain has arrived',
  ongoing: 'On trip',
  completed: 'Completed',
  cancelled: 'Cancelled',
  expired: 'No captains found',
}

export const VEHICLE_TYPES = [
  ['bike', 'Moto'],
  ['auto', 'Auto'],
  ['car', 'Cab'],
  ['xl', 'Cab XL'],
]
export const VEHICLE_CAPACITY = { bike: 1, auto: 3, car: 4, xl: 6 }
