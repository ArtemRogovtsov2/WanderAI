const APP_KEY = 'wanderai_app_v1'
const CHAT_PREFIX = 'wanderai_chat_v1:'
const PLANNER_DIALOG_KEY = 'wanderai_planner_dialog_v1'

/** Анкета поездки (локальное хранилище). */
export interface TripDraft {
  city?: string
  /** Откуда выезжают (если задано в чате-планировщике) */
  origin?: string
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

const SESSION_PART_SEP = '\u001f'

/**
 * Стабильный ключ сессии по анкете (без объектов в JSON).
 */
export function tripSessionKey(trip: TripDraft | null | undefined): string {
  if (!trip || typeof trip !== 'object') return ''
  const ids = Array.isArray(trip.activityIds) ? [...trip.activityIds].sort().join(',') : ''
  const diet = Array.isArray(trip.dietary) ? [...trip.dietary].sort().join(',') : ''
  const parts = [
    String(trip.city ?? '').trim(),
    String(trip.origin ?? '').trim(),
    String(trip.dates ?? ''),
    String(trip.days ?? ''),
    String(trip.budgetTier ?? ''),
    String(trip.companions ?? ''),
    ids,
    diet,
    String(trip.interests ?? '').slice(0, 200),
  ]
  return parts.join(SESSION_PART_SEP).slice(0, 480)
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
  updatedAt?: number
  /** Полная анкета на момент сохранения — для «Истории» и совпадения ключа сессии. */
  tripSnapshot?: TripDraft
}

function slimTripSnapshot(t: TripDraft | null | undefined): TripDraft | undefined {
  if (!t || typeof t !== 'object' || !String(t.city ?? '').trim()) return undefined
  const o: TripDraft = { city: String(t.city).trim() }
  const origin = String(t.origin ?? '').trim()
  if (origin) o.origin = origin
  const dates = String(t.dates ?? '').trim()
  if (dates) o.dates = dates
  if (t.days != null && !Number.isNaN(Number(t.days))) o.days = Number(t.days)
  const budgetTier = String(t.budgetTier ?? '').trim()
  if (budgetTier) o.budgetTier = budgetTier
  const companions = String(t.companions ?? '').trim()
  if (companions) o.companions = companions
  if (Array.isArray(t.activityIds) && t.activityIds.length) o.activityIds = [...t.activityIds]
  if (Array.isArray(t.dietary) && t.dietary.length) o.dietary = [...t.dietary]
  const interests = String(t.interests ?? '').trim()
  if (interests) o.interests = interests
  const budget = String(t.budget ?? '').trim()
  if (budget) o.budget = budget
  const budgetHint = String(t.budgetHint ?? '').trim()
  if (budgetHint) o.budgetHint = budgetHint
  const companionsLabel = String(t.companionsLabel ?? '').trim()
  if (companionsLabel) o.companionsLabel = companionsLabel
  const dietarySummary = String(t.dietarySummary ?? '').trim()
  if (dietarySummary) o.dietarySummary = dietarySummary
  return o
}

export interface RouteChatHistoryEntry {
  sessionKey: string
  updatedAt: number
  messages: PersistedChatMessage[]
  summary: TripSummaryFromSessionKey
  /** Если сохранялось вместе с чатом — точное восстановление сессии. */
  tripSnapshot?: TripDraft
}

export interface TripSummaryFromSessionKey {
  city: string
  origin: string
  dates: string
  days: string
}

/** Восстановление черновика поездки из ключа сессии (для старых записей без tripSnapshot). */
export function tripDraftFromSessionKey(sessionKey: string): TripDraft | null {
  if (!sessionKey) return null
  const parts = sessionKey.split(SESSION_PART_SEP)
  const city = String(parts[0] ?? '').trim()
  if (!city) return null
  const draft: TripDraft = { city }
  const origin = String(parts[1] ?? '').trim()
  if (origin) draft.origin = origin
  const dates = String(parts[2] ?? '').trim()
  if (dates) draft.dates = dates
  const daysRaw = String(parts[3] ?? '').trim()
  if (daysRaw !== '') {
    const n = Number(daysRaw)
    if (!Number.isNaN(n)) draft.days = n
  }
  const budgetTier = String(parts[4] ?? '').trim()
  if (budgetTier) draft.budgetTier = budgetTier
  const companions = String(parts[5] ?? '').trim()
  if (companions) draft.companions = companions
  const idsStr = String(parts[6] ?? '').trim()
  if (idsStr) draft.activityIds = idsStr.split(',').map((s) => s.trim()).filter(Boolean)
  const dietStr = String(parts[7] ?? '').trim()
  if (dietStr) draft.dietary = dietStr.split(',').map((s) => s.trim()).filter(Boolean)
  const interests = String(parts[8] ?? '').trim()
  if (interests) draft.interests = interests
  return draft
}

/** Расшифровка ключа сессии маршрута (см. tripSessionKey). */
export function tripSummaryFromSessionKey(sessionKey: string): TripSummaryFromSessionKey {
  if (!sessionKey) {
    return { city: '', origin: '', dates: '', days: '' }
  }
  const parts = sessionKey.split(SESSION_PART_SEP)
  return {
    city: String(parts[0] ?? '').trim(),
    origin: String(parts[1] ?? '').trim(),
    dates: String(parts[2] ?? '').trim(),
    days: String(parts[3] ?? '').trim(),
  }
}

/** Все сохранённые чаты экрана маршрута (/plan), новые сверху. */
export function listRouteChatHistory(): RouteChatHistoryEntry[] {
  if (typeof localStorage === 'undefined') return []
  const out: RouteChatHistoryEntry[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const fullKey = localStorage.key(i)
      if (!fullKey || !fullKey.startsWith(CHAT_PREFIX)) continue
      const sessionKey = fullKey.slice(CHAT_PREFIX.length)
      if (!sessionKey) continue
      const raw = localStorage.getItem(fullKey)
      if (!raw) continue
      const data = JSON.parse(raw) as StoredChat
      if (data?.v !== 1 || !Array.isArray(data.messages)) continue
      const messages = data.messages.filter(isPersistedRow)
      if (messages.length === 0) continue
      const snap =
        data.tripSnapshot && typeof data.tripSnapshot === 'object' && data.tripSnapshot !== null
          ? slimTripSnapshot(data.tripSnapshot as TripDraft)
          : undefined
      out.push({
        sessionKey,
        updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
        messages,
        summary: tripSummaryFromSessionKey(sessionKey),
        tripSnapshot: snap,
      })
    }
  } catch {
    /* ignore */
  }
  out.sort((a, b) => b.updatedAt - a.updatedAt)
  return out
}

