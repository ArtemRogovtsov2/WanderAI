const APP_KEY = 'wanderai_app_v1'
const CHAT_PREFIX = 'wanderai_chat_v1:'

/** Анкета поездки (локальное хранилище). */
export interface TripDraft {
  city?: string
  dates?: string
  days?: number
  budgetTier?: string
  companions?: string
  activityIds?: string[]
  dietary?: string[]
  interests?: string
  budget?: string
  budgetHint?: string
  companionsLabel?: string
  dietarySummary?: string
  [key: string]: unknown
}

export interface PersistedChatMessage {
  role: 'user' | 'assistant'
  content: string
  partial?: boolean
}

function isPersistedRow(m: unknown): m is PersistedChatMessage {
  if (!m || typeof m !== 'object') return false
  const r = (m as { role?: unknown; content?: unknown }).role
  const c = (m as { content?: unknown }).content
  return (r === 'user' || r === 'assistant') && typeof c === 'string'
}

/**
 * Стабильный ключ сессии по анкете (без объектов в JSON).
 */
export function tripSessionKey(trip: TripDraft | null | undefined): string {
  if (!trip || typeof trip !== 'object') return ''
  const ids = Array.isArray(trip.activityIds) ? [...trip.activityIds].sort().join(',') : ''
  const diet = Array.isArray(trip.dietary) ? [...trip.dietary].sort().join(',') : ''
  const parts = [
    String(trip.city ?? '').trim(),
    String(trip.dates ?? ''),
    String(trip.days ?? ''),
    String(trip.budgetTier ?? ''),
    String(trip.companions ?? ''),
    ids,
    diet,
    String(trip.interests ?? '').slice(0, 200),
  ]
  return parts.join('\u001f').slice(0, 480)
}

interface StoredApp {
  v: number
  phase: string
  trip?: TripDraft
}

export function loadPersistedApp(): TripDraft | null {
  try {
    const raw = localStorage.getItem(APP_KEY)
    if (!raw) return null
    const o = JSON.parse(raw) as StoredApp
    if (o?.v !== 1 || o.phase !== 'plan' || !o.trip?.city) return null
    return o.trip
  } catch {
    return null
  }
}

export function savePersistedApp(trip: TripDraft): void {
  try {
    localStorage.setItem(APP_KEY, JSON.stringify({ v: 1, phase: 'plan', trip }))
  } catch {
    /* quota / приватный режим */
  }
}

export function clearPersistedApp(): void {
  try {
    localStorage.removeItem(APP_KEY)
  } catch {
    /* ignore */
  }
}

function chatStorageKey(sessionKey: string): string {
  return `${CHAT_PREFIX}${sessionKey}`
}

interface StoredChat {
  v: number
  messages: unknown[]
}

export function loadPersistedChat(sessionKey: string): PersistedChatMessage[] | null {
  if (!sessionKey) return null
  try {
    const raw = localStorage.getItem(chatStorageKey(sessionKey))
    if (!raw) return null
    const data = JSON.parse(raw) as StoredChat
    if (data?.v !== 1 || !Array.isArray(data.messages)) return null
    return data.messages.filter(isPersistedRow)
  } catch {
    return null
  }
}

export function savePersistedChat(
  sessionKey: string,
  messages: Array<{ role: string; content?: string; partial?: boolean } | null | undefined>
): void {
  if (!sessionKey) return
  try {
    const clean = messages
      .filter(
        (m): m is { role: 'user' | 'assistant'; content: string } =>
          !!m && (m.role === 'user' || m.role === 'assistant') && !m.partial
      )
      .map((m) => ({ role: m.role, content: String(m.content ?? '') }))
    localStorage.setItem(chatStorageKey(sessionKey), JSON.stringify({ v: 1, messages: clean }))
  } catch {
    /* ignore */
  }
}

export function clearPersistedChat(sessionKey: string): void {
  if (!sessionKey) return
  try {
    localStorage.removeItem(chatStorageKey(sessionKey))
  } catch {
    /* ignore */
  }
}

export function clearAllForTrip(trip: TripDraft | null | undefined): void {
  const k = tripSessionKey(trip)
  if (k) clearPersistedChat(k)
  clearPersistedApp()
}
