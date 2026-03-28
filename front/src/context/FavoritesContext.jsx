import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const STORAGE_KEY = 'wanderai_favorites_slugs_v1'

const FavoritesContext = createContext(null)

function readSlugs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const a = JSON.parse(raw)
    return Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

export function FavoritesProvider({ children }) {
  const [slugs, setSlugs] = useState(() => readSlugs())

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs))
    } catch {
      /* ignore */
    }
  }, [slugs])

  const toggle = useCallback((slug) => {
    if (!slug) return
    setSlugs((prev) => (prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]))
  }, [])

  const has = useCallback((slug) => slugs.includes(slug), [slugs])

  const value = useMemo(() => ({ slugs, toggle, has }), [slugs, toggle, has])

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext)
  if (!ctx) throw new Error('useFavorites must be used within FavoritesProvider')
  return ctx
}
