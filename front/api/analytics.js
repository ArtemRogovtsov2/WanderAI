/**
 * Vercel / serverless: сырылуу аналитика (204).
 * Локалдуу dev: Vite кабыкталган backка проксиленет.
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).end()
    return
  }
  try {
    if (process.env.VERCEL || process.env.NODE_ENV !== 'test') {
      console.log('[wanderai-analytics]', new Date().toISOString(), JSON.stringify(req.body || {}).slice(0, 2000))
    }
    res.status(204).end()
  } catch {
    res.status(400).json({ error: 'bad request' })
  }
}
