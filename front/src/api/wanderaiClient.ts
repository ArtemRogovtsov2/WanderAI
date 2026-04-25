import { apiUrl, useWanderBackend } from '../config/wanderaiApi.js'

const ACCESS = 'wanderai_access_v1'
const REFRESH = 'wanderai_refresh_v1'

export { useWanderBackend }

function getToken(kind: 'access' | 'refresh'): string {
  if (typeof localStorage === 'undefined') return ''
  try {
    return localStorage.getItem(kind === 'access' ? ACCESS : REFRESH) || ''
  } catch {
    return ''
  }
}

function setTokens(access: string, refresh: string) {
  try {
    localStorage.setItem(ACCESS, access)
    localStorage.setItem(REFRESH, refresh)
  } catch {
    /* ignore */
  }
}

export function clearWanderApiTokens() {
  try {
    localStorage.removeItem(ACCESS)
    localStorage.removeItem(REFRESH)
  } catch {
    /* ignore */
  }
}

export function hasWanderAccessToken(): boolean {
  return Boolean(getToken('access'))
}

export function hasWanderSessionToken(): boolean {
  return Boolean(getToken('access') || getToken('refresh'))
}

async function refreshAccess(): Promise<string | null> {
  const r = getToken('refresh')
  if (!r) return null
  const res = await fetch(apiUrl('/api/auth/refresh'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: r }),
  })
  if (!res.ok) {
    clearWanderApiTokens()
    return null
  }
  const j = (await res.json()) as { access: string; user: unknown }
  if (j.access) {
    const old = getToken('refresh')
    if (old) setTokens(j.access, old)
    return j.access
  }
  return null
}

export async function apiFetch(
  path: string,
  init: RequestInit = {},
  retry = true
): Promise<Response> {
  const access = getToken('access')
  const headers = new Headers(init.headers)
  if (access) headers.set('Authorization', `Bearer ${access}`)
  if (!headers.has('Content-Type') && init.body && typeof init.body === 'string') {
    headers.set('Content-Type', 'application/json')
  }
  const res = await fetch(apiUrl(path), { ...init, headers, credentials: 'include' })
  if (res.status === 401 && retry) {
    const next = await refreshAccess()
    if (next) {
      return apiFetch(path, init, false)
    }
  }
  return res
}

export type ApiUser = {
  id: string
  email: string
  name: string
  role: 'traveler' | 'organizer'
  profile: Record<string, unknown>
}

/** Сопоставление с формой `login()` в `AuthContext`. */
export type MappedLocalUser = {
  name: string
  email: string
  role: 'organizer' | 'traveler'
  phone?: string
  age?: number
  nationality?: string
  travelerPreferences?: Record<string, unknown>
  organizer?: Record<string, unknown>
  avatarUrl?: string
  organizerAiRoutePaid?: boolean
}

export function mapApiUserToLocal(u: ApiUser): MappedLocalUser {
  const p = u.profile || {}
  const out: MappedLocalUser = {
    name: u.name,
    email: u.email,
    role: u.role === 'organizer' ? 'organizer' : 'traveler',
  }
  if (typeof p.phone === 'string' && p.phone.trim()) out.phone = p.phone.trim()
  if (typeof p.age === 'number' && !Number.isNaN(p.age)) out.age = p.age
  if (typeof p.nationality === 'string' && p.nationality.trim()) out.nationality = p.nationality.trim()
  if (p.travelerPreferences && typeof p.travelerPreferences === 'object') {
    out.travelerPreferences = p.travelerPreferences as Record<string, unknown>
  }
  if (p.organizer && typeof p.organizer === 'object') {
    out.organizer = p.organizer as Record<string, unknown>
  }
  if (
    typeof p.avatarUrl === 'string' &&
    p.avatarUrl.startsWith('data:image/') &&
    p.avatarUrl.length < 2_400_000
  ) {
    out.avatarUrl = p.avatarUrl
  }
  if (p.organizerAiRoutePaid === true) out.organizerAiRoutePaid = true
  return out
}

