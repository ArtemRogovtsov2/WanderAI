import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

/** @typedef {import('../types/tourTypes').TourReview} TourReview */

const STORAGE_KEY = 'wanderai_tour_reviews_v1'

function genId() {
  return `rv-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const a = JSON.parse(raw)
    return Array.isArray(a) ? a : []
  } catch {
    return []
  }
}

function normalizeEmail(e) {
  return String(e || '').trim().toLowerCase()
}

const TourReviewsContext = createContext(null)

export function TourReviewsProvider({ children }) {
  const [reviews, setReviews] = useState(() => readAll())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews))
    } catch {
      /* ignore */
    }
  }, [reviews])

  const getForTour = useCallback(
    (slug) => reviews.filter((r) => r.tourSlug === slug).sort((a, b) => String(b.createdAt).localeCompare(a.createdAt)),
    [reviews]
  )

  const getAverage = useCallback(
    (slug) => {
      const list = reviews.filter((r) => r.tourSlug === slug)
      if (!list.length) return null
      const sum = list.reduce((s, r) => s + r.rating, 0)
      return sum / list.length
    },
    [reviews]
  )

  const hasUserReview = useCallback(
    (slug, email) => {
      const em = normalizeEmail(email)
      return reviews.some((r) => r.tourSlug === slug && normalizeEmail(r.authorEmail) === em)
    },
    [reviews]
  )

  const addReview = useCallback((slug, authorEmail, authorName, rating, text) => {
    const em = normalizeEmail(authorEmail)
    const t = String(text || '').trim()
    const r = Number(rating)
    if (!slug || !em || !t || r < 1 || r > 5) return { ok: false, error: 'invalid' }
    if (reviews.some((x) => x.tourSlug === slug && normalizeEmail(x.authorEmail) === em)) {
      return { ok: false, error: 'duplicate' }
    }
    const row = {
      id: genId(),
      tourSlug: slug,
      authorEmail: em,
      authorName: String(authorName || em.split('@')[0]).trim() || 'Traveler',
      rating: /** @type {1|2|3|4|5} */ (Math.round(r)),
      text: t,
      createdAt: new Date().toISOString(),
    }
    setReviews((prev) => [row, ...prev])
    return { ok: true, error: null }
  }, [reviews])

  const value = useMemo(
    () => ({
      reviews,
      getForTour,
      getAverage,
      hasUserReview,
      addReview,
    }),
    [reviews, getForTour, getAverage, hasUserReview, addReview]
  )

  return <TourReviewsContext.Provider value={value}>{children}</TourReviewsContext.Provider>
}

export function useTourReviews() {
  const ctx = useContext(TourReviewsContext)
  if (!ctx) throw new Error('useTourReviews must be used within TourReviewsProvider')
  return ctx
}
