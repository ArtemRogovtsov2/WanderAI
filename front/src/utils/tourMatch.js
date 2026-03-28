import { SEED_TOURS, getOrganizerById } from '../data/toursSeed.js'

/** @typedef {'high' | 'good' | 'partial' | 'low'} MatchQuality */

/** Верхняя граница цены «от» за человека по уровню бюджета (KGS) */
const BUDGET_MAX = {
  economy: 15000,
  standard: 28000,
  comfort: 45000,
  premium: 999999,
}

const VACATION_CHECKS = {
  active: (t) => t.tags.some((tag) => /актив|трек|конн|лошад|горн|trek|mountain/i.test(tag)),
  family: (t) => t.tags.some((tag) => /семей|family|дет|детск/i.test(tag)),
  relax: (t) => t.tags.some((tag) => /релакс|relax|спа|озер|көл|lake|чил|отдых/i.test(tag)),
}

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .trim()
}

export function destinationMatches(tour, needle) {
  const n = norm(needle)
  if (!n) return true
  const hay = [tour.title, tour.shortDescription, ...(tour.regions || []), ...(tour.tags || [])].map(norm).join(' ')
  return hay.includes(n) || n.split(/\s+/).every((w) => w.length > 1 && hay.includes(w))
}

function departureMatches(tour, dep) {
  const n = norm(dep)
  if (!n) return true
  const from = norm(tour.departureFrom || '')
  if (!from) return true
  return from.includes(n) || n.includes(from)
}

export function peopleFit(tour, nPeople) {
  const n = Number(nPeople)
  if (!n || n < 1) return true
  if (tour.groupSizeMax != null && tour.groupSizeMax < n) return false
  if (tour.groupSizeMin != null && tour.groupSizeMin > n) return false
  return true
}

function peopleFitRelaxed(tour, nPeople) {
  const n = Number(nPeople)
  if (!n || n < 1) return true
  const max = tour.groupSizeMax
  if (max != null && max + 2 < n) return false
  if (tour.groupSizeMin != null && tour.groupSizeMin > n + 1) return false
  return true
}

function datesOverlap(tour, dateFrom, dateTo) {
  const df = dateFrom ? new Date(dateFrom) : null
  const dt = dateTo ? new Date(dateTo) : null
  if (!df || Number.isNaN(df.getTime())) return true
  const dates = tour.startDates || []
  if (!dates.length) return true
  return dates.some((iso) => {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return false
    if (d < df) return false
    if (dt && !Number.isNaN(dt.getTime()) && d > dt) return false
    return true
  })
}

function datesOverlapRelaxed(tour, dateFrom, dateTo) {
  const df = dateFrom ? new Date(dateFrom) : null
  const dt = dateTo ? new Date(dateTo) : null
  if (!df || Number.isNaN(df.getTime())) return true
  const pad = 14 * 24 * 60 * 60 * 1000
  const df0 = new Date(df.getTime() - pad)
  const dt0 = dt && !Number.isNaN(dt.getTime()) ? new Date(dt.getTime() + pad) : null
  const dates = tour.startDates || []
  if (!dates.length) return true
  return dates.some((iso) => {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return false
    if (d < df0) return false
    if (dt0 && d > dt0) return false
    return true
  })
}

function budgetCap(params, factor = 1) {
  const { budgetLevel, budgetAmount, budgetScope, peopleCount } = params
  const amount = budgetAmount != null && String(budgetAmount).trim() !== '' ? Number(budgetAmount) : null
  const people = Math.max(1, Number(peopleCount) || 1)

  if (amount != null && !Number.isNaN(amount) && amount > 0) {
    if (budgetScope === 'per_group') return { mode: 'group', cap: amount * factor, people }
    return { mode: 'person', cap: amount * factor, people }
  }
  const maxPrice = (BUDGET_MAX[budgetLevel] ?? 999999999) * factor
  return { mode: 'tier', cap: maxPrice, people }
}

