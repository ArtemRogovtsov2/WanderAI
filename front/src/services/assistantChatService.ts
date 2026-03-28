/**
 * Клиент к бэкенду чата (Express в dev через прокси Vercel api/chat в prod).
 */
import type { ChatApiResponse, ChatMessagePayload } from '../types/chatApi'
import { isChatApiError } from '../types/chatApi'

function chatEndpoint(): string {
  const base = import.meta.env.VITE_CHAT_API_BASE?.replace(/\/$/, '') ?? ''
  return base ? `${base}/api/chat` : '/api/chat'
}

/**
 * Отправить историю (user/assistant/system) на сервер и получить текст ответа ассистента.
 */
export async function postChatMessages(messages: ChatMessagePayload[]): Promise<string> {
  const res = await fetch(chatEndpoint(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages } satisfies { messages: ChatMessagePayload[] }),
  })

  let data: unknown
  try {
    data = await res.json()
  } catch {
    throw new Error('Некорректный ответ сервера чата')
  }

  const payload = data as ChatApiResponse
  if (!res.ok || isChatApiError(payload)) {
    throw new Error(isChatApiError(payload) ? payload.error : `HTTP ${res.status}`)
  }
  return payload.content
}