interface StoredPlannerDialog {
  v: number
  messages: unknown[]
  updatedAt?: number
}

export function loadPlannerDialog(): PersistedChatMessage[] | null {
  const row = loadPlannerDialogRow()
  return row?.messages?.length ? row.messages : null
}

export function loadPlannerDialogRow(): {
  messages: PersistedChatMessage[]
  updatedAt: number
} | null {
  try {
    const raw = localStorage.getItem(PLANNER_DIALOG_KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as StoredPlannerDialog
    if (data?.v !== 1 || !Array.isArray(data.messages)) return null
    const messages = data.messages.filter(isPersistedRow)
    if (!messages.length) return null
    return {
      messages,
      updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : 0,
    }
  } catch {
    return null
  }
}

export function clearPlannerDialog(): void {
  try {
    localStorage.removeItem(PLANNER_DIALOG_KEY)
  } catch {
    /* ignore */
  }
}

export function savePlannerDialog(
  messages: Array<{ role: string; content?: string; partial?: boolean } | null | undefined>
): void {
  try {
    const clean = messages
      .filter(
        (m): m is { role: 'user' | 'assistant'; content: string } =>
          !!m && (m.role === 'user' || m.role === 'assistant') && !m.partial
      )
      .map((m) => ({ role: m.role, content: String(m.content ?? '') }))
    if (clean.length === 0) {
      localStorage.removeItem(PLANNER_DIALOG_KEY)
      return
    }
    localStorage.setItem(
      PLANNER_DIALOG_KEY,
      JSON.stringify({ v: 1, messages: clean, updatedAt: Date.now() })
    )
  } catch {
    /* ignore */
  }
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
  messages: Array<{ role: string; content?: string; partial?: boolean } | null | undefined>,
  tripForSnapshot?: TripDraft | null
): void {
  if (!sessionKey) return
  try {
    const clean = messages
      .filter(
        (m): m is { role: 'user' | 'assistant'; content: string } =>
          !!m && (m.role === 'user' || m.role === 'assistant') && !m.partial
      )
      .map((m) => ({ role: m.role, content: String(m.content ?? '') }))
    const tripSnapshot = slimTripSnapshot(tripForSnapshot ?? undefined)
    localStorage.setItem(
      chatStorageKey(sessionKey),
      JSON.stringify({
        v: 1,
        messages: clean,
        updatedAt: Date.now(),
        ...(tripSnapshot ? { tripSnapshot } : {}),
      })
    )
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

/** Удалить сохранённый чат маршрута по ключу сессии (остальные записи не трогаются). */
export function removeRouteChatSession(sessionKey: string): void {
  clearPersistedChat(sessionKey)
}

export function clearAllForTrip(trip: TripDraft | null | undefined): void {
  const k = tripSessionKey(trip)
  if (k) clearPersistedChat(k)
  clearPersistedApp()
}

const HIDE_PLAN_DAY_VIEW_KEY = 'wanderai_hide_plan_day_view_v1'

/** После «Собрать маршрут» в планировщике — скрыть на /plan блок «план на N дней». */
export function setHidePlanDayViewAfterBuild(): void {
  try {
    sessionStorage.setItem(HIDE_PLAN_DAY_VIEW_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function clearHidePlanDayViewFlag(): void {
  try {
    sessionStorage.removeItem(HIDE_PLAN_DAY_VIEW_KEY)
  } catch {
    /* ignore */
  }
}

export function shouldHidePlanDayView(): boolean {
  try {
    return sessionStorage.getItem(HIDE_PLAN_DAY_VIEW_KEY) === '1'
  } catch {
    return false
  }
}
