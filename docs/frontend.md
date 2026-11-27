# Frontend documentation

React 19 + Vite single-page app in `frontend/`, styled with Tailwind CSS 4 and a small design-token layer.

## Architecture

```
src/
├── main.jsx              # providers: ErrorBoundary > Router > Theme > Toast > Auth > Socket
├── App.jsx               # lazy, code-split routes + route guards
├── index.css             # design tokens, typography, utilities, Leaflet skin
├── components/
│   ├── ui.jsx            # Button, TextField, Modal, Sheet, Card, Chip, Segmented, Skeleton, EmptyState, ErrorState...
│   ├── layout/nav.js     # navigation items per role
│   ├── PageShell.jsx     # header + desktop nav + mobile bottom tab bar
│   ├── AppMenu.jsx       # slide-in drawer (focus-trapped)
│   ├── MapView.jsx       # Leaflet map (pins, route, driver marker, demand zones)
│   ├── ErrorBoundary.jsx # renders the 500 page on render errors
│   ├── NetworkBanner.jsx # offline / reconnecting indicator
│   ├── RequireAuth.jsx   # role-based route guard
│   ├── ride/             # rider panels: ChooseRide, SearchingPanel, DriverPanel, CompletePanel, SplitFare, SafetyModal...
│   └── captain/          # captain panels: OfferCard, TripPanel
├── context/              # AuthContext, SocketContext, ThemeContext, ToastContext
├── hooks/                # useChat, useRoute, useGeolocation, useFocusTrap, useSheetPadding...
├── lib/                  # api.js (axios), validate.js, format.js, geo.js, constants.js
└── pages/                # Landing, AuthPage, Home, CaptainHome, History, Wallet, Profile, Earnings, Track, ErrorPages
```

## Routing

| Path | Page | Access |
| --- | --- | --- |
| `/` | Landing | public |
| `/login`, `/signup` | Rider auth | public |
| `/captain-login`, `/captain-signup` | Captain auth | public |
| `/track/:token` | Live trip view | public |
| `/home`, `/wallet` | Rider app | rider |
| `/captain-home`, `/earnings` | Captain app | captain |
| `/history`, `/profile` | Shared | any signed-in user |
| `*` | 404 | public |

`RequireAuth` redirects signed-out users to the proper login page and sends users with the wrong role to their own home. Every page is loaded with `React.lazy`, so Leaflet and Socket.IO are only fetched when needed.

## State management

No external store. Four small contexts hold cross-cutting state:

- **AuthContext**: token, role, account, `login`, `logout`, `refresh`, and automatic sign-out when any request returns 401.
- **SocketContext**: one authenticated Socket.IO connection per session, exposes `socket` and `connected`.
- **ThemeContext**: light/dark, persisted in `localStorage` and applied before first paint (inline script in `index.html`).
- **ToastContext**: `useToast()(message, 'info' | 'success' | 'error')`.

Page-level state (ride, quote, offers) lives in the page components. Real-time events patch it, and REST re-fetches on reconnect keep it correct.

## Styling conventions

- **Tokens** are CSS variables in `index.css` mapped to Tailwind colours: `bg`, `surface`, `surface-2`, `cream`, `ink`, `muted`, `line`, `brand` (amber), `accent` (coral), `emph` (text-safe coral), `sky`, `success`, `danger`. Use these, never raw hex values.
- **Palette** (sampled from the reference): navy `#181E4B`, coral `#DF6951`, amber `#F1A501`, cream `#FFF1DA`, white `#FDFDFD`, lilac `#F7F2F8`, sky `#019BC4`.
- **Contrast rules:** text on amber or coral is navy (`text-brand-ink`, `text-accent-ink`); small coral text uses `text-emph`, the same hue darkened for AA contrast. Dark mode re-maps the tokens onto the navy.
- **Typography:** Volkhov (serif) for headings and big numbers (`h1`–`h3`, `.font-display`), Poppins for everything else. Inputs are 16px to prevent iOS zoom.
- **Layout:** mobile-first; breakpoints `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`. Map screens use a bottom `Sheet` that becomes a floating card from `md`.
- **Shape and depth:** `rounded-xl` controls, `rounded-3xl` cards, soft navy shadows (`shadow-card`, `shadow-sheet`, `shadow-cta`), glass surfaces (`.glass`).
- **Motion:** `animate-rise`, `animate-pop`, `animate-sheet-in`, `animate-float`; all disabled for `prefers-reduced-motion`.

## Accessibility

Skip links, visible focus rings, semantic landmarks, labelled form fields with `aria-invalid` / `aria-describedby`, `role="alert"` on errors, `aria-live` toasts and status banners, focus-trapped and Escape-closable dialogs and drawers (focus returns to the opener), icon buttons with labels, decorative icons `aria-hidden`.

## Forms and validation

`lib/validate.js` mirrors the backend rules (email, password with letter + number, phone, vehicle colour and plate). Fields validate on blur and on submit; server errors are shown inline via `errMsg()`.

## Environment

Only `VITE_API_URL` is required (see README). `lib/api.js` reads it once; in development without it, the API is assumed to be on port 5000 of the same host. In production a missing value shows a clear message instead of failing silently.

## Build and quality

- `npm run dev` / `build` / `preview` / `lint`.
- `vite.config.js` splits `react`, `leaflet` and `realtime` into their own chunks.
- `vercel.json` provides SPA rewrites, immutable asset caching and security headers.
- ESLint (flat config) with the React Hooks rules runs clean.
