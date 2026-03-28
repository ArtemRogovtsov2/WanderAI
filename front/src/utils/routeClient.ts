/** OSRM-совместимый ответ (GeoJSON geometry). */
interface OsrmRouteResponse {
  code?: string
  routes?: Array<{
    geometry?: {
      type?: string
      coordinates?: [number, number][]
    }
  }>
}

const OSRM_BASE = 'https://routing.openstreetmap.de/routed-car/route/v1/driving'

function dedupeConsecutive(points: Array<{ lat: number; lon: number }>, eps = 0.00015) {
  const out: Array<{ lat: number; lon: number }> = []
  for (const p of points) {
    const prev = out[out.length - 1]
    if (
      prev &&
      Math.abs(prev.lat - p.lat) < eps &&
      Math.abs(prev.lon - p.lon) < eps
    ) {
      continue
    }
    out.push(p)
  }
  return out
}

function parseOsrmGeometry(data: unknown): [number, number][] | null {
  const r = data as OsrmRouteResponse
  if (r.code !== 'Ok' || !r.routes?.[0]?.geometry?.coordinates) return null
  const coords = r.routes[0].geometry.coordinates
  if (!Array.isArray(coords) || coords.length < 2) return null
  const latlngs: [number, number][] = []
  for (const c of coords) {
    if (!Array.isArray(c) || c.length < 2) continue
    const lon = Number(c[0])
    const lat = Number(c[1])
    if (Number.isNaN(lat) || Number.isNaN(lon)) continue
    latlngs.push([lat, lon])
  }
  return latlngs.length >= 2 ? latlngs : null
}

async function fetchOsrmPath(coordPath: string): Promise<[number, number][] | null> {
  try {
    const url = `${OSRM_BASE}/${coordPath}?overview=full&geometries=geojson`
    const res = await fetch(url, { headers: { Accept: 'application/json' } })
    if (!res.ok) return null
    let data: unknown
    try {
      data = await res.json()
    } catch {
      return null
    }
    return parseOsrmGeometry(data)
  } catch {
    return null
  }
}

function toCoordPath(points: Array<{ lat: number; lon: number }>): string {
  return points.map((p) => `${p.lon},${p.lat}`).join(';')
}

/** Склеивает сегменты в одну линию [lat, lon][], убирая дубликат стыка. */
function mergeLegGeometries(legs: [number, number][][]): [number, number][] {
  const out: [number, number][] = []
  for (const leg of legs) {
    if (!leg?.length) continue
    if (out.length === 0) {
      out.push(...leg)
      continue
    }
    const a = out[out.length - 1]
    const b = leg[0]
    const same =
      a &&
      b &&
      Math.abs(a[0] - b[0]) < 1e-5 &&
      Math.abs(a[1] - b[1]) < 1e-5
    out.push(...leg.slice(same ? 1 : 0))
  }
  return out.length >= 2 ? out : []
}

async function fetchRouteViaApi(points: Array<{ lat: number; lon: number }>): Promise<
  [number, number][] | null
> {
  try {
    const res = await fetch('/api/route', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ coordinates: points.map((p) => [p.lon, p.lat]) }),
    })
    if (!res.ok) return null
    const data = (await res.json()) as { coordinates?: [number, number][] }
    if (!Array.isArray(data.coordinates) || data.coordinates.length < 2) return null
    const latlngs: [number, number][] = []
    for (const c of data.coordinates) {
      if (!Array.isArray(c) || c.length < 2) continue
      const lon = Number(c[0])
      const lat = Number(c[1])
      if (Number.isNaN(lat) || Number.isNaN(lon)) continue
      latlngs.push([lat, lon])
    }
    return latlngs.length >= 2 ? latlngs : null
  } catch {
    return null
  }
}

/**
 * Геометрия маршрута по дорогам между точками по порядку (lat/lon для Leaflet).
 * Сначала POST /api/route (dev-прокси / прод), при неудаче — прямой OSRM.
 */
export async function fetchDrivingRouteLatLngs(
  points: Array<{ lat: number; lon: number }>
): Promise<[number, number][] | null> {
  const pts = dedupeConsecutive(points)
  if (pts.length < 2) return null

  const viaApi = await fetchRouteViaApi(pts)
  if (viaApi) return viaApi

  const path = toCoordPath(pts)
  const single = await fetchOsrmPath(path)
  if (single) return single

  const legs: [number, number][][] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const seg = await fetchOsrmPath(toCoordPath([pts[i], pts[i + 1]]))
    if (!seg) return null
    legs.push(seg)
  }
  const merged = mergeLegGeometries(legs)
  return merged.length >= 2 ? merged : null
}
