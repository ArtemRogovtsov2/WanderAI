import type { TripDraft } from './wanderaiPersist.js'
import { addDaysIso, daysInclusive, formatDateRangeForLang, parseIsoLocal, toIsoFromDate } from './tripDates'

export type PlannerBudgetOption = {
  id: string
  title: string
  range: string
  hint: string
  midKgs: number
}

export type PlannerCompanionOption = {
  id: string
  label: string
  sub: string
}

function startOfNextMonth(d = new Date()) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 1, 12, 0, 0)
}

export function inferBudgetTierId(text: string): string {
  const t = text.toLowerCase()
  if (/премиум|premium|дорог|25\s*0{0,3}\s*0{0,3}|от\s*25|35000|30000/i.test(t)) return 'premium'
  if (/эконом|economy|дёшев|дешев|до\s*5\s*0{0,3}|hostel|хостел/i.test(t)) return 'economy'
  if (/комфорт|comfort|12\s*0{0,3}/i.test(t)) return 'comfort'
  return 'standard'
}

export function inferCompanionId(text: string): string {
  const t = text.toLowerCase()
  if (/\b1\b|один|одна|соло|solo|alone/i.test(t)) return 'solo'
  if (/пар|вдвоём|вдвоем|couple|двое|два человека|ikki|ekö/i.test(t)) return 'couple'
  if (/семь|семья|дет|family|kids|бала/i.test(t)) return 'family'
  if (/друз|friends|компани|дос|friend/i.test(t)) return 'friends'
  if (/корпорат|групп|коллектив|corporate|bus|топ/i.test(t)) return 'corporate'
  return 'solo'
}

export function parseTripDays(text: string): number {
  const m = text.replace(/\s/g, '').match(/(\d{1,2})/)
  if (m) {
    const n = parseInt(m[1], 10)
    if (n >= 1 && n <= 60) return Math.min(21, n)
  }
  return 7
}

/** Пустая строка или отсутствие числа → 0 (для строгой валидации анкеты). */
export function parseTripDaysStrict(text: string): number {
  const t = (text || '').trim()
  if (!t) return 0
  const m = t.replace(/\s/g, '').match(/(\d{1,2})/)
  if (!m) return 0
  const n = parseInt(m[1], 10)
  if (n >= 1 && n <= 60) return Math.min(21, n)
  return 0
}

export function buildTripDraftFromPlannerAnswers(
  answers: Record<string, string>,
  lang: string,
  budgetOptions: PlannerBudgetOption[],
  companionOptions: PlannerCompanionOption[],
  noDietLabel: string,
  defaultInterests: string
): TripDraft {
  const city = (answers.destination || '').trim() || 'Кыргызстан'
  const origin = (answers.origin || '').trim()

  const startRaw = (answers.startDate || '').trim()
  const endRaw = (answers.endDate || '').trim()
  let days: number
  let dates: string

  const startOk = Boolean(startRaw && parseIsoLocal(startRaw))
  const endOk = Boolean(endRaw && parseIsoLocal(endRaw))
  if (startOk && endOk && endRaw >= startRaw) {
    days = daysInclusive(startRaw, endRaw)
    dates = formatDateRangeForLang(startRaw, endRaw, lang)
  } else if (startOk) {
    const d = parseTripDaysStrict(answers.days || '')
    days = d >= 1 ? d : parseTripDays(answers.days || '7')
    const last = addDaysIso(startRaw, days - 1)
    dates = formatDateRangeForLang(startRaw, last, lang)
  } else {
    days = parseTripDays(answers.days || '7')
    const start = startOfNextMonth()
    const isoStart = toIsoFromDate(start)
    const last = addDaysIso(isoStart, days - 1)
    dates = formatDateRangeForLang(isoStart, last, lang)
  }

  const budgetId = inferBudgetTierId(answers.budget || '')
  const b = budgetOptions.find((x) => x.id === budgetId) || budgetOptions[1]
  const roughTotal = String(Math.min(999999, Math.round(b.midKgs * days)))

  const companionId = inferCompanionId(answers.party || '')
  const comp = companionOptions.find((x) => x.id === companionId) || companionOptions[0]

  const interestsText = (answers.interests || '').trim()
  const dietaryRaw = (answers.diet || '').trim()
  const dietarySummary = dietaryRaw || noDietLabel

  return {
    origin,
    city,
    dates,
    days,
    budgetTier: budgetId,
    budgetHint: `${b.title} (${b.range}): ${b.hint}`,
    budget: roughTotal,
    companions: companionId,
    companionsLabel: `${comp.label} (${comp.sub})`,
    activityIds: [],
    activityLabels: [],
    dietary: dietaryRaw ? [dietaryRaw] : [],
    dietarySummary,
    interests: interestsText || defaultInterests,
  }
}
