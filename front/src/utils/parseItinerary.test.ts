import { describe, expect, it } from 'vitest'
import {
  getLatestItinerary,
  parseItineraryFromText,
  stripItineraryBlock,
} from './parseItinerary.js'

const BLOCK = `|||ITINERARY_JSON_START|||
{"days":[{"day":1,"items":[]}]}
|||ITINERARY_JSON_END|||`

describe('stripItineraryBlock', () => {
  it('removes markers and joins surrounding text', () => {
    expect(stripItineraryBlock(`Привет\n\n${BLOCK}\n\nПока`)).toBe('Привет\n\nПока')
  })

  it('returns full text when markers missing', () => {
    expect(stripItineraryBlock('только текст')).toBe('только текст')
  })

  it('handles empty input', () => {
    expect(stripItineraryBlock('')).toBe('')
    expect(stripItineraryBlock(null)).toBe('')
  })
})

describe('parseItineraryFromText', () => {
  it('parses valid JSON between markers', () => {
    const parsed = parseItineraryFromText(`intro\n${BLOCK}`)
    expect(parsed).not.toBeNull()
    expect(parsed?.days).toHaveLength(1)
    expect(parsed?.days?.[0]?.day).toBe(1)
  })

  it('returns null for invalid JSON', () => {
    expect(
      parseItineraryFromText(`|||ITINERARY_JSON_START|||not json|||ITINERARY_JSON_END|||`)
    ).toBeNull()
  })

  it('returns null when days is not an array', () => {
    expect(
      parseItineraryFromText(
        `|||ITINERARY_JSON_START|||{"days":{}}|||ITINERARY_JSON_END|||`
      )
    ).toBeNull()
  })
})

describe('getLatestItinerary', () => {
  it('takes last assistant message with valid block', () => {
    const itin = getLatestItinerary([
      { role: 'user', content: 'hi' },
      { role: 'assistant', content: 'old' },
      { role: 'assistant', content: `new\n${BLOCK}` },
    ])
    expect(itin?.days).toHaveLength(1)
  })

  it('skips partial messages', () => {
    const itin = getLatestItinerary([
      { role: 'assistant', content: BLOCK, partial: true },
      { role: 'assistant', content: `ok\n${BLOCK}` },
    ])
    expect(itin?.days).toHaveLength(1)
  })
})
