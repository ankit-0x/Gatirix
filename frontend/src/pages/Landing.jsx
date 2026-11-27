import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { Logo, Scribble } from '../components/ui'
import { VEHICLE_META } from '../lib/constants'

const NAV = [
  ['#rides', 'Rides'],
  ['#features', 'Features'],
  ['#how', 'How it works'],
  ['#safety', 'Safety'],
]

const RIDES = [
  ['bike', 'Moto', 'From ₹25', '1 seat', 'Beat the traffic on two wheels'],
  ['auto', 'Auto', 'From ₹40', '3 seats', 'Affordable everyday rides'],
  ['car', 'Cab', 'From ₹70', '4 seats', 'Comfortable AC cabs'],
  ['xl', 'Cab XL', 'From ₹110', '6 seats', 'Room for the whole group'],
]

const FEATURES = [
  ['ri-route-line', 'Live tracking', 'Watch your captain glide towards you in real time, with accurate ETAs.'],
  ['ri-price-tag-3-line', 'Honest pricing', 'See every rupee: base, distance, time, surge and taxes before you book.'],
  ['ri-share-forward-line', 'Share your trip', 'Send a link so family can follow your ride. No app, no login.'],
  ['ri-shield-check-line', 'Safety toolkit', 'OTP start, in-ride SOS, a 112 shortcut and verified captain details.'],
  ['ri-group-line', 'Split the fare', 'Divide the cost between friends and send each share on WhatsApp.'],
  ['ri-leaf-line', 'Trip footprint', 'Know the CO₂ of every ride and how it compares to a petrol car.'],
  ['ri-fire-line', 'Demand heat-zones', 'Captains see where riders are asking for rides, so they earn more.'],
  ['ri-wallet-3-line', 'Wallet & promos', 'Pay by wallet or cash, apply promo codes and tip your captain.'],
]

const STEPS = [
  ['ri-map-pin-line', 'Set your route', 'Search pickup and drop. Saved places make it one tap.'],
  ['ri-taxi-line', 'Pick a ride', 'Compare Moto, Auto and Cab with exact fares and live ETAs.'],
  ['ri-flag-2-line', 'Track and arrive', 'Share the OTP, enjoy the ride, then rate and tip in the app.'],
]

function PaperPlane({ className = '' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M60 4 4 28l18 7 7 18 9-13 14 9z" fill="#019BC4" />
      <path d="M60 4 22 35l2 12 5-6z" fill="#017c9e" />
      <path d="M60 4 22 35 4 28z" fill="#3cc3e6" />
    </svg>
  )
}

function HeroArt() {
  return (
    <div className="relative mx-auto aspect-520/560 w-full max-w-130" aria-hidden="true">
      {/* cream blob, as in the reference */}
      <svg viewBox="0 0 520 560" className="absolute inset-0 h-full w-full">
        <path d="M120 40C260-10 440 20 490 150c50 130-20 180-40 280-20 90-150 130-260 90C70 480 20 380 40 270 55 180 20 90 120 40Z" fill="var(--cream)" />
      </svg>
      <PaperPlane className="absolute left-[2%] top-[16%] h-14 w-14 -rotate-12 animate-float" />
      <PaperPlane className="absolute right-[4%] top-[34%] h-10 w-10 rotate-6 animate-float [animation-delay:1.5s]" />

      {/* phone with live map */}
      <div className="absolute left-1/2 top-[6%] h-[84%] w-[50%] -translate-x-1/2 overflow-hidden rounded-4xl border-[6px] border-ink bg-surface shadow-sheet">
        <div className="absolute inset-0 opacity-80 bg-[linear-gradient(var(--line)_1px,transparent_1px),linear-gradient(90deg,var(--line)_1px,transparent_1px)]" />
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 200 330" fill="none">
          <path d="M40 270C40 200 120 210 110 140S160 70 165 40" stroke="#181E4B" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 10" />
        </svg>
        <span className="absolute left-[14%] top-[78%] h-5 w-5 rounded-full border-4 border-white bg-ink shadow" />
        <span className="absolute left-[76%] top-[8%] h-5 w-5 rounded-md border-4 border-white bg-accent shadow" />
        <span className="absolute left-[44%] top-[40%] grid h-9 w-9 animate-float place-items-center rounded-full border-[3px] border-white bg-brand text-lg text-brand-ink shadow-lg">
          <i className="ri-navigation-fill" aria-hidden="true" />
        </span>
        <div className="absolute inset-x-2 bottom-2 rounded-2xl bg-surface p-2.5 shadow-card">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-[11px] font-bold text-brand-ink">RK</span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-[11px] font-bold">Rohit K. · 4.9 ★</p>
              <p className="truncate text-[9px] text-muted">White Dzire · DL 01 GX 2026</p>
            </div>
            <p className="text-xs font-bold">4 min</p>
          </div>
        </div>
      </div>

      {/* floating cards */}
      <div className="absolute left-[2%] top-[56%] w-[46%] animate-float rounded-2xl bg-surface p-3 shadow-sheet [animation-delay:0.8s]">
        <p className="text-[11px] font-bold">Trip to Connaught Place</p>
        <p className="mb-2 text-[9px] text-muted">Today · Cab · Cash</p>
        <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full w-[65%] rounded-full bg-accent" /></div>
        <p className="mt-1 text-[9px] font-semibold text-muted">65% of the way</p>
      </div>
      <div className="absolute right-[2%] top-[70%] flex w-[40%] items-center gap-2 rounded-2xl bg-surface p-3 shadow-sheet">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-success/15 text-success"><i className="ri-shield-check-fill" aria-hidden="true" /></span>
        <div className="leading-tight">
          <p className="text-[11px] font-bold">OTP verified</p>
          <p className="text-[9px] text-muted">Ride started safely</p>
        </div>
      </div>
    </div>
  )
}

