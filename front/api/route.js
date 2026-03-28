/**
 * Прокси OSRM (routing.openstreetmap.de) — маршрут по дорогам для карты.
 * Тело: { "coordinates": [[lon, lat], ...] } минимум 2 точки, не более 50.
 */
const OSRM_BASE = 'https://routing.openstreetmap.de/routed-car/route/v1/driving'

function parseGeometry(data) {
  if (data?.code !== 'Ok' || !data?.routes?.[0]?.geometry?.coordinates) return null
  const coords = data.routes[0].geometry.coordinates
  if (!Array.isArray(coords) || coords.length < 2) return null
  const out = []
  for (const c of coords) {
    if (!Array.isArray(c) || c.length < 2) continue
    const lon = Number(c[0])
    const lat = Number(c[1])
    if (Number.isNaN(lat) || Number.isNaN(lon)) continue
    out.push([lon, lat])
  }
  return out.length >= 2 ? out : null
}

async function fetchOsrmPath(coordPath) {
  const url = `${OSRM_BASE}/${coordPath}?overview=full&geometries=geojson`
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'WanderAI/1.0 (itinerary app; Kyrgyzstan)',
    },
  })
  if (!res.ok) return null
  let data
  try {
    data = await res.json()
  } catch {
    return null
  }
  return parseGeometry(data)
}

function mergeLegs(legs) {
  const out = []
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
  return out.length >= 2 ? out : null
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  let body = req.body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      res.status(400).json({ error: 'Invalid JSON' })
      return
    }
  }

  const raw = body?.coordinates
  if (!Array.isArray(raw) || raw.length < 2) {
    res.status(400).json({ error: 'Need coordinates: [[lon,lat],...] min length 2' })
    return
  }
  if (raw.length > 50) {
    res.status(400).json({ error: 'Too many waypoints' })
    return
  }

  const points = []
  for (const c of raw) {
    if (!Array.isArray(c) || c.length < 2) {
      res.status(400).json({ error: 'Invalid coordinate pair' })
      return
    }
    const lon = Number(c[0])
    const lat = Number(c[1])
    if (Number.isNaN(lat) || Number.isNaN(lon) || lat < 35 || lat > 48 || lon < 60 || lon > 95) {
      res.status(400).json({ error: 'Coordinates out of supported range' })
      return
    }
    points.push({ lon, lat })
  }

  const path = points.map((p) => `${p.lon},${p.lat}`).join(';')
  let coords = await fetchOsrmPath(path)

  if (!coords) {
    const legs = []
    for (let i = 0; i < points.length - 1; i++) {
      const seg = `${points[i].lon},${points[i].lat};${points[i + 1].lon},${points[i + 1].lat}`
      const g = await fetchOsrmPath(seg)
      if (!g) {
        res.status(502).json({ error: 'Routing failed' })
        return
      }
      legs.push(g)
    }
    coords = mergeLegs(legs)
  }

  if (!coords) {
    res.status(502).json({ error: 'No route' })
    return
  }

  res.status(200).json({ coordinates: coords })
}
