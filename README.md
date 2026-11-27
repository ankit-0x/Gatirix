# Gatirix

Gatirix is a full-stack ride-hailing platform: riders book a Moto, Auto or Cab, captains accept requests and drive, and both sides see the trip live on a map. This release is a complete UI/UX redesign built on the original feature set, plus a hardening pass on the backend.

| Landing | Book a ride | Driver on the way |
| --- | --- | --- |
| ![Landing](docs/screenshots/landing-desktop.png) | ![Book](docs/screenshots/book-ride.png) | ![Driver](docs/screenshots/driver-on-the-way.png) |

| Captain offer | Earnings | Wallet |
| --- | --- | --- |
| ![Offer](docs/screenshots/captain-offer.png) | ![Earnings](docs/screenshots/captain-earnings.png) | ![Wallet](docs/screenshots/wallet.png) |

More: [mobile landing](docs/screenshots/landing-mobile.png) · [login](docs/screenshots/login-mobile.png) · [history (desktop)](docs/screenshots/history-desktop.png) · [404](docs/screenshots/404.png)

## Features

- **Riders:** fare quotes with a full breakdown, Moto / Auto / Cab / Cab XL, promo codes, saved places, ride preferences, wallet or cash, tipping, ratings, ride history with receipts, split-the-fare, CO₂ footprint.
- **Captains:** online/offline toggle, live ride offers with countdown, navigation hand-off, in-ride chat, demand heat-zones, daily and weekly earnings.
- **Safety:** private start OTP, SOS alert, 112 shortcut, shareable live-trip link (no login required).
- **Real time:** Socket.IO for offers, captain location, ride state and chat, with REST fallbacks.
- **Experience:** responsive from 320px to 1920px+, light and dark themes, accessible focus handling and ARIA, skeleton loaders, empty/error states, 404 / 500 / offline screens, code-split routes.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite, React Router 7, Tailwind CSS 4, Leaflet, Socket.IO client, Axios, Remix Icon, Fontsource (Poppins + Volkhov) |
| Backend | Node.js 20+, Express 5, Mongoose 9 (MongoDB), Socket.IO, JWT, express-validator, Helmet, express-rate-limit |
| Services | MongoDB Atlas, Photon + OSRM (free maps) or OpenRouteService, Razorpay (optional wallet top-ups) |
| Hosting | Vercel (frontend), Render (backend) |

## Folder structure

```
Gatirix/
├── README.md
├── LICENSE
├── .gitignore
├── render.yaml              # optional Render blueprint
├── docs/
│   ├── frontend.md          # frontend architecture & conventions
│   ├── backend.md           # API, models, middleware, auth flow
│   └── screenshots/
├── frontend/                # Vite + React app  -> Vercel
│   ├── .env.example
│   ├── vercel.json
│   ├── vite.config.js
│   ├── eslint.config.js
│   ├── public/              # favicon, PWA manifest + icons
│   └── src/
│       ├── components/      # ui kit, layout, ride + captain panels, map
│       ├── context/         # auth, socket, theme, toast
│       ├── hooks/           # chat, routing, focus trap, geolocation...
│       ├── lib/             # api client, validation, formatting, constants
│       └── pages/
└── backend/                 # Express API       -> Render
    ├── .env.example
    ├── server.js            # bootstrap, DB connect, graceful shutdown
    ├── app.js               # middleware + route mounting
    ├── socket.js            # Socket.IO auth and events
    ├── config/  controllers/  database/  middlewares/
    ├── models/  routes/  services/  utils/  tests/
```

## Local setup

Prerequisites: Node.js 20+ and a MongoDB database (a free MongoDB Atlas cluster is fine).

### 1. Backend

```bash
cd backend
cp .env.example .env        # fill in MONGO_URL, JWT_SECRET, CORS_ORIGIN
npm install
npm run dev                 # http://localhost:5000  (health check: /health)
npm test                    # unit + HTTP smoke tests
```

For local development set `NODE_ENV=development` and `CORS_ORIGIN=http://localhost:5173` in `backend/.env`.

### 2. Frontend

