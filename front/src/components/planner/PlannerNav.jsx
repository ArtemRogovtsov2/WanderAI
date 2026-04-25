import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useI18n } from '../../context/I18nContext.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import UserAvatar from '../ui/UserAvatar.jsx'

const LANG_OPTIONS = [
  { code: 'ru', label: 'Русский' },
  { code: 'ky', label: 'Кыргызча' },
  { code: 'en', label: 'English' },
]

function linkClass(isActive, mobile) {
  const base = mobile
    ? 'wa-nav-link min-h-12 w-full justify-start px-4 py-3'
    : 'wa-nav-link px-3 py-2.5'
  return `${base} ${isActive ? 'wa-nav-link-active' : 'wa-nav-link-idle'}`
}

export default function PlannerNav({ onOpenAuth }) {
  const { t, lang, setLang } = useI18n()
  const { user, isLoggedIn } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const isOrganizer = user?.role === 'organizer'
  const isTraveler = isLoggedIn && user?.role === 'traveler'

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  function NavBlock({ mobile, onNavigate }) {
    const oc = mobile ? onNavigate : undefined
    return (
      <>
        <NavLink to="/" end onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
          {t.nav.home}
        </NavLink>
        {!isOrganizer ? (
          <>
            <NavLink to="/catalog" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
              {t.nav.catalog}
            </NavLink>
            {isTraveler ? (
              <>
                <NavLink to="/match" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
                  {t.nav.aiMatch}
                </NavLink>
                <NavLink to="/favorites" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
                  {t.nav.favorites}
                </NavLink>
                <NavLink to="/chats" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
                  {t.nav.chats}
                </NavLink>
              </>
            ) : null}
            {!isLoggedIn ? (
              <NavLink to="/organizers" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
                {t.nav.organizers}
              </NavLink>
            ) : null}
          </>
        ) : null}
        {isOrganizer ? (
          <>
            <NavLink to="/organizer" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
              {t.nav.tourPanel}
            </NavLink>
            <NavLink to="/organizer/tours/new" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
              {t.nav.createTour}
            </NavLink>
            <NavLink to="/organizer/messages" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
              {t.nav.organizerMessages}
            </NavLink>
            <NavLink to="/organizer/map" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
              {t.nav.organizerMap}
            </NavLink>
          </>
        ) : null}
        <NavLink to="/help" onClick={oc} className={({ isActive }) => linkClass(isActive, mobile)}>
          {t.nav.help}
        </NavLink>
      </>
    )
  }

  const showMobileBack = location.pathname !== '/' && location.pathname !== ''

  return (
    <header className="sticky top-0 z-[100] border-b border-white/[0.08] bg-slate-950/80 pt-[max(0.35rem,env(safe-area-inset-top,0px))] shadow-[0_8px_32px_-12px_rgba(0,0,0,0.5)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-1.5 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        {showMobileBack ? (
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 text-slate-200 transition hover:bg-white/10 lg:hidden"
            aria-label={t.nav.back}
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        ) : null}
        <Link
          to="/"
          className="min-w-0 shrink font-display text-base font-semibold tracking-tight text-white transition-opacity hover:opacity-90 sm:text-xl"
          aria-label={t.nav.brandHome}
        >
          {t.nav.brandName}
        </Link>

        <nav
          className="ml-2 hidden min-h-10 min-w-0 flex-1 items-center gap-1 overflow-x-auto lg:flex lg:gap-2 [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          aria-label={t.nav.mainLabel}
        >
          <NavBlock mobile={false} />
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
          <label className="sr-only" htmlFor="wa-lang-select">
            {t.nav.language}
          </label>
          <select
            id="wa-lang-select"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="max-w-[7.25rem] cursor-pointer rounded-xl border border-white/15 bg-wa-elevated/90 py-2 pl-2.5 pr-7 text-xs font-medium text-slate-200 outline-none transition hover:border-teal-500/30 focus:border-teal-500/45 focus:ring-2 focus:ring-teal-500/15 sm:max-w-none sm:py-2 sm:pl-3 sm:pr-8 sm:text-sm"
            aria-label={t.nav.language}
          >
            {LANG_OPTIONS.map((o) => (
              <option key={o.code} value={o.code}>
                {o.label}
              </option>
            ))}
          </select>

          {!isLoggedIn ? (
            <>
              <button type="button" onClick={() => onOpenAuth?.('login')} className="wa-btn-ghost shrink-0 px-3 text-xs sm:text-sm">
                {t.nav.login}
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth?.('register')}
                className="wa-btn-primary shrink-0 px-4 py-2.5 text-xs sm:min-h-11 sm:px-5 sm:text-sm"
              >
                {t.nav.register}
              </button>
            </>
          ) : (
            <Link
              to="/profile"
              className="flex shrink-0 items-center rounded-xl ring-2 ring-transparent transition hover:ring-teal-500/25 focus-visible:outline-none focus-visible:ring-teal-400/40"
              aria-label={t.nav.profile}
              title={t.nav.profile}
            >
              <UserAvatar src={user?.avatarUrl} alt={user?.name || ''} size="md" />
            </Link>
          )}

          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-white/15 text-slate-200 transition hover:bg-white/10 lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls="wa-mobile-nav"
            onClick={() => setMobileOpen((o) => !o)}
          >
            <span className="sr-only">{mobileOpen ? t.nav.menuClose : t.nav.menuOpen}</span>
            {mobileOpen ? (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            ) : (
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <div
        id="wa-mobile-nav"
        className={`border-t border-white/10 bg-wa-elevated/95 backdrop-blur-xl lg:hidden ${mobileOpen ? 'block' : 'hidden'}`}
      >
        <nav className="mx-auto flex max-w-6xl flex-col gap-0.5 px-2 py-3 sm:px-4" aria-label={t.nav.mainLabel}>
          <NavBlock mobile onNavigate={() => setMobileOpen(false)} />
        </nav>
      </div>
    </header>
  )
}
