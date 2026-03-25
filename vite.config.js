import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function wanderaiGeocodePlugin() {
  return {
    name: 'wanderai-geocode',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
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
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [wanderaiGeocodePlugin(), react(), tailwindcss()],
    server: {
      host: true,
      proxy: {
        '/api/tavily-search': {
          target: 'https://api.tavily.com',
          changeOrigin: true,
          rewrite: () => '/search',
          configure(proxy) {
            proxy.on('proxyReq', (proxyReq) => {
              const key = env.TAVILY_API_KEY
              if (key) {
                proxyReq.setHeader('Authorization', `Bearer ${key}`)
              }
            })
          },
        },
      },
    },
  }
})
