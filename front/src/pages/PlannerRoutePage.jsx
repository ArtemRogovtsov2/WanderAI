import { Navigate, useNavigate } from 'react-router-dom'
import PlannerChat from '../components/planner/PlannerChat.jsx'
import { useI18n } from '../context/I18nContext.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useTrip } from '../context/TripContext.jsx'
import { HOME_HERO_BG } from '../components/planner/plannerMedia.js'
import { setHidePlanDayViewAfterBuild } from '../utils/wanderaiPersist.js'

export default function PlannerRoutePage() {
  const { user, isLoggedIn } = useAuth()
  if (!isLoggedIn || user?.role !== 'organizer') return <Navigate to="/" replace />

  const { t } = useI18n()
  const { setTrip } = useTrip()
  const navigate = useNavigate()
  const pr = t.plannerRoute

  return (
    <div id="planner-top" className="relative">
      <section className="relative isolate overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <img src={HOME_HERO_BG} alt="" className="h-full w-full object-cover object-center" loading="lazy" />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/80 to-slate-950/70" aria-hidden />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300/85">{pr.badge}</p>
          <h1 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
            {pr.title}
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">{pr.lead}</p>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <PlannerChat
          onComplete={(trip) => {
            setTrip(trip)
            setHidePlanDayViewAfterBuild()
            navigate('/plan?tab=map', { replace: true })
          }}
        />
      </section>
    </div>
  )
}
