import { useCallback, useEffect, useRef, useState } from 'react'
import { buildSystemPrompt } from '../utils/systemPrompt.js'
import { humanizeChatError } from '../utils/humanizeError.js'
import { sendOpenAIChatMessages } from '../utils/openaiChatClient.ts'
import {
  clearPersistedChat,
  loadPersistedChat,
  savePersistedChat,
  tripSessionKey,
} from '../utils/wanderaiPersist.js'

const BOOTSTRAP_USER =
  'Сгенерируй первый ответ по анкете: приветствие на «вы» и подробный черновик поездки по Кыргызстану (дни, еда, транспорт, лайфхаки). Соблюдай системный промпт. В конце добавь блок |||ITINERARY_JSON_START||| ... |||ITINERARY_JSON_END||| с валидным JSON маршрута.'

/**
 * @param {{ onStreamDelta?: (fullText: string) => void }} [streamOptions]
 */
async function fetchCompletion(systemContent, chatMessages, streamOptions) {
  const onStreamDelta = streamOptions?.onStreamDelta

  const conversationHistory = [
    { role: 'system', content: systemContent.trim() },
    ...chatMessages.map(({ role, content }) => ({ role, content })),
  ]

  if (onStreamDelta) onStreamDelta('')
  const content = await sendOpenAIChatMessages(conversationHistory)
  if (onStreamDelta) onStreamDelta(content)
  return content
}

/**
 * @param {Record<string, unknown> | null} tripContext
 */
export function useChat(tripContext) {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [bootAttempt, setBootAttempt] = useState(0)
  const [clearNonce, setClearNonce] = useState(0)
  const messagesRef = useRef([])
  const bootstrapGenRef = useRef(0)
  const tripKeyRef = useRef('')
  const skipBootstrapAfterManualClearRef = useRef(false)

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    const k = tripSessionKey(tripContext)
    if (tripKeyRef.current !== k) {
      tripKeyRef.current = k
      setBootAttempt(0)
    }
  }, [tripContext])

  useEffect(() => {
    if (!tripContext) return

    const sessionKey = tripSessionKey(tripContext)

    if (skipBootstrapAfterManualClearRef.current) {
      skipBootstrapAfterManualClearRef.current = false
      return
    }

    if (bootAttempt === 0 && sessionKey) {
      const saved = loadPersistedChat(sessionKey)
      if (
        saved?.length &&
        saved.some((m) => m.role === 'assistant' && String(m.content || '').trim())
      ) {
        setMessages(saved)
        messagesRef.current = saved
        setError(null)
        setLoading(false)
        return
      }
    }

    setMessages([])
    setError(null)
    messagesRef.current = []

    const myGen = ++bootstrapGenRef.current
    let cancelled = false

    const systemContent = buildSystemPrompt(tripContext)

    ;(async () => {
      setLoading(true)
      const streamingAssistant = { role: 'assistant', content: '', partial: true }
      setMessages([streamingAssistant])
      messagesRef.current = [streamingAssistant]
      try {
        const content = await fetchCompletion(
          systemContent,
          [{ role: 'user', content: BOOTSTRAP_USER }],
          {
            onStreamDelta: (text) => {
              if (cancelled || myGen !== bootstrapGenRef.current) return
              const next = [{ role: 'assistant', content: text, partial: true }]
              setMessages(next)
              messagesRef.current = next
            },
          }
        )
        if (cancelled || myGen !== bootstrapGenRef.current) return
        const assistantMsg = { role: 'assistant', content }
        setMessages([assistantMsg])
        messagesRef.current = [assistantMsg]
      } catch (e) {
        if (cancelled || myGen !== bootstrapGenRef.current) return
        const raw = e instanceof Error ? e.message : String(e)
        setError(humanizeChatError(raw))
        setMessages([])
        messagesRef.current = []
      } finally {
        if (!cancelled && myGen === bootstrapGenRef.current) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [tripContext, bootAttempt, clearNonce])

  useEffect(() => {
    if (!tripContext) return
    const key = tripSessionKey(tripContext)
    if (!key) return
    if (messages.some((m) => m.partial)) return
    if (messages.length === 0) return
    savePersistedChat(key, messages, tripContext)
  }, [tripContext, messages])

  const sendMessage = useCallback(
    async (text) => {
      const trimmed = text.trim()
      if (!trimmed || !tripContext || loading) return

      const systemContent = buildSystemPrompt(tripContext)
      const userMsg = { role: 'user', content: trimmed }
      const history = [...messagesRef.current, userMsg]
      const pendingAssistant = { role: 'assistant', content: '', partial: true }

      setMessages([...history, pendingAssistant])
      messagesRef.current = [...history, pendingAssistant]
      setLoading(true)
      setError(null)

      try {
        const content = await fetchCompletion(systemContent, history, {
          onStreamDelta: (text) => {
            setMessages((prev) => {
              const n = [...prev]
              const last = n[n.length - 1]
              if (last?.role === 'assistant' && last.partial) {
                n[n.length - 1] = { role: 'assistant', content: text, partial: true }
              }
              messagesRef.current = n
              return n
            })
          },
        })
        const withAssistant = [...history, { role: 'assistant', content }]
        setMessages(withAssistant)
        messagesRef.current = withAssistant
      } catch (e) {
        const raw = e instanceof Error ? e.message : String(e)
        setError(humanizeChatError(raw))
        setMessages(history)
        messagesRef.current = history
      } finally {
        setLoading(false)
      }
    },
    [tripContext, loading]
  )

  const retryBootstrap = useCallback(() => {
    if (!tripContext) return
    const key = tripSessionKey(tripContext)
    clearPersistedChat(key)
    setError(null)
    setBootAttempt((n) => n + 1)
  }, [tripContext])

  const clearChatHistory = useCallback(() => {
    if (!tripContext) return
    const key = tripSessionKey(tripContext)
    if (!key) return
    bootstrapGenRef.current += 1
    clearPersistedChat(key)
    setMessages([])
    messagesRef.current = []
    setError(null)
    setLoading(false)
    skipBootstrapAfterManualClearRef.current = true
    setClearNonce((n) => n + 1)
  }, [tripContext])

  return { messages, loading, error, sendMessage, retryBootstrap, clearChatHistory }
}
