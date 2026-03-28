import { Link, useOutletContext } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { SEO_ORGANIZER_DASHBOARD } from '../content/seoCopy.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCatalogTours } from '../context/CatalogToursContext.jsx'
import { useI18n } from '../context/I18nContext.jsx'

export default function OrganizerDashboardPage() {
  const { t } = useI18n()
  const d = t.organizerDashboard
  const { user } = useAuth()
  const { myPublishedTours } = useCatalogTours()
  const { setAuthView } = useOutletContext() || {}

  if (user?.role !== 'organizer') {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <p className="text-slate-400">{d.needRole}</p>
        <button
          type="button"
          onClick={() => setAuthView?.('register_organizer')}
          className="mt-6 rounded-2xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white"
        >
          {d.registerOrg}
        </button>
      </div>
    )
  }

  return (
    <>
      <DocumentTitle title={SEO_ORGANIZER_DASHBOARD.title} description={SEO_ORGANIZER_DASHBOARD.description} />
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-2xl font-bold text-white">{d.title}</h1>
        <p className="mt-2 text-sm text-slate-400">
          {user.organizer?.companyName || user.name} · {d.subtitle}
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <Link
            to="/organizer/tours/new"
            className="rounded-2xl border border-violet-500/30 bg-violet-950/30 p-6 transition hover:border-violet-400/50"
          >
            <h2 className="font-semibold text-white">{d.cardManualTitle}</h2>
            <p className="mt-2 text-sm text-slate-400">{d.cardManualBody}</p>
            <span className="mt-4 inline-block text-sm text-violet-300">{d.cardManualCta} →</span>
          </Link>
          <Link
            to="/organizer/tours/new"
            className="rounded-2xl border border-emerald-500/25 bg-emerald-950/20 p-6 transition hover:border-emerald-400/45"
          >
            <h2 className="font-semibold text-white">{d.cardAiTitle}</h2>
            <p className="mt-2 text-sm text-slate-400">{d.cardAiBody}</p>
            <span className="mt-4 inline-block text-sm text-emerald-300">{d.cardAiCta} →</span>
          </Link>
        </div>

        <section className="mt-12">
          <h2 className="text-lg font-semibold text-white">{d.listTitle}</h2>
          <p className="mt-1 text-sm text-slate-500">{d.listLead}</p>
          {myPublishedTours.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">{d.listEmpty}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {myPublishedTours.map((tour) => (
                <li key={tour.slug}>
                  <Link
                    to={`/tours/${tour.slug}`}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-slate-950/50 px-4 py-3 text-sm text-slate-200 transition hover:border-violet-500/30"
                  >
                    <span>{tour.title}</span>
                    <span className="text-xs text-emerald-400/90">{d.published}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
