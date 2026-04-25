/**
 * Локальные события воронки (MVP) — dataLayer при наличии, иначе no-op.
 * Позже: POST /api/events.
 */
export type WanderEventName =
  | 'wander_booking_intent'
  | 'wander_thread_opened'
  | 'wander_message_sent'
  | 'wander_deal_status'
  | 'wander_organizer_plan'
  | 'wander_tour_promote'
  | 'wander_page_view'
  | 'wander_chat_contact_hint'

declare global {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface Window {
    dataLayer?: object[]
  }
}

export function trackWanderEvent(name: WanderEventName, payload?: Record<string, unknown>) {
  const p = { event: name, ...payload, ts: new Date().toISOString() }
  if (typeof window !== 'undefined' && Array.isArray(window.dataLayer)) {
    try {
      window.dataLayer.push(p)
    } catch {
      /* ignore */
    }
  } else if (import.meta.env?.DEV && typeof console !== 'undefined' && console.debug) {
    console.debug('[WanderAI analytics]', p)
  }
  if (typeof fetch !== 'undefined' && (import.meta.env?.PROD || import.meta.env?.DEV)) {
    void fetch('/api/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(p),
    }).catch(() => {
      /* offline / no server */
    })
  }
}
