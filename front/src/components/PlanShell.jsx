import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useChat } from '../hooks/useChat.js'
import { useI18n } from '../context/I18nContext.jsx'
import { interpolate } from '../i18n/dictionaries.js'
import { tripDayWord } from '../i18n/pluralDay.js'
import MessageBubble from './MessageBubble.jsx'
import InputBar from './InputBar.jsx'
import ItineraryView from './ItineraryView.jsx'
import PlanMap from './PlanMap.jsx'
import { formatItineraryForCopy } from '../utils/formatItineraryCopy.js'
import { getLatestItinerary, stripItineraryBlock } from '../utils/parseItinerary.js'

function TypingIndicator() {
  return (
    <div className="wa-typing-in flex justify-start">
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-slate-600/80 bg-slate-800/90 px-4 py-3">
        <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400 [animation-delay:-0.2s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400 [animation-delay:-0.1s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-teal-400" />
      </div>
    </div>
  )
}

/** Полноэкранная заглушка первичной генерации маршрута после «Собрать маршрут». */
function AiGeneratingSplash({ message }) {
  return (
    <div
      className="wa-ai-generating-splash flex min-h-[min(52dvh,480px)] flex-col items-center justify-center px-6 py-10 text-center motion-safe:animate-[wa-fade-in_0.35s_ease-out_both]"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="relative mb-8 flex h-16 w-16 items-center justify-center">
        <span
          className="absolute inset-0 rounded-full border-2 border-teal-500/25 motion-safe:animate-[wa-pulse-ring_1.6s_ease-out_infinite]"
          aria-hidden
        />
        <span
          className="absolute inset-2 rounded-full border-2 border-emerald-400/40 motion-safe:animate-[wa-pulse-ring_1.6s_ease-out_infinite_0.35s]"
          aria-hidden
        />
        <span className="relative h-3 w-3 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 shadow-lg shadow-teal-900/50 motion-safe:animate-pulse" />
      </div>
      <p className="max-w-md text-[15px] font-medium leading-relaxed text-slate-100 sm:text-lg">{message}</p>
      <div className="mt-8 flex justify-center gap-1.5" aria-hidden>
        <span className="h-2 w-2 rounded-full bg-teal-400/90 motion-safe:animate-bounce [animation-delay:-0.2s]" />
        <span className="h-2 w-2 rounded-full bg-teal-400/90 motion-safe:animate-bounce [animation-delay:-0.1s]" />
        <span className="h-2 w-2 rounded-full bg-teal-400/90 motion-safe:animate-bounce" />
      </div>
    </div>
  )
}

export default function PlanShell({ trip, onBack, hideDayPlanBlock = false, preferMapTab = false }) {
  const { t: dict, lang } = useI18n()
  const ps = dict.planShell
  const pf = dict.plannerForm

  const { messages, loading, error, sendMessage, retryBootstrap, clearChatHistory } = useChat(trip)
  const [tab, setTab] = useState('plan')
  const [mapFocusQuery, setMapFocusQuery] = useState(null)
  const [copyDone, setCopyDone] = useState(false)
  const bottomRef = useRef(null)

  const itinerary = useMemo(() => getLatestItinerary(messages), [messages])

  const showMapTab = useMemo(
    () =>
      messages.some(
        (m) => m.role === 'assistant' && !m.partial && String(m.content || '').trim().length > 0
      ),
    [messages]
  )

  /** Первая генерация плана (после анкеты / «Собрать маршрут»), пока нет финального ответа ассистента. */
  const isInitialGeneration = useMemo(() => {
    if (!loading) return false
    if (messages.length === 0) return true
    const only = messages[0]
    return (
      messages.length === 1 &&
      only?.role === 'assistant' &&
      Boolean(only?.partial)
    )
  }, [loading, messages])

  const routeAnimKey = useMemo(() => {
    if (!itinerary?.days?.length) return '0'
    let n = 0
    for (const d of itinerary.days) {
      n += (d.items && d.items.length) || 0
    }
    return `${itinerary.days.length}-${n}`
  }, [itinerary])

  const autoOpenedMapRef = useRef(false)

  useEffect(() => {
    if (tab === 'map' && !showMapTab) setTab('plan')
  }, [tab, showMapTab])

  useEffect(() => {
    if (!preferMapTab || !showMapTab || loading) return
    if (autoOpenedMapRef.current) return
    autoOpenedMapRef.current = true
    setTab('map')
  }, [preferMapTab, showMapTab, loading])

  const firstAssistantRaw = useMemo(() => {
    const m = messages.find((x) => x.role === 'assistant' && x.content && !x.partial)
    return m?.content ? String(m.content) : ''
  }, [messages])

  const planIntro = useMemo(() => {
    if (!firstAssistantRaw) return ''
    let snippet = stripItineraryBlock(firstAssistantRaw).replace(/\n{3,}/g, '\n\n').trim()
    if (!snippet) return ''
    if (snippet.length > 480) snippet = `${snippet.slice(0, 480)}…`
    return snippet
  }, [firstAssistantRaw])

  const followUpMessages = useMemo(() => messages.slice(1), [messages])

  const handleShowPlaceOnMap = useCallback((query) => {
    const q = String(query || '').trim()
    if (!q) return
    setMapFocusQuery(q)
    setTab('map')
  }, [])

  const clearMapFocus = useCallback(() => setMapFocusQuery(null), [])

  useEffect(() => {
    if (tab !== 'plan') return
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading, tab])

  const subtitle = [
    trip.dates,
    trip.days != null ? `${trip.days} ${ps.daysShort}` : null,
    trip.budgetHint,
  ]
    .filter(Boolean)
    .join(' · ')

  const planHeadline = useMemo(() => {
    if (trip.days == null) {
      return interpolate(ps.headlineTrip, { city: trip.city })
    }
    if (lang === 'en') {
      return interpolate(ps.headlineDays, { days: String(trip.days), city: trip.city })
    }
    const word = tripDayWord(trip.days, lang, pf)
    return interpolate(ps.headlineDays, { days: String(trip.days), city: trip.city, word })
  }, [trip.city, trip.days, lang, ps, pf])

  const showPlanTyping =
    loading &&
    !(
      messages.length > 0 &&
      messages[messages.length - 1]?.role === 'assistant' &&
      (messages[messages.length - 1]?.content?.length ?? 0) > 0
    )

  const bootstrapFailed = Boolean(error && messages.length === 0 && !loading)
  const canCopyPlan = Boolean(firstAssistantRaw || itinerary?.days?.length)

  const handleCopyPlan = useCallback(async () => {
    if (!canCopyPlan) return
    const text = formatItineraryForCopy({
      trip,
      firstAssistantRaw,
      itinerary,
    })
    try {
      await navigator.clipboard.writeText(text)
      setCopyDone(true)
      window.setTimeout(() => setCopyDone(false), 2000)
    } catch {
      setCopyDone(false)
    }
  }, [canCopyPlan, trip, firstAssistantRaw, itinerary])

  const canClearAiChat = messages.length > 0 && !loading

  const handleClearChat = useCallback(() => {
    if (!canClearAiChat) return
    if (!window.confirm(ps.clearChatConfirm)) return
    autoOpenedMapRef.current = false
    if (tab === 'map') setTab('plan')
    clearChatHistory()
  }, [canClearAiChat, ps.clearChatConfirm, tab, clearChatHistory])

  return (
    <div className="wa-chat-shell flex h-dvh min-h-0 flex-col overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      <div
        className="pointer-events-none absolute right-0 top-1/4 h-64 w-64 rounded-full bg-teal-600/10 blur-[72px]"
        aria-hidden
      />

      <header className="wa-chat-header relative z-10 shrink-0 border-b border-slate-700/80 bg-slate-950/85 px-3 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-2 backdrop-blur-md sm:px-4">
        <div className="mx-auto flex max-w-3xl items-start justify-between gap-2">
          <div className="min-w-0 flex-1 pr-1">
            <p className="text-base font-semibold leading-snug text-slate-100 sm:text-lg">{trip.city}</p>
            <p className="mt-0.5 break-words text-xs leading-snug text-slate-500 [overflow-wrap:anywhere]">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] shrink-0 touch-manipulation rounded-lg border border-slate-600 px-2.5 py-2 text-xs font-medium text-slate-300 transition-all duration-200 hover:border-slate-500 hover:bg-slate-800 motion-safe:active:scale-[0.96] sm:min-h-0 sm:min-w-0 sm:px-3 sm:py-1.5 sm:text-sm"
          >
            <span className="sm:hidden">{ps.exitMobile}</span>
            <span className="hidden sm:inline">{ps.exitDesktop}</span>
          </button>
        </div>

        <nav
          className="mx-auto mt-3 flex max-w-3xl gap-1.5 rounded-xl bg-slate-900/80 p-1"
          aria-label={ps.sectionsLabel}
        >
          <button
            type="button"
            onClick={() => setTab('plan')}
            className={`min-h-[44px] touch-manipulation rounded-lg px-3 text-center text-xs font-medium transition-all duration-200 ease-out motion-safe:hover:brightness-110 motion-safe:active:scale-[0.98] sm:text-sm ${
              showMapTab ? 'flex-1' : 'w-full'
            } ${
              tab === 'plan'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-900/30'
                : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
            }`}
          >
            {ps.tabChatAi}
          </button>
          {showMapTab ? (
            <div className="wa-tab-map-reveal min-w-0 flex-1">
              <button
                type="button"
                onClick={() => setTab('map')}
                className={`min-h-[44px] w-full touch-manipulation rounded-lg px-3 text-center text-xs font-medium transition-all duration-200 ease-out motion-safe:hover:brightness-110 motion-safe:active:scale-[0.98] sm:text-sm ${
                  tab === 'map'
                    ? 'bg-teal-600 text-white shadow-md shadow-teal-900/30'
                    : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
                }`}
              >
                {ps.tabMap}
              </button>
            </div>
          ) : null}
        </nav>
      </header>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden">
        {tab === 'plan' && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain">
              {isInitialGeneration ? (
                <div className="absolute inset-0 z-30 flex flex-col bg-slate-950/94 backdrop-blur-[2px]">
                  <AiGeneratingSplash message={ps.aiAnalyzingWait} />
                </div>
              ) : null}
              {!hideDayPlanBlock ? (
                <>
                  <div className="mx-auto max-w-2xl px-3 pb-2 pt-3 sm:px-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h1 className="min-w-0 flex-1 text-lg font-bold leading-snug text-white sm:text-xl">
                        {planHeadline}
                      </h1>
                      {canCopyPlan ? (
                        <button
                          type="button"
                          onClick={handleCopyPlan}
                          className="shrink-0 rounded-lg border border-slate-600/90 bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-medium text-teal-300/95 transition-all duration-200 hover:border-teal-600/60 hover:bg-slate-800 motion-safe:active:scale-[0.97] sm:text-xs"
                        >
                          {copyDone ? ps.copied : ps.copyPlan}
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-2 text-[11px] leading-snug text-slate-600 sm:text-xs">{ps.disclaimer}</p>
                    {bootstrapFailed ? (
                      <div className="mt-3 rounded-xl border border-amber-700/50 bg-amber-950/45 px-3 py-3 text-sm text-amber-50">
                        <p className="[overflow-wrap:anywhere] leading-relaxed">{error}</p>
                        <button
                          type="button"
                          onClick={retryBootstrap}
                          className="mt-3 min-h-[44px] w-full rounded-lg border border-amber-600/60 bg-amber-900/30 px-3 py-2 text-sm font-medium text-amber-100 transition hover:bg-amber-900/50 sm:min-h-0"
                        >
                          {ps.retry}
                        </button>
                      </div>
                    ) : null}
                    {planIntro ? (
                      <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-400 sm:text-sm">
                        {planIntro}
                      </p>
                    ) : loading && messages.length === 0 && !isInitialGeneration ? (
                      <div className="mt-2 space-y-1">
                        <p className="text-sm text-slate-500">{ps.preparing}</p>
                        <p className="text-[11px] text-slate-600">{ps.preparingSub}</p>
                      </div>
                    ) : null}
                  </div>

                  <ItineraryView
                    itinerary={itinerary}
                    trip={trip}
                    onShowPlaceOnMap={handleShowPlaceOnMap}
                  />
                </>
              ) : null}

              <div className="mx-auto max-w-2xl px-3 pb-4 pt-2 sm:px-4">
                <div
                  className={
                    hideDayPlanBlock
                      ? 'border-t-0 pt-3 sm:pt-4'
                      : 'border-t border-slate-800/90 pt-5'
                  }
                >
                  {hideDayPlanBlock && bootstrapFailed ? (
                    <div className="mb-4 rounded-xl border border-amber-700/50 bg-amber-950/45 px-3 py-3 text-sm text-amber-50">
                      <p className="[overflow-wrap:anywhere] leading-relaxed">{error}</p>
                      <button
                        type="button"
                        onClick={retryBootstrap}
                        className="mt-3 min-h-[44px] w-full rounded-lg border border-amber-600/60 bg-amber-900/30 px-3 py-2 text-sm font-medium text-amber-100 transition hover:bg-amber-900/50 sm:min-h-0"
                      >
                        {ps.retry}
                      </button>
                    </div>
                  ) : null}
                  {hideDayPlanBlock &&
                  loading &&
                  messages.length === 0 &&
                  !bootstrapFailed &&
                  !isInitialGeneration ? (
                    <div className="mb-4 space-y-1">
                      <p className="text-sm text-slate-500">{ps.preparing}</p>
                      <p className="text-[11px] text-slate-600">{ps.preparingSub}</p>
                    </div>
                  ) : null}
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      {ps.refineTitle}
                    </h2>
                    {canClearAiChat ? (
                      <button
                        type="button"
                        onClick={handleClearChat}
                        className="shrink-0 rounded-lg border border-rose-900/50 bg-rose-950/35 px-2.5 py-1.5 text-[11px] font-medium text-rose-200/95 transition-all duration-200 hover:border-rose-700/50 hover:bg-rose-950/55 motion-safe:active:scale-[0.97] sm:text-xs"
                      >
                        {ps.clearChat}
                      </button>
                    ) : null}
                  </div>
                  <p className="mb-3 text-[11px] leading-snug text-slate-500 sm:text-xs">{ps.refineHint}</p>
                  {error && messages.length > 0 ? (
                    <div className="wa-error-in mb-3 break-words rounded-xl border border-amber-700/50 bg-amber-950/40 px-3 py-3 text-sm text-amber-100 [overflow-wrap:anywhere]">
                      {error}
                    </div>
                  ) : null}
                  <div className="flex flex-col gap-3 sm:gap-4">
                    {followUpMessages.map((m, i) => (
                      <MessageBubble
                        key={`f-${i}`}
                        role={m.role}
                        content={m.content}
                        partial={Boolean(m.partial)}
                      />
                    ))}
                    {showPlanTyping && <TypingIndicator />}
                    <div ref={bottomRef} className="h-1 shrink-0" aria-hidden />
                  </div>
                </div>
              </div>
            </div>
            <InputBar onSend={sendMessage} disabled={loading || bootstrapFailed} />
          </div>
        )}
        {tab === 'map' && showMapTab ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-2 pt-2 motion-safe:animate-[wa-fade-in_0.35s_ease-out_both]">
            <div key={routeAnimKey} className="wa-map-route-refresh flex min-h-0 flex-1 flex-col">
              <PlanMap
                city={trip.city}
                origin={trip.origin}
                departureLabel={ps.mapDepartureLabel}
                itinerary={itinerary}
                focusQuery={mapFocusQuery}
                onFocusHandled={clearMapFocus}
                active
                mapRouteLoading={ps.mapRouteLoading}
                mapBreakToilet={ps.mapBreakToilet}
                mapBreakCafe={ps.mapBreakCafe}
                mapBreakBoth={ps.mapBreakBoth}
                mapBreakPopupNote={ps.mapBreakPopupNote}
                mapFooterLegend={ps.mapLegend}
              />
            </div>
          </div>
        ) : null}
      </div>

      {tab === 'map' && showMapTab ? (
        <div className="shrink-0 border-t border-slate-800/90 bg-slate-950/90 px-3 py-2 text-center text-[11px] leading-snug text-slate-500 motion-safe:animate-[wa-fade-in_0.3s_ease-out_both]">
          {ps.mapFooterBefore}{' '}
          <strong className="text-slate-400">{ps.tabChatAi}</strong>.
        </div>
      ) : null}
    </div>
  )
}
