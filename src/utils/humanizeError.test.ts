import { describe, expect, it } from 'vitest'
import { humanizeChatError } from './humanizeError.js'

describe('humanizeChatError', () => {
  it('maps rate limit', () => {
    expect(humanizeChatError('rate limit exceeded')).toMatch(/лимит/i)
  })

  it('maps network errors', () => {
    expect(humanizeChatError('Failed to fetch')).toMatch(/сет/i)
  })

  it('fallback for unknown', () => {
    expect(humanizeChatError('xyz unknown code')).toMatch(/Не удалось/)
  })
})