export async function postLogin(email: string, password: string) {
  const res = await fetch(apiUrl('/api/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  const j = (await res.json().catch(() => ({}))) as
    | { user: ApiUser; access: string; refresh: string; error?: string }
  if (!res.ok) throw new Error((j as { error?: string }).error || 'login failed')
  setTokens(j.access, j.refresh)
  return j
}

export async function postRegister(
  body: { email: string; password: string; name: string; role: 'traveler' | 'organizer' }
) {
  const res = await fetch(apiUrl('/api/auth/register'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const j = (await res.json().catch(() => ({}))) as
    | { user: ApiUser; access: string; refresh: string; error?: string }
  if (!res.ok) throw new Error((j as { error?: string }).error || 'register failed')
  setTokens(j.access, j.refresh)
  return j
}

export async function getMe() {
  const res = await apiFetch('/api/auth/me')
  if (!res.ok) return null
  return (await res.json()) as ApiUser
}

export async function patchProfileProfile(patch: Record<string, unknown>) {
  const res = await apiFetch('/api/auth/me', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
  if (!res.ok) throw new Error('profile update failed')
  return (await res.json()) as ApiUser
}

export async function getPublicTours() {
  const res = await apiFetch('/api/tours/public')
  if (!res.ok) throw new Error('tours failed')
  return (await res.json()) as { tours: unknown[] }
}

export async function getMyTours() {
  const res = await apiFetch('/api/tours/mine')
  if (!res.ok) throw new Error('my tours failed')
  return (await res.json()) as { tours: unknown[] }
}

export async function putTour(tour: Record<string, unknown>) {
  const slug = String(tour.slug || '')
  if (!slug) throw new Error('no slug')
  const res = await apiFetch(`/api/tours/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    body: JSON.stringify({ tour }),
  })
  if (!res.ok) throw new Error('save tour failed')
  return (await res.json()) as { tour: unknown }
}

export async function deleteTour(slug: string) {
  const res = await apiFetch(`/api/tours/${encodeURIComponent(slug)}`, { method: 'DELETE' })
  if (!res.ok) throw new Error('delete failed')
}

export async function getThreads() {
  const res = await apiFetch('/api/threads')
  if (!res.ok) throw new Error('threads failed')
  return (await res.json()) as { threads: unknown[] }
}

export async function postOpenThread(b: {
  tour: Record<string, unknown>
  travelerName: string
  organizerEmail: string
  organizerId: string
  kind: 'booking' | 'inquiry'
  initialMessage?: string
  deal?: { quotedAmountKgs?: number; travelersCount?: number }
}) {
  const res = await apiFetch('/api/threads', {
    method: 'POST',
    body: JSON.stringify(b),
  })
  if (!res.ok) throw new Error('open thread failed')
  return (await res.json()) as { thread: unknown }
}

export async function postThreadMessage(threadId: string, from: 'traveler' | 'organizer' | 'system', text: string) {
  const res = await apiFetch(`/api/threads/${encodeURIComponent(threadId)}/messages`, {
    method: 'POST',
    body: JSON.stringify({ from, text }),
  })
  if (!res.ok) throw new Error('message failed')
  return (await res.json()) as { thread: unknown }
}

export async function patchThread(
  threadId: string,
  b: { dealStatus?: string; quotedAmountKgs?: number; travelersCount?: number; tourCompleted?: boolean }
) {
  const res = await apiFetch(`/api/threads/${encodeURIComponent(threadId)}`, {
    method: 'PATCH',
    body: JSON.stringify(b),
  })
  if (!res.ok) throw new Error('patch thread failed')
  return (await res.json()) as { thread: unknown }
}

export async function postPaymentIntent(
  body: { amountMinor: number; currency?: string; metadata?: object },
  idempotencyKey: string
) {
  const res = await apiFetch('/api/payments/intent', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const e = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(e.error || 'payment intent failed')
  }
  return (await res.json()) as { intent: unknown }
}

export async function getFintechEscrow(threadId: string) {
  const res = await apiFetch(`/api/fintech/escrow?threadId=${encodeURIComponent(threadId)}`)
  if (!res.ok) throw new Error('escrow get failed')
  return (await res.json()) as unknown
}

export async function postFintechEscrowIntent(threadId: string, note?: string) {
  const res = await apiFetch('/api/fintech/escrow-intent', {
    method: 'POST',
    body: JSON.stringify({ threadId, note }),
  })
  if (!res.ok) throw new Error('escrow intent failed')
  return (await res.json()) as unknown
}
