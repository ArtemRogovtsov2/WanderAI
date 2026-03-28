import { describe, expect, it } from 'vitest'
import { validatePlannerAnswersComplete } from './plannerAnswersValidation.js'

const full = {
  origin: 'Бишкек',
  destination: 'Каракол',
  startDate: '2026-07-10',
  endDate: '2026-07-16',
  budget: '8000 сом',
  party: 'двое',
  interests: 'горы, озёра',
  days: '',
  diet: '',
}

describe('validatePlannerAnswersComplete', () => {
  it('accepts complete answers with start+end ISO', () => {
    expect(validatePlannerAnswersComplete(full).ok).toBe(true)
  })

  it('accepts startDate + days without endDate', () => {
    const a = {
      ...full,
      endDate: '',
      days: '5',
    }
    expect(validatePlannerAnswersComplete(a).ok).toBe(true)
  })

  it('rejects missing origin', () => {
    const { ok, missing } = validatePlannerAnswersComplete({ ...full, origin: '' })
    expect(ok).toBe(false)
    expect(missing).toContain('origin')
  })

  it('rejects vague destination', () => {
    const { ok, missing } = validatePlannerAnswersComplete({ ...full, destination: 'Кыргызстан' })
    expect(ok).toBe(false)
    expect(missing).toContain('destination')
  })

  it('rejects incomplete dates', () => {
    const { ok, missing } = validatePlannerAnswersComplete({
      ...full,
      startDate: '',
      endDate: '',
      days: '',
    })
    expect(ok).toBe(false)
    expect(missing).toContain('dates')
  })

  it('rejects missing budget, party, interests', () => {
    const r = validatePlannerAnswersComplete({
      ...full,
      budget: '',
      party: '',
      interests: '',
    })
    expect(r.ok).toBe(false)
    expect(r.missing).toEqual(expect.arrayContaining(['budget', 'party', 'interests']))
  })
})
