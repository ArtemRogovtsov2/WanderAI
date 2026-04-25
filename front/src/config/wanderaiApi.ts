/**
 * VITE_WANDERAI_USE_BACKEND=true — данные с сервера (Postgres) при поднятом бэке.
 * VITE_WANDERAI_API_URL — при пустом значении: тот же origin (прокси Vite → CHAT_SERVER_PORT).
 */
const raw = (import.meta.env.VITE_WANDERAI_USE_BACKEND as string | undefined) || ''
const base =
  (import.meta.env.VITE_WANDERAI_API_URL as string | undefined)?.replace(/\/$/, '') || ''

export const useWanderBackend: boolean = raw === '1' || raw === 'true'

export function wanderApiBase(): string {
  if (base) return base
  if (typeof window === 'undefined') return ''
  return ''
}

export function apiUrl(path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`
  if (base) return `${base}${p}`
  return p
}
