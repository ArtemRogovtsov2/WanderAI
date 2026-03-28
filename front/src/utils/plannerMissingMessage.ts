import type { PlannerMissingField } from './plannerAnswersValidation'

type PlannerChatI18n = {
  missingFieldsIntro: string
  missingFieldsOutro: string
  missingOrigin: string
  missingDestination: string
  missingDates: string
  missingBudget: string
  missingParty: string
  missingInterests: string
}

const FIELD_KEYS: Record<PlannerMissingField, keyof PlannerChatI18n> = {
  origin: 'missingOrigin',
  destination: 'missingDestination',
  dates: 'missingDates',
  budget: 'missingBudget',
  party: 'missingParty',
  interests: 'missingInterests',
}

/** Вежливое сообщение ассистента со списком недостающих полей (без второго вызова API). */
export function formatPlannerMissingFieldsMessage(
  missing: PlannerMissingField[],
  pc: PlannerChatI18n
): string {
  const uniq = [...new Set(missing)]
  const bullets = uniq.map((f) => `• ${pc[FIELD_KEYS[f]]}`).join('\n')
  return `${pc.missingFieldsIntro}\n\n${bullets}\n\n${pc.missingFieldsOutro}`.trim()
}
