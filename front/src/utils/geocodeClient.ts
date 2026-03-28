let lastGeocodeAt = 0
const MIN_GAP_MS = 700

interface NominatimHit {
  lat?: string
  lon?: string
  display_name?: string
}

function parseNominatimHit(data: unknown): { lat: number; lon: number; display_name?: string } | null {
  const hit = Array.isArray(data) ? (data[0] as NominatimHit | undefined) : undefined
  if (!hit?.lat || !hit?.lon) return null
  const lat = parseFloat(hit.lat)
  const lon = parseFloat(hit.lon)
  if (Number.isNaN(lat) || Number.isNaN(lon)) return null
  return { lat, lon, display_name: hit.display_name }
}

async function geocodeViaProxy(q: string): Promise<{ lat: number; lon: number; display_name?: string } | null> {
  const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`)
  if (!res.ok) return null
  const data = (await res.json()) as { lat?: unknown; lon?: unknown; display_name?: string }
  if (data.lat == null || data.lon == null) return null
  const lat = parseFloat(String(data.lat))
  const lon = parseFloat(String(data.lon))
  if (Number.isNaN(lat) || Number.isNaN(lon)) return null
  return { lat, lon, display_name: data.display_name }
}

/** Запасной вызов Nominatim из браузера (если /api/geocode нет или вернул пусто). */
async function geocodeNominatimDirect(q: string): Promise<{ lat: number; lon: number; display_name?: string } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) return null
  const data = await res.json()
  return parseNominatimHit(data)
}

/**
 * Геокодинг через прокси /api/geocode, при неудаче — прямой Nominatim (тот же лимит паузы).
 */
export async function geocodeQuery(query: string | null | undefined): Promise<{
  lat: number
  lon: number
  display_name?: string
} | null> {
  const q = (query || '').trim().slice(0, 220)
  if (!q) return null

  const now = Date.now()
  const wait = Math.max(0, MIN_GAP_MS - (now - lastGeocodeAt))
  if (wait > 0) await new Promise((r) => setTimeout(r, wait))
  lastGeocodeAt = Date.now()

  try {
    const via = await geocodeViaProxy(q)
    if (via) return via
  } catch {
    /* сеть / CORS на превью без бэкенда */
  }

  try {
    return await geocodeNominatimDirect(q)
  } catch {
    return null
  }
}
