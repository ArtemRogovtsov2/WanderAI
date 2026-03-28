/** Роли сообщений OpenAI Chat Completions (как в Chat-gpt/main.py + многоходовый диалог). */
export type ChatRole = 'system' | 'user' | 'assistant'

export interface ChatMessagePayload {
  role: ChatRole
  content: string
}

/** Тело POST /api/chat */
export interface ChatApiRequestBody {
  messages: ChatMessagePayload[]
  model?: string
  temperature?: number
}

/** Успешный ответ API */
export interface ChatApiSuccessResponse {
  content: string
}

/** Ответ с ошибкой */
export interface ChatApiErrorResponse {
  error: string
}

export type ChatApiResponse = ChatApiSuccessResponse | ChatApiErrorResponse

export function isChatApiError(r: ChatApiResponse): r is ChatApiErrorResponse {
  return typeof (r as ChatApiErrorResponse).error === 'string'
}
