export const RIDER_NAV = [
  ['/home', 'ri-map-pin-2-line', 'ri-map-pin-2-fill', 'Ride'],
  ['/history', 'ri-history-line', 'ri-history-line', 'Rides'],
  ['/wallet', 'ri-wallet-3-line', 'ri-wallet-3-fill', 'Wallet'],
  ['/profile', 'ri-user-3-line', 'ri-user-3-fill', 'Profile'],
]

export const CAPTAIN_NAV = [
  ['/captain-home', 'ri-steering-2-line', 'ri-steering-2-fill', 'Drive'],
  ['/earnings', 'ri-line-chart-line', 'ri-line-chart-fill', 'Earnings'],
  ['/history', 'ri-history-line', 'ri-history-line', 'Trips'],
  ['/profile', 'ri-user-3-line', 'ri-user-3-fill', 'Profile'],
]

export const navFor = (role) => (role === 'captain' ? CAPTAIN_NAV : RIDER_NAV)
