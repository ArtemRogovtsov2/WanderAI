import { useEffect } from 'react'
import { Link, useLocation, useOutletContext } from 'react-router-dom'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { HOME_HERO_BG, REGISTRATION_BG } from '../components/planner/plannerMedia.js'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { SEO_HOME } from '../content/seoCopy.js'
import BurningToursSection from '../components/tours/BurningToursSection.jsx'
import HowItWorksDynamic from '../components/home/HowItWorksDynamic.jsx'

export default function HomePage() {
  const { t } = useI18n()
  const { isLoggedIn, user } = useAuth()
  const location = useLocation()
  const { setAuthView } = useOutletContext() || {}
  const isOrganizer = user?.role === 'organizer'
  const isTraveler = isLoggedIn && user?.role === 'traveler'

  useEffect(() => {
    if (location.pathname !== '/') return
    const id = location.hash?.replace(/^#/, '')
    if (!id) return
    const tmr = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 80)
    return () => window.clearTimeout(tmr)
  }, [location.pathname, location.hash])

  return (
    <div id="page-top">
      <DocumentTitle title={SEO_HOME.title} description={SEO_HOME.description} />
      <section className="relative isolate min-h-[min(88vh,52rem)] overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={HOME_HERO_BG}
            alt=""
            className="h-full w-full object-cover object-center"
            loading="eager"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-950/50 to-slate-950"
            aria-hidden
          />
        </div>
        <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-12 text-center sm:px-6 sm:pb-32 sm:pt-28">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-300/90 sm:text-sm">
            {t.home.heroBadge}
          </p>
          <h1 className="mt-5 text-balance font-display text-[1.65rem] font-bold leading-[1.15] text-white sm:mt-6 sm:text-5xl md:text-[2.65rem] md:leading-[1.12]">
            {t.home.heroTitle}
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-pretty text-base leading-relaxed text-slate-200/92 sm:text-lg">
            {t.home.heroLead}
          </p>
          <div className="mt-9 flex w-full flex-col items-stretch justify-center gap-3 sm:mt-11 sm:flex-row sm:items-center sm:gap-4">
            {!isOrganizer ? (
              <Link to="/catalog" className="wa-btn-primary min-h-[52px] w-full max-w-none sm:max-w-xs sm:w-auto">
                {t.home.ctaCatalog}
              </Link>
            ) : null}
            {isTraveler ? (
              <Link to="/match" className="wa-btn-secondary w-full max-w-xs sm:w-auto">
                {t.home.ctaAiMatch}
              </Link>
            ) : null}
            {isOrganizer ? (
              <>
                <Link to="/organizer" className="wa-btn-primary w-full max-w-xs sm:w-auto">
                  {t.home.ctaOrganizerPanel}
                </Link>
                <Link to="/organizer/tours/new" className="wa-btn-secondary w-full max-w-xs sm:w-auto">
                  {t.home.ctaCreateTour}
                </Link>
              </>
            ) : null}
            {!isLoggedIn ? (
              <button type="button" onClick={() => setAuthView?.('register_traveler')} className="wa-btn-secondary w-full max-w-xs sm:w-auto">
                {t.home.ctaRegisterTraveler}
              </button>
            ) : null}
          </div>
          <p className="mx-auto mt-8 max-w-xl text-pretty text-xs leading-relaxed text-slate-400 sm:text-sm">{t.home.platformNote}</p>
        </div>
      </section>

      <BurningToursSection />

      <section
        id="ai-tour-match"
        className="scroll-mt-20 border-y border-white/10 bg-gradient-to-b from-slate-950/80 to-slate-900/50 py-14 sm:scroll-mt-24 sm:py-20"
      >
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300/90">{t.home.aiMatchBadge}</p>
          <h2 className="mt-4 font-display text-2xl font-bold text-white sm:text-3xl">{t.home.aiMatchTitle}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-pretty text-sm leading-relaxed text-slate-400 sm:text-base">
            {t.home.aiMatchLead}
          </p>
          {isTraveler ? (
            <Link to="/match" className="wa-btn-primary mt-10">
              {t.home.aiMatchCta}
            </Link>
          ) : null}
          {!isLoggedIn ? (
            <button type="button" onClick={() => setAuthView?.('register_traveler')} className="wa-btn-primary mt-10">
              {t.home.aiMatchCtaGuest}
            </button>
          ) : null}
          {isOrganizer ? (
            <p className="mt-10 text-sm text-violet-200/90">{t.home.aiMatchOrganizerNote}</p>
          ) : null}
        </div>
      </section>

      <HowItWorksDynamic />

      <section id="about-kyrgyzstan" className="scroll-mt-20 border-t border-white/10 bg-slate-900/35 py-16 sm:scroll-mt-24 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">{t.home.aboutTitle}</h2>
          <p className="mt-8 text-left text-sm leading-relaxed text-slate-400 sm:text-base">{t.home.aboutText}</p>
        </div>
      </section>

      {!isLoggedIn ? (
        <section className="relative mx-4 mb-6 overflow-hidden rounded-3xl border border-white/10 sm:mx-6 sm:mb-8">
          <img src={REGISTRATION_BG} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-slate-950/78 to-violet-950/55" />
          <div className="relative px-6 py-16 text-center sm:px-10 sm:py-20">
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">{t.home.ctaRegTitle}</h2>
            <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-slate-300">{t.home.ctaRegText}</p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => setAuthView?.('register_traveler')}
                className="min-h-[48px] w-full max-w-xs rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100 sm:w-auto"
              >
                {t.welcomeGate.ctaTraveler}
              </button>
              <button
                type="button"
                onClick={() => setAuthView?.('register_organizer')}
                className="min-h-[48px] w-full max-w-xs rounded-2xl border border-violet-400/50 bg-violet-950/40 px-6 py-3 text-sm font-semibold text-violet-100 transition hover:bg-violet-900/50 sm:w-auto"
              >
                {t.welcomeGate.ctaOrganizer}
              </button>
              <button
                type="button"
                onClick={() => setAuthView?.('login')}
                className="min-h-[48px] w-full max-w-xs rounded-2xl border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10 sm:w-auto"
              >
                {t.home.ctaRegSecondary}
              </button>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  )
}
