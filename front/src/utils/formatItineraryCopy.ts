import { stripItineraryBlock, type ItineraryDay, type ParsedItinerary } from './parseItinerary.js'
import type { TripDraft } from './wanderaiPersist.js'

const CAT: Record<string, string> = {
  sight: 'Достопримечательность',
  food: 'Еда',
  transport: 'Транспорт',
  photo: 'Фото / вид',
  rest: 'Пауза / туалет',
  other: 'Другое',
}

export function formatItineraryForCopy({
  trip,
  firstAssistantRaw,
  itinerary,
}: {
  trip: TripDraft
  firstAssistantRaw?: string
  itinerary: ParsedItinerary | null
}): string {
  const lines: string[] = []
  const city = String(trip.city || 'Поездка')
  lines.push(`WanderAI — ${city}`)
  if (trip.dates) lines.push(String(trip.dates))
  if (trip.days != null) lines.push(`${trip.days} дн.`)
  lines.push('')

  if (firstAssistantRaw) {
    const intro = stripItineraryBlock(String(firstAssistantRaw))
      .replace(/\n{3,}/g, '\n\n')
      .trim()
    if (intro) {
      lines.push(intro)
      lines.push('')
    }
  }

  const days = itinerary?.days
  if (Array.isArray(days) && days.length > 0) {
    for (const day of days as ItineraryDay[]) {
      const dn = day.day != null ? day.day : ''
      const title = day.title ? String(day.title) : ''
      lines.push(`— День ${dn}${title ? `: ${title}` : ''} —`)

      const items = day.items
      if (!Array.isArray(items)) continue
      for (const it of items) {
        if (!it || typeof it !== 'object') continue
        const time = it.time != null ? `${String(it.time)} ` : ''
        const itemTitle = it.title != null ? String(it.title) : 'Точка маршрута'
        lines.push(`${time}${itemTitle}`)

        const catKey =
          typeof it.category === 'string' ? it.category.trim().toLowerCase() : 'other'
        const cat = CAT[catKey] || CAT.other
        lines.push(`  Категория: ${cat}`)
        if (it.duration) lines.push(`  Длительность: ${String(it.duration)}`)
        if (it.summary) {
          lines.push(`  ${String(it.summary).replace(/\s+/g, ' ').trim()}`)
        }
        if (it.mapQuery) lines.push(`  Поиск на карте: ${String(it.mapQuery)}`)

        const hs = it.highlights
        if (Array.isArray(hs)) {
          for (const h of hs) {
            const t = String(h || '').trim()
            if (t) lines.push(`  • ${t}`)
          }
        }
        lines.push('')
      }
    }
  }

  lines.push('—')
  lines.push(
    'Советы и цены — ориентир от ИИ; часы работы, цены и маршруты уточняйте на месте и по официальным источникам.'
  )

  return lines.join('\n').trim()
}
