import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { SEED_TOURS } from '../data/toursSeed.js'
import { getPublicTours, putTour, deleteTour } from '../api/wanderaiClient.js'
import { isUserPublishedTourExpired } from '../utils/tourCatalogRules'

const STORAGE_KEY = 'wanderai_published_tours_v1'
const PRUNE_MS = 60 * 60 * 1000

function loadRawPublished() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const a = JSON.parse(raw)
    return Array.isArray(a) ? a : []
  } catch {
    return []
  }
}

/**
 * @param {import('../types/tourTypes').TourItem} t
 */
function isTour(t) {
  return t && typeof t === 'object' && t.slug
}

/**
 * @returns {import('../types/tourTypes').TourItem[]}
 */
function loadPublishedWithoutExpired() {
  return loadRawPublished()
    .map((t) => (isTour(t) ? t : null))
    .filter((t) => t && !isUserPublishedTourExpired(/** @type {import('../types/tourTypes').TourItem} */ (t)))
}

const CatalogToursContext = createContext(null)

export function CatalogToursProvider({ children }) {
  const { user, useWanderBackend: wb } = useAuth()
  const [published, setPublished] = useState(() => (wb ? [] : loadPublishedWithoutExpired()))

  useEffect(() => {
    if (wb) return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(published))
    } catch {
      /* ignore */
    }
  }, [published, wb])

  const prunePublished = useCallback(() => {
    setPublished((prev) => {
      const expired = prev.filter((t) =>
        isUserPublishedTourExpired(/** @type {import('../types/tourTypes').TourItem} */ (t))
      )
      if (expired.length === 0) return prev
      if (wb && user?.email) {
        for (const t of expired) {
          if (t.organizerOwnerEmail === user.email) {
            void deleteTour(t.slug).catch(() => {})
          }
        }
      }
      return prev.filter(
        (t) => !isUserPublishedTourExpired(/** @type {import('../types/tourTypes').TourItem} */ (t))
      )
    })
  }, [wb, user?.email])

  useEffect(() => {
    if (wb) return
    const raw = loadRawPublished()
    if (!raw.length) return
    const pruned = loadPublishedWithoutExpired()
    if (pruned.length !== raw.length) {
      setPublished(pruned)
    }
  }, [wb])

  useEffect(() => {
    prunePublished()
  }, [prunePublished, wb, user?.email])

  useEffect(() => {
    const id = setInterval(() => {
      prunePublished()
    }, PRUNE_MS)
    return () => clearInterval(id)
  }, [prunePublished])

  useEffect(() => {
    const onFocus = () => prunePublished()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [prunePublished])

  useEffect(() => {
    if (!wb) return
    let c = false
    void (async () => {
      try {
        const { tours } = await getPublicTours()
        if (c) return
        const list = (tours || [])
          .map((t) => (typeof t === 'object' && t ? t : null))
          .filter(Boolean)
        // Только не показываем истёкшие; чужие туры на сервере тут не удаляем
        setPublished(
          list.filter(
            (t) => !isUserPublishedTourExpired(/** @type {import('../types/tourTypes').TourItem} */ (t))
          )
        )
      } catch {
        if (!c) setPublished([])
      }
    })()
    return () => {
      c = true
    }
  }, [wb, user?.email])

  const allTours = useMemo(() => {
    const vis = published.filter(
      (t) => !isUserPublishedTourExpired(/** @type {import('../types/tourTypes').TourItem} */ (t))
    )
    return [...SEED_TOURS, ...vis]
  }, [published])

  const myPublishedTours = useMemo(
    () =>
      published.filter(
        (t) =>
          t.organizerOwnerEmail === user?.email &&
          !isUserPublishedTourExpired(/** @type {import('../types/tourTypes').TourItem} */ (t))
      ),
    [published, user?.email]
  )

  const publishTour = useCallback(
    (tour) => {
      if (wb) {
        void (async () => {
          try {
            const { tour: saved } = await putTour(/** @type {Record<string, unknown>} */ (tour))
            if (saved && typeof saved === 'object') {
              setPublished((prev) => {
                const slug = /** @type {{ slug?: string }} */ (saved).slug || tour.slug
                const rest = prev.filter((x) => x.slug !== slug)
                return [...rest, /** @type {import('../types/tourTypes').TourItem} */ (saved)]
              })
            }
          } catch {
            setPublished((prev) => {
              const rest = prev.filter((x) => x.slug !== tour.slug)
              return [...rest, tour]
            })
          }
        })()
        return
      }
      setPublished((prev) => {
        const rest = prev.filter((x) => x.slug !== tour.slug)
        return [...rest, tour]
      })
    },
    [wb]
  )

  const deleteMyTour = useCallback(
    (slug) => {
      if (!user?.email) return
      if (wb) {
        void (async () => {
          try {
            await deleteTour(slug)
            setPublished((prev) => prev.filter((t) => t.slug !== slug))
          } catch {
            setPublished((prev) => prev.filter((t) => !(t.slug === slug && t.organizerOwnerEmail === user.email)))
          }
        })()
        return
      }
      setPublished((prev) => prev.filter((t) => !(t.slug === slug && t.organizerOwnerEmail === user.email)))
    },
    [user?.email, wb]
  )

  /**
   * @param {string} slug
   * @param {Partial<import('../types/tourTypes').TourItem>} partial
   */
  const updateMyPublishedTour = useCallback(
    (slug, partial) => {
      if (!user?.email) return
      const at = new Date().toISOString()
      if (wb) {
        setPublished((prev) => {
          const cur = prev.find((t) => t.slug === slug && t.organizerOwnerEmail === user.email)
          if (!cur) return prev
          const next = { ...cur, ...partial, updatedAt: at }
          if (isUserPublishedTourExpired(next) && user.email) {
            void deleteTour(slug).catch(() => {})
            return prev.filter((t) => t.slug !== slug)
          }
          void putTour(/** @type {Record<string, unknown>} */ (next)).catch(() => {})
          return prev.map((t) => (t.slug === slug && t.organizerOwnerEmail === user.email ? next : t))
        })
        return
      }
      setPublished((prev) => {
        const mapped = prev.map((t) =>
          t.slug === slug && t.organizerOwnerEmail === user.email ? { ...t, ...partial, updatedAt: at } : t
        )
        return mapped.filter(
          (t) => !isUserPublishedTourExpired(/** @type {import('../types/tourTypes').TourItem} */ (t))
        )
      })
    },
    [user?.email, wb]
  )

  const getTourBySlug = useCallback((slug) => allTours.find((t) => t.slug === slug) ?? null, [allTours])

  const value = useMemo(
    () => ({
      allTours,
      publishedTours: published,
      myPublishedTours,
      publishTour,
      deleteMyTour,
      updateMyPublishedTour,
      getTourBySlug,
    }),
    [allTours, published, myPublishedTours, publishTour, deleteMyTour, updateMyPublishedTour, getTourBySlug]
  )

  return <CatalogToursContext.Provider value={value}>{children}</CatalogToursContext.Provider>
}

export function useCatalogTours() {
  const ctx = useContext(CatalogToursContext)
  if (!ctx) throw new Error('useCatalogTours must be used within CatalogToursProvider')
  return ctx
}
