/**
 * Продакшен-роут (Vercel / Node): тот же контракт, что и Chat-gpt/main.py + многоходовый чат.
 * Переменная окружения: OPENAI_API_KEY
 *
 * Типы: front/src/types/chatApi.ts и back/src/openai/chatTypes.ts
 */
const OPENAI_SYSTEM_KYRGYZ_TRAVEL =
  'Ты краткий и полезный помощник. Что бы помогать пользователю путешествовать по Кыргызстану.'
const OPENAI_URL = 'https://api.openai.com/v1/chat/completions'
const MODEL_DEFAULT = 'gpt-4o-mini'
const TEMP_DEFAULT = 0.7

function ensureSystem(messages) {
  if (messages.some((m) => m.role === 'system')) return messages
  return [{ role: 'system', content: OPENAI_SYSTEM_KYRGYZ_TRAVEL }, ...messages]
}

function parseBody(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Body must be an object' }
  const messages = body.messages
  if (!Array.isArray(messages) || messages.length === 0) {
    return { ok: false, error: 'messages[] required' }
  }
  const normalized = []
  for (const m of messages) {
    if (!m || typeof m !== 'object') return { ok: false, error: 'Invalid message entry' }
    const { role, content } = m
    if (role !== 'system' && role !== 'user' && role !== 'assistant') {
      return { ok: false, error: 'Invalid message role' }
    }
    if (typeof content !== 'string' || !content.trim()) {
      return { ok: false, error: 'Invalid message content' }
    }
    normalized.push({ role, content })
  }
  return {
    ok: true,
    payload: {
      messages: normalized,
      model: typeof body.model === 'string' && body.model.trim() ? body.model.trim() : MODEL_DEFAULT,
      temperature:
        typeof body.temperature === 'number' && body.temperature >= 0 && body.temperature <= 2
          ? body.temperature
          : TEMP_DEFAULT,
    },
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim()
  if (!apiKey) {
    res.status(500).json({ error: 'OPENAI_API_KEY is not configured' })
    return
  }

  let raw = req.body
  if (typeof raw === 'string') {
    try {
      raw = JSON.parse(raw)
    } catch {
      res.status(400).json({ error: 'Invalid JSON body' })
      return
    }
  }

  const parsed = parseBody(raw)
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error })
    return
  }

  const { messages, model, temperature } = parsed.payload
  const openaiMessages = ensureSystem(messages)

  try {
    const upstream = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: openaiMessages,
        temperature,
      }),
    })

    const text = await upstream.text()
    let data
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      res.status(502).json({ error: text?.slice(0, 400) || `OpenAI HTTP ${upstream.status}` })
      return
    }

    if (!upstream.ok) {
      const msg = data?.error?.message || text?.slice(0, 400) || `OpenAI HTTP ${upstream.status}`
      res.status(502).json({ error: msg })
      return
    }

    const content = data?.choices?.[0]?.message?.content
    const out = typeof content === 'string' ? content.trim() : ''
    if (!out) {
      res.status(502).json({ error: 'Empty completion from OpenAI' })
      return
    }

    res.status(200).json({ content: out })
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : 'chat error' })
  }
}
