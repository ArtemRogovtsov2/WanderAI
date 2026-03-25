export const handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' }),
    }
  }

  const q = (event.queryStringParameters?.q || '').trim().slice(0, 240)
  if (!q) {
    return {
      statusCode: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Missing q' }),
    }
  }

  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
  const upstream = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'WanderAI/1.0 (itinerary app; Kyrgyzstan)',
    },
  })

  const text = await upstream.text()
  let data
  try {
    data = JSON.parse(text)
  } catch {
    return {
      statusCode: 502,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Bad upstream' }),
    }
  }

  const hit = Array.isArray(data) && data[0]
  if (!hit) {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    }
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lat: hit.lat,
      lon: hit.lon,
      display_name: hit.display_name,
    }),
  }
}
