import { useId } from 'react'
import { initials } from '../lib/format'
import { useFocusTrap } from '../hooks/useFocusTrap'

/* ------------------------------------------------------------------ brand */
export function Logo({ size = 36, text = true, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
        <rect width="64" height="64" rx="16" fill="#181E4B" />
        <path d="M42 24a13 13 0 1 0 2.5 10H32" fill="none" stroke="#F1A501" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="46" cy="18" r="4.5" fill="#DF6951" />
      </svg>
      {text && <span className="font-display text-xl font-bold tracking-tight">Gatirix</span>}
    </span>
  )
}

/** Coral hand-drawn underline (from the reference headline) */
export function Scribble({ children }) {
  return (
    <span className="scribble">
      {children}
      <svg viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 8 C 40 2, 90 11, 130 5 S 185 4, 198 7" pathLength="1" fill="none" stroke="#DF6951" strokeWidth="4" strokeLinecap="round" />
      </svg>
    </span>
  )
}

export function Spinner({ className = 'h-5 w-5' }) {
  return <span className={`inline-block animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} role="status" aria-label="Loading" />
}

export function FullScreenLoader({ label = 'Loading…' }) {
  return (
    <div className="grid h-dvh place-items-center bg-bg" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <Logo size={56} text={false} className="animate-float" />
        <div className="flex items-center gap-2 text-sm font-medium text-muted">
          <Spinner className="h-4 w-4" /> {label}
        </div>
      </div>
    </div>
  )
}

export function Skeleton({ className = 'h-20' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

/* ---------------------------------------------------------------- ratings */
export function Stars({ value, size = 'text-sm' }) {
  if (value == null) return <span className="text-xs font-semibold text-muted">New</span>
  return (
    <span className={`inline-flex items-center gap-1 font-bold ${size}`} aria-label={`Rated ${Number(value).toFixed(1)} out of 5`}>
      <i className="ri-star-fill text-brand" aria-hidden="true" />
      {Number(value).toFixed(1)}
    </span>
  )
}

export function StarInput({ value, onChange, size = 'text-4xl' }) {
  return (
    <div className="flex justify-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(n)}
          className={`${size} leading-none transition active:scale-90 ${n <= value ? 'text-brand' : 'text-line'}`}
        >
          <i className={n <= value ? 'ri-star-fill' : 'ri-star-line'} aria-hidden="true" />
        </button>
      ))}
    </div>
  )
}

export function Avatar({ person, size = 48, tone = 'bg-brand text-brand-ink' }) {
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-bold ${tone}`} style={{ width: size, height: size, fontSize: size * 0.36 }}>
      {initials(person)}
    </span>
  )
}

/* ---------------------------------------------------------------- buttons */
const BUTTON_STYLES = {
  primary: 'bg-brand text-brand-ink shadow-cta hover:brightness-105',
  dark: 'bg-ink text-bg hover:opacity-90',
  accent: 'bg-accent text-accent-ink hover:brightness-105',
  soft: 'border border-line bg-surface-2 text-ink hover:brightness-95',
  outline: 'border-2 border-ink text-ink hover:bg-ink hover:text-bg',
  danger: 'bg-danger/10 text-danger hover:bg-danger/20',
  success: 'bg-success text-white hover:brightness-110 dark:text-brand-ink',
  ghost: 'text-ink hover:bg-surface-2',
}

