import { describe, expect, it } from 'vitest'
import {
  addDaysIso,
  daysInclusive,
  formatRuDateRange,
  parseIsoLocal,
  toIsoFromDate,
} from './tripDates.js'

describe('parseIsoLocal / toIsoFromDate', () => {
  it('roundtrips local calendar date', () => {
    const d = parseIsoLocal('2025-03-15')
    expect(d).not.toBeNull()
    expect(toIsoFromDate(d)).toBe('2025-03-15')
  })

  it('returns null for invalid iso', () => {
    expect(parseIsoLocal('')).toBeNull()
    expect(parseIsoLocal('bad')).toBeNull()
  })
})

describe('addDaysIso', () => {
  it('adds days in local timezone', () => {
    expect(addDaysIso('2025-01-01', 1)).toBe('2025-01-02')
  })
})

describe('daysInclusive', () => {
  it('counts inclusive span', () => {
    expect(daysInclusive('2025-01-01', '2025-01-01')).toBe(1)
    expect(daysInclusive('2025-01-01', '2025-01-03')).toBe(3)
  })
})

describe('formatRuDateRange', () => {
  it('formats single date', () => {
    const s = formatRuDateRange('2025-06-10', '')
    expect(s).toMatch(/10/)
    expect(s).toMatch(/июн/i)
  })
})
