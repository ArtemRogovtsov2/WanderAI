import { useEffect, useState } from 'react'
import { useI18n } from '../../context/I18nContext.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import {
  getMe,
  mapApiUserToLocal,
  postLogin,
  postRegister,
  patchProfileProfile,
} from '../../api/wanderaiClient.js'

export default function AuthSheet({ view, onClose }) {
  const { t } = useI18n()
  const { login, useWanderBackend } = useAuth()
  const a = t.auth

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')

  const [companyName, setCompanyName] = useState('')
  const [orgPhone, setOrgPhone] = useState('')
  const [messengers, setMessengers] = useState('')
  const [companyDescription, setCompanyDescription] = useState('')

  const [prefActive, setPrefActive] = useState(false)
  const [prefFamily, setPrefFamily] = useState(false)
  const [budgetLevel, setBudgetLevel] = useState('')

  /** Для view === 'register': шаг выбора роли перед формой */
  const [registerPick, setRegisterPick] = useState(null)

  const [error, setError] = useState('')

  useEffect(() => {
    if (!view) {
      setRegisterPick(null)
      return
    }
    if (view === 'register_traveler') setRegisterPick('traveler')
    else if (view === 'register_organizer') setRegisterPick('organizer')
    else if (view === 'register') setRegisterPick(null)
  }, [view])

  if (!view) return null

  function resetAndClose() {
    setEmail('')
    setPassword('')
    setName('')
    setPhone('')
    setCompanyName('')
    setOrgPhone('')
    setMessengers('')
    setCompanyDescription('')
    setPrefActive(false)
    setPrefFamily(false)
    setBudgetLevel('')
    setRegisterPick(null)
    setError('')
    onClose?.()
  }

  async function handleLoginSubmit(e) {
    e.preventDefault()
    const em = email.trim()
    const pw = password.trim()
    if (!em || !pw) {
      setError(a.fillFields)
      return
    }
    if (useWanderBackend) {
      setError('')
      try {
        const r = await postLogin(em, pw)
        login(mapApiUserToLocal(r.user))
        resetAndClose()
      } catch (err) {
        setError(err?.message || 'Login failed')
      }
      return
    }
    const derived = em.split('@')[0]?.replace(/\./g, ' ') || 'Traveler'
    let meta = null
    try {
      meta = JSON.parse(localStorage.getItem('wanderai_session_meta_v1') || 'null')
    } catch {
      meta = null
    }
    if (meta && typeof meta.email === 'string' && meta.email === em) {
      login({
        email: em,
        name: typeof meta.name === 'string' && meta.name.trim() ? meta.name.trim() : derived,
        role: meta.role === 'organizer' ? 'organizer' : 'traveler',
        phone: meta.phone,
        organizer: meta.organizer,
        travelerPreferences: meta.travelerPreferences,
        age: meta.age,
        nationality: meta.nationality,
        avatarUrl:
          typeof meta.avatarUrl === 'string' && meta.avatarUrl.startsWith('data:image/')
            ? meta.avatarUrl
            : undefined,
      })
    } else {
      login({ email: em, name: derived, role: 'traveler' })
    }
    resetAndClose()
  }

  async function handleRegisterTraveler(e) {
    e.preventDefault()
    const em = email.trim()
    const pw = password.trim()
    const nm = name.trim()
    if (!em || !pw || !nm) {
      setError(a.fillTraveler)
      return
    }
    const prefs = {}
    if (prefActive) prefs.activeTravel = true
    if (prefFamily) prefs.familyTravel = true
    if (budgetLevel) prefs.budgetLevel = budgetLevel
    if (useWanderBackend) {
      setError('')
      try {
        await postRegister({ email: em, password: pw, name: nm, role: 'traveler' })
        if (Object.keys(prefs).length) {
          await patchProfileProfile({ travelerPreferences: prefs, phone: phone.trim() || undefined })
        } else if (phone.trim()) {
          await patchProfileProfile({ phone: phone.trim() })
        }
        const me = await getMe()
        if (me) login(mapApiUserToLocal(me))
        resetAndClose()
      } catch (err) {
        setError(err?.message || 'Register failed')
      }
      return
    }
    login({
      email: em,
      name: nm,
      role: 'traveler',
      phone: phone.trim() || undefined,
      travelerPreferences: Object.keys(prefs).length ? prefs : undefined,
    })
    resetAndClose()
  }

  async function handleRegisterOrganizer(e) {
    e.preventDefault()
    const em = email.trim()
    const pw = password.trim()
    const co = companyName.trim()
    const ph = orgPhone.trim()
    if (!em || !pw || !co || !ph) {
      setError(a.fillOrganizer)
      return
    }
    if (useWanderBackend) {
      setError('')
      try {
        const reg = await postRegister({ email: em, password: pw, name: co, role: 'organizer' })
        await patchProfileProfile({
          name: co,
          phone: ph,
          organizer: {
            companyName: co,
            description: companyDescription.trim(),
            messengers: messengers.trim(),
            contactEmail: em,
            phone: ph,
          },
        })
        const me = await getMe()
        if (me) login(mapApiUserToLocal(me))
        else login(mapApiUserToLocal(reg.user))
        resetAndClose()
      } catch (err) {
        setError(err?.message || 'Register failed')
      }
      return
    }
    login({
      email: em,
      name: co,
      role: 'organizer',
      phone: ph,
      organizer: {
        companyName: co,
        description: companyDescription.trim(),
        messengers: messengers.trim(),
        contactEmail: em,
      },
    })
    resetAndClose()
  }

  if (view === 'login') {
    return (
      <div
        className="fixed inset-0 z-[300] flex items-end justify-center sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <button type="button" className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" aria-label={a.close} onClick={resetAndClose} />
        <div className="relative z-10 w-full max-w-md rounded-t-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl sm:rounded-2xl">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">{a.loginTitle}</h2>
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-lg border border-slate-600 px-2 py-0.5 text-slate-300 hover:bg-slate-800"
            >
              ✕
            </button>
          </div>
          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.email}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError('')
                }}
                autoComplete="email"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-emerald-500/15"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.password}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError('')
                }}
                autoComplete="current-password"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60 focus:ring-2 focus:ring-emerald-500/15"
              />
            </div>
            {error ? <p className="text-sm text-amber-200/90">{error}</p> : null}
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 py-3 text-sm font-semibold text-white"
            >
              {a.loginSubmit}
            </button>
          </form>
        </div>
      </div>
    )
  }

  if (view === 'register') {
    if (!registerPick) {
      return (
        <div
          className="fixed inset-0 z-[300] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <button type="button" className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" aria-label={a.close} onClick={resetAndClose} />
          <div className="relative z-10 w-full max-w-md rounded-t-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl sm:rounded-2xl">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold text-white">{a.registerPickTitle}</h2>
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg border border-slate-600 px-2 py-0.5 text-slate-300 hover:bg-slate-800"
              >
                ✕
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-400">{a.registerPickLead}</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRegisterPick('traveler')}
                className="min-h-[52px] rounded-2xl bg-gradient-to-r from-violet-600 to-emerald-600 px-4 py-3 text-sm font-semibold text-white"
              >
                {a.tabTraveler}
              </button>
              <button
                type="button"
                onClick={() => setRegisterPick('organizer')}
                className="min-h-[52px] rounded-2xl border border-violet-500/50 bg-violet-950/40 px-4 py-3 text-sm font-semibold text-violet-100"
              >
                {a.tabOrganizer}
              </button>
            </div>
          </div>
        </div>
      )
    }
  }

  const isTravelerForm = view === 'register_traveler' || (view === 'register' && registerPick === 'traveler')
  const isOrganizerForm = view === 'register_organizer' || (view === 'register' && registerPick === 'organizer')

  if (isTravelerForm) {
    return (
      <div
        className="fixed inset-0 z-[300] flex items-end justify-center sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <button type="button" className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" aria-label={a.close} onClick={resetAndClose} />
        <div className="relative z-10 max-h-[min(92vh,40rem)] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl sm:max-h-[90vh] sm:rounded-2xl">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">{a.registerTravelerTitle}</h2>
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-lg border border-slate-600 px-2 py-0.5 text-slate-300 hover:bg-slate-800"
            >
              ✕
            </button>
          </div>
          <form onSubmit={handleRegisterTraveler} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.name}</label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setError('')
                }}
                autoComplete="name"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.email}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError('')
                }}
                autoComplete="email"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.phoneOptional}</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value)
                  setError('')
                }}
                autoComplete="tel"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.password}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError('')
                }}
                autoComplete="new-password"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <fieldset className="space-y-2">
              <legend className="mb-1 text-xs font-medium text-slate-500">{a.prefsLegend}</legend>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" checked={prefActive} onChange={(e) => setPrefActive(e.target.checked)} />
                {a.prefActive}
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300">
                <input type="checkbox" checked={prefFamily} onChange={(e) => setPrefFamily(e.target.checked)} />
                {a.prefFamily}
              </label>
              <label className="mb-1 mt-2 block text-xs font-medium text-slate-500">{a.budgetOptional}</label>
              <select
                value={budgetLevel}
                onChange={(e) => setBudgetLevel(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100"
              >
                <option value="">{a.budgetNotSet}</option>
                <option value="economy">{a.budgetEconomy}</option>
                <option value="standard">{a.budgetStandard}</option>
                <option value="comfort">{a.budgetComfort}</option>
                <option value="premium">{a.budgetPremium}</option>
              </select>
            </fieldset>
            {error ? <p className="text-sm text-amber-200/90">{error}</p> : null}
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 py-3 text-sm font-semibold text-white"
            >
              {a.registerSubmitTraveler}
            </button>
          </form>
        </div>
      </div>
    )
  }

  if (isOrganizerForm) {
    return (
      <div
        className="fixed inset-0 z-[300] flex items-end justify-center sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
      >
        <button type="button" className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" aria-label={a.close} onClick={resetAndClose} />
        <div className="relative z-10 max-h-[min(92vh,40rem)] w-full max-w-md overflow-y-auto rounded-t-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl sm:max-h-[90vh] sm:rounded-2xl">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">{a.registerOrganizerTitle}</h2>
            <button
              type="button"
              onClick={resetAndClose}
              className="rounded-lg border border-slate-600 px-2 py-0.5 text-slate-300 hover:bg-slate-800"
            >
              ✕
            </button>
          </div>
          <form onSubmit={handleRegisterOrganizer} className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.companyName}</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => {
                  setCompanyName(e.target.value)
                  setError('')
                }}
                autoComplete="organization"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.email}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setError('')
                }}
                autoComplete="email"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.orgPhone}</label>
              <input
                type="tel"
                value={orgPhone}
                onChange={(e) => {
                  setOrgPhone(e.target.value)
                  setError('')
                }}
                autoComplete="tel"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.messengersOptional}</label>
              <input
                type="text"
                value={messengers}
                onChange={(e) => setMessengers(e.target.value)}
                placeholder="Telegram, WhatsApp…"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.companyDescription}</label>
              <textarea
                value={companyDescription}
                onChange={(e) => setCompanyDescription(e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 py-2 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">{a.password}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value)
                  setError('')
                }}
                autoComplete="new-password"
                className="min-h-[48px] w-full rounded-xl border border-slate-600 bg-slate-950/80 px-3 text-slate-100 outline-none focus:border-violet-500/60"
              />
            </div>
            <p className="text-xs text-amber-200/80">{a.organizerAiPaidNote}</p>
            {error ? <p className="text-sm text-amber-200/90">{error}</p> : null}
            <button
              type="submit"
              className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 py-3 text-sm font-semibold text-white"
            >
              {a.registerSubmitOrganizer}
            </button>
          </form>
        </div>
      </div>
    )
  }

  const info =
    view === 'profile'
      ? { title: a.profileTitle, body: a.profileBody }
      : view === 'about'
        ? { title: a.aboutTitle, body: a.aboutBody }
        : null

  if (!info) return null

  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <button type="button" className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" aria-label={a.close} onClick={resetAndClose} />
      <div className="relative z-10 w-full max-w-md rounded-t-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold text-white">{info.title}</h2>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-lg border border-slate-600 px-2 py-0.5 text-slate-300 hover:bg-slate-800"
          >
            ✕
          </button>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-400">{info.body}</p>
        <button
          type="button"
          onClick={resetAndClose}
          className="mt-6 w-full rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 py-3 text-sm font-semibold text-white"
        >
          {a.ok}
        </button>
      </div>
    </div>
  )
}
