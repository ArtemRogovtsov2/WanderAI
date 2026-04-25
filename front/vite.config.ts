import type { IncomingMessage } from 'node:http'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const assetsDir = path.resolve(__dirname, 'assets')

const OSRM_ROUTE_BASE = 'https://routing.openstreetmap.de/routed-car/route/v1/driving'

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => chunks.push(c))
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function parseOsrmLonLatCoords(data: unknown): [number, number][] | null {
  const r = data as { code?: string; routes?: Array<{ geometry?: { coordinates?: unknown } }> }
  if (r.code !== 'Ok' || !r.routes?.[0]?.geometry?.coordinates) return null
  const coords = r.routes[0].geometry.coordinates
  if (!Array.isArray(coords) || coords.length < 2) return null
  const out: [number, number][] = []
  for (const c of coords) {
    if (!Array.isArray(c) || c.length < 2) continue
    const lon = Number(c[0])
    const lat = Number(c[1])
    if (Number.isNaN(lat) || Number.isNaN(lon)) continue
    out.push([lon, lat])
  }
  return out.length >= 2 ? out : null
}

async function fetchOsrmDrivingPath(coordPath: string): Promise<[number, number][] | null> {
  const url = `${OSRM_ROUTE_BASE}/${coordPath}?overview=full&geometries=geojson`
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'WanderAI/1.0 (local dev)',
    },
  })
  if (!res.ok) return null
  let data: unknown
  try {
    data = await res.json()
  } catch {
    return null
  }
  return parseOsrmLonLatCoords(data)
}

function mergeOsrmLegs(legs: [number, number][][]): [number, number][] | null {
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
  return out.length >= 2 ? out : null
}

function wanderaiRoutePlugin(): Plugin {
  return {
    name: 'wanderai-route',
    configureServer(server) {
      server.middlewares.use(
        async (req: IncomingMessage & { url?: string }, res: any, next: () => void) => {
          const pathOnly = req.url?.split('?')[0]
          if (pathOnly !== '/api/route' || req.method !== 'POST') {
            next()
            return
          }
          try {
            const raw = await readRequestBody(req)
            let body: unknown
            try {
              body = JSON.parse(raw || '{}')
            } catch {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Invalid JSON' }))
              return
            }
            const coordsIn = (body as { coordinates?: unknown }).coordinates
            if (!Array.isArray(coordsIn) || coordsIn.length < 2) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Need coordinates min 2' }))
              return
            }
            if (coordsIn.length > 50) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Too many waypoints' }))
              return
            }
            const points: { lon: number; lat: number }[] = []
            for (const c of coordsIn) {
              if (!Array.isArray(c) || c.length < 2) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Invalid pair' }))
                return
              }
              const lon = Number(c[0])
              const lat = Number(c[1])
              if (Number.isNaN(lat) || Number.isNaN(lon) || lat < 35 || lat > 48 || lon < 60 || lon > 95) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ error: 'Bad coordinates' }))
                return
              }
              points.push({ lon, lat })
            }
            const path = points.map((p) => `${p.lon},${p.lat}`).join(';')
            let line = await fetchOsrmDrivingPath(path)
            if (!line) {
              const legs: [number, number][][] = []
              for (let i = 0; i < points.length - 1; i++) {
                const seg = `${points[i].lon},${points[i].lat};${points[i + 1].lon},${points[i + 1].lat}`
                const g = await fetchOsrmDrivingPath(seg)
                if (!g) {
                  res.statusCode = 502
                  res.setHeader('Content-Type', 'application/json')
                  res.end(JSON.stringify({ error: 'Routing failed' }))
                  return
                }
                legs.push(g)
              }
              line = mergeOsrmLegs(legs)
            }
            if (!line) {
              res.statusCode = 502
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'No route' }))
              return
            }
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ coordinates: line }))
          } catch (e) {
            res.statusCode = 502
            res.setHeader('Content-Type', 'application/json')
            res.end(
              JSON.stringify({ error: e instanceof Error ? e.message : 'route error' })
            )
          }
        }
      )
    },
  }
}

function wanderaiGeocodePlugin(): Plugin {
  return {
    name: 'wanderai-geocode',
    configureServer(server) {
      server.middlewares.use(
        async (req: IncomingMessage & { url?: string }, res: any, next: () => void) => {
          const pathOnly = req.url?.split('?')[0]
          if (pathOnly !== '/api/geocode') {
            next()
            return
          }
          try {
            const urlObj = new URL(req.url || '', 'http://127.0.0.1')
            const q = urlObj.searchParams.get('q')?.trim().slice(0, 240) || ''
            if (!q) {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ error: 'Missing q' }))
              return
            }
            const nom = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
            const r = await fetch(nom, {
              headers: {
                Accept: 'application/json',
                'User-Agent': 'WanderAI/1.0 (local dev)',
              },
            })
            const data = await r.json()
            const hit = Array.isArray(data) && data[0]
            res.statusCode = 200
            res.setHeader('Content-Type', 'application/json')
            res.end(
              JSON.stringify(
                hit ? { lat: hit.lat, lon: hit.lon, display_name: hit.display_name } : {}
              )
            )
          } catch (e) {
            res.statusCode = 502
            res.setHeader('Content-Type', 'application/json')
            res.end(
              JSON.stringify({ error: e instanceof Error ? e.message : 'geocode error' })
            )
          }
        }
      )
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const chatPort = env.CHAT_SERVER_PORT || '8787'
  const chatProxyTarget = `http://127.0.0.1:${chatPort}`

  return {
    plugins: [
      wanderaiGeocodePlugin(),
      wanderaiRoutePlugin(),
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@assets': assetsDir,
      },
    },
    server: {
      host: true,
      fs: {
        allow: [__dirname, assetsDir],
      },
      proxy: {
        '/api/chat': {
          target: chatProxyTarget,
          changeOrigin: true,
        },
        '/api/analytics': {
          target: chatProxyTarget,
          changeOrigin: true,
        },
        '/api/auth': {
          target: chatProxyTarget,
          changeOrigin: true,
        },
        '/api/tours': {
          target: chatProxyTarget,
          changeOrigin: true,
        },
        '/api/threads': {
          target: chatProxyTarget,
          changeOrigin: true,
        },
        '/api/payments': {
          target: chatProxyTarget,
          changeOrigin: true,
        },
        '/api/fintech': {
          target: chatProxyTarget,
          changeOrigin: true,
        },
      },
    },
  }
})
