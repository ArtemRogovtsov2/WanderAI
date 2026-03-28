import { describe, expect, it } from 'vitest'
import { haversineMeters, pointAtDistanceAlongPolyline, suggestRouteBreaks } from './mapRouteBreaks.js'

describe('mapRouteBreaks', () => {
  it('haversine is positive for distinct points', () => {
    const a: [number, number] = [42.87, 74.59]
    const b: [number, number] = [43.2, 75.8]
    const d = haversineMeters(a, b)
    expect(d).toBeGreaterThan(80_000)
    expect(d).toBeLessThan(200_000)
  })

  it('suggestRouteBreaks returns empty for short path', () => {
    const a: [number, number] = [42.87, 74.59]
    const b: [number, number] = [42.871, 74.591]
    expect(suggestRouteBreaks([a, b], { toiletEveryM: 30_000 })).toEqual([])
  })

  it('pointAtDistanceAlongPolyline hits midpoint of segment', () => {
    const a: [number, number] = [0, 0]
    const b: [number, number] = [0, 0.2]
    const len = haversineMeters(a, b)
    const mid = pointAtDistanceAlongPolyline([a, b], len / 2)
    expect(mid).not.toBeNull()
    expect(mid![0]).toBeCloseTo(0, 5)
    expect(mid![1]).toBeGreaterThan(0)
    expect(mid![1]).toBeLessThan(0.2)
  })
})
