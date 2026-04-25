const KEY = 'wanderai_organizer_plan_v1'

export type OrganizerPlanId = 'free' | 'pro'

export function getOrganizerPlan(email: string | undefined): OrganizerPlanId {
  if (!email?.trim()) return 'free'
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return 'free'
    const a = JSON.parse(raw)
    if (!a || typeof a !== 'object') return 'free'
    const e = String(/** @type {Record<string, unknown>} */ (a).email || '').toLowerCase()
    if (e !== email.trim().toLowerCase()) return 'free'
    const p = /** @type {Record<string, unknown>} */ (a).plan
    return p === 'pro' ? 'pro' : 'free'
  } catch {
    return 'free'
  }
}

export function setOrganizerPlan(email: string, plan: OrganizerPlanId) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ email: email.trim().toLowerCase(), plan }))
  } catch {
    /* ignore */
  }
}

/** Интерактивная карта КР — в бизнес-плане входит в тариф Pro. */
export function canUseOrganizerKgMap(email: string | undefined): boolean {
  return getOrganizerPlan(email) === 'pro'
}
