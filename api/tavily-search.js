/**
 * Vercel Serverless: Tavily Search (ключ TAVILY_API_KEY только здесь, не в браузере).
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const key = process.env.TAVILY_API_KEY
  if (!key) {
    res.status(503).json({ error: 'TAVILY_API_KEY not configured' })
    return
  }

  let payload
  try {
    payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  } catch {
    res.status(400).json({ error: 'Invalid JSON' })
    return
  }

  const maxResults = Math.min(Math.max(Number(payload.max_results) || 6, 1), 10)

  const upstream = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      query: String(payload.query || '').slice(0, 500),
      search_depth: payload.search_depth || 'basic',
      max_results: maxResults,
      topic: payload.topic || 'general',
      country: payload.country || 'kyrgyzstan',
    }),
  })

  const text = await upstream.text()
  res.status(upstream.status).setHeader('Content-Type', 'application/json').send(text)
}
