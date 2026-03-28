/**
 * @deprecated Используйте {@link postChatMessages} из `services/assistantChatService.ts`.
 * Оставлено для совместимости с существующими импортами.
 */
export { postChatMessages as sendOpenAIChatMessages } from '../services/assistantChatService'
export type { ChatMessagePayload, ChatApiResponse } from '../types/chatApi'