function budgetMatchesWithCap(tour, params, factor = 1) {
  const { cap, mode, people } = budgetCap(params, factor)
  if (mode === 'group') {
    if (tour.priceModel === 'per_group') return tour.priceFrom <= cap
    return tour.priceFrom * people <= cap
  }
  if (mode === 'person') {
    if (tour.priceModel === 'per_group') {
      const div = Math.max(2, tour.groupSizeMax || tour.groupSizeMin || 4)
      return tour.priceFrom / div <= cap
    }
    return tour.priceFrom <= cap
  }
  return tour.priceFrom <= cap
}

function durationMatches(tour, durationFilter, durationExact) {
  const exact = Number(durationExact)
  if (!Number.isNaN(exact) && exact > 0) return tour.durationDays === exact
  if (!durationFilter) return true
  if (durationFilter === '1-3' && tour.durationDays > 3) return false
  if (durationFilter === '4-7' && (tour.durationDays < 4 || tour.durationDays > 7)) return false
  if (durationFilter === '8+' && tour.durationDays < 8) return false
  return true
}

function durationRelaxed(tour, durationFilter, durationExact) {
  const exact = Number(durationExact)
  if (!Number.isNaN(exact) && exact > 0) return Math.abs(tour.durationDays - exact) <= 2
  if (!durationFilter) return true
  if (durationFilter === '1-3') return tour.durationDays <= 4
  if (durationFilter === '4-7') return tour.durationDays >= 3 && tour.durationDays <= 9
  if (durationFilter === '8+') return tour.durationDays >= 6
  return true
}

function interestsMatch(tour, interests) {
  if (!interests?.length) return true
  const checks = {
    yurt: () => tour.tags.some((tag) => /юрт|yurt|jailoo/i.test(tag)),
    family: () => tour.tags.some((tag) => /семей|family|дет/i.test(tag)),
    active: () => tour.tags.some((tag) => /актив|трек|конн|лошад/i.test(tag)),
    lake: () => tour.tags.some((tag) => /озер|көл|lake|иссик|issy/i.test(tag)),
    trek: () => tour.tags.some((tag) => /трек|trek|гор|mountain|ледник/i.test(tag)),
    city: () => tour.tags.some((tag) => /город|city|базар/i.test(tag)),
  }
  return interests.some((key) => checks[key]?.())
}

function vacationTypeMatch(tour, vacationType) {
  if (!vacationType) return true
  return VACATION_CHECKS[vacationType]?.(tour) ?? true
}

/**
 * Релевантность 0–100 (детерминированно, для сортировки и бейджей).
 * @param {import('../types/tourTypes').TourItem} tour
 */
export function computeRelevanceScore(tour, params) {
  let s = 0
  const dest = norm(params.destination)
  if (dest) {
    const regs = (tour.regions || []).map(norm)
    if (regs.some((r) => r.includes(dest) || dest.includes(r))) s += 28
    else if (norm(tour.title).includes(dest) || norm(tour.shortDescription).includes(dest)) s += 18
    else if (dest.split(/\s+/).some((w) => w.length > 2 && norm(tour.title + tour.shortDescription).includes(w)))
      s += 10
  } else {
    s += 8
  }

  if (budgetMatchesWithCap(tour, params, 1)) s += 22
  else if (budgetMatchesWithCap(tour, params, 1.35)) s += 14
  else if (budgetMatchesWithCap(tour, params, 1.65)) s += 7

  const exact = Number(params.durationExact)
  if (!Number.isNaN(exact) && exact > 0) {
    const diff = Math.abs(tour.durationDays - exact)
    if (diff === 0) s += 16
    else if (diff === 1) s += 11
    else if (diff <= 2) s += 6
  } else if (durationMatches(tour, params.durationDays, '')) s += 16
  else if (durationRelaxed(tour, params.durationDays, params.durationExact)) s += 9

  const df = params.dateFrom ? new Date(params.dateFrom) : null
  if (!df || Number.isNaN(df.getTime())) {
    s += 12
  } else if (datesOverlap(tour, params.dateFrom, params.dateTo)) s += 14
  else if (datesOverlapRelaxed(tour, params.dateFrom, params.dateTo)) s += 8
  else if (!(tour.startDates || []).length) s += 6

  if (!norm(params.departureFrom) || departureMatches(tour, params.departureFrom)) s += 8
  else if (norm(tour.departureFrom || '')) s += 3

  if (peopleFit(tour, params.peopleCount)) s += 7
  else if (peopleFitRelaxed(tour, params.peopleCount)) s += 4

  if (!params.vacationType || vacationTypeMatch(tour, params.vacationType)) s += 6
  else s += 2

  if (!params.interests?.length || interestsMatch(tour, params.interests)) s += 5
  else s += 1

  const org = getOrganizerById(tour.organizerId)
  if (org?.ratingAverage != null) s += Math.min(5, (org.ratingAverage - 4) * 5)

  return Math.min(100, Math.round(s))
}

