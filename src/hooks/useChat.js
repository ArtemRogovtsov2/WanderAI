import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchGroundingContext } from '../utils/groundingSearch.js'
import { buildSystemPrompt } from '../utils/systemPrompt.js'
import { fetchGeminiCompletion, getGeminiApiKey } from '../utils/geminiClient.js'
import { humanizeChatError } from '../utils/humanizeError.js'
import {
  clearPersistedChat,
  loadPersistedChat,
  savePersistedChat,
  tripSessionKey,
} from '../utils/wanderaiPersist.js'

/**
 * 1) Qwen3 Next 80B — сильный instruct, хорошо держит русский и структуру.
 * 2) Nemotron / Llama 70B / лёгкие модели — запасные (скорость vs качество).
 * Свой порядок: VITE_OPENROUTER_MODEL=…
 */
const MODEL_CHAIN = [
  'qwen/qwen3-next-80b-a3b-instruct:free',
  'nvidia/nemotron-3-super-120b-a12b:free',
  'meta-llama/llama-3.3-70b-instruct:free',
  'meta-llama/llama-3.2-3b-instruct:free',
  'google/gemma-2-9b-it:free',
  'mistralai/mistral-7b-instruct:free',
  'mistralai/mistral-7b-instruct',
  'openrouter/free',
  'liquid/lfm-2.5-1.2b-thinking:free',
]

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

/** Дождаться Tavily: цены и маршруты в ответе опираются на сниппеты. */
const DEFAULT_GROUNDING_MS = 10000
const DEFAULT_MAX_TOKENS = 8192
const DEFAULT_MAX_TOKENS_FOLLOWUP = 4096

function getMaxOutTokens() {
  const raw = import.meta.env.VITE_OPENROUTER_MAX_TOKENS?.trim()
  if (!raw) return DEFAULT_MAX_TOKENS
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 32000) : DEFAULT_MAX_TOKENS
}

function getMaxOutTokensFollowup() {
  const raw = import.meta.env.VITE_OPENROUTER_MAX_TOKENS_FOLLOWUP?.trim()
  if (!raw) return DEFAULT_MAX_TOKENS_FOLLOWUP
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 8192) : DEFAULT_MAX_TOKENS_FOLLOWUP
}

/** Первое сообщение (черновик + JSON) — больший лимит; дальше — короче ответ = быстрее генерация. */
function resolveMaxTokens(chatMessages) {
  const shortThread = !chatMessages || chatMessages.length <= 1
  return shortThread ? getMaxOutTokens() : getMaxOutTokensFollowup()
}

/**
 * @param {Response} response
 * @param {(acc: string) => void} onDelta
 * @returns {Promise<{ text: string, finishReason?: string }>}
 */
async function readOpenRouterChatStream(response, onDelta) {
  const reader = response.body?.getReader()
  if (!reader) throw new Error('Нет тела ответа (stream)')

  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''
  let finishReason

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let lineBreak
    while ((lineBreak = buffer.indexOf('\n')) >= 0) {
      const rawLine = buffer.slice(0, lineBreak)
      buffer = buffer.slice(lineBreak + 1)
      const line = rawLine.replace(/\r$/, '').trim()
      if (!line.startsWith('data:')) continue
      const payload = line.slice(5).trimStart()
      if (payload === '[DONE]') continue

      let json
      try {
        json = JSON.parse(payload)
      } catch {
        continue
      }

      if (json.error) throw new Error(formatOpenRouterError(json.error))

      const ch = json.choices?.[0]
      if (ch?.finish_reason) finishReason = ch.finish_reason

      const delta = ch?.delta
      if (delta && typeof delta === 'object') {
        const piece = typeof delta.content === 'string' ? delta.content : ''
        if (piece) {
          full += piece
          onDelta(full)
        }
      }
    }
  }

  if (finishReason === 'error') {
    throw new Error('Ошибка провайдера при генерации ответа')
  }
  return { text: full, finishReason }
}

function withTimeout(promise, ms) {
  if (!ms || ms <= 0) return promise
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('grounding-timeout')), ms)
    }),
  ])
}

