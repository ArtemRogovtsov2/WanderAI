/**
 * Netlify Function: Tavily Search (TAVILY_API_KEY в Site settings → Environment).
 */
export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    }
  }

  const key = process.env.TAVILY_API_KEY
  if (!key) {
    return {
      statusCode: 503,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'TAVILY_API_KEY not configured' }),
    }
  }

  let payload
  try {
    payload = JSON.parse(event.body || '{}')
  } catch {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Invalid JSON' }),
    }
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
  return {
    statusCode: upstream.status,
    headers: { 'Content-Type': 'application/json' },
    body: text,
  }
}
