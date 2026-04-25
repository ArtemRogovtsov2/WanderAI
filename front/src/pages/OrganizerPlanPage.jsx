import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import DocumentTitle from '../components/layout/DocumentTitle.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { getOrganizerPlan, setOrganizerPlan } from '../utils/organizerPlanStore'
import { trackWanderEvent } from '../utils/analytics'

function PlanContent() {
  const { t } = useI18n()
  const p = t.organizerPlanPage
  const { user } = useAuth()
  const email = user?.email || ''
  const [plan, setPlan] = useState(() => getOrganizerPlan(email))

  useEffect(() => {
    setPlan(getOrganizerPlan(email))
  }, [email])

  function select(next) {
    if (!email) return
    setOrganizerPlan(email, next)
    setPlan(next)
    trackWanderEvent('wander_organizer_plan', { plan: next, demo: true })
  }

  const cardStart =
    plan === 'start'
      ? 'border-teal-500/45 bg-teal-950/25 shadow-lg shadow-teal-950/20'
      : 'border-white/10 bg-slate-950/50'
  const cardPro =
    plan === 'pro'
      ? 'border-violet-500/50 bg-violet-950/30 shadow-lg shadow-violet-950/25'
      : 'border-white/10 bg-slate-950/50'
  const cardBusiness =
    plan === 'business'
      ? 'border-amber-500/45 bg-amber-950/20 shadow-lg shadow-amber-950/15'
      : 'border-white/10 bg-slate-950/50'

  return (
    <>
      <DocumentTitle title={p.title} description={p.description} />
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-300/80">{p.badge}</p>
        <h1 className="font-display mt-2 text-2xl font-bold text-white sm:text-3xl">{p.heading}</h1>
        <p className="mt-2 text-sm text-amber-200/80">{p.demoNote}</p>
        <p className="mt-2 text-sm text-slate-400">{p.lead}</p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className={`rounded-2xl border p-6 ${cardStart}`}>
            <h2 className="font-display text-lg font-semibold text-white">{p.startTitle}</h2>
            <p className="mt-2 text-2xl font-bold text-emerald-200">{p.startPrice}</p>
            <ul className="mt-4 list-inside list-disc space-y-2 text-sm text-slate-400">
              {p.startBullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => select('start')}
              className="mt-6 w-full rounded-xl border border-white/15 bg-white/5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {plan === 'start' ? p.current : p.choose}
            </button>
          </div>

          <div className={`rounded-2xl border p-6 ${cardPro}`}>
            <h2 className="font-display text-lg font-semibold text-white">{p.proTitle}</h2>
            <p className="mt-2 text-2xl font-bold text-violet-200">{p.proPrice}</p>
            <ul className="mt-4 list-inside list-disc space-y-2 text-sm text-slate-400">
              {p.proBullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => select('pro')}
              className="mt-6 w-full rounded-xl bg-gradient-to-r from-indigo-600 to-teal-500 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30"
            >
              {plan === 'pro' ? p.current : p.choose}
            </button>
          </div>

          <div className={`rounded-2xl border p-6 ${cardBusiness}`}>
            <h2 className="font-display text-lg font-semibold text-white">{p.businessTitle}</h2>
            <p className="mt-2 text-2xl font-bold text-amber-200">{p.businessPrice}</p>
            <ul className="mt-4 list-inside list-disc space-y-2 text-sm text-slate-400">
              {p.businessBullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => select('business')}
              className="mt-6 w-full rounded-xl border border-amber-500/35 bg-gradient-to-r from-amber-900/40 to-slate-900/80 py-3 text-sm font-semibold text-amber-50 transition hover:border-amber-400/50"
            >
              {plan === 'business' ? p.current : p.choose}
            </button>
          </div>
        </div>
        <p className="mt-8 text-xs text-slate-500">{p.footnote}</p>
        <Link to="/organizer" className="mt-6 inline-block text-sm text-violet-300 hover:underline">
          ← {p.back}
        </Link>
      </div>
    </>
  )
}

export default function OrganizerPlanPage() {
  return <PlanContent />
}
