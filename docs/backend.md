# Backend documentation

Express 5 API with MongoDB (Mongoose 9) and Socket.IO. Everything lives in `backend/`.

## Request pipeline

`app.js` mounts, in order: `helmet` → `compression` → request logging (`morgan`) → `cors` (allow-list from `CORS_ORIGIN`) → JSON body parser (size-limited) → global rate limiter on `/api` → routers → 404 JSON handler → central error handler. Async handler errors are forwarded automatically by Express 5. `server.js` connects to MongoDB, starts the HTTP + Socket.IO server, schedules background jobs and shuts down gracefully on `SIGINT` / `SIGTERM`.

## Environment variables

| Variable | Required | Default | Notes |
| --- | --- | --- | --- |
| `MONGO_URL` | yes | – | `MONGODB_URI` accepted as an alias |
| `JWT_SECRET` | prod | dev-only value | Must be 24+ chars in production; the server refuses to start otherwise |
| `CORS_ORIGIN` | prod | allow all in dev | Comma-separated allow-list; required in production |
| `JWT_EXPIRES_IN` | no | `7d` | Also drives the logout blacklist TTL |
| `PORT` | no | `5000` | |
| `NODE_ENV` | no | `development` | `production` enables strict config validation |
| `WELCOME_BONUS` | no | `100` | Wallet credit on rider signup |
| `DISPATCH_RADIUS_KM` | no | `8` | |
| `RIDE_SEARCH_TIMEOUT_MS` | no | `180000` | |
| `APP_TIMEZONE` | no | `Asia/Kolkata` | Peak-hour surge |
| `ORS_API_KEY` | no | – | OpenRouteService; Photon + OSRM are used otherwise |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | no | – | Both needed to enable top-ups |

## Authentication flow

1. `POST /api/users/signup|login` or `POST /api/captains/signup|login` returns `{ token, user|captain }`. Passwords are hashed with bcrypt; login and signup are limited to 30 attempts per 15 minutes per IP.
2. The token is a JWT carrying `{ id, role }` (`user` or `captain`). Clients send it as `Authorization: Bearer <token>`.
3. Middleware `authUser`, `authCaptain` and `authAny` verify the signature, reject blacklisted tokens and load the account. Role mismatches return `403`.
4. `POST …/logout` stores the token in `BlacklistToken` with a TTL equal to the JWT lifetime, so it is rejected even before it expires.
5. Sockets authenticate with the same token in the handshake (`auth.token`); each connection joins `user:<id>` or `captain:<id>`.

## Endpoints

Prefix: `/api` (except `/health`). "rider" / "captain" is the required role; "any" accepts both.

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | – | `{ ok: true, uptime }` |
| GET | `/api/config` | – | Brand, vehicles, promos, preferences, Razorpay key id |
| GET | `/api/track/:token` | – | Anonymous trip view (first names only) |
| POST | `/api/users/signup` | – | Create rider, credits the welcome bonus |
| POST | `/api/users/login` | – | Rider login |
| GET | `/api/users/profile` | rider | Current rider |
| PATCH | `/api/users/profile` | rider | `firstname`, `lastname`, `phone` |
| POST | `/api/users/places` | rider | Save a place `{ label, address, lat, lng }` |
| DELETE | `/api/users/places/:placeId` | rider | Remove a saved place |
| POST | `/api/users/logout` | rider | Blacklist the token |
| POST | `/api/captains/signup` | – | Create captain with vehicle details |
| POST | `/api/captains/login` | – | Captain login |
| GET | `/api/captains/profile` | captain | Current captain |
| PATCH | `/api/captains/status` | captain | `{ online, lat?, lng? }` |
| GET | `/api/captains/earnings` | captain | Today, week, total and a 7-day series |
| GET | `/api/captains/demand` | captain | Demand heat-zones near `lat`, `lng` |
| POST | `/api/captains/logout` | captain | Blacklist the token |
| GET | `/api/maps/suggest?q=` | any | Place suggestions (array of `{ label, lat, lng }`) |
| GET | `/api/maps/reverse?lat=&lng=` | any | Reverse geocode |
| POST | `/api/maps/route` | any | Route between `origin` and `destination` |
| POST | `/api/rides/quote` | rider | Route, surge, promo check and a fare per vehicle |
| POST | `/api/rides` | rider | Book (pickup, destination, vehicle, payment, promo, preferences) |
| GET | `/api/rides/active` | any | The user's or captain's current ride |
| GET | `/api/rides/history` | any | Paginated finished rides (`page`, `limit`) |
| GET | `/api/rides/offers` | captain | Open offers near the captain |
| GET | `/api/rides/:id` | any | One ride (participants only) |
| GET | `/api/rides/:id/messages` | any | Chat history |
| POST | `/api/rides/:id/accept` | captain | Accept an offer |
| POST | `/api/rides/:id/skip` | captain | Decline an offer permanently |
| POST | `/api/rides/:id/arrived` | captain | Mark arrival at pickup |
| POST | `/api/rides/:id/start` | captain | Start with the rider's OTP (5 attempts) |
| POST | `/api/rides/:id/complete` | captain | Finish; settles wallet or cash |
| POST | `/api/rides/:id/cancel` | any | Cancel with optional reason (fee may apply) |
| POST | `/api/rides/:id/rate` | any | `{ stars, comment?, tip? }` |
| POST | `/api/rides/:id/sos` | any | Record an SOS on the ride and log it (active rides only) |
| GET | `/api/wallet` | rider | Balance, transactions, `onlinePayments` flag |
| POST | `/api/wallet/razorpay/order` | rider | Create a top-up order (₹10 – ₹5000) |
| POST | `/api/wallet/razorpay/verify` | rider | Verify the signature and credit the wallet |

