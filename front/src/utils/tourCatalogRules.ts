import type { TourItem } from '../types/tourTypes'

/** Если нет `startDates`, снятие с публикации через N дней после `updatedAt`. */
export const LISTING_TTL_DAYS = 90

const ISO_YMD = /^\d{4}-\d{2}-\d{2}$/

/**
 * Метка момента, после которого карточку организатора не показываем и удаляем из `published`.
 * - С датами: конец последнего дня самого позднего заезда (последний старт + durationDays − 1 календарных дней), 23:59:59.999 UTC.
 * - Без дат: конец дня (updatedAt + LISTING_TTL_DAYS).
 * Возвращает `null`, если дату не удалось вычислить.
 */
export function getTourListingEndMs(tour: TourItem): number | null {
  const valid = (tour.startDates || []).filter((d) => typeof d === 'string' && ISO_YMD.test(d.trim()))
  const duration = Math.max(1, Math.floor(Number(tour.durationDays) || 1))

  if (valid.length > 0) {
    const times = valid.map((s) => {
      const [y, m, d] = s.trim().split('-').map(Number)
      return Date.UTC(y, m - 1, d, 0, 0, 0, 0)
    })
    const maxStart = Math.max(...times)
    const end = new Date(maxStart)
    // последний день заезда: старт + (duration - 1) дней
    end.setUTCDate(end.getUTCDate() + duration - 1)
    return Date.UTC(
      end.getUTCFullYear(),
      end.getUTCMonth(),
      end.getUTCDate(),
      23,
      59,
      59,
      999
    )
  }

  const base = parseDateFromTourField(tour.updatedAt) ?? parseDateFromTourField(tour.createdAt)
  if (!base) return null
  const t = new Date(base)
  t.setUTCDate(t.getUTCDate() + LISTING_TTL_DAYS)
  return Date.UTC(
    t.getUTCFullYear(),
    t.getUTCMonth(),
    t.getUTCDate(),
    23,
    59,
    59,
    999
  )
}

function parseDateFromTourField(s: string | undefined): number | null {
  if (!s || typeof s !== 'string') return null
  const t = s.trim()
  if (ISO_YMD.test(t)) {
    const [y, m, d] = t.split('-').map(Number)
    return Date.UTC(y, m - 1, d, 12, 0, 0, 0)
  }
  const p = Date.parse(t)
  return Number.isNaN(p) ? null : p
}

/**
 * Туры из сидов (без `organizerOwnerEmail`) не истекают по этим правилам.
 */
export function isUserPublishedTourExpired(tour: TourItem, now = new Date()): boolean {
  if (!tour.organizerOwnerEmail?.trim()) return false
  const end = getTourListingEndMs(tour)
  if (end == null) return false
  return now.getTime() > end
}

function sortStr(s: string[]): string {
  return [...s].map((x) => x.trim()).filter(Boolean).sort().join('\u0001')
}

function keyNumber(n: number | undefined): string {
  return n == null || !Number.isFinite(n) ? '' : String(n)
}

/**
 * «Ядро» предложения без дат, размера группы и служебных полей — для поиска дублей.
 */
export function tourCoreKey(tour: TourItem): string {
  const regions = sortStr([...(tour.regions || [])])
  const inc = sortStr([...(tour.includedServices || [])])
  const tags = sortStr([...(tour.tags || [])])
  const it = JSON.stringify(
    (tour.itinerary || []).map((d) => ({
      day: d.day,
      title: String(d.title || '').trim().toLowerCase(),
      description: String(d.description || '').trim().toLowerCase(),
    }))
  )
  const road = tour.roadRoute ? JSON.stringify(tour.roadRoute) : ''
  const o = {
    t: (tour.title || '').trim().toLowerCase(),
    s: (tour.shortDescription || '').trim().toLowerCase(),
    d: tour.durationDays,
    dep: (tour.departureFrom || '').trim().toLowerCase(),
    p: tour.priceFrom,
    pm: tour.priceModel,
    n: String(tour.nutrition || ''),
    nn: (tour.nutritionNote || '').trim().toLowerCase(),
    r: regions,
    i: inc,
    g: (tour.gallery || []).map((u) => String(u).trim()).join('|'),
    c: (tour.coverImage || '').trim(),
    tgs: tags,
    it,
    road,
  }
  return JSON.stringify(o)
}

function sortedDates(tour: TourItem): string {
  const d = (tour.startDates || [])
    .filter((x) => typeof x === 'string' && ISO_YMD.test(x.trim()))
    .map((x) => x.trim())
  return [...d].sort().join(',')
}

/**
 * Два тура «стакуются», если у одного организатора совпадает ядро, даты и размер группы
 * (разница только в дате или в людях — публикация разрешена).
 */
export function areStackingDuplicates(a: TourItem, b: TourItem): boolean {
  if (tourCoreKey(a) !== tourCoreKey(b)) return false
  if (sortedDates(a) !== sortedDates(b)) return false
  if (keyNumber(a.groupSizeMin) !== keyNumber(b.groupSizeMin)) return false
  if (keyNumber(a.groupSizeMax) !== keyNumber(b.groupSizeMax)) return false
  return true
}

/**
 * Другой опубликованный тур того же организатора — дубликат `draft` (по стакингу).
 */
export function hasStackingDuplicateAmong(
  draft: TourItem,
  others: TourItem[],
  ownerEmail: string
): boolean {
  const e = (ownerEmail || '').trim().toLowerCase()
  for (const t of others) {
    if ((t.organizerOwnerEmail || '').trim().toLowerCase() !== e) continue
    if (t.slug === draft.slug) continue
    if (areStackingDuplicates(draft, t)) return true
  }
  return false
}
