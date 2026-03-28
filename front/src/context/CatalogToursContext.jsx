import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { SEED_TOURS } from '../data/toursSeed.js'

const STORAGE_KEY = 'wanderai_published_tours_v1'

function loadPublished() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const a = JSON.parse(raw)
    return Array.isArray(a) ? a : []
  } catch {
    return []
  }
}

const CatalogToursContext = createContext(null)

export function CatalogToursProvider({ children }) {
  const [published, setPublished] = useState(() => loadPublished())
  const { user } = useAuth()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(published))
    } catch {
      /* ignore */
    }
  }, [published])

  const allTours = useMemo(() => [...SEED_TOURS, ...published], [published])

  const myPublishedTours = useMemo(
    () => published.filter((t) => t.organizerOwnerEmail === user?.email),
    [published, user?.email]
  )

  const publishTour = useCallback((tour) => {
    setPublished((prev) => {
      const rest = prev.filter((x) => x.slug !== tour.slug)
      return [...rest, tour]
    })
  }, [])

  const deleteMyTour = useCallback(
    (slug) => {
      if (!user?.email) return
      setPublished((prev) => prev.filter((t) => !(t.slug === slug && t.organizerOwnerEmail === user.email)))
    },
    [user?.email]
  )

  const getTourBySlug = useCallback((slug) => allTours.find((t) => t.slug === slug) ?? null, [allTours])

  const value = useMemo(
    () => ({
      allTours,
      publishedTours: published,
      myPublishedTours,
      publishTour,
      deleteMyTour,
      getTourBySlug,
    }),
    [allTours, published, myPublishedTours, publishTour, deleteMyTour, getTourBySlug]
  )

  return <CatalogToursContext.Provider value={value}>{children}</CatalogToursContext.Provider>
}

export function useCatalogTours() {
  const ctx = useContext(CatalogToursContext)
  if (!ctx) throw new Error('useCatalogTours must be used within CatalogToursProvider')
  return ctx
}