Errors share one shape: `{ "message": "Human readable text", "details"?: ... }` with the proper HTTP status (400 validation, 401 auth, 402 insufficient wallet, 403 wrong account type, 404, 409 state conflict, 429 rate limit).

Rate limits: global 600 requests / 15 min per IP; auth routes 30 / 15 min; map search 90 / min.

## Socket.IO events

| Direction | Event | Payload |
| --- | --- | --- |
| server → rider | `ride:update` | Ride (includes OTP while the captain is on the way) |
| server → rider | `captain:location` | `{ lat, lng, heading, speed }` |
| server → captain | `ride:offer` / `ride:offer-withdrawn` | Offer / `{ rideId }` |
| server → captain | `ride:update` / `ride:released` | Ride / `{ rideId, reason }` |
| both ways | `chat:message` | Delivered to both parties; sent with `chat:send` |
| captain → server | `captain:location` | `{ lat, lng, heading, speed }` (throttled to 2 per second) |
| client → server | `chat:send` | `{ rideId, text }` with an acknowledgement callback (throttled) |
| viewer → server | `track:join` → `track:update`, `track:location` | Public trip view room |

A captain whose socket stays disconnected for 30 seconds is marked offline by a sweep; the client re-asserts "online" on reconnect.

## Ride lifecycle

`searching → accepted → arrived → ongoing → completed`, or `cancelled` / `expired` from the active states. Dispatch offers the ride to free, online captains of the requested vehicle type inside `DISPATCH_RADIUS_KM`, nearest first. Atomic `findOneAndUpdate` calls guarantee two captains can never accept the same ride. A job expires unanswered requests after `RIDE_SEARCH_TIMEOUT_MS`.

Fare = `base + distance·perKm + time·perMin`, raised to the vehicle minimum, multiplied by surge (demand/supply and peak hours, capped at 2×), plus booking fee and tax, minus any promo discount. The captain keeps 85%.

## Database schema

| Collection | Key fields | Indexes |
| --- | --- | --- |
| `users` | `fullname{firstname,lastname}`, `email` (unique), `phone`, `password` (hashed, not selected by default), `walletBalance`, `ratingSum`, `ratingCount`, `ridesCompleted`, `co2Grams`, `savedPlaces[]` | `email` unique |
| `captains` | identity fields as above, `vehicle{vehicleType,color,plate,model,capacity}`, `isOnline`, `location` (GeoJSON), `heading`, `currentRide`, `totalEarnings`, rating fields | `2dsphere(location)`, `(isOnline, currentRide, vehicle.vehicleType)` |
| `rides` | `user`, `captain`, `status`, `pickup`, `destination`, `pickupGeo`, `vehicleType`, `preferences`, `distance`, `duration`, `route`, `fare`, `fareBreakdown`, `promoCode`, `paymentMethod`, `paymentStatus`, `tip`, `captainEarning`, `otp`, `otpAttempts`, `shareToken` (unique), `offeredTo`, `rejectedBy`, timestamps, cancel info, `ratingByUser`, `ratingByCaptain`, `messages[]`, `sos[]` | `(user, createdAt)`, `(captain, createdAt)`, `(status, searchStartedAt)`, `2dsphere(pickupGeo)` |
| `transactions` | `user`, `type` (credit/debit), `amount`, `reason`, `ride`, `externalId` (idempotent top-ups), `balanceAfter` | `(user, createdAt)` |
| `blacklisttokens` | `token`, `createdAt` | TTL index matching the JWT lifetime |

## Security checklist

- No secrets in the repository; configuration is read from the environment and validated at boot.
- Helmet headers, strict CORS allow-list, request body size limit, rate limiting.
- express-validator on every route that accepts input.
- Passwords hashed with bcrypt; JWT blacklist on logout; ride OTP only reaches the rider and is limited to 5 attempts.
- Wallet debits use atomic guarded updates, so balances can never go negative.

## Tests

`npm test` runs `node --test` on `tests/`: fare maths and promo rules, geo helpers and an HTTP smoke test of the middleware pipeline (no database required).
