import { useState } from 'react'
import { useNavigate } from 'react-router'
import { api, errMsg } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useTheme } from '../context/ThemeContext'
import { validate } from '../lib/validate'
import PageShell from '../components/PageShell'
import LocationField from '../components/ride/LocationField'
import { Avatar, Button, Stars, TextField } from '../components/ui'
import { fullName, grams, inr } from '../lib/format'

const stat = (k, v) => (
  <div key={k} className="rounded-2xl border border-line bg-surface p-3 text-center shadow-card">
    <p className="font-display text-lg font-bold">{v}</p>
    <p className="text-xs text-muted">{k}</p>
  </div>
)

export default function Profile() {
  const { account, role, setAccount, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const { dark, toggle } = useTheme()
  const isCaptain = role === 'captain'

  const [first, setFirst] = useState(account?.fullname?.firstname || '')
  const [last, setLast] = useState(account?.fullname?.lastname || '')
  const [phone, setPhone] = useState(account?.phone || '')
  const [touched, setTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [label, setLabel] = useState('Home')
  const [place, setPlace] = useState(null)
  const [adding, setAdding] = useState(false)

  const errors = validate({ firstname: first, lastname: last, phone }, ['firstname', 'lastname', 'phone'])
  const show = (k) => (touched ? errors[k] : undefined)

  const save = async () => {
    setTouched(true)
    if (Object.keys(errors).length) return
    setSaving(true)
    try {
      const { data } = await api.patch('/users/profile', { firstname: first.trim(), lastname: last.trim(), phone: phone.trim() })
      setAccount(data.user)
      toast('Profile updated', 'success')
    } catch (e) {
      toast(errMsg(e), 'error')
    } finally {
      setSaving(false)
    }
  }

  const addPlace = async () => {
    if (!place || !label.trim()) return toast('Pick a label and a place', 'error')
    setAdding(true)
    try {
      const { data } = await api.post('/users/places', { label: label.trim(), ...place })
      setAccount(data.user)
      setPlace(null)
      setLabel('Work')
      toast('Place saved', 'success')
    } catch (e) {
      toast(errMsg(e), 'error')
    } finally {
      setAdding(false)
    }
  }

  const removePlace = async (id) => {
    try {
      const { data } = await api.delete(`/users/places/${id}`)
      setAccount(data.user)
    } catch (e) {
      toast(errMsg(e), 'error')
    }
  }

  return (
    <PageShell title="Profile">
      <div className="relative mb-5 flex items-center gap-4 overflow-hidden rounded-3xl bg-cream p-5">
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-brand/30 blur-2xl" aria-hidden="true" />
        <Avatar person={account} size={68} tone={isCaptain ? 'bg-accent text-accent-ink' : 'bg-brand text-brand-ink'} />
        <div className="relative min-w-0">
          <p className="truncate font-display text-2xl font-bold">{fullName(account)}</p>
          <p className="truncate text-sm text-muted">{account?.email}</p>
          <div className="mt-1 flex items-center gap-2"><Stars value={account?.rating} /><span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-bold">{isCaptain ? 'Captain' : 'Rider'}</span></div>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3">
        {stat('Rides', account?.ridesCompleted ?? 0)}
        {isCaptain ? stat('Earned', inr(account?.totalEarnings || 0)) : stat('CO₂e', grams(account?.co2Grams))}
        {stat('Rating', account?.rating ?? 'New')}
      </div>

      {isCaptain && (
        <section className="mb-5 rounded-3xl border border-line bg-surface p-5 shadow-card">
          <h2 className="mb-2 text-lg">Vehicle</h2>
          <p className="text-sm text-muted">{account?.vehicle?.color} {account?.vehicle?.model} · {account?.vehicle?.vehicleType?.toUpperCase()} · {account?.vehicle?.capacity} seats</p>
          <p className="mt-3 inline-block rounded-lg border-2 border-ink px-3 py-1 font-bold tracking-wider">{account?.vehicle?.plate}</p>
        </section>
      )}

      {!isCaptain && (
        <>
          <section className="mb-5 space-y-4 rounded-3xl border border-line bg-surface p-5 shadow-card">
            <h2 className="text-lg">Personal details</h2>
            <div className="grid grid-cols-2 gap-3">
              <TextField label="First name" value={first} onChange={(e) => setFirst(e.target.value)} error={show('firstname')} autoComplete="given-name" />
              <TextField label="Last name" value={last} onChange={(e) => setLast(e.target.value)} error={show('lastname')} autoComplete="family-name" />
            </div>
            <TextField label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} error={show('phone')} inputMode="tel" autoComplete="tel" />
            <Button onClick={save} loading={saving} className="w-full">Save changes</Button>
          </section>

          <section className="mb-5 rounded-3xl border border-line bg-surface p-5 shadow-card">
            <h2 className="mb-3 text-lg">Saved places</h2>
            <ul className="mb-4 space-y-2">
              {account?.savedPlaces?.length === 0 && <li className="text-sm text-muted">Save Home and Work to book in one tap.</li>}
              {account?.savedPlaces?.map((p) => (
                <li key={p._id} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand/25" aria-hidden="true"><i className="ri-bookmark-fill" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1"><p className="font-semibold">{p.label}</p><p className="truncate text-xs text-muted">{p.address}</p></div>
                  <button type="button" onClick={() => removePlace(p._id)} aria-label={`Remove ${p.label}`} className="grid h-9 w-9 place-items-center rounded-full text-danger hover:bg-danger/10"><i className="ri-delete-bin-6-line text-lg" aria-hidden="true" /></button>
                </li>
              ))}
            </ul>
            <div className="mb-3 flex gap-2" role="group" aria-label="Label shortcuts">
              {['Home', 'Work', 'Gym'].map((l) => (
                <button key={l} type="button" onClick={() => setLabel(l)} aria-pressed={label === l} className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${label === l ? 'border-brand bg-brand/20' : 'border-line'}`}>{l}</button>
              ))}
            </div>
            <TextField label="Label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={30} className="mb-3" />
            <LocationField icon="ri-map-pin-2-line" placeholder="Search an address" value={place} onSelect={setPlace} />
            <Button variant="soft" onClick={addPlace} loading={adding} disabled={!place} className="mt-3 w-full">Save place</Button>
          </section>
        </>
      )}

      <section className="rounded-3xl border border-line bg-surface p-2 shadow-card">
        <button type="button" onClick={toggle} role="switch" aria-checked={dark} className="flex w-full items-center justify-between rounded-2xl p-3 font-semibold hover:bg-surface-2">
          <span className="flex items-center gap-3"><i className={`${dark ? 'ri-moon-fill' : 'ri-sun-fill'} text-xl text-brand`} aria-hidden="true" />Dark mode</span>
          <span className={`relative h-7 w-12 rounded-full transition ${dark ? 'bg-brand' : 'bg-line'}`} aria-hidden="true"><span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${dark ? 'left-5.5' : 'left-0.5'}`} /></span>
        </button>
        <button type="button" onClick={async () => { await logout(); navigate('/', { replace: true }) }} className="flex w-full items-center gap-3 rounded-2xl p-3 font-semibold text-danger hover:bg-danger/10">
          <i className="ri-logout-box-r-line text-xl" aria-hidden="true" /> Log out
        </button>
      </section>
    </PageShell>
  )
}
