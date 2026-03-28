import { Link, useOutletContext } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import StarRating from '../components/organizers/StarRating.jsx'
import { SEO_ORGANIZERS } from '../content/seoCopy.js'
import { SEED_ORGANIZERS } from '../data/toursSeed.js'
import { useI18n } from '../context/I18nContext.jsx'

export default function OrganizersLandingPage() {
  const { t } = useI18n()
  const p = t.organizersLanding
  const { setAuthView } = useOutletContext() || {}

  return (
    <>
      <DocumentTitle title={SEO_ORGANIZERS.title} description={SEO_ORGANIZERS.description} />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/90">{p.badge}</p>
        <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-4xl">{p.title}</h1>
        <p className="mt-6 text-sm leading-relaxed text-slate-400 sm:text-base">{p.lead}</p>

        <ul className="mt-10 space-y-4 text-sm text-slate-300">
          {p.bullets.map((x) => (
            <li key={x} className="flex gap-2">
              <span className="text-emerald-400" aria-hidden>
                ✓
              </span>
              <span>{x}</span>
            </li>
          ))}
        </ul>

        <div className="mt-12">
          <h2 className="font-display text-lg font-semibold text-white">{p.partnersTitle}</h2>
          <p className="mt-2 text-sm text-slate-500">{p.partnersLead}</p>
          <ul className="mt-6 space-y-3">
            {SEED_ORGANIZERS.map((org) => (
              <li key={org.id}>
                <Link
                  to={`/orgs/${org.slug}`}
                  className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-slate-950/50 px-4 py-4 transition hover:border-violet-500/30 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-white">{org.companyName}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{org.serviceQuality}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-3">
                    <StarRating value={org.ratingAverage} size="sm" />
                    <span className="text-xs text-violet-300">{p.partnerOpen} →</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 rounded-2xl border border-amber-500/25 bg-amber-950/20 p-5">
          <h2 className="font-semibold text-amber-100/95">{p.commissionTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-amber-100/70">{p.commissionBody}</p>
          <Link
            to="/legal/organizers"
            className="mt-3 inline-block text-sm text-amber-200 underline-offset-2 hover:underline"
          >
            {p.commissionLink}
          </Link>
        </div>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => setAuthView?.('register_organizer')}
            className="min-h-[52px] flex-1 rounded-2xl bg-gradient-to-r from-violet-600 to-emerald-600 px-6 text-sm font-semibold text-white"
          >
            {p.ctaRegister}
          </button>
          <Link
            to="/organizer"
            className="inline-flex min-h-[52px] flex-1 items-center justify-center rounded-2xl border border-white/15 px-6 text-sm font-semibold text-slate-200"
          >
            {p.ctaDashboard}
          </Link>
        </div>
      </div>
    </>
  )
}
