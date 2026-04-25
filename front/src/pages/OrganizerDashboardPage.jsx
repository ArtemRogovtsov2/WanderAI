import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import PromoteTourModal from '../components/organizers/PromoteTourModal.jsx'
import { SEO_ORGANIZER_DASHBOARD } from '../content/seoCopy.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useCatalogTours } from '../context/CatalogToursContext.jsx'
import { useI18n } from '../context/I18nContext.jsx'

export default function OrganizerDashboardPage() {
  const { t } = useI18n()
  const d = t.organizerDashboard
  const { user, updateUser } = useAuth()
  const { myPublishedTours, updateMyPublishedTour } = useCatalogTours()
  const { setAuthView } = useOutletContext() || {}
  const [promoteTour, setPromoteTour] = useState(/** @type {import('../types/tourTypes').TourItem | null} */ (null))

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
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <h1 className="font-display text-xl font-bold text-white sm:text-2xl">{d.title}</h1>
        <p className="mt-2 text-sm text-slate-400">
          {user.organizer?.companyName || user.name} · {d.subtitle}
        </p>

        <section
          id="organizer-ai-route"
          className="scroll-mt-24 mt-8 rounded-2xl border border-amber-500/25 bg-amber-950/15 p-5 sm:p-6"
        >
          <h2 className="font-display text-base font-semibold text-amber-100/95 sm:text-lg">{d.cardAiRouteTitle}</h2>
          <p className="mt-2 text-sm text-slate-400">{d.cardAiRouteBody}</p>
          {user.organizerAiRoutePaid ? (
            <p className="mt-4 text-sm font-medium text-teal-200/90">{d.cardAiRouteActive}</p>
          ) : (
            <button
              type="button"
              onClick={() => updateUser({ organizerAiRoutePaid: true })}
              className="mt-4 min-h-[52px] w-full rounded-xl bg-gradient-to-r from-amber-600 to-teal-600 px-5 text-sm font-semibold text-white sm:w-auto sm:px-8"
            >
              {d.cardAiRouteDemoActivate}
            </button>
          )}
          <Link
            to="/organizer/tours/new"
            className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-white/15 px-4 text-sm font-medium text-slate-200 transition hover:bg-white/5 sm:w-auto"
          >
            {d.cardEditorAiRouteCta} →
          </Link>
        </section>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            to="/organizer/plan"
            className="rounded-2xl border border-sky-500/30 bg-sky-950/20 p-6 transition hover:border-sky-400/45"
          >
            <h2 className="font-semibold text-white">{d.cardPlanTitle}</h2>
            <p className="mt-2 text-sm text-slate-400">{d.cardPlanBody}</p>
            <span className="mt-4 inline-block text-sm text-sky-300">{d.cardPlanCta} →</span>
          </Link>
          <Link
            to="/organizer/map"
            className="rounded-2xl border border-fuchsia-500/30 bg-fuchsia-950/20 p-6 transition hover:border-fuchsia-400/45"
          >
            <h2 className="font-semibold text-white">{d.cardMapTitle}</h2>
            <p className="mt-2 text-sm text-slate-400">{d.cardMapBody}</p>
            <span className="mt-4 inline-block text-sm text-fuchsia-300">{d.cardMapCta} →</span>
          </Link>
          <Link
            to="/organizer/messages"
            className="rounded-2xl border border-teal-500/30 bg-teal-950/25 p-6 transition hover:border-teal-400/50"
          >
            <h2 className="font-semibold text-white">{d.cardMessagesTitle}</h2>
            <p className="mt-2 text-sm text-slate-400">{d.cardMessagesBody}</p>
            <span className="mt-4 inline-block text-sm text-teal-300">{d.cardMessagesCta} →</span>
          </Link>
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
          <p className="mt-2 text-xs text-fuchsia-200/70">{d.cardPromoteBody}</p>
          {myPublishedTours.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">{d.listEmpty}</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {myPublishedTours.map((tour) => (
                <li key={tour.slug} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <Link
                    to={`/tours/${tour.slug}`}
                    className="flex flex-1 items-center justify-between rounded-xl border border-white/10 bg-slate-950/50 px-4 py-3 text-sm text-slate-200 transition hover:border-violet-500/30"
                  >
                    <span>{tour.title}</span>
                    <span className="text-xs text-emerald-400/90">
                      {tour.isPromoted ? d.promoteTourActive : d.published}
                    </span>
                  </Link>
                  {!tour.isPromoted ? (
                    <button
                      type="button"
                      onClick={() => setPromoteTour(tour)}
                      className="wa-btn-ghost min-h-10 shrink-0 px-4 text-xs"
                    >
                      {d.promoteTour}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
        <PromoteTourModal
          open={Boolean(promoteTour)}
          onClose={() => setPromoteTour(null)}
          tour={promoteTour}
          onConfirm={() => {
            if (promoteTour) {
              updateMyPublishedTour(promoteTour.slug, { isPromoted: true })
            }
            setPromoteTour(null)
          }}
        />
      </div>
    </>
  )
}
