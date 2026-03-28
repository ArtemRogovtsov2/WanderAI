import { useCallback, useEffect, useRef, useState } from 'react'
import { useI18n } from '../../context/I18nContext.jsx'
import { DICTS } from '../../i18n/dictionaries.js'
import { humanizeChatError } from '../../utils/humanizeError.js'
import { clearPlannerDialog, loadPlannerDialog, savePlannerDialog } from '../../utils/wanderaiPersist.js'
import { sendOpenAIChatMessages } from '../../utils/openaiChatClient.ts'
import { buildTripDraftFromPlannerAnswers } from '../../utils/buildPlannerTripDraft.ts'
import { extractPlannerAnswersFromConversation } from '../../utils/extractPlannerTrip.ts'
import { formatPlannerMissingFieldsMessage } from '../../utils/plannerMissingMessage.ts'
import { validatePlannerAnswersComplete } from '../../utils/plannerAnswersValidation.ts'
import InputBar from '../InputBar.jsx'
import MessageBubble from '../MessageBubble.jsx'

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

/**
 * @param {(trip: import('../../utils/wanderaiPersist').TripDraft) => void} onComplete
 */
export default function PlannerChat({ onComplete }) {
  const { t, lang } = useI18n()
  const pc = t.plannerChat
  const pf = t.plannerForm

  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [bootToken, setBootToken] = useState(0)
  const [finishing, setFinishing] = useState(false)

  const messagesRef = useRef([])
  const bottomRef = useRef(null)

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError(null)
      const saved = loadPlannerDialog()
      if (
        saved?.length &&
        saved.some((m) => m.role === 'assistant' && String(m.content || '').trim())
      ) {
        if (cancelled) return
        setMessages(saved)
        messagesRef.current = saved
        setError(null)
        setLoading(false)
        return
      }
      setMessages([])
      messagesRef.current = []
      try {
        const plannerChat = DICTS[lang]?.plannerChat ?? DICTS.ru.plannerChat
        const content = await sendOpenAIChatMessages([
          { role: 'system', content: plannerChat.conversationSystem },
          { role: 'user', content: plannerChat.seedUser },
        ])
        if (cancelled) return
        const first = [{ role: 'assistant', content }]
        setMessages(first)
        messagesRef.current = first
      } catch (e) {
        if (!cancelled) {
          setError(humanizeChatError(e instanceof Error ? e.message : String(e)))
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [bootToken, lang])

  useEffect(() => {
    if (messages.some((m) => m.partial)) return
    if (messages.length === 0) return
    savePlannerDialog(messages)
  }, [messages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading, finishing])

  const handleSend = useCallback(
    async (text) => {
      const trimmed = text.trim()
      if (!trimmed || loading || finishing) return

      const hist = messagesRef.current
      const userMsg = { role: 'user', content: trimmed }
      const newMessages = [...hist, userMsg]
      messagesRef.current = newMessages
      setMessages(newMessages)

      setLoading(true)
      setError(null)
      const apiPayload = [
        { role: 'system', content: pc.conversationSystem },
        ...newMessages.map(({ role, content }) => ({ role, content })),
      ]
      try {
        const content = await sendOpenAIChatMessages(apiPayload)
        const withAssistant = [...newMessages, { role: 'assistant', content }]
        messagesRef.current = withAssistant
        setMessages(withAssistant)
      } catch (e) {
        messagesRef.current = hist
        setMessages(hist)
        setError(humanizeChatError(e instanceof Error ? e.message : String(e)))
      } finally {
        setLoading(false)
      }
    },
    [loading, finishing, pc.conversationSystem]
  )

  const handleBuildRoute = useCallback(async () => {
    const hist = messagesRef.current
    if (hist.length === 0 || loading || finishing) return
    setFinishing(true)
    setError(null)
    try {
      const answers = await extractPlannerAnswersFromConversation(
        hist.map(({ role, content }) => ({ role, content }))
      )
      const { ok, missing } = validatePlannerAnswersComplete(answers)
      if (!ok) {
        const clarification = formatPlannerMissingFieldsMessage(missing, pc)
        const withAssistant = [...hist, { role: 'assistant', content: clarification }]
        messagesRef.current = withAssistant
        setMessages(withAssistant)
        return
      }
      const trip = buildTripDraftFromPlannerAnswers(
        answers,
        lang,
        pf.budget,
        pf.companions,
        pf.noDiet,
        pf.defaultInterests
      )
      onComplete(trip)
    } catch (e) {
      setError(humanizeChatError(e instanceof Error ? e.message : String(e)))
    } finally {
      setFinishing(false)
    }
  }, [loading, finishing, lang, pf, pc, onComplete])

  const retryBootstrap = useCallback(() => {
    setBootToken((n) => n + 1)
  }, [])

  const canClearPlannerChat = messages.length > 0 && !loading && !finishing

  const handleClearPlannerChat = useCallback(() => {
    if (!canClearPlannerChat) return
    if (!window.confirm(pc.clearChatConfirm)) return
    clearPlannerDialog()
    setError(null)
    setBootToken((n) => n + 1)
  }, [canClearPlannerChat, pc.clearChatConfirm])

  const showTyping = loading && messages.length > 0 && messages[messages.length - 1]?.role === 'user'
  const hasUserMessage = messages.some((m) => m.role === 'user')

  return (
    <div className="flex min-h-[min(70vh,640px)] flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/75 shadow-2xl shadow-black/40 ring-1 ring-white/[0.06] backdrop-blur-md">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-3 py-4 sm:px-5 sm:py-5">
        {error && messages.length === 0 ? (
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="wa-error-in break-words rounded-xl border border-amber-700/50 bg-amber-950/40 px-3 py-3 text-sm text-amber-100 [overflow-wrap:anywhere]">
              {error}
            </div>
            <button
              type="button"
              onClick={retryBootstrap}
              className="min-h-[44px] w-full rounded-xl border border-amber-600/60 bg-amber-900/30 py-2.5 text-sm font-medium text-amber-100 hover:bg-amber-900/50 sm:w-auto sm:px-6"
            >
              {pc.retry}
            </button>
          </div>
        ) : (
          <div className="mx-auto flex min-w-0 max-w-3xl flex-col gap-3 sm:gap-4">
            {canClearPlannerChat ? (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleClearPlannerChat}
                  className="rounded-lg border border-rose-900/50 bg-rose-950/35 px-2.5 py-1.5 text-[11px] font-medium text-rose-200/95 transition-all duration-200 hover:border-rose-700/50 hover:bg-rose-950/55 motion-safe:active:scale-[0.97] sm:text-xs"
                >
                  {pc.clearChat}
                </button>
              </div>
            ) : null}
            {error ? (
              <div className="wa-error-in break-words rounded-xl border border-amber-700/50 bg-amber-950/40 px-3 py-3 text-sm text-amber-100 [overflow-wrap:anywhere]">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="mt-2 text-xs font-medium text-amber-200/90 underline"
                >
                  OK
                </button>
              </div>
            ) : null}
            {messages.map((m, i) => (
              <MessageBubble key={i} role={m.role} content={m.content} partial={false} />
            ))}
            {loading && messages.length === 0 ? <TypingIndicator /> : null}
            {showTyping ? <TypingIndicator /> : null}
            {finishing ? (
              <p className="text-center text-sm text-emerald-200/90">{pc.extracting}</p>
            ) : null}
            {hasUserMessage && !finishing ? (
              <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={handleBuildRoute}
                  disabled={loading}
                  className="min-h-[48px] rounded-2xl bg-gradient-to-r from-violet-600 to-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/35 transition-all duration-200 ease-out hover:from-violet-500 hover:to-emerald-500 hover:shadow-violet-900/45 motion-safe:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:motion-safe:active:scale-100"
                >
                  {pc.routeCta}
                </button>
              </div>
            ) : null}
            <div ref={bottomRef} className="h-1 shrink-0" aria-hidden />
          </div>
        )}
      </div>
      <InputBar onSend={handleSend} disabled={loading || finishing || messages.length === 0} />
    </div>
  )
}
