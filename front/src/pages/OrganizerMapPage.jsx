import { Link } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import OrganizerKgMap from '../components/organizers/OrganizerKgMap.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { canUseOrganizerKgMap } from '../utils/organizerPlanStore'

export default function OrganizerMapPage() {
  const { t } = useI18n()
  const m = t.organizerMapPage
  const d = t.organizerDashboard
  const { user } = useAuth()
  const email = user?.email
  const unlocked = user?.role === 'organizer' && canUseOrganizerKgMap(email)

  if (user?.role !== 'organizer') {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-slate-400">
        <p>{d.needRole}</p>
        <Link to="/organizer" className="mt-4 inline-block text-teal-400 hover:underline">
          {m.back}
        </Link>
      </div>
    )
  }

  return (
    <>
      <DocumentTitle title={m.title} description={m.description} />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <p className="text-xs font-semibold uppercase tracking-wider text-violet-300/90">{m.badge}</p>
        <h1 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">{m.heading}</h1>
        <p className="mt-3 text-sm text-slate-400">{m.lead}</p>

        {!unlocked ? (
          <div className="mt-8 rounded-2xl border border-amber-500/30 bg-amber-950/25 p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-amber-100/95">{m.paywallTitle}</h2>
            <p className="mt-3 text-sm text-amber-100/80">{m.paywallBody}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/organizer/plan"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 px-6 text-sm font-semibold text-white"
              >
                {m.ctaPlan}
              </Link>
              <Link to="/organizer" className="inline-flex min-h-12 items-center text-sm text-slate-400 hover:text-slate-200">
                {m.back}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-4 text-xs text-slate-500">{m.mapHint}</p>
            <div className="mt-4 min-h-[200px]">
              <OrganizerKgMap />
            </div>
            <Link to="/organizer" className="mt-6 inline-block text-sm text-violet-300 hover:underline">
              ← {m.back}
            </Link>
          </>
        )}
      </div>
    </>
  )
}
