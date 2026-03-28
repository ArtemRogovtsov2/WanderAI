import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useI18n } from '../context/I18nContext.jsx'
import { useTrip } from '../context/TripContext.jsx'
import { interpolate } from '../i18n/dictionaries.js'
import {
  listRouteChatHistory,
  loadPlannerDialogRow,
  removeRouteChatSession,
  tripDraftFromSessionKey,
  tripSessionKey,
} from '../utils/wanderaiPersist.js'

function localeForLang(lang) {
  if (lang === 'ky') return 'ky-KG'
  if (lang === 'en') return 'en-US'
  return 'ru-RU'
}

function formatWhen(ts, lang) {
  if (!ts) return '—'
  try {
    return new Date(ts).toLocaleString(localeForLang(lang), {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  } catch {
    return '—'
  }
}

function userQuestions(messages) {
  return messages.filter((m) => m.role === 'user').map((m) => String(m.content || '').trim())
}

/** Анкета, совпадающая с ключом localStorage — чтобы useChat подтянул тот же чат. */
function tripDraftForResume(entry) {
  if (entry.tripSnapshot?.city) {
    const k = tripSessionKey(entry.tripSnapshot)
    if (k === entry.sessionKey) return entry.tripSnapshot
  }
  return tripDraftFromSessionKey(entry.sessionKey)
}

const btnSecondary =
  'inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-medium text-slate-200 transition-all duration-200 hover:border-teal-500/40 hover:bg-slate-800/90 motion-safe:active:scale-[0.98]'
const btnPrimary =
  'inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:from-violet-500 hover:to-emerald-500 motion-safe:active:scale-[0.98]'

export default function HistoryPage() {
  const { t, lang } = useI18n()
  const { trip, hasTrip, setTrip } = useTrip()
  const navigate = useNavigate()
  const [tick, setTick] = useState(0)
  const h = t.historyPage

  const routeSessions = useMemo(() => {
    void tick
    return listRouteChatHistory()
  }, [tick])

  const plannerRow = useMemo(() => {
    void tick
    return loadPlannerDialogRow()
  }, [tick])

  const plannerQuestions = plannerRow ? userQuestions(plannerRow.messages) : []

  const openRouteSession = useCallback(
    (entry, mode) => {
      const draft = tripDraftForResume(entry)
      if (!draft?.city) return
      setTrip(draft)
      navigate(mode === 'map' ? '/plan?tab=map' : '/plan')
    },
    [setTrip, navigate]
  )

  const deleteRouteEntry = useCallback(
    (entry) => {
      const cityLabel =
        entry.summary.city ||
        interpolate(h.routeMetaCityFallback, { key: entry.sessionKey.slice(0, 24) })
      if (!window.confirm(interpolate(h.deleteConfirm, { city: cityLabel }))) return
      removeRouteChatSession(entry.sessionKey)
      setTick((n) => n + 1)
    },
    [h.deleteConfirm, h.routeMetaCityFallback]
  )

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{h.title}</h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">{h.lead}</p>
        </div>
        <button
          type="button"
          onClick={() => setTick((n) => n + 1)}
          className="shrink-0 rounded-xl border border-slate-600 px-4 py-2 text-xs font-medium text-slate-300 transition-all duration-200 hover:bg-slate-800 motion-safe:active:scale-[0.98] sm:text-sm"
        >
          {h.refresh}
        </button>
      </div>

      {hasTrip ? (
        <section className="mt-12 rounded-2xl border border-emerald-500/25 bg-emerald-950/15 p-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-emerald-300/90">{h.currentRoute}</h2>
          <p className="mt-3 text-base font-medium text-white">{trip.city || h.unknownPlace}</p>
          <div className="mt-2 space-y-1 text-sm text-slate-400">
            {trip.dates ? (
              <p>
                {h.routeMetaDates}: {trip.dates}
              </p>
            ) : null}
            {trip.days != null ? (
              <p>
                {h.routeMetaDays}: {trip.days}
              </p>
            ) : null}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to="/plan" className={btnPrimary}>
              {h.openRoute}
            </Link>
            <Link to="/plan?tab=map" className={btnSecondary}>
              {h.viewRouteOnMap}
            </Link>
          </div>
        </section>
      ) : null}

      <section className="mt-12">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-violet-300/90">{h.plannerSection}</h2>
        {plannerRow && plannerQuestions.length > 0 ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-slate-900/50 p-5">
            <p className="text-xs text-slate-500">
              {h.updatedLabel}: {formatWhen(plannerRow.updatedAt, lang)}
            </p>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">{h.questionsLabel}</p>
            <ul className="mt-2 space-y-2.5">
              {plannerQuestions.map((q, i) => (
                <li
                  key={i}
                  className="rounded-xl border border-white/5 bg-slate-950/60 px-3 py-2.5 text-sm leading-relaxed text-slate-200"
                >
                  {q}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-500">{h.plannerEmpty}</p>
        )}
        <Link
          to="/planner"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl border border-violet-500/40 px-5 py-2.5 text-sm font-medium text-violet-200 transition-all duration-200 hover:bg-violet-950/30 motion-safe:active:scale-[0.98]"
        >
          {h.openPlanner}
        </Link>
      </section>

      <section className="mt-14">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-violet-300/90">{h.routeSection}</h2>
        {routeSessions.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">{h.routeEmpty}</p>
        ) : (
          <ul className="mt-6 space-y-6">
            {routeSessions.map((entry) => {
              const qs = userQuestions(entry.messages)
              const cityLabel =
                entry.summary.city ||
                interpolate(h.routeMetaCityFallback, { key: entry.sessionKey.slice(0, 24) })
              const canResume = Boolean(tripDraftForResume(entry)?.city)
              return (
                <li key={entry.sessionKey} className="rounded-2xl border border-white/10 bg-slate-900/50 p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-base font-semibold text-white">{cityLabel}</p>
                    <p className="text-xs text-slate-500">{formatWhen(entry.updatedAt, lang)}</p>
                  </div>
                  <div className="mt-2 space-y-0.5 text-xs text-slate-500">
                    {entry.summary.dates ? (
                      <p>
                        {h.routeMetaDates}: {entry.summary.dates}
                      </p>
                    ) : null}
                    {entry.summary.days ? (
                      <p>
                        {h.routeMetaDays}: {entry.summary.days}
                      </p>
                    ) : null}
                    {entry.summary.origin ? (
                      <p>
                        {h.routeMetaOrigin}: {entry.summary.origin}
                      </p>
                    ) : null}
                  </div>
                  {qs.length > 0 ? (
                    <>
                      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {h.questionsLabel}
                      </p>
                      <ul className="mt-2 space-y-2">
                        {qs.map((q, i) => (
                          <li
                            key={i}
                            className="rounded-lg border border-white/5 bg-slate-950/50 px-3 py-2 text-sm text-slate-300 [overflow-wrap:anywhere]"
                          >
                            {q}
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {canResume ? (
                      <>
                        <button type="button" className={btnPrimary} onClick={() => openRouteSession(entry, 'chat')}>
                          {h.resumeSession}
                        </button>
                        <button type="button" className={btnSecondary} onClick={() => openRouteSession(entry, 'map')}>
                          {h.viewRouteOnMap}
                        </button>
                      </>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => deleteRouteEntry(entry)}
                      className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-rose-900/45 bg-rose-950/25 px-4 py-2.5 text-sm font-medium text-rose-200/95 transition-all duration-200 hover:border-rose-700/50 hover:bg-rose-950/45 motion-safe:active:scale-[0.98]"
                    >
                      {h.deleteSession}
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
