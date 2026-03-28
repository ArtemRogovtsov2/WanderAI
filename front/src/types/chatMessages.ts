/**
 * Сообщения в UI-чате (роли диалога без system — системный промпт подставляет бэкенд, как в Chat-gpt/main.py).
 */
export type ChatUiRole = 'user' | 'assistant'

export interface ChatUiMessage {
  role: ChatUiRole
  content: string
}
