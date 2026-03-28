/**
 * Логика как в Chat-gpt/main.py: gpt-4o-mini, temperature 0.7, системный промпт.
 * Ключ только на сервере (Chat-gpt/.env → OPENAI_API_KEY).
 */
import type { ChatApiRequestBody, ChatApiErrorResponse, ChatApiSuccessResponse, ChatMessagePayload } from './chatTypes.js'

export const OPENAI_CHAT_MODEL_DEFAULT = 'gpt-4o-mini'
export const OPENAI_CHAT_TEMPERATURE_DEFAULT = 0.7

export const OPENAI_SYSTEM_KYRGYZ_TRAVEL =
  'Ты краткий и полезный помощник. Что бы помогать пользователю путешествовать по Кыргызстану.'

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions'

export function parseChatApiJson(raw: string): { ok: true; body: ChatApiRequestBody } | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw) as unknown
  } catch {
    return { ok: false, error: 'Invalid JSON body' }
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Body must be an object' }
  }
  const messages = (parsed as { messages?: unknown }).messages
  if (!Array.isArray(messages) || messages.length === 0) {
    return { ok: false, error: 'messages[] required' }
  }
  const normalized: ChatMessagePayload[] = []
  for (const m of messages) {
    if (!m || typeof m !== 'object') {
      return { ok: false, error: 'Invalid message entry' }
    }
    const role = (m as { role?: unknown }).role
    const content = (m as { content?: unknown }).content
    if (role !== 'system' && role !== 'user' && role !== 'assistant') {
      return { ok: false, error: 'Invalid message role' }
    }
    if (typeof content !== 'string' || !content.trim()) {
      return { ok: false, error: 'Invalid message content' }
    }
    normalized.push({ role, content })
  }
  const model = (parsed as { model?: unknown }).model
  const temperature = (parsed as { temperature?: unknown }).temperature
  const body: ChatApiRequestBody = { messages: normalized }
  if (typeof model === 'string' && model.trim()) body.model = model.trim()
  if (typeof temperature === 'number' && Number.isFinite(temperature)) body.temperature = temperature
  return { ok: true, body }
}

export function ensureSystemMessage(messages: ChatMessagePayload[]): ChatMessagePayload[] {
  if (messages.some((m) => m.role === 'system')) return messages
  return [{ role: 'system', content: OPENAI_SYSTEM_KYRGYZ_TRAVEL }, ...messages]
}

export async function completeOpenAIChat(
  apiKey: string,
  body: ChatApiRequestBody
): Promise<ChatApiSuccessResponse | ChatApiErrorResponse> {
  const key = apiKey.trim()
  if (!key) {
    return { error: 'OPENAI_API_KEY is not configured' }
  }

  const messages = ensureSystemMessage(body.messages)
  const model = body.model?.trim() || OPENAI_CHAT_MODEL_DEFAULT
  const temperature =
    typeof body.temperature === 'number' && body.temperature >= 0 && body.temperature <= 2
      ? body.temperature
      : OPENAI_CHAT_TEMPERATURE_DEFAULT

  try {
    const res = await fetch(OPENAI_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        temperature,
      }),
    })

    const text = await res.text()
    let data: unknown
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      return { error: text?.slice(0, 400) || `OpenAI HTTP ${res.status}` }
    }

    if (!res.ok) {
      const errObj = data as { error?: { message?: string } }
      const msg = errObj?.error?.message || text?.slice(0, 400) || `OpenAI HTTP ${res.status}`
      return { error: msg }
    }

    const choice0 = (data as { choices?: Array<{ message?: { content?: string | null } }> })?.choices?.[0]
    const content = choice0?.message?.content
    const out = typeof content === 'string' ? content.trim() : ''
    if (!out) {
      return { error: 'Empty completion from OpenAI' }
    }
    return { content: out }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    return { error: msg }
  }
}
