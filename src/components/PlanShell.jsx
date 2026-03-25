import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useChat } from '../hooks/useChat.js'
import MessageBubble from './MessageBubble.jsx'
import InputBar from './InputBar.jsx'
import ItineraryView from './ItineraryView.jsx'
import PlanMap from './PlanMap.jsx'
import { formatItineraryForCopy } from '../utils/formatItineraryCopy.js'
import { getLatestItinerary, stripItineraryBlock } from '../utils/parseItinerary.js'

const TABS = [
  { id: 'plan', label: 'Маршрут' },
  { id: 'map', label: 'Карта' },
  { id: 'chat', label: 'Переписка' },
]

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

export default function PlanShell({ trip, onBack }) {
  const { messages, loading, error, sendMessage, retryBootstrap } = useChat(trip)
  const [tab, setTab] = useState('plan')
  const [mapFocusQuery, setMapFocusQuery] = useState(null)
  const [copyDone, setCopyDone] = useState(false)
  const bottomRef = useRef(null)

  const itinerary = useMemo(() => getLatestItinerary(messages), [messages])

  const firstAssistantRaw = useMemo(() => {
    const m = messages.find((x) => x.role === 'assistant' && x.content && !x.partial)
    return m?.content ? String(m.content) : ''
  }, [messages])

  const planIntro = useMemo(() => {
    if (!firstAssistantRaw) return ''
    let t = stripItineraryBlock(firstAssistantRaw).replace(/\n{3,}/g, '\n\n').trim()
    if (!t) return ''
    if (t.length > 480) t = `${t.slice(0, 480)}…`
    return t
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
    if (tab !== 'chat' && tab !== 'plan') return
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading, tab])

  const subtitle = [trip.dates, trip.days != null ? `${trip.days} дн.` : null, trip.budgetHint]
    .filter(Boolean)
    .join(' · ')

  const planHeadline =
    trip.days != null
      ? `Ваш план на ${trip.days} ${trip.days === 1 ? 'день' : trip.days < 5 ? 'дня' : 'дней'} · ${trip.city}`
      : `План поездки · ${trip.city}`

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
            className="min-h-[44px] min-w-[44px] shrink-0 touch-manipulation rounded-lg border border-slate-600 px-2.5 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:bg-slate-800 active:scale-95 sm:min-h-0 sm:min-w-0 sm:px-3 sm:py-1.5 sm:text-sm"
          >
            <span className="sm:hidden">Выход</span>
            <span className="hidden sm:inline">С начала</span>
          </button>
        </div>

        <nav
          className="mx-auto mt-3 flex max-w-3xl gap-1 rounded-xl bg-slate-900/80 p-1"
          aria-label="Разделы"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] flex-1 touch-manipulation rounded-lg px-2 text-center text-xs font-medium transition sm:text-sm ${
                tab === t.id
                  ? 'bg-teal-600 text-white shadow-md shadow-teal-900/30'
                  : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="relative z-10 min-h-0 flex-1 overflow-hidden">
        {tab === 'plan' && (
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain">
              <div className="mx-auto max-w-2xl px-3 pb-2 pt-3 sm:px-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h1 className="min-w-0 flex-1 text-lg font-bold leading-snug text-white sm:text-xl">
                    {planHeadline}
                  </h1>
                  {canCopyPlan ? (
                    <button
                      type="button"
                      onClick={handleCopyPlan}
                      className="shrink-0 rounded-lg border border-slate-600/90 bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-medium text-teal-300/95 transition hover:border-teal-600/60 hover:bg-slate-800 sm:text-xs"
                    >
                      {copyDone ? 'Скопировано' : 'Скопировать план'}
                    </button>
                  ) : null}
                </div>
                <p className="mt-2 text-[11px] leading-snug text-slate-600 sm:text-xs">
                  План и цены — ориентир от ИИ; сверяйте на месте. Обновление страницы не сбрасывает этот маршрут на
                  этом устройстве.
                </p>
                {bootstrapFailed ? (
                  <div className="mt-3 rounded-xl border border-amber-700/50 bg-amber-950/45 px-3 py-3 text-sm text-amber-50">
                    <p className="[overflow-wrap:anywhere] leading-relaxed">{error}</p>
                    <button
                      type="button"
                      onClick={retryBootstrap}
                      className="mt-3 min-h-[44px] w-full rounded-lg border border-amber-600/60 bg-amber-900/30 px-3 py-2 text-sm font-medium text-amber-100 transition hover:bg-amber-900/50 sm:min-h-0"
                    >
                      Повторить генерацию
                    </button>
                  </div>
                ) : null}
                {planIntro ? (
                  <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-400 sm:text-sm">
                    {planIntro}
                  </p>
                ) : loading && messages.length === 0 ? (
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-slate-500">Готовим план по вашей анкете…</p>
                    <p className="text-[11px] text-slate-600">Параллельно подтягиваем материалы из веб-поиска.</p>
                  </div>
                ) : null}
              </div>

              <ItineraryView
                itinerary={itinerary}
                trip={trip}
                onShowPlaceOnMap={handleShowPlaceOnMap}
              />

              <div className="mx-auto max-w-2xl px-3 pb-4 pt-2 sm:px-4">
                <div className="border-t border-slate-800/90 pt-5">
                  <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Уточнить план
                  </h2>
                  <p className="mb-3 text-[11px] leading-snug text-slate-500 sm:text-xs">
                    Вопросы по маршруту, бюджету, еде и правки дней — пишите здесь; ответ учитывает вашу анкету.
                  </p>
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
        {tab === 'map' && (
          <div className="h-full overflow-y-auto p-2 pb-6">
            <PlanMap
              city={trip.city}
              itinerary={itinerary}
              focusQuery={mapFocusQuery}
              onFocusHandled={clearMapFocus}
              active
            />
          </div>
        )}
        {tab === 'chat' && (
          <div className="flex h-full min-h-0 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain px-3 py-3 sm:px-4">
              <p className="mx-auto mb-3 max-w-3xl text-[11px] leading-snug text-slate-500 sm:text-xs">
                Полная переписка, включая первый ответ с маршрутом (JSON в ответе скрыт в пузырях).
              </p>
              <div className="mx-auto flex min-w-0 max-w-3xl flex-col gap-3 sm:gap-4">
                {error ? (
                  <div className="wa-error-in break-words rounded-xl border border-amber-700/50 bg-amber-950/40 px-3 py-3 text-sm text-amber-100 [overflow-wrap:anywhere]">
                    <p className="leading-relaxed">{error}</p>
                    {bootstrapFailed ? (
                      <button
                        type="button"
                        onClick={retryBootstrap}
                        className="mt-3 min-h-[44px] w-full rounded-lg border border-amber-600/60 bg-amber-900/30 py-2 text-sm font-medium text-amber-100 hover:bg-amber-900/50"
                      >
                        Повторить генерацию
                      </button>
                    ) : null}
                  </div>
                ) : null}
                {messages.map((m, i) => (
                  <MessageBubble
                    key={i}
                    role={m.role}
                    content={m.content}
                    partial={Boolean(m.partial)}
                  />
                ))}
                {showPlanTyping && <TypingIndicator />}
                <div ref={bottomRef} className="h-1 shrink-0" aria-hidden />
              </div>
            </div>
            <InputBar onSend={sendMessage} disabled={loading || bootstrapFailed} />
          </div>
        )}
      </div>

      {tab === 'map' && (
        <div className="shrink-0 border-t border-slate-800/90 bg-slate-950/90 px-3 py-2 text-center text-[11px] leading-snug text-slate-500">
          Точки и порядок — по данным маршрута. План и вопросы к ИИ — вкладка{' '}
          <strong className="text-slate-400">Маршрут</strong>.
        </div>
      )}
    </div>
  )
}