/** Для OpenRouter: на проде — реальный домен, локально — Vite. Можно переопределить VITE_SITE_URL. */
function getSiteUrlForOpenRouter() {
  const fromEnv = import.meta.env.VITE_SITE_URL?.trim()
  if (fromEnv) return fromEnv
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }
  return 'http://localhost:5173'
}

function buildModelChain() {
  const preferred = import.meta.env.VITE_OPENROUTER_MODEL?.trim()
  if (preferred) {
    const rest = MODEL_CHAIN.filter((id) => id !== preferred)
    return [preferred, ...rest]
  }
  return [...MODEL_CHAIN]
}

/** Сообщение об ошибке из тела OpenRouter (в т.ч. при HTTP 200). */
function formatOpenRouterError(errorObj) {
  if (!errorObj) return 'Неизвестная ошибка OpenRouter'
  let msg = errorObj.message || String(errorObj.code ?? '')
  const meta = errorObj.metadata
  if (meta && typeof meta === 'object') {
    if (meta.provider_name) msg = `${msg} · провайдер: ${meta.provider_name}`
    if (meta.raw != null) {
      const raw =
        typeof meta.raw === 'string' ? meta.raw : JSON.stringify(meta.raw)
      if (raw && raw !== '{}' && !msg.includes(raw.slice(0, 60))) {
        msg = `${msg} · ${raw.length > 280 ? `${raw.slice(0, 280)}…` : raw}`
      }
    }
  }
  return msg.trim() || 'Ошибка OpenRouter'
}

function embeddedErrorFromSuccessBody(data) {
  if (data?.error) return formatOpenRouterError(data.error)
  const c0 = data?.choices?.[0]
  if (c0?.finish_reason === 'error') {
    return (
      c0.native_finish_reason ||
      data.error?.message ||
      'Ошибка провайдера при генерации ответа'
    )
  }
  return null
}

/** Пробуем следующую модель при сбоях провайдера / перегрузке (не при неверном ключе или оплате). */
function shouldTryNextModel(detail, httpStatus, modelIndex, chainLength) {
  if (modelIndex >= chainLength - 1) return false

  const m = (detail || '').toLowerCase()
  if (httpStatus === 401) return false
  // Нет кредитов на платной модели — пробуем следующую в цепочке (часто :free)
  if (httpStatus === 402) return true
  if (
    m.includes('invalid api key') ||
    m.includes('incorrect api key') ||
    m.includes('unauthorized')
  ) {
    return false
  }

  // «No endpoints» и похожее часто приходят с HTTP 400 — проверять текст ДО общего запрета 400.
  if (
    m.includes('no endpoints found') ||
    m.includes('no endpoints') ||
    m.includes('model not found') ||
    m.includes('does not exist') ||
    m.includes('invalid model') ||
    m.includes('provider returned error') ||
    m.includes('bad gateway') ||
    m.includes('timeout') ||
    m.includes('timed out') ||
    m.includes('rate limit') ||
    m.includes('overloaded') ||
    m.includes('temporarily unavailable')
  ) {
    return true
  }

  if (httpStatus === 403) return false
  if (httpStatus === 400) return false

  if (httpStatus === 429) return true
  if (httpStatus === 408) return true
  if (httpStatus === 502) return true
  if (httpStatus === 503) return true

  return false
}

/** Сразу перейти к следующему API-ключу (другой аккаунт OpenRouter). */
function shouldSwitchToNextApiKey(httpStatus, detail) {
  const m = (detail || '').toLowerCase()
  if (httpStatus === 401) return true
  if (httpStatus === 402) return true
  if (httpStatus === 429) return true
  if (m.includes('rate limit') || m.includes('too many requests')) return true
  if (m.includes('insufficient credit') || m.includes('payment required')) return true
  return false
}

function getOpenRouterKeys() {
  const primary = import.meta.env.VITE_OPENROUTER_API_KEY?.trim()
  const fallback = import.meta.env.VITE_OPENROUTER_API_KEY_FALLBACK?.trim()
  if (!primary) return []
  const keys = [primary]
  if (fallback && fallback !== primary) keys.push(fallback)
  return keys
}

