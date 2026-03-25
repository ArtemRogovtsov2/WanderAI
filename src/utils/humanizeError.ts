/**
 * Короткие сообщения для пользователей MVP (без технических подробностей).
 */
export function humanizeChatError(raw: string | null | undefined): string {
  const m = String(raw || '').trim()
  if (!m) return 'Не удалось получить ответ. Попробуйте позже.'

  const low = m.toLowerCase()

  if (low.includes('rate limit') || low.includes('free-models-per-day') || low.includes('too many requests')) {
    return 'Лимит бесплатных запросов на сегодня исчерпан.'
  }

  if (low.includes('401') || low.includes('invalid api key') || low.includes('unauthorized')) {
    return 'Сервис временно недоступен. Попробуйте позже.'
  }

  if (
    low.includes('402') ||
    low.includes('payment required') ||
    low.includes('insufficient credit')
  ) {
    return 'Сервис временно недоступен. Попробуйте позже.'
  }

  if (low.includes('grounding-timeout')) {
    return 'Запрос занял слишком много времени. Попробуйте ещё раз.'
  }

  if (low.includes('failed to fetch') || low.includes('networkerror') || low.includes('load failed')) {
    return 'Проблема с сетью. Проверьте подключение и попробуйте снова.'
  }

  if (low.includes('timeout') || low.includes('timed out')) {
    return 'Превышено время ожидания. Попробуйте ещё раз.'
  }

  return 'Не удалось получить ответ. Попробуйте позже.'
}
