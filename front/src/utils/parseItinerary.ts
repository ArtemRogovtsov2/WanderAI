const START = '|||ITINERARY_JSON_START|||'
const END = '|||ITINERARY_JSON_END|||'

export interface ItineraryItem {
  time?: string
  duration?: string
  title?: string
  summary?: string
  highlights?: string[]
  /** sight | food | transport | photo | rest | other */
  category?: string
  mapQuery?: string
  imageUrl?: string
  [key: string]: unknown
}

export interface ItineraryDay {
  day?: number
  title?: string
  items?: ItineraryItem[]
  [key: string]: unknown
}

export interface ParsedItinerary {
  days: ItineraryDay[]
  [key: string]: unknown
}

export interface ChatMessage {
  role: string
  content?: string
  partial?: boolean
}

export function stripItineraryBlock(text: string | null | undefined): string {
  if (!text || typeof text !== 'string') return ''
  const i = text.indexOf(START)
  const j = text.indexOf(END)
  if (i === -1 || j === -1 || j <= i) return text
  const before = text.slice(0, i).trimEnd()
  const after = text.slice(j + END.length).trimStart()
  if (before && after) return `${before}\n\n${after}`
  return before || after || ''
}

export function parseItineraryFromText(text: string | null | undefined): ParsedItinerary | null {
  if (!text || typeof text !== 'string') return null
  const i = text.indexOf(START)
  const j = text.indexOf(END)
  if (i === -1 || j === -1 || j <= i) return null
  const raw = text.slice(i + START.length, j).trim()
  try {
    const data = JSON.parse(raw) as unknown
    if (!data || typeof data !== 'object' || !Array.isArray((data as ParsedItinerary).days)) {
      return null
    }
    return data as ParsedItinerary
  } catch {
    return null
  }
}

export function getLatestItinerary(messages: ChatMessage[] | null | undefined): ParsedItinerary | null {
  if (!Array.isArray(messages)) return null
  for (let k = messages.length - 1; k >= 0; k--) {
    const m = messages[k]
    if (m?.partial) continue
    if (m?.role === 'assistant' && m.content) {
      const parsed = parseItineraryFromText(m.content)
      if (parsed) return parsed
    }
  }
  return null
}
