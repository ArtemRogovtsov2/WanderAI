import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useI18n } from '../../context/I18nContext.jsx'
import { postChatMessages } from '../../services/assistantChatService'
import { humanizeChatError } from '../../utils/humanizeError.js'
import { SEED_TOURS } from '../../data/toursSeed.js'
import { buildOrganizerAssistantSystemPrompt, toursToPromptCatalog } from '../../ai/tourChatPrompts'
import InputBar from '../InputBar.jsx'
import MessageBubble from '../MessageBubble.jsx'

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-violet-600/50 bg-violet-950/50 px-4 py-3">
        <span className="h-2 w-2 animate-bounce rounded-full bg-violet-300 [animation-delay:-0.2s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-violet-300 [animation-delay:-0.1s]" />
        <span className="h-2 w-2 animate-bounce rounded-full bg-violet-300" />
      </div>
    </div>
  )
}

export default function OrganizerAIChat() {
  const { t, lang } = useI18n()
  const oc = t.organizerAiChat
  const refJson = useMemo(() => toursToPromptCatalog(SEED_TOURS), [])
  const system = useMemo(() => buildOrganizerAssistantSystemPrompt(refJson), [refJson])

  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const bottomRef = useRef(null)
  const messagesRef = useRef([])
  const bootstrapUserRef = useRef(oc.seedUser)

  useEffect(() => {
    bootstrapUserRef.current = oc.seedUser
  }, [oc.seedUser])

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  const buildApiMessages = useCallback(
    (visibleMessages) => [
      { role: 'system', content: system },
      { role: 'user', content: bootstrapUserRef.current },
      ...visibleMessages.map((m) => ({ role: m.role, content: m.content })),
    ],
    [system]
  )

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        const content = await postChatMessages(buildApiMessages([]))
        if (cancelled) return
        const first = [{ role: 'assistant', content }]
        setMessages(first)
        messagesRef.current = first
      } catch (e) {
        if (!cancelled) setError(humanizeChatError(e instanceof Error ? e.message : String(e)))
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [lang, buildApiMessages])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = useCallback(
    async (text) => {
      const trimmed = text.trim()
      if (!trimmed || loading) return
      const hist = messagesRef.current
      const userMsg = { role: 'user', content: trimmed }
      const next = [...hist, userMsg]
      messagesRef.current = next
      setMessages(next)
      setLoading(true)
      setError(null)
      try {
        const content = await postChatMessages(buildApiMessages(next))
        const withA = [...next, { role: 'assistant', content }]
        messagesRef.current = withA
        setMessages(withA)
      } catch (e) {
        setError(humanizeChatError(e instanceof Error ? e.message : String(e)))
      } finally {
        setLoading(false)
      }
    },
    [loading, buildApiMessages]
  )

  return (
    <div className="flex min-h-[min(65vh,32rem)] flex-col rounded-2xl border border-violet-500/20 bg-violet-950/20 shadow-inner">
      <div className="border-b border-violet-500/20 px-4 py-3 sm:px-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-200/90">{oc.paidBadge}</p>
        <h3 className="mt-1 font-display text-lg font-semibold text-white">{oc.title}</h3>
        <p className="mt-1 text-xs text-slate-400">{oc.lead}</p>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4 sm:px-5">
        {messages.map((m, i) => (
          <MessageBubble key={i} role={m.role} content={m.content} />
        ))}
        {loading ? <TypingIndicator /> : null}
        {error ? <p className="text-sm text-amber-200/90">{error}</p> : null}
        <div ref={bottomRef} />
      </div>
      <div className="border-t border-violet-500/20 p-3 sm:p-4">
        <InputBar onSend={handleSend} disabled={loading} placeholder={oc.placeholder} />
      </div>
    </div>
  )
}
