/**
 * Прокси Nominatim (только сервер — уважаем User-Agent и не светим лимиты в браузере).
 */
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const q = typeof req.query?.q === 'string' ? req.query.q.trim().slice(0, 240) : ''
  if (!q) {
    res.status(400).json({ error: 'Missing q' })
    return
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
    res.status(502).json({ error: 'Bad upstream' })
    return
  }

  const hit = Array.isArray(data) && data[0]
  if (!hit) {
    res.status(200).json({})
    return
  }

  res.status(200).json({
    lat: hit.lat,
    lon: hit.lon,
    display_name: hit.display_name,
  })
}
