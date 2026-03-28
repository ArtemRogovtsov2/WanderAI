export const DEFAULT_TRIP_DAYS = 3

export function parseIsoLocal(iso: string | null | undefined): Date | null {
  if (!iso || typeof iso !== 'string') return null
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return null
  return new Date(y, m - 1, d, 12, 0, 0)
}

export function toIsoFromDate(d: Date | null | undefined): string {
  if (!d || !(d instanceof Date) || Number.isNaN(d.getTime())) return ''
  const y = d.getFullYear()
  const mo = String(d.getMonth() + 1).padStart(2, '0')
  const da = String(d.getDate()).padStart(2, '0')
  return `${y}-${mo}-${da}`
}

export function addDaysIso(iso: string, delta: number): string {
  const dt = parseIsoLocal(iso)
  if (!dt) return ''
  dt.setDate(dt.getDate() + delta)
  return toIsoFromDate(dt)
}

export function daysInclusive(startIso: string, endIso: string): number {
  const s = parseIsoLocal(startIso)
  const e = parseIsoLocal(endIso)
  if (!s || !e) return 1
  return Math.max(1, Math.round((e.getTime() - s.getTime()) / 86400000) + 1)
}

const LOCALE_BY_LANG: Record<string, string> = {
  ru: 'ru-RU',
  ky: 'ky-KG',
  en: 'en-GB',
}

export function formatRuDateRange(startIso: string, endIso: string | null | undefined): string {
  return formatDateRangeForLang(startIso, endIso, 'ru')
}

/** Диапазон дат для UI с учётом языка интерфейса. */
export function formatDateRangeForLang(
  startIso: string,
  endIso: string | null | undefined,
  lang: string
): string {
  if (!startIso) return ''
  const s = parseIsoLocal(startIso)
  if (!s) return ''
  const loc = LOCALE_BY_LANG[lang] || 'ru-RU'
  const full = new Intl.DateTimeFormat(loc, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  if (!endIso || endIso < startIso) return full.format(s)
  const e = parseIsoLocal(endIso)
  if (!e) return full.format(s)
  const sameMonth = s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()
  if (sameMonth) {
    const my = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' }).format(e)
    return `${s.getDate()}–${e.getDate()} ${my}`
  }
  return `${full.format(s)} – ${full.format(e)}`
}
