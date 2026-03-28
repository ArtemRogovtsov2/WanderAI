import { parseTripDaysStrict } from './buildPlannerTripDraft'
import { parseIsoLocal } from './tripDates'

export type PlannerMissingField =
  | 'origin'
  | 'destination'
  | 'dates'
  | 'budget'
  | 'party'
  | 'interests'

/** Слишком общее «назначение» без конкретики для маршрута. */
function isVagueDestination(raw: string): boolean {
  const n = raw.trim().toLowerCase()
  if (n.length < 2) return true
  const vague = new Set([
    'кыргызстан',
    'kyrgyzstan',
    'кыргызстанда',
    'kg',
    'кр',
    'республикакыргызстан',
  ])
  return vague.has(n.replace(/\s+/g, ''))
}

function hasCompleteTripDates(answers: Record<string, string>): boolean {
  const start = (answers.startDate || '').trim()
  const end = (answers.endDate || '').trim()
  const sOk = Boolean(start && parseIsoLocal(start))
  const eOk = Boolean(end && parseIsoLocal(end))
  const daysN = parseTripDaysStrict(answers.days || '')
  if (sOk && eOk && start <= end) return true
  if (sOk && daysN >= 1) return true
  return false
}

/**
 * Все обязательные поля для перехода к финальному плану и карте.
 * Питание (diet) — по желанию, пустое допустимо.
 */
export function validatePlannerAnswersComplete(answers: Record<string, string>): {
  ok: boolean
  missing: PlannerMissingField[]
} {
  const missing: PlannerMissingField[] = []

  if (!(answers.origin || '').trim()) missing.push('origin')

  const dest = (answers.destination || '').trim()
  if (!dest || isVagueDestination(dest)) missing.push('destination')

  if (!hasCompleteTripDates(answers)) missing.push('dates')

  if (!(answers.budget || '').trim()) missing.push('budget')

  if (!(answers.party || '').trim()) missing.push('party')

  if (!(answers.interests || '').trim()) missing.push('interests')

  return { ok: missing.length === 0, missing }
}
