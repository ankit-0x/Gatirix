import { Link } from 'react-router'
import { Button, Logo } from '../components/ui'

function ErrorLayout({ code, icon, title, text, children }) {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden bg-bg p-6 text-center">
      <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-cream" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 -left-24 h-80 w-80 rounded-full bg-lilac" aria-hidden="true" />
      <div className="relative z-10 max-w-md animate-rise">
        <Link to="/" aria-label="Gatirix home" className="mb-8 inline-block">
          <Logo size={44} />
        </Link>
        <div className="mx-auto mb-4 flex items-center justify-center gap-3 text-emph" aria-hidden="true">
          <span className="font-display text-7xl font-bold sm:text-8xl">{code}</span>
          <i className={`${icon} text-5xl text-brand`} />
        </div>
        <h1 className="text-3xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-sm text-muted">{text}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">{children}</div>
      </div>
    </main>
  )
}

export function NotFoundPage() {
  return (
    <ErrorLayout code="404" icon="ri-road-map-line" title="This road does not exist" text="The page you are looking for was moved or never existed. Let’s get you back on route.">
      <Link to="/" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-6 py-3 font-bold text-brand-ink shadow-cta">
        Back to home
      </Link>
    </ErrorLayout>
  )
}

export function ServerErrorPage({ onRetry }) {
  return (
    <ErrorLayout code="500" icon="ri-tools-line" title="We hit a bump" text="Something unexpected went wrong on our side. Try again, and if it keeps happening please come back in a few minutes.">
      <Button onClick={onRetry || (() => window.location.reload())}>
        <i className="ri-refresh-line" aria-hidden="true" /> Try again
      </Button>
      <Button variant="outline" onClick={() => window.location.assign('/')}>
        Go to home
      </Button>
    </ErrorLayout>
  )
}

export function NetworkErrorPage({ onRetry }) {
  return (
    <ErrorLayout code="···" icon="ri-wifi-off-line" title="No connection" text="We can’t reach Gatirix right now. Check your internet connection and try again.">
      <Button onClick={onRetry || (() => window.location.reload())}>
        <i className="ri-refresh-line" aria-hidden="true" /> Retry
      </Button>
    </ErrorLayout>
  )
}
