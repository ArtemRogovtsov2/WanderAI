import { describe, expect, it } from 'vitest'
import type { TourItem } from '../types/tourTypes'
import {
  LISTING_TTL_DAYS,
  areStackingDuplicates,
  getTourListingEndMs,
  hasStackingDuplicateAmong,
  isUserPublishedTourExpired,
} from './tourCatalogRules'

function baseTour(over: Partial<TourItem> = {}): TourItem {
  return {
    id: '1',
    slug: 'a',
    title: 'Test',
    shortDescription: 'Desc',
    itinerary: [{ day: 1, title: 'D1', description: 'x' }],
    priceFrom: 100,
    priceModel: 'per_person',
    durationDays: 3,
    nutrition: 'included_breakfast',
    includedServices: [],
    coverImage: '',
    gallery: [],
    organizerId: 'o1',
    regions: ['K'],
    startDates: [],
    tags: [],
    isHot: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  }
}

describe('getTourListingEndMs', () => {
  it('ends last day of latest trip: start + (durationDays - 1) at end of UTC day', () => {
    const end = getTourListingEndMs(
      baseTour({
        startDates: ['2026-06-01', '2026-05-10'],
        durationDays: 3,
        updatedAt: '2020-01-01',
      })
    )
    expect(end).toBe(Date.UTC(2026, 5, 3, 23, 59, 59, 999))
  })

  it('with one date and duration 1, end is that same calendar day', () => {
    const end = getTourListingEndMs(
      baseTour({
        startDates: ['2026-12-31'],
        durationDays: 1,
      })
    )
    expect(end).toBe(Date.UTC(2026, 11, 31, 23, 59, 59, 999))
  })

  it('without valid startDates uses updatedAt + LISTING_TTL_DAYS (end of UTC day)', () => {
    const end = getTourListingEndMs(
      baseTour({
        startDates: [],
        updatedAt: '2026-01-01T12:00:00.000Z',
      })
    )
    const t = new Date(Date.UTC(2026, 0, 1, 12, 0, 0, 0))
    t.setUTCDate(t.getUTCDate() + LISTING_TTL_DAYS)
    expect(end).toBe(
      Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), 23, 59, 59, 999)
    )
  })

  it('returns null when no dates and no parseable timestamps', () => {
    expect(
      getTourListingEndMs(
        baseTour({ startDates: [], updatedAt: 'invalid', createdAt: 'not-a-date' })
      )
    ).toBeNull()
  })
})

describe('isUserPublishedTourExpired', () => {
  it('is false for catalog/seed tours without organizerOwnerEmail', () => {
    const tour = baseTour({
      startDates: ['2000-01-01'],
      durationDays: 1,
      organizerOwnerEmail: undefined,
    })
    expect(isUserPublishedTourExpired(tour, new Date('2099-01-01'))).toBe(false)
  })

  it('is true after listing end for user tour with dates', () => {
    const tour = baseTour({
      startDates: ['2026-01-10'],
      durationDays: 1,
      organizerOwnerEmail: 'a@b.com',
    })
    expect(isUserPublishedTourExpired(tour, new Date('2026-01-11T00:00:00.000Z'))).toBe(true)
    expect(isUserPublishedTourExpired(tour, new Date('2026-01-10T12:00:00.000Z'))).toBe(false)
  })

  it('is true after TTL when no start dates', () => {
    const tour = baseTour({
      startDates: [],
      updatedAt: '2026-01-01T00:00:00.000Z',
      organizerOwnerEmail: 'a@b.com',
    })
    const end = getTourListingEndMs(tour)
    expect(end).not.toBeNull()
    expect(isUserPublishedTourExpired(tour, new Date(end! + 1))).toBe(true)
  })
})

describe('areStackingDuplicates', () => {
  const a = baseTour({
    slug: 's1',
    title: 'Lake',
    startDates: ['2026-07-01', '2026-08-01'],
    groupSizeMin: 2,
    groupSizeMax: 8,
  })
  const b = baseTour({
    slug: 's2',
    title: 'Lake',
    startDates: ['2026-08-01', '2026-07-01'],
    groupSizeMin: 2,
    groupSizeMax: 8,
  })
  const differentDates = baseTour({
    slug: 's3',
    title: 'Lake',
    startDates: ['2026-07-02', '2026-08-01'],
    groupSizeMin: 2,
    groupSizeMax: 8,
  })
  const differentGroup = baseTour({
    slug: 's4',
    title: 'Lake',
    startDates: ['2026-07-01', '2026-08-01'],
    groupSizeMin: 3,
    groupSizeMax: 8,
  })

  it('treats reordered same dates as duplicate', () => {
    expect(areStackingDuplicates(a, b)).toBe(true)
  })

  it('is not duplicate when only dates differ', () => {
    expect(areStackingDuplicates(a, differentDates)).toBe(false)
  })

  it('is not duplicate when group size differs', () => {
    expect(areStackingDuplicates(a, differentGroup)).toBe(false)
  })
})

describe('hasStackingDuplicateAmong', () => {
  it('ignores same slug and other owners', () => {
    const draft = baseTour({ slug: 'x', organizerOwnerEmail: 'me@test.com' })
    const sameSlug = { ...draft, id: '2' }
    const otherOwner = { ...draft, slug: 'y', organizerOwnerEmail: 'other@test.com' }
    expect(
      hasStackingDuplicateAmong(draft, [sameSlug, otherOwner] as TourItem[], 'me@test.com')
    ).toBe(false)
  })

  it('detects duplicate from another slug same owner', () => {
    const draft = baseTour({
      slug: 'new',
      title: 'T',
      startDates: ['2026-09-01'],
      groupSizeMin: 1,
      groupSizeMax: 4,
      organizerOwnerEmail: 'me@test.com',
    })
    const existing = { ...draft, slug: 'old', id: '9' }
    expect(hasStackingDuplicateAmong(draft, [existing] as TourItem[], 'me@test.com')).toBe(true)
  })
})
