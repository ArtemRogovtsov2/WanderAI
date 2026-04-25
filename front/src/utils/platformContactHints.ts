/**
 * Грубое обнаружение утечки контактов вне платформы (телефон, email, мессенджеры).
 * Цель — снизить обход комиссии; возможны ложные срабатывания на редких фразах.
 */
export type ContactLeakFlags = {
  hasPhone: boolean
  hasMessengerOrEmail: boolean
}

const RE_EMAIL = /[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}/i

/** http(s) к известным мессенджерам / соцсетям */
const RE_MESSENGER_URL =
  /https?:\/\/[^\s]*(?:wa\.me|t\.me\/|telegram\.me|web\.whatsapp|api\.whatsapp|instagram\.com|m\.me\/|vk\.com\/im)/i

const RE_MESSENGER_TOKEN = /\b(?:wa|t)\.me\/[\w\-_/]+/i

const RE_KEYWORD_RU_EN =
  /\b(?:whatsapp|telegram|телеграм|вотсап|вайбер|viber|инстаграм|instagram)\b/i

const RE_WRITE_TO_MESSENGER = /пиши(?:те)?\s+в\s+(?:тг|телеграм|whatsapp|ватсап|ватс|telegram)/i

function normalizeForPhone(s: string): string {
  return s.replace(/[\s().\-–—]/g, '')
}

/**
 * Кыргызстан: +996 / 996 + 9 цифр; местные 0(77|55|50|70|99) + 7 цифр
 */
function hasKyrgyzPhone(s: string): boolean {
  const t = s.trim()
  if (!t) return false
  const c = normalizeForPhone(t)
  if (/\+?996\d{9}/.test(c)) return true
  // местный KGS: 0 + двузначный код + 7 цифр (всего 10 цифр с ведущим 0)
  if (/0(77|55|50|70|99)\d{7}/.test(c)) return true
  return false
}

function hasEmail(s: string): boolean {
  return RE_EMAIL.test(s)
}

function hasMessengerOrUrl(s: string): boolean {
  const t = s.toLowerCase()
  if (RE_MESSENGER_URL.test(s)) return true
  if (RE_MESSENGER_TOKEN.test(s)) return true
  if (t.includes('t.me/') && /\bt\.me\//i.test(s)) return true
  if (t.includes('wa.me/') && /wa\.me\//i.test(s)) return true
  if (t.includes('telegram.me') || t.includes('web.whatsapp') || t.includes('api.whatsapp')) return true
  if (RE_KEYWORD_RU_EN.test(s)) return true
  if (RE_WRITE_TO_MESSENGER.test(s)) return true
  return false
}

export function getContactLeakFlags(text: string): ContactLeakFlags {
  const s = String(text || '')
  const hasPhone = hasKyrgyzPhone(s)
  const hasMessengerOrEmail = hasEmail(s) || hasMessengerOrUrl(s)
  return { hasPhone, hasMessengerOrEmail }
}

export function hasContactLeak(text: string): boolean {
  const f = getContactLeakFlags(text)
  return f.hasPhone || f.hasMessengerOrEmail
}