```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:5173
npm run lint
npm run build               # production bundle in dist/
```

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `MONGO_URL` | yes | MongoDB connection string (`MONGODB_URI` also accepted) |
| `JWT_SECRET` | yes (prod) | Random string, 24+ characters in production |
| `CORS_ORIGIN` | yes (prod) | Frontend origin(s), comma-separated, no trailing slash |
| `NODE_ENV` | no | `production` on Render |
| `PORT` | no | Defaults to `5000` (Render injects its own) |
| `JWT_EXPIRES_IN` | no | Token lifetime, default `7d` (`30m`, `12h`, `7d`) |
| `WELCOME_BONUS` | no | Wallet credit for new riders, default `100` |
| `DISPATCH_RADIUS_KM` | no | Captain search radius, default `8` |
| `RIDE_SEARCH_TIMEOUT_MS` | no | Time before a request expires, default `180000` |
| `APP_TIMEZONE` | no | Used for peak-hour surge, default `Asia/Kolkata` |
| `ORS_API_KEY` | no | OpenRouteService key; free Photon/OSRM used when empty |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | no | Enables wallet top-ups; leave empty to disable |

### Frontend (`frontend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | yes | Backend base URL, e.g. `https://gatirix-api.onrender.com` (no trailing slash) |
| `VITE_CART_API_KEY` | no | CARTO basemap key (alias `VITE_CARTO_API_KEY`); OpenStreetMap tiles are used when empty |
| `VITE_DEFAULT_LAT` / `VITE_DEFAULT_LNG` | no | Map centre when location is unavailable (defaults to New Delhi) |

> `VITE_*` values are compiled into the public bundle. Never put secrets in them.

## Deployment

### Backend on Render

1. Push the repository to GitHub, then in Render choose **New > Web Service** (or **New > Blueprint** to use `render.yaml`).
2. Set **Root Directory** `backend`, **Build Command** `npm ci`, **Start Command** `npm start`, **Health Check Path** `/health`.
3. Add the environment variables above (`MONGO_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `NODE_ENV=production`, optional keys).
4. In MongoDB Atlas, allow Render's outbound traffic under **Network Access** (use `0.0.0.0/0` for the free tier).
5. Deploy, then open `https://<your-service>.onrender.com/health` and expect `{"ok":true,...}`.

### Frontend on Vercel

1. In Vercel choose **Add New > Project**, import the repository and set **Root Directory** to `frontend` (framework: Vite).
2. Add `VITE_API_URL` pointing at your Render URL (and the optional map variables).
3. Deploy. `vercel.json` already handles SPA routing, asset caching and security headers.
4. Copy the final Vercel URL into the backend's `CORS_ORIGIN` on Render and redeploy the backend.

The Render free tier sleeps when idle, so the first request after a pause can take ~30 seconds.

## API overview

All routes are prefixed with `/api`. Full details in [docs/backend.md](docs/backend.md).

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` (no prefix) | none | Liveness probe |
| GET | `/config` | none | Brand, vehicles, promos, preferences |
| GET | `/track/:token` | none | Public live-trip view |
| POST | `/users/signup` · `/users/login` | none | Rider auth |
| GET/PATCH | `/users/profile` | rider | Read / update profile |
| POST/DELETE | `/users/places` · `/users/places/:placeId` | rider | Saved places |
| POST | `/users/logout` | rider | Revoke token |
| POST | `/captains/signup` · `/captains/login` | none | Captain auth |
| GET | `/captains/profile` · `/captains/earnings` · `/captains/demand` | captain | Profile, earnings, heat-zones |
| PATCH | `/captains/status` | captain | Go online / offline, share location |
| POST | `/captains/logout` | captain | Revoke token |
| GET | `/maps/suggest` · `/maps/reverse` | rider/captain | Place search, reverse geocode |
| POST | `/maps/route` | rider/captain | Route between two points |
| POST | `/rides/quote` | rider | Fares for all vehicle types |
| POST | `/rides` | rider | Book a ride |
| GET | `/rides/active` · `/rides/history` · `/rides/:id` · `/rides/:id/messages` | rider/captain | Ride data |
| POST | `/rides/:id/cancel` | rider/captain | Cancel |
| GET | `/rides/offers` | captain | Pending offers |
| POST | `/rides/:id/accept` · `/skip` · `/arrived` · `/start` · `/complete` | captain | Trip lifecycle |
| POST | `/rides/:id/rate` · `/rides/:id/sos` | rider/captain | Rating, SOS |
| GET | `/wallet` | rider | Balance and transactions |
| POST | `/wallet/razorpay/order` · `/wallet/razorpay/verify` | rider | Top up the wallet |

## License and credits

Released under the [MIT License](LICENSE).

Credits: map data © OpenStreetMap contributors, routing by OSRM / OpenRouteService, geocoding by Photon (Komoot), tiles by CARTO, icons by Remix Icon, fonts Poppins and Volkhov via Fontsource. The visual language follows the supplied "Jadoo" colour reference.
