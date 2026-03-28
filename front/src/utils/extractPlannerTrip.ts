import type { ChatMessagePayload } from '../types/chatApi'
import { postChatMessages } from '../services/assistantChatService'

const EXTRACTOR_SYSTEM = `You extract structured trip preferences from a chat about traveling in Kyrgyzstan.
Output ONLY one valid JSON object, no markdown fences, no commentary.
Keys (all string values): "origin", "destination", "startDate", "endDate", "budget", "party", "interests", "days", "diet"

Rules:
- Use "" for any field not clearly stated in the conversation. NEVER guess cities, dates, budget, or party size.
- "origin": city or place the user departs FROM (outside or inside Kyrgyzstan). "" if unknown.
- "destination": a SPECIFIC city, lake area, or region IN Kyrgyzstan (e.g. Каракол, Иссык-Куль, Ош). NOT just the country name alone — if they only said "Кыргызстан" with no place, use "".
- "startDate", "endDate": ISO yyyy-mm-dd if the user gave calendar dates; "" if unknown. If they gave a duration in days but no end date, leave "endDate" as "" and put the number in "days".
- "days": string with the number of days (e.g. "5") if duration is known; "" if unknown. If both start and end dates are set, you may still fill "days" or leave "".
- "budget": rough daily budget in KGS, or tier words (эконом/стандарт/комфорт/premium etc.). "" if not mentioned.
- "party": who travels and how many people (e.g. "двое", "семья 4 человека", "solo"). "" if unknown.
- "interests": what they want to see/do (mountains, lakes, food, etc.). "" if not mentioned.
- "diet": dietary needs; "" if none stated.
- Keep user language for free-text values (destination, party, interests, diet) where it makes sense.`

function parsePlannerJsonObject(text: string): Record<string, string> | null {
  let t = text.trim()
  const fence = /```(?:json)?\s*([\s\S]*?)```/
  const m = t.match(fence)
  if (m) t = m[1].trim()
  const start = t.indexOf('{')
  const end = t.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    const o = JSON.parse(t.slice(start, end + 1)) as Record<string, unknown>
    const keys = [
      'origin',
      'destination',
      'startDate',
      'endDate',
      'budget',
      'party',
      'interests',
      'days',
      'diet',
    ] as const
    const out: Record<string, string> = {}
    for (const k of keys) {
      const v = o[k]
      out[k] = v == null ? '' : typeof v === 'string' ? v : String(v)
    }
    return out
  } catch {
    return null
  }
}

/**
 * Второй вызов API: из диалога user/assistant достаёт поля для buildTripDraftFromPlannerAnswers.
 */
export async function extractPlannerAnswersFromConversation(
  conversation: ChatMessagePayload[]
): Promise<Record<string, string>> {
  const transcript = conversation
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .map((m) => `${m.role}: ${m.content}`)
    .join('\n\n')

  const messages: ChatMessagePayload[] = [
    { role: 'system', content: EXTRACTOR_SYSTEM },
    {
      role: 'user',
      content: `Conversation:\n\n${transcript}\n\nReturn only the JSON object.`,
    },
  ]

  const text = await postChatMessages(messages)
  const parsed = parsePlannerJsonObject(text)
  if (parsed) return parsed

  return {
    origin: '',
    destination: '',
    startDate: '',
    endDate: '',
    budget: '',
    party: '',
    interests: '',
    days: '',
    diet: '',
  }
}