const BOOTSTRAP_USER =
  'Сгенерируй первый ответ по анкете: приветствие на «вы» и подробный черновик поездки по Кыргызстану (дни, еда, транспорт, лайфхаки). Соблюдай системный промпт. В конце добавь блок |||ITINERARY_JSON_START||| ... |||ITINERARY_JSON_END||| с валидным JSON маршрута.'

/**
 * @param {{ onStreamDelta?: (fullText: string) => void }} [streamOptions]
 */
async function fetchCompletion(systemContent, chatMessages, tripContext, streamOptions) {
  const onStreamDelta = streamOptions?.onStreamDelta
  const geminiKey = getGeminiApiKey()
  const apiKeys = getOpenRouterKeys()

  if (!geminiKey && apiKeys.length === 0) {
    throw new Error(
      'Задайте VITE_GEMINI_API_KEY (Google AI) или VITE_OPENROUTER_API_KEY — см. .env.example'
    )
  }

  const lastUser =
    [...chatMessages].reverse().find((m) => m.role === 'user')?.content?.trim() || ''

  let grounding = ''
  if (tripContext) {
    const budgetRaw = import.meta.env.VITE_GROUNDING_TIMEOUT_MS?.trim()
    const budgetMs = budgetRaw ? Number(budgetRaw) : DEFAULT_GROUNDING_MS
    try {
      grounding = await withTimeout(
        fetchGroundingContext({
          ...tripContext,
          userMessage: lastUser,
        }),
        Number.isFinite(budgetMs) ? budgetMs : DEFAULT_GROUNDING_MS
      )
    } catch {
      grounding = ''
    }
  }

  const fullSystem = grounding
    ? `${systemContent.trim()}\n\n${grounding}`
    : systemContent

  const conversationHistory = [
    { role: 'system', content: fullSystem },
    ...chatMessages.map(({ role, content }) => ({ role, content })),
  ]

  const wantStream = Boolean(onStreamDelta)
  const max_tokens = resolveMaxTokens(chatMessages)

  if (geminiKey) {
    try {
      if (wantStream && onStreamDelta) onStreamDelta('')
      return await fetchGeminiCompletion(
        conversationHistory,
        max_tokens,
        wantStream,
        geminiKey,
        onStreamDelta
      )
    } catch {
      if (apiKeys.length === 0) {
        throw new Error(
          'Gemini недоступен, а VITE_OPENROUTER_API_KEY не задан — добавьте запасной ключ OpenRouter.'
        )
      }
    }
  }

  if (apiKeys.length === 0) {
    throw new Error('Не задан VITE_OPENROUTER_API_KEY для запасного канала после ошибки Gemini.')
  }

  const chain = buildModelChain()
  let lastError = null

  for (let k = 0; k < apiKeys.length; k++) {
    const apiKey = apiKeys[k]

    for (let i = 0; i < chain.length; i++) {
      if (onStreamDelta) onStreamDelta('')
      const model = chain[i]

      const response = await fetch(OPENROUTER_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': getSiteUrlForOpenRouter(),
          'X-Title': 'WanderAI',
        },
        body: JSON.stringify({
          model,
          messages: conversationHistory,
          max_tokens,
          stream: wantStream,
        }),
      })

      const httpStatus = response.status
      const ct = response.headers.get('content-type') || ''

      if (!response.ok) {
        const rawBody = await response.text()
        let data
        try {
          data = rawBody ? JSON.parse(rawBody) : {}
        } catch {
          const detail =
            rawBody?.slice(0, 400) ||
            response.statusText ||
            'Некорректный JSON от OpenRouter'
          lastError = new Error(detail)
          if (shouldSwitchToNextApiKey(httpStatus, detail) && k < apiKeys.length - 1) {
            break
          }
          if (shouldTryNextModel(detail, httpStatus, i, chain.length)) continue
          throw lastError
        }
        const detail =
          data?.error != null
            ? formatOpenRouterError(data.error)
            : data?.message || JSON.stringify(data) || response.statusText
        lastError = new Error(detail || `Ошибка API: ${httpStatus}`)
        if (shouldSwitchToNextApiKey(httpStatus, detail) && k < apiKeys.length - 1) {
          break
        }
        if (shouldTryNextModel(detail, httpStatus, i, chain.length)) continue
        throw lastError
      }

      if (wantStream && ct.includes('text/event-stream')) {
        try {
          const { text, finishReason } = await readOpenRouterChatStream(response, (acc) => {
            onStreamDelta(acc)
          })
          const trimmed = text.trim()
          if (!trimmed) {
            const detail =
              'Пустой ответ (модель могла быть на прогреве). Пробуем другую модель…'
            lastError = new Error(detail)
            if (shouldTryNextModel(detail, httpStatus, i, chain.length)) continue
            throw lastError
          }

          const hitOutputLimit =
            finishReason === 'length' ||
            finishReason === 'max_tokens' ||
            (typeof finishReason === 'string' &&
              finishReason.toLowerCase().includes('length'))
          if (hitOutputLimit && i < chain.length - 1) {
            lastError = new Error(
              'Ответ обрезан лимитом выходных токенов; пробуем следующую модель…'
            )
            continue
          }

          return text
        } catch (streamErr) {
          const msg = streamErr instanceof Error ? streamErr.message : String(streamErr)
          lastError = streamErr instanceof Error ? streamErr : new Error(msg)
          if (shouldSwitchToNextApiKey(httpStatus, msg) && k < apiKeys.length - 1) {
            break
          }
          if (shouldTryNextModel(msg, httpStatus, i, chain.length)) continue
          throw lastError
        }
      }

      const rawBody = await response.text()
      let data
      try {
        data = rawBody ? JSON.parse(rawBody) : {}
      } catch {
        const detail =
          rawBody?.slice(0, 400) ||
          response.statusText ||
          'Некорректный JSON от OpenRouter'
        lastError = new Error(detail)
        if (shouldSwitchToNextApiKey(httpStatus, detail) && k < apiKeys.length - 1) {
          break
        }
        if (shouldTryNextModel(detail, httpStatus, i, chain.length)) continue
        throw lastError
      }

      const embedded = embeddedErrorFromSuccessBody(data)
      if (embedded) {
        lastError = new Error(embedded)
        if (shouldSwitchToNextApiKey(httpStatus, embedded) && k < apiKeys.length - 1) {
          break
        }
        if (shouldTryNextModel(embedded, httpStatus, i, chain.length)) continue
        throw lastError
      }

      const choice0 = data.choices?.[0]
      const finishReason = choice0?.finish_reason
      const content = choice0?.message?.content
      const trimmed = typeof content === 'string' ? content.trim() : ''
      if (!trimmed) {
        const detail =
          'Пустой ответ (модель могла быть на прогреве). Пробуем другую модель…'
        lastError = new Error(detail)
        if (shouldTryNextModel(detail, httpStatus, i, chain.length)) continue
        throw lastError
      }

      if (wantStream) onStreamDelta(content)

      const hitOutputLimit =
        finishReason === 'length' ||
        finishReason === 'max_tokens' ||
        (typeof finishReason === 'string' &&
          finishReason.toLowerCase().includes('length'))
      if (hitOutputLimit && i < chain.length - 1) {
        lastError = new Error(
          'Ответ обрезан лимитом выходных токенов; пробуем следующую модель…'
        )
        continue
      }

      return content
    }
  }

  throw lastError ?? new Error('Не удалось получить ответ: проверьте ключи и модели в OpenRouter.')
}

/**
 * @param {Record<string, unknown> | null} tripContext
 */
export function useChat(tripContext) {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [bootAttempt, setBootAttempt] = useState(0)
  const messagesRef = useRef([])
  const bootstrapGenRef = useRef(0)
  const tripKeyRef = useRef('')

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
          tripContext,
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
  }, [tripContext, bootAttempt])

  useEffect(() => {
    if (!tripContext) return
    const key = tripSessionKey(tripContext)
    if (!key) return
    if (messages.some((m) => m.partial)) return
    if (messages.length === 0) return
    savePersistedChat(key, messages)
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
        const content = await fetchCompletion(systemContent, history, tripContext, {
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

  return { messages, loading, error, sendMessage, retryBootstrap }
}