function scoreToQuality(score) {
  if (score >= 72) return /** @type {MatchQuality} */ ('high')
  if (score >= 52) return /** @type {MatchQuality} */ ('good')
  if (score >= 34) return /** @type {MatchQuality} */ ('partial')
  return /** @type {MatchQuality} */ ('low')
}

function passesStrict(tour, params) {
  return (
    budgetMatchesWithCap(tour, params, 1) &&
    durationMatches(tour, params.durationDays, params.durationExact) &&
    interestsMatch(tour, params.interests) &&
    destinationMatches(tour, params.destination) &&
    departureMatches(tour, params.departureFrom) &&
    peopleFit(tour, params.peopleCount) &&
    datesOverlap(tour, params.dateFrom, params.dateTo) &&
    vacationTypeMatch(tour, params.vacationType)
  )
}

function passesRelaxed(tour, params) {
  return (
    budgetMatchesWithCap(tour, params, 1.38) &&
    durationRelaxed(tour, params.durationDays, params.durationExact) &&
    destinationMatches(tour, params.destination) &&
    peopleFitRelaxed(tour, params.peopleCount) &&
    datesOverlapRelaxed(tour, params.dateFrom, params.dateTo)
  )
}

function makeEntry(tour, params, tier) {
  const score = computeRelevanceScore(tour, params)
  return {
    tour,
    score,
    quality: scoreToQuality(score),
    tier,
  }
}

/**
 * Строгий подбор (как раньше), сортировка по релевантности.
 */
export function matchTours(params, catalog = SEED_TOURS) {
  const filtered = catalog.filter((t) => passesStrict(t, params))
  return [...filtered].sort((a, b) => computeRelevanceScore(b, params) - computeRelevanceScore(a, params))
}

/**
 * Многоуровневый подбор: строгий → смягчённые критерии → топ по скору из всего каталога.
 * @returns {{ strict: ReturnType<typeof makeEntry>[], relaxed: ReturnType<typeof makeEntry>[], fallback: ReturnType<typeof makeEntry>[], showNoPerfectHint: boolean }}
 */
export function matchToursProgressive(params, catalog = SEED_TOURS) {
  const strict = catalog
    .filter((t) => passesStrict(t, params))
    .map((t) => makeEntry(t, params, 'strict'))
    .sort((a, b) => b.score - a.score)

  const used = new Set(strict.map((x) => x.tour.slug))

  let relaxed = []
  if (strict.length === 0) {
    relaxed = catalog
      .filter((t) => !used.has(t.slug) && passesRelaxed(t, params))
      .map((t) => makeEntry(t, params, 'relaxed'))
      .sort((a, b) => b.score - a.score)
    relaxed.forEach((x) => used.add(x.tour.slug))
  }

  let fallback = []
  if (strict.length === 0 && relaxed.length === 0) {
    fallback = catalog
      .map((t) => makeEntry(t, params, 'fallback'))
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
  }

  return {
    strict,
    relaxed,
    fallback,
    showNoPerfectHint: strict.length === 0,
  }
}

export const DURATION_OPTIONS = [
  { id: '', labelKey: 'any' },
  { id: '1-3', labelKey: 'd13' },
  { id: '4-7', labelKey: 'd47' },
  { id: '8+', labelKey: 'd8' },
]

export const INTEREST_KEYS = ['yurt', 'family', 'active', 'lake', 'trek', 'city']

export const VACATION_TYPE_KEYS = ['active', 'family', 'relax']

export const BUDGET_SCOPE_KEYS = ['', 'per_person', 'per_group']
