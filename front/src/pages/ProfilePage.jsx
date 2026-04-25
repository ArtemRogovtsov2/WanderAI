import { useEffect, useRef, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { interpolate } from '../i18n/dictionaries.js'
import { LOGO_SRC } from '../components/planner/plannerMedia.js'
import UserAvatar from '../components/ui/UserAvatar.jsx'

const AVATAR_MAX_BYTES = 850_000
const AVATAR_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])

export default function ProfilePage() {
  const { t } = useI18n()
  const { user, isLoggedIn, logout, updateUser } = useAuth()
  const { setAuthView } = useOutletContext() || {}
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [nationality, setNationality] = useState('')
  const [savedFlash, setSavedFlash] = useState(false)
  const [nameError, setNameError] = useState('')
  const [avatarError, setAvatarError] = useState('')
  const fileRef = useRef(null)

  const p = t.profilePage

  useEffect(() => {
    if (!user) return
    setName(user.name || '')
    setAge(user.age != null ? String(user.age) : '')
    setNationality(user.nationality || '')
  }, [user])

  if (!isLoggedIn) {
    return (
      <div className="wa-page max-w-md text-center">
        <img src={LOGO_SRC} alt="" className="mx-auto h-16 w-16 rounded-2xl object-contain opacity-90" />
        <h1 className="wa-h1 mt-8">{p.guestTitle}</h1>
        <p className="wa-lead mx-auto">{p.guestText}</p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={() => setAuthView?.('login')} className="wa-btn-secondary w-full sm:w-auto">
            {t.nav.login}
          </button>
          <button type="button" onClick={() => setAuthView?.('register')} className="wa-btn-primary w-full sm:w-auto">
            {t.nav.register}
          </button>
        </div>
      </div>
    )
  }

  function handleAvatarChange(e) {
    setAvatarError('')
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!AVATAR_MIME.has(file.type)) {
      setAvatarError(p.errAvatarType)
      return
    }
    if (file.size > AVATAR_MAX_BYTES) {
      setAvatarError(p.errAvatarSize)
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : ''
      if (!dataUrl.startsWith('data:image/') || dataUrl.length >= 2_400_000) {
        setAvatarError(p.errAvatarSize)
        return
      }
      updateUser({ avatarUrl: dataUrl })
    }
    reader.onerror = () => setAvatarError(p.errAvatarType)
    reader.readAsDataURL(file)
  }

  function handleSaveProfile(e) {
    e.preventDefault()
    setNameError('')
    const nm = name.trim()
    if (!nm) {
      setNameError(p.errNameRequired)
      return
    }
    const nat = nationality.trim()
    const ageStr = String(age).trim()
    const ageNum = Number(ageStr)
    const patch = { name: nm, nationality: nat }
    if (!ageStr || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
      patch.age = undefined
    } else {
      patch.age = ageNum
    }
    updateUser(patch)
    setSavedFlash(true)
    window.setTimeout(() => setSavedFlash(false), 2000)
  }

  return (
    <div className="wa-page max-w-lg">
      <h1 className="wa-h1">{p.title}</h1>

      <div className="wa-form-block mt-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="flex shrink-0 flex-col items-center gap-3 sm:items-start">
            <UserAvatar src={user.avatarUrl} alt={user.name} size="lg" />
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={handleAvatarChange} />
            <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
              <button type="button" onClick={() => fileRef.current?.click()} className="wa-btn-secondary min-h-10 px-4 py-2 text-xs">
                {p.avatarChoose}
              </button>
              {user.avatarUrl ? (
                <button type="button" onClick={() => updateUser({ avatarUrl: null })} className="wa-btn-ghost min-h-10 px-4 py-2 text-xs">
                  {p.avatarRemove}
                </button>
              ) : null}
            </div>
            <p className="max-w-xs text-center text-xs leading-relaxed text-slate-500 sm:text-left">{p.avatarHint}</p>
            {avatarError ? <p className="wa-field-error text-center sm:text-left">{avatarError}</p> : null}
          </div>
          <div className="min-w-0 flex-1 border-t border-white/10 pt-6 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-6 sm:pt-1">
            <p className="truncate font-display text-lg font-semibold text-white">{interpolate(p.hello, { name: user.name })}</p>
            <p className="mt-1 truncate text-sm text-slate-400">
              {p.email}: {user.email}
            </p>
            <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-teal-300/90">
              {user.role === 'organizer' ? p.roleOrganizer : p.roleTraveler}
            </p>
            {user.role === 'organizer' ? (
              <Link to="/organizer" className="mt-2 inline-block text-sm text-teal-400 hover:underline">
                {p.dashboardCta} →
              </Link>
            ) : null}
            {user.phone ? (
              <p className="mt-2 text-sm text-slate-400">
                {p.phoneLabel}: {user.phone}
              </p>
            ) : null}
            <p className="mt-2 text-sm text-slate-400">
              {p.age}: <span className="text-slate-200">{user.age != null ? user.age : '—'}</span>
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {p.nationality}: <span className="text-slate-200">{user.nationality || '—'}</span>
            </p>
          </div>
        </div>
      </div>

      {user.role === 'traveler' ? (
        <div className="mt-6 space-y-3 rounded-2xl border border-white/10 bg-wa-card/50 p-5">
          <h2 className="wa-h2 text-base sm:text-lg">{p.favoritesSection}</h2>
          <Link to="/favorites" className="inline-block text-sm text-teal-400 hover:underline">
            {p.favoritesLink} →
          </Link>
          <div>
            <Link to="/match" className="text-sm text-indigo-300 hover:underline">
              {t.nav.aiMatch} →
            </Link>
          </div>
          <div>
            <Link to="/chats" className="text-sm text-teal-400 hover:underline">
              {p.chatsAndBookings} →
            </Link>
          </div>
        </div>
      ) : null}

      {user.role === 'organizer' ? (
        <div className="mt-6 space-y-4">
          <div className="rounded-2xl border border-amber-500/20 bg-amber-950/20 p-5">
            <h2 className="text-sm font-semibold text-amber-100">{p.organizerCommissionTitle}</h2>
            <p className="mt-2 text-sm text-amber-100/75">{p.organizerCommissionText}</p>
            <Link to="/legal/organizers" className="mt-3 inline-block text-xs text-amber-200 underline">
              {p.organizerLegalDocLink}
            </Link>
          </div>
          <div className="rounded-2xl border border-white/10 bg-wa-card/50 p-5">
            <h2 className="text-sm font-semibold text-slate-200">{p.organizerStatsTitle}</h2>
            <p className="mt-2 text-sm text-slate-500">{p.organizerStatsPlaceholder}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link to="/organizer/tours/new" className="text-sm text-teal-400 hover:underline">
                {t.nav.createTour} →
              </Link>
              <Link to="/organizer/messages" className="text-sm text-violet-300 hover:underline">
                {t.nav.organizerMessages} →
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSaveProfile} className="wa-form-block mt-8 space-y-5">
        <h2 className="font-display text-lg font-semibold text-white">{p.editSection}</h2>
        <div>
          <label className="wa-label" htmlFor="wa-profile-name">
            {t.auth.name}
          </label>
          <input
            id="wa-profile-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setNameError('')
            }}
            autoComplete="name"
            className="wa-input"
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? 'wa-profile-name-err' : undefined}
          />
          {nameError ? (
            <p id="wa-profile-name-err" className="wa-field-error">
              {nameError}
            </p>
          ) : null}
        </div>
        <div>
          <label className="wa-label" htmlFor="wa-profile-age">
            {t.auth.age}
          </label>
          <input
            id="wa-profile-age"
            type="number"
            inputMode="numeric"
            min={1}
            max={120}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            className="wa-input"
            placeholder="25"
          />
        </div>
        <div>
          <label className="wa-label" htmlFor="wa-profile-nat">
            {t.auth.nationality}
          </label>
          <input
            id="wa-profile-nat"
            type="text"
            value={nationality}
            onChange={(e) => setNationality(e.target.value)}
            autoComplete="country-name"
            className="wa-input"
            placeholder={t.auth.nationality}
          />
        </div>
        <button type="submit" className="wa-btn-primary w-full sm:w-auto">
          {p.saveProfile}
        </button>
        {savedFlash ? <p className="text-sm text-teal-300/90">{p.saved}</p> : null}
      </form>

      <button type="button" onClick={() => logout()} className="mt-8 w-full min-h-12 rounded-xl border border-red-500/40 bg-red-950/25 px-6 text-sm font-semibold text-red-200 transition hover:bg-red-950/45 sm:w-auto">
        {p.logout}
      </button>
    </div>
  )
}