export default function Landing() {
  const { account, role } = useAuth()
  const { dark, toggle } = useTheme()
  const [open, setOpen] = useState(false)
  const home = role === 'captain' ? '/captain-home' : '/home'

  return (
    <div className="min-h-dvh overflow-x-hidden bg-bg">
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="pointer-events-none absolute left-0 top-0 h-130 w-130 -translate-x-1/3 rounded-full bg-lilac blur-3xl" aria-hidden="true" />

      <header className="relative z-30 mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 safe-t">
        <Link to="/" aria-label="Gatirix home"><Logo size={38} /></Link>
        <nav aria-label="Primary" className="hidden items-center gap-9 text-[15px] font-medium lg:flex">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="transition hover:text-emph">{label}</a>
          ))}
          <Link to="/captain-signup" className="transition hover:text-emph">Drive</Link>
        </nav>
        <div className="flex items-center gap-2 text-[15px] font-medium">
          <button type="button" onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'} className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface-2">
            <i className={dark ? 'ri-sun-line text-lg' : 'ri-moon-line text-lg'} aria-hidden="true" />
          </button>
          {account ? (
            <Link to={home} className="rounded-xl bg-brand px-5 py-2.5 font-bold text-brand-ink shadow-cta">Open app</Link>
          ) : (
            <>
              <Link to="/login" className="hidden px-3 py-2.5 hover:text-emph sm:block">Login</Link>
              <Link to="/signup" className="hidden rounded-lg border border-ink px-5 py-2 hover:bg-ink hover:text-bg sm:block">Sign up</Link>
            </>
          )}
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" aria-label="Toggle navigation" className="grid h-10 w-10 place-items-center rounded-full border border-line lg:hidden">
            <i className={open ? 'ri-close-line text-xl' : 'ri-menu-line text-xl'} aria-hidden="true" />
          </button>
        </div>
        {open && (
          <div id="mobile-nav" className="glass absolute inset-x-5 top-full z-40 animate-pop rounded-2xl border border-line p-3 shadow-sheet lg:hidden">
            {NAV.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-3 font-semibold hover:bg-surface-2">{label}</a>
            ))}
            <Link to="/captain-signup" className="block rounded-xl px-4 py-3 font-semibold hover:bg-surface-2">Drive &amp; earn</Link>
            {!account && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link to="/login" className="rounded-xl border border-line py-3 text-center font-bold">Login</Link>
                <Link to="/signup" className="rounded-xl bg-brand py-3 text-center font-bold text-brand-ink">Sign up</Link>
              </div>
            )}
          </div>
        )}
      </header>

      <main id="main">
        {/* ------------------------------------------------------------ hero */}
        <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pb-20 pt-6 lg:grid-cols-[1.05fr_1fr] lg:pt-14">
          <div className="relative z-10 animate-rise">
            <p className="text-sm font-bold uppercase tracking-wide text-emph sm:text-base">Smart rides across the city</p>
            <h1 className="mt-4 text-[2.6rem] leading-[1.12] sm:text-6xl lg:text-[4.25rem]">
              Ride, <Scribble>relax</Scribble> and reach every place on time
            </h1>
            <p className="mt-6 max-w-lg text-base text-muted sm:text-lg">
              Gatirix connects riders and captains with live maps, honest pricing and safety built in. Book a Moto, Auto or Cab in a few taps and watch your ride arrive.
            </p>
            <div className="mt-9 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Link to={account ? home : '/signup'} className="inline-flex min-h-14 items-center justify-center rounded-lg bg-brand px-9 text-base font-bold text-brand-ink shadow-cta transition hover:brightness-105 active:scale-95">
                {account ? 'Open the app' : 'Book a ride'}
              </Link>
              <a href="#how" className="group flex items-center gap-4 font-medium text-muted transition hover:text-ink">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-accent text-xl text-white shadow-[0_14px_24px_-10px_rgba(223,105,81,0.9)] transition group-hover:scale-110">
                  <i className="ri-play-fill" aria-hidden="true" />
                </span>
                See how it works
              </a>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-6">
              {[['4', 'Ride types'], ['₹0', 'Hidden fees'], ['24/7', 'Safety tools']].map(([n, l]) => (
                <div key={l}>
                  <dt className="font-display text-3xl font-bold">{n}</dt>
                  <dd className="text-sm text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <HeroArt />
        </section>

        {/* ----------------------------------------------------------- rides */}
        <section id="rides" className="mx-auto max-w-7xl scroll-mt-10 px-5 py-16">
          <p className="text-center text-sm font-bold uppercase tracking-wide text-muted">Pick your style</p>
          <h2 className="mt-2 text-center text-3xl sm:text-5xl">Choose a ride that fits</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {RIDES.map(([key, name, price, seats, text]) => {
              const m = VEHICLE_META[key]
              return (
                <article key={key} className="group overflow-hidden rounded-3xl bg-surface shadow-card ring-1 ring-line transition hover:-translate-y-1.5 hover:shadow-sheet">
                  <div className="relative grid h-44 place-items-center" style={{ background: m.bg }}>
                    <i className={`${m.icon} text-7xl transition group-hover:scale-110`} style={{ color: m.fg }} aria-hidden="true" />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl">{name}</h3>
                      <span className="font-bold">{price}</span>
                    </div>
                    <p className="mt-1 text-sm text-muted">{text}</p>
                    <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-muted"><i className="ri-user-3-line" aria-hidden="true" /> {seats}</p>
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        {/* -------------------------------------------------------- features */}
        <section id="features" className="mx-auto max-w-7xl scroll-mt-10 px-5 py-16">
          <p className="text-center text-sm font-bold uppercase tracking-wide text-muted">What we offer</p>
          <h2 className="mt-2 text-center text-3xl sm:text-5xl">Everything a modern ride needs</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(([icon, title, text], i) => (
              <article key={title} className={`rounded-3xl p-6 transition hover:-translate-y-1 hover:shadow-card ${i % 4 === 1 ? 'bg-cream' : 'bg-surface ring-1 ring-line'}`}>
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand/25 text-2xl" aria-hidden="true"><i className={icon} aria-hidden="true" /></span>
                <h3 className="mt-5 text-lg">{title}</h3>
                <p className="mt-2 text-sm text-muted">{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------------------ how */}
        <section id="how" className="mx-auto max-w-7xl scroll-mt-10 px-5 py-16">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-muted">Easy and fast</p>
              <h2 className="mt-2 text-3xl sm:text-5xl">Book your next ride in 3 easy steps</h2>
              <ol className="mt-10 space-y-8">
                {STEPS.map(([icon, title, text], i) => (
                  <li key={title} className="flex gap-5">
                    <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl ${['bg-brand text-brand-ink', 'bg-accent text-white', 'bg-sky text-white'][i]}`} aria-hidden="true"><i className={icon} aria-hidden="true" /></span>
                    <div>
                      <h3 className="text-lg">{i + 1}. {title}</h3>
                      <p className="mt-1 text-muted">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="relative mx-auto w-full max-w-sm" aria-hidden="true">
              <div className="rounded-3xl bg-surface p-5 shadow-sheet ring-1 ring-line">
                <div className="mb-4 h-32 overflow-hidden rounded-2xl bg-cream">
                  <svg viewBox="0 0 320 128" className="h-full w-full"><path d="M20 100C80 100 80 30 150 40s90 50 150-20" stroke="#181E4B" strokeWidth="4" strokeDasharray="1 9" strokeLinecap="round" fill="none" /><circle cx="20" cy="100" r="8" fill="#181E4B" /><rect x="292" y="12" width="16" height="16" rx="4" fill="#DF6951" /></svg>
                </div>
                <p className="font-bold">Trip to Cyber Hub</p>
                <p className="text-sm text-muted">Today · 6:40 PM · Cab</p>
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-surface-2 p-3 text-sm">
                  <span className="font-semibold">Total (upfront)</span><span className="font-display text-xl font-bold">₹248</span>
                </div>
                <div className="mt-3 flex -space-x-2">
                  {['bg-brand', 'bg-accent', 'bg-sky'].map((c) => <span key={c} className={`h-8 w-8 rounded-full border-2 border-surface ${c}`} />)}
                  <span className="pl-4 text-xs leading-8 text-muted">Split with friends</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------- safety */}
        <section id="safety" className="mx-auto max-w-7xl scroll-mt-10 px-5 py-12">
          <div className="relative overflow-hidden rounded-4xl bg-panel p-8 text-white sm:p-14">
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-accent/30 blur-3xl" aria-hidden="true" />
            <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-brand">Built-in safety</p>
                <h2 className="mt-2 text-3xl text-white sm:text-5xl">Travel with people looking out for you</h2>
                <p className="mt-4 max-w-md text-white/80">Every trip starts with a private OTP, can be shared live with someone you trust and has an SOS button one tap away.</p>
              </div>
              <ul className="grid gap-3 sm:grid-cols-2">
                {[['ri-lock-password-line', 'Private start OTP'], ['ri-share-forward-line', 'Live trip sharing'], ['ri-alarm-warning-line', 'In-ride SOS alert'], ['ri-phone-line', 'One-tap 112 call']].map(([icon, label]) => (
                  <li key={label} className="flex items-center gap-3 rounded-2xl bg-white/10 p-4 font-semibold backdrop-blur">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-lg text-brand-ink" aria-hidden="true"><i className={icon} aria-hidden="true" /></span>{label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ----------------------------------------------------------- drive */}
        <section className="mx-auto max-w-7xl px-5 py-16">
          <div className="grid items-center gap-8 rounded-4xl bg-cream p-8 sm:p-14 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <h2 className="text-3xl sm:text-5xl">Drive on your terms. Earn what you deserve.</h2>
              <p className="mt-4 max-w-lg text-muted">Keep 85% of every fare and 100% of tips. See where riders are asking for rides with live demand zones.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/captain-signup" className="inline-flex min-h-14 items-center justify-center rounded-lg bg-brand px-8 font-bold text-brand-ink shadow-cta">Become a captain</Link>
                <Link to="/captain-login" className="inline-flex min-h-14 items-center justify-center rounded-lg border border-ink px-8 font-bold hover:bg-ink hover:text-bg">Captain login</Link>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-4 text-center">
              {[['85%', 'of each fare'], ['100%', 'of your tips'], ['7 days', 'earnings view'], ['24/7', 'go online anytime']].map(([n, l]) => (
                <div key={l} className="rounded-2xl bg-surface p-5 shadow-card">
                  <dt className="font-display text-3xl font-bold text-emph">{n}</dt>
                  <dd className="text-sm text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-10 text-sm text-muted sm:flex-row">
          <Logo size={30} className="text-ink" />
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2 font-medium">
            <Link to="/login" className="hover:text-ink">Rider login</Link>
            <Link to="/captain-login" className="hover:text-ink">Captain login</Link>
            <a href="#safety" className="hover:text-ink">Safety</a>
          </nav>
          <p>© {new Date().getFullYear()} Gatirix. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
