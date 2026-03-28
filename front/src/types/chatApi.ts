/** Контракт POST /api/chat (совпадает с back/src/openai/chatTypes.ts). */
export type ChatRole = 'system' | 'user' | 'assistant'

export interface ChatMessagePayload {
  role: ChatRole
  content: string
}

export interface ChatApiRequestBody {
  messages: ChatMessagePayload[]
  model?: string
  temperature?: number
}

export interface ChatApiSuccessResponse {
  content: string
}

export interface ChatApiErrorResponse {
  error: string
}

export type ChatApiResponse = ChatApiSuccessResponse | ChatApiErrorResponse

export function isChatApiError(r: ChatApiResponse): r is ChatApiErrorResponse {
  return typeof (r as ChatApiErrorResponse).error === 'string'
}
