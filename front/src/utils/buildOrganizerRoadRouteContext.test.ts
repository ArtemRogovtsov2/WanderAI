import { describe, expect, it } from 'vitest'
import {
  mergeSuggestRouteBreaksIfSparse,
  sampleRoutePointsForPrompt,
  snapLatLngToPolyline,
  splitPolylineIntoDaySegments,
} from './buildOrganizerRoadRouteContext.js'
import { normalizeTourRoadRoute } from './normalizeTourRoadRoute.js'
import type { LatLng } from './mapRouteBreaks.js'

describe('buildOrganizerRoadRouteContext (pure)', () => {
  const line: LatLng[] = [
    [42, 74],
    [42.1, 74.2],
    [42.3, 74.5],
  ]

  it('splitPolylineIntoDaySegments: single day', () => {
    const s = splitPolylineIntoDaySegments(line, 1)
    expect(s).toHaveLength(1)
    expect(s[0].day).toBe(1)
    expect(s[0].fromKm).toBe(0)
    expect(s[0].lengthKm).toBeGreaterThan(0)
  })

  it('splitPolylineIntoDaySegments: three days', () => {
    const s = splitPolylineIntoDaySegments(line, 3)
    expect(s).toHaveLength(3)
    const sum = s.reduce((a, x) => a + x.lengthKm, 0)
    expect(s[0].fromKm).toBe(0)
    expect(s[2].toKm - s[0].fromKm).toBeCloseTo(sum, 5)
  })

  it('snapLatLngToPolyline: projects onto segment', () => {
    const a: LatLng = [0, 0]
    const b: LatLng = [0, 0.1]
    const p: LatLng = [0, 0.05]
    const s = snapLatLngToPolyline(p, [a, b])
    expect(s).not.toBeNull()
    expect(s![0]).toBeCloseTo(0, 4)
    expect(s![1]).toBeCloseTo(0.05, 1)
  })

  it('sampleRoutePointsForPrompt: mid not at ends', () => {
    const pts = sampleRoutePointsForPrompt(line, 3)
    expect(pts.length).toBeGreaterThanOrEqual(1)
    expect(pts[0].kmFromStart).toBeGreaterThan(0)
  })

  it('mergeSuggestRouteBreaksIfSparse: skips when already enough stops', () => {
    const longLine: LatLng[] = Array.from({ length: 200 }, (_, i) => [42, 74 + i * 0.01])
    const base = {
      summary: 'x',
      totalTravelMinutes: 60,
      stops: Array.from({ length: 6 }, (_, i) => ({
        order: i + 1,
        name: `S${i}`,
        stopType: 'waypoint' as const,
        lat: 42,
        lng: 74,
      })),
    }
    const m = mergeSuggestRouteBreaksIfSparse(base, longLine, { minStops: 4, minDistanceKm: 50 })
    expect(m.stops.length).toBe(base.stops.length)
  })
})

describe('normalizeTourRoadRoute (multi-day + fuel)', () => {
  it('parses flat JSON (backward compatible)', () => {
    const r = normalizeTourRoadRoute({
      summary: 'm',
      stops: [{ order: 1, name: 'A', stopType: 'food' }],
    })
    expect(r?.stops).toHaveLength(1)
    expect(r?.stops[0].stopType).toBe('food')
    expect(r?.legs).toBeUndefined()
  })

  it('parses legs and fuel', () => {
    const r = normalizeTourRoadRoute({
      summary: 'm',
      legs: [
        {
          day: 1,
          overnight: { name: 'Гостевой' },
          stops: [
            { name: 'Бишкек', stopType: 'waypoint' },
            { name: 'АЗС', stopType: 'fuel' },
          ],
        },
      ],
    })
    expect(r?.legs).toHaveLength(1)
    expect(r?.stops).toHaveLength(2)
    expect(r?.stops[1].stopType).toBe('fuel')
  })
})
