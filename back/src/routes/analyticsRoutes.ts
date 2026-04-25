import { Router, type RequestHandler } from 'express'
import { prisma } from '../lib/prisma.js'
import { optionalAuth, type AuthedRequest } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/', optionalAuth, (async (req: AuthedRequest, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {}
  const name = String((body as { name?: string }).name || (body as { event?: string }).event || 'unknown').slice(0, 200)
  const userId = req.user?.sub
  if (process.env.NODE_ENV !== 'test') {
    try {
      await prisma.analyticsEvent.create({
        data: {
          name,
          payload: body as object,
          userId: userId || undefined,
        },
      })
    } catch {
      console.log('[wanderai-analytics-fallback]', new Date().toISOString(), JSON.stringify(body).slice(0, 2000))
    }
  }
  res.status(204).end()
}) as RequestHandler)

export { router as analyticsRouter }
