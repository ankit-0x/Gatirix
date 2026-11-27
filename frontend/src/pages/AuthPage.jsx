import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { validate } from '../lib/validate'
import { VEHICLE_CAPACITY, VEHICLE_META, VEHICLE_TYPES } from '../lib/constants'
import { Button, Logo, Scribble, Segmented, TextField } from '../components/ui'

const EMPTY = { firstname: '', lastname: '', email: '', phone: '', password: '', vehicleType: 'car', color: '', plate: '', model: '' }

const PERKS = {
  user: ['Upfront prices with a full fare breakdown', 'Share your live trip with anyone, no app needed', 'Pay with wallet or cash and split fares in a tap'],
  captain: ['Keep 85% of every fare and 100% of tips', 'Live demand zones show where to drive', 'A clear daily earnings dashboard'],
}

export default function AuthPage({ role = 'user', mode = 'login' }) {
  const { login, account, role: currentRole, loading } = useAuth()
  const navigate = useNavigate()

  const isCaptain = role === 'captain'
  const isSignup = mode === 'signup'

  const [form, setForm] = useState(EMPTY)
  const [touched, setTouched] = useState({})
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    setTouched({})
  }, [role, mode])

  const fields = ['email', 'password', ...(isSignup ? ['firstname', 'lastname', 'phone', ...(isCaptain ? ['color', 'plate'] : [])] : [])]
  const errors = validate(form, isSignup ? fields : ['email'])
  if (!isSignup && !form.password) errors.password = 'Enter your password'
  const shown = (k) => (touched[k] ? errors[k] : undefined)
  const bind = (k) => ({
    value: form[k],
    onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })),
    onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
    error: shown(k),
  })

  if (!loading && account) return <Navigate to={currentRole === 'captain' ? '/captain-home' : '/home'} replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (Object.keys(errors).length) {
      setTouched(Object.fromEntries(fields.map((f) => [f, true])))
      return
    }
    setBusy(true)
    try {
      const base = isCaptain ? '/captains' : '/users'
      let body = { email: form.email.trim(), password: form.password }
      if (isSignup) {
        body = { ...body, firstname: form.firstname.trim(), lastname: form.lastname.trim(), phone: form.phone.trim() }
        if (isCaptain) {
          body.vehicle = { vehicleType: form.vehicleType, color: form.color.trim(), plate: form.plate.trim(), model: form.model.trim(), capacity: VEHICLE_CAPACITY[form.vehicleType] }
        }
      }
      const { data } = await api.post(`${base}/${mode}`, body)
      login(role, data.token, isCaptain ? data.captain : data.user)
      navigate(isCaptain ? '/captain-home' : '/home', { replace: true })
    } catch (err) {
      setError(errMsg(err))
    } finally {
      setBusy(false)
    }
  }

  const paths = {
    user: isSignup ? '/signup' : '/login',
    captain: isSignup ? '/captain-signup' : '/captain-login',
  }
  const otherMode = isSignup ? (isCaptain ? '/captain-login' : '/login') : isCaptain ? '/captain-signup' : '/signup'

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-cream p-12 lg:flex lg:flex-col lg:justify-between" aria-hidden="true">
        <div className="absolute -right-32 -top-24 h-[28rem] w-[28rem] rounded-full bg-brand/30 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-accent/25 blur-3xl" />
        <Link to="/" tabIndex={-1} className="relative z-10"><Logo size={42} /></Link>
        <div className="relative z-10 max-w-lg">
          <h2 className="text-5xl leading-[1.12]">
            {isCaptain ? (
              <>Drive on your terms. <Scribble>Earn</Scribble> what you deserve.</>
            ) : (
              <>Rides that feel safe, <Scribble>fair</Scribble> and fast.</>
            )}
          </h2>
          <ul className="mt-9 space-y-4 text-lg font-medium">
            {PERKS[role].map((t) => (
              <li key={t} className="flex gap-3">
                <i className="ri-checkbox-circle-fill text-2xl text-accent" aria-hidden="true" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative z-10 flex items-center gap-4 rounded-2xl bg-surface p-4 shadow-sheet">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-brand text-xl text-brand-ink"><i className="ri-navigation-fill" aria-hidden="true" /></span>
          <div className="flex-1">
            <p className="font-bold">Captain arrives in 4 min</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full w-2/3 rounded-full bg-accent" /></div>
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-8 safe-t safe-b">
        <div className="w-full max-w-md animate-rise">
          <Link to="/" aria-label="Gatirix home" className="mb-8 inline-block lg:hidden"><Logo size={36} /></Link>

          <Segmented
            label="Account type"
            value={role}
            onChange={(r) => navigate(paths[r])}
            options={[['user', 'Rider', 'ri-user-3-line'], ['captain', 'Captain', 'ri-steering-2-line']]}
          />

          <h1 className="mt-7 text-3xl sm:text-4xl">{isSignup ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mb-6 mt-2 text-muted">
            {isSignup ? (isCaptain ? 'Start earning in a few minutes.' : 'Book your first ride in under a minute.') : 'Log in to continue your journey.'}
          </p>

          <form onSubmit={submit} className="space-y-4" noValidate>
            {isSignup && (
              <div className="grid grid-cols-2 gap-3">
                <TextField label="First name" autoComplete="given-name" placeholder="Aarav" {...bind('firstname')} />
                <TextField label="Last name" autoComplete="family-name" placeholder="Sharma" {...bind('lastname')} />
              </div>
            )}
            <TextField label="Email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" {...bind('email')} />
            {isSignup && <TextField label="Phone (optional)" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" {...bind('phone')} />}
            <TextField
              label="Password"
              type={show ? 'text' : 'password'}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              placeholder={isSignup ? 'At least 8 characters, with a number' : 'Your password'}
              hint={isSignup && !shown('password') ? '8+ characters with a letter and a number' : undefined}
              right={
                <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show} className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-xl text-muted hover:bg-surface-2">
                  <i className={show ? 'ri-eye-off-line' : 'ri-eye-line'} aria-hidden="true" />
                </button>
              }
              {...bind('password')}
            />

            {isSignup && isCaptain && (
              <fieldset className="space-y-3 rounded-2xl border border-line bg-surface-2/60 p-4">
                <legend className="px-2 text-sm font-bold">Your vehicle</legend>
                <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Vehicle type">
                  {VEHICLE_TYPES.map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      role="radio"
                      aria-checked={form.vehicleType === k}
                      onClick={() => setForm((f) => ({ ...f, vehicleType: k }))}
                      className={`rounded-xl border-2 py-2.5 text-xs font-bold transition ${form.vehicleType === k ? 'border-ink bg-brand/25' : 'border-transparent bg-surface'}`}
                    >
                      <i className={`${VEHICLE_META[k].icon} block text-xl`} aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <TextField label="Colour" placeholder="White" {...bind('color')} />
                  <TextField label="Number plate" placeholder="DL 01 AB 1234" inputClassName="uppercase" {...bind('plate')} />
                </div>
                <TextField label="Model (optional)" placeholder="Maruti Dzire" {...bind('model')} />
              </fieldset>
            )}

            {error && (
              <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger/10 px-4 py-3 text-sm font-semibold text-danger">
                <i className="ri-error-warning-fill mt-0.5" aria-hidden="true" /> {error}
              </p>
            )}

            <Button type="submit" loading={busy} className="w-full text-lg">
              {isSignup ? 'Create account' : 'Log in'}
            </Button>
          </form>

          <p className="mt-7 text-center text-sm text-muted">
            {isSignup ? 'Already have an account?' : 'New to Gatirix?'}{' '}
            <Link to={otherMode} className="font-bold text-emph underline-offset-4 hover:underline">
              {isSignup ? 'Log in' : 'Sign up'}
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
