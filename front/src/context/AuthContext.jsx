import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  useWanderBackend,
  getMe,
  clearWanderApiTokens,
  hasWanderSessionToken,
  mapApiUserToLocal,
  patchProfileProfile,
} from '../api/wanderaiClient.js'

const STORAGE_KEY = 'wanderai_user_v1'
/** Сохраняем email+роль для восстановления роли после выхода (демо; в проде — сервер). */
const SESSION_META_KEY = 'wanderai_session_meta_v1'

const AuthContext = createContext(null)

function persistSessionMeta(u) {
  if (!u?.email) return
  try {
    localStorage.setItem(
      SESSION_META_KEY,
      JSON.stringify({
        email: u.email,
        role: u.role,
        name: u.name,
        phone: u.phone,
        organizer: u.organizer,
        travelerPreferences: u.travelerPreferences,
        age: u.age,
        nationality: u.nationality,
        avatarUrl: u.avatarUrl,
        organizerAiRoutePaid: u.organizerAiRoutePaid,
      })
    )
  } catch {
    /* ignore */
  }
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const o = JSON.parse(raw)
    if (!o || typeof o.email !== 'string') return null
    const email = o.email.trim()
    if (!email) return null
    const name =
      typeof o.name === 'string' && o.name.trim() ? o.name.trim() : email.split('@')[0]?.replace(/\./g, ' ') || 'Traveler'
    const role = o.role === 'organizer' ? 'organizer' : 'traveler'
    const phone = typeof o.phone === 'string' && o.phone.trim() ? o.phone.trim() : undefined
    let age
    if (typeof o.age === 'number' && !Number.isNaN(o.age)) age = o.age
    else if (o.age != null && String(o.age).trim() !== '') {
      const n = Number(o.age)
      if (!Number.isNaN(n)) age = n
    }
    const nationality =
      typeof o.nationality === 'string' && o.nationality.trim() ? o.nationality.trim() : undefined
    const travelerPreferences =
      o.travelerPreferences && typeof o.travelerPreferences === 'object' ? o.travelerPreferences : undefined
    const organizer = o.organizer && typeof o.organizer === 'object' ? o.organizer : undefined
    const avatarUrl =
      typeof o.avatarUrl === 'string' && o.avatarUrl.startsWith('data:image/') && o.avatarUrl.length < 2_400_000
        ? o.avatarUrl
        : undefined
    const organizerAiRoutePaid = o.organizerAiRoutePaid === true
    const u = { name, email, role, phone, age, nationality, travelerPreferences, organizer, avatarUrl }
    if (organizerAiRoutePaid) u.organizerAiRoutePaid = true
    return u
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  useEffect(() => {
    let cancelled = false
    void (async () => {
      if (useWanderBackend) {
        if (!hasWanderSessionToken()) {
          if (!cancelled) setUser(null)
          return
        }
        const me = await getMe()
        if (cancelled) return
        if (me) {
          const u = mapApiUserToLocal(me)
          setUser(u)
          persistSessionMeta(u)
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(u))
          } catch {
            /* ignore */
          }
        } else {
          setUser(null)
        }
        return
      }
      const u = readStoredUser()
      if (u) setUser(u)
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const persist = useCallback((u) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(u))
    } catch {
      /* ignore */
    }
  }, [])

  const login = useCallback(
    (payload) => {
      const email = String(payload.email || '').trim()
      const prev = readStoredUser()
      const sameEmail = prev?.email === email ? prev : null
      const nameFromPayload = String(payload.name ?? '').trim()
      const role = payload.role === 'organizer' ? 'organizer' : payload.role === 'traveler' ? 'traveler' : sameEmail?.role || 'traveler'
      const u = {
        name: nameFromPayload || sameEmail?.name || email.split('@')[0]?.replace(/\./g, ' ') || 'Traveler',
        email,
        role,
      }
      const ph = String(payload.phone ?? sameEmail?.phone ?? '').trim()
      if (ph) u.phone = ph
      const ageRaw = payload.age ?? sameEmail?.age
      if (ageRaw != null && String(ageRaw).trim() !== '') {
        const n = Number(ageRaw)
        if (!Number.isNaN(n)) u.age = n
      }
      const natRaw = String(payload.nationality ?? sameEmail?.nationality ?? '').trim()
      if (natRaw) u.nationality = natRaw
      if (payload.travelerPreferences && typeof payload.travelerPreferences === 'object') {
        u.travelerPreferences = { ...sameEmail?.travelerPreferences, ...payload.travelerPreferences }
      } else if (sameEmail?.travelerPreferences) {
        u.travelerPreferences = sameEmail.travelerPreferences
      }
      if (payload.organizer && typeof payload.organizer === 'object') {
        u.organizer = { ...sameEmail?.organizer, ...payload.organizer }
      } else if (sameEmail?.organizer && role === 'organizer') {
        u.organizer = sameEmail.organizer
      }
      if (typeof payload.avatarUrl === 'string' && payload.avatarUrl.startsWith('data:image/')) {
        if (payload.avatarUrl.length < 2_400_000) u.avatarUrl = payload.avatarUrl
      } else if (sameEmail?.avatarUrl) {
        u.avatarUrl = sameEmail.avatarUrl
      }
      if (payload.organizerAiRoutePaid === true || sameEmail?.organizerAiRoutePaid === true) {
        u.organizerAiRoutePaid = true
      }
      setUser(u)
      persist(u)
      persistSessionMeta(u)
    },
    [persist]
  )

  const updateUser = useCallback(
    (patch) => {
      setUser((prev) => {
        if (!prev) return prev
        const out = {
          name: patch.name != null ? String(patch.name).trim() || prev.name : prev.name,
          email: prev.email,
          role: prev.role || 'traveler',
        }
        if (prev.phone) out.phone = prev.phone
        if (Object.prototype.hasOwnProperty.call(patch, 'phone')) {
          const ph = String(patch.phone ?? '').trim()
          if (ph) out.phone = ph
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'age')) {
          const raw = patch.age
          if (raw != null && String(raw).trim() !== '') {
            const n = Number(raw)
            if (!Number.isNaN(n) && n >= 1 && n <= 120) out.age = n
          }
        } else if (typeof prev.age === 'number' && !Number.isNaN(prev.age)) {
          out.age = prev.age
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'nationality')) {
          const nat = String(patch.nationality ?? '').trim()
          if (nat) out.nationality = nat
        } else if (prev.nationality) {
          out.nationality = prev.nationality
        }
        if (prev.travelerPreferences) out.travelerPreferences = prev.travelerPreferences
        if (prev.organizer) out.organizer = prev.organizer
        if (Object.prototype.hasOwnProperty.call(patch, 'avatarUrl')) {
          const av = patch.avatarUrl
          if (typeof av === 'string' && av.startsWith('data:image/') && av.length < 2_400_000) {
            out.avatarUrl = av
          } else if (av === '' || av == null) {
            delete out.avatarUrl
          }
        } else if (prev.avatarUrl) {
          out.avatarUrl = prev.avatarUrl
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'organizerAiRoutePaid')) {
          if (patch.organizerAiRoutePaid === true) out.organizerAiRoutePaid = true
          else delete out.organizerAiRoutePaid
        } else if (prev.organizerAiRoutePaid) {
          out.organizerAiRoutePaid = true
        }
        persist(out)
        persistSessionMeta(out)
        if (useWanderBackend) {
          const apiPatch = {}
          if (Object.prototype.hasOwnProperty.call(patch, 'phone')) apiPatch.phone = out.phone
          if (Object.prototype.hasOwnProperty.call(patch, 'age')) apiPatch.age = out.age
          if (Object.prototype.hasOwnProperty.call(patch, 'nationality')) apiPatch.nationality = out.nationality
          if (out.travelerPreferences) apiPatch.travelerPreferences = out.travelerPreferences
          if (out.organizer) apiPatch.organizer = out.organizer
          if (Object.prototype.hasOwnProperty.call(patch, 'avatarUrl')) apiPatch.avatarUrl = patch.avatarUrl
          if (Object.prototype.hasOwnProperty.call(patch, 'organizerAiRoutePaid')) {
            apiPatch.organizerAiRoutePaid = out.organizerAiRoutePaid
          }
          if (Object.prototype.hasOwnProperty.call(patch, 'name')) apiPatch.name = out.name
          if (Object.keys(apiPatch).length) {
            void patchProfileProfile(apiPatch).catch(() => {})
          }
        }
        return out
      })
    },
    [persist]
  )

  const logout = useCallback(() => {
    setUser(null)
    if (useWanderBackend) clearWanderApiTokens()
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoggedIn: Boolean(user?.email),
      useWanderBackend,
      login,
      logout,
      updateUser,
    }),
    [user, login, logout, updateUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