export function Button({ variant = 'primary', loading = false, className = '', children, type = 'button', ...rest }) {
  return (
    <button
      type={type}
      {...rest}
      disabled={rest.disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 text-base font-bold transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${BUTTON_STYLES[variant]} ${className}`}
    >
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  )
}

export function IconButton({ icon, label, onClick, className = '', badge }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`glass relative grid h-11 w-11 place-items-center rounded-full border border-line text-xl text-ink shadow-card transition hover:brightness-95 active:scale-95 ${className}`}
    >
      <i className={icon} aria-hidden="true" />
      {badge ? <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-accent ring-2 ring-surface" /> : null}
    </button>
  )
}

/* ----------------------------------------------------------------- inputs */
export const inputClass =
  'h-12 w-full rounded-xl border border-line bg-surface-2 px-4 font-medium text-ink outline-none transition placeholder:text-muted/80 focus:border-ink focus:bg-surface focus:ring-2 focus:ring-brand/60 disabled:opacity-60 aria-[invalid=true]:border-danger'

/** Labelled text input with inline validation message (wired up for screen readers). */
export function TextField({ label, error, hint, icon, right, className = '', inputClassName = '', ...rest }) {
  const id = useId()
  const msgId = `${id}-msg`
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        {icon && <i className={`${icon} pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-lg text-muted`} aria-hidden="true" />}
        <input id={id} aria-invalid={error ? 'true' : undefined} aria-describedby={error || hint ? msgId : undefined} className={`${inputClass} ${icon ? 'pl-11' : ''} ${right ? 'pr-12' : ''} ${inputClassName}`} {...rest} />
        {right}
      </div>
      {(error || hint) && (
        <p id={msgId} role={error ? 'alert' : undefined} className={`mt-1.5 text-xs font-medium ${error ? 'text-danger' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

export function Chip({ active, onClick, icon, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={!!active}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-semibold transition active:scale-95 ${active ? 'border-brand bg-brand/20 text-ink' : 'border-line bg-surface text-ink hover:bg-surface-2'}`}
    >
      {icon && <i className={icon} aria-hidden="true" />}
      {children}
    </button>
  )
}

/** Two-way switch, e.g. Rider / Captain */
export function Segmented({ value, onChange, options, label }) {
  return (
    <div role="tablist" aria-label={label} className="grid grid-flow-col auto-cols-fr gap-1 rounded-xl bg-surface-2 p-1">
      {options.map(([key, text, icon]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={value === key}
          onClick={() => onChange(key)}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold transition ${value === key ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'}`}
        >
          {icon && <i className={icon} aria-hidden="true" />}
          {text}
        </button>
      ))}
    </div>
  )
}

/* ----------------------------------------------------------------- layout */
/** Bottom sheet on phones, floating glass card on larger screens */
export function Sheet({ children, className = '', maxH = 'max-h-[82dvh]' }) {
  return (
    <section
      className={`glass fixed inset-x-0 bottom-0 z-30 animate-sheet-in overflow-y-auto overscroll-contain rounded-t-[28px] border border-b-0 border-line px-5 pt-3 text-ink shadow-sheet safe-b md:inset-x-auto md:bottom-5 md:left-5 md:w-[430px] md:rounded-[28px] md:border-b md:pt-5 ${maxH} ${className}`}
    >
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line md:hidden" aria-hidden="true" />
      {children}
    </section>
  )
}

export function Modal({ open, onClose, title, children }) {
  const ref = useFocusTrap(open, onClose)
  const titleId = useId()
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[1500] flex animate-fade-in items-end justify-center bg-ink/55 backdrop-blur-sm md:items-center" onClick={onClose}>
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-md animate-sheet-in overflow-y-auto rounded-t-[28px] bg-surface p-5 text-ink shadow-sheet outline-none safe-b md:rounded-[28px]"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 id={titleId} className="text-xl">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-2 text-lg">
            <i className="ri-close-line" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Row({ icon, title, subtitle, right, className = '' }) {
  return (
    <div className={`flex items-center gap-3 py-3 ${className}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface-2 text-lg text-muted">
        <i className={icon} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-bold">{title}</p>
        {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

export function Card({ className = '', children, ...rest }) {
  return (
    <section className={`rounded-3xl border border-line bg-surface p-5 shadow-card ${className}`} {...rest}>
      {children}
    </section>
  )
}

export function EmptyState({ icon, title, text, children }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-full bg-cream text-4xl text-emph" aria-hidden="true">
        <i className={icon} aria-hidden="true" />
      </span>
      <h3 className="mt-3 text-xl">{title}</h3>
      {text && <p className="max-w-xs text-sm text-muted">{text}</p>}
      {children}
    </div>
  )
}

/** Inline failure with a retry button (used when a page's data cannot be loaded) */
export function ErrorState({ message, onRetry }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-3xl border border-line bg-surface px-6 py-10 text-center shadow-card">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-danger/10 text-3xl text-danger" aria-hidden="true">
        <i className="ri-wifi-off-line" aria-hidden="true" />
      </span>
      <h3 className="text-lg">Something went wrong</h3>
      <p className="max-w-xs text-sm text-muted">{message}</p>
      {onRetry && (
        <Button variant="soft" onClick={onRetry}>
          <i className="ri-refresh-line" aria-hidden="true" /> Try again
        </Button>
      )}
    </div>
  )
}

export function Badge({ tone = 'neutral', children, className = '' }) {
  const tones = {
    neutral: 'bg-surface-2 text-ink',
    brand: 'bg-brand/25 text-ink',
    accent: 'bg-accent/15 text-emph',
    success: 'bg-success/15 text-success',
    danger: 'bg-danger/10 text-danger',
    sky: 'bg-sky/15 text-ink',
  }
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tones[tone]} ${className}`}>{children}</span>
}
