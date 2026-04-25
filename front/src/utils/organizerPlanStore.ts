const KEY = 'wanderai_organizer_plan_v1'

export type OrganizerPlanId = 'start' | 'pro' | 'business'

function normalizePlan(raw: unknown): OrganizerPlanId {
  if (raw === 'business') return 'business'
  if (raw === 'pro') return 'pro'
  /** Легаси: `free` в localStorage → Старт */
  if (raw === 'free' || raw === 'start') return 'start'
  return 'start'
}

export function getOrganizerPlan(email: string | undefined): OrganizerPlanId {
  if (!email?.trim()) return 'start'
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return 'start'
    const a = JSON.parse(raw)
    if (!a || typeof a !== 'object') return 'start'
    const e = String(/** @type {Record<string, unknown>} */ (a).email || '').toLowerCase()
    if (e !== email.trim().toLowerCase()) return 'start'
    const p = /** @type {Record<string, unknown>} */ (a).plan
    return normalizePlan(p)
  } catch {
    return 'start'
  }
}

export function setOrganizerPlan(email: string, plan: OrganizerPlanId) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ email: email.trim().toLowerCase(), plan }))
  } catch {
    /* ignore */
  }
}

/** Интерактивная карта КР — тарифы Профи и Бизнес. */
export function canUseOrganizerKgMap(email: string | undefined): boolean {
  const p = getOrganizerPlan(email)
  return p === 'pro' || p === 'business'
}
