import { Router, type RequestHandler } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireAuth, type AuthedRequest } from '../middleware/authMiddleware.js'

const router = Router()

/**
 * P4: заглушка «эскроу» (не банк). Реальный продукт — договоры, KYC, интеграция с банком.
 * GET /api/fintech/escrow?threadId= — только участник треда.
 */
router.get(
  '/escrow',
  requireAuth,
  (async (req: AuthedRequest, res) => {
    const threadId = String(req.query.threadId || '')
    if (!threadId) {
      res.status(400).json({ error: 'threadId query required' })
      return
    }
    const t = await prisma.bookingThread.findUnique({ where: { id: threadId } })
    if (!t) {
      res.status(404).json({ error: 'thread not found' })
      return
    }
    const u = req.user!
    const email = u.email.toLowerCase()
    if (t.travelerId !== u.sub && t.organizerEmail !== email) {
      res.status(403).json({ error: 'forbidden' })
      return
    }
    const stubs = await prisma.fintechEscrowStub.findMany({ where: { threadId } })
    res.json({
      provider: 'stub',
      availableInProduction: false,
      complianceNote: 'Любое удержание средств требует договора и лицензированного процесса; это демо-API.',
      threadId,
      stubs: stubs.map((s) => ({
        id: s.id,
        status: s.status,
        note: s.note,
        updatedAt: s.updatedAt.toISOString(),
      })),
    })
  }) as RequestHandler
)

/**
 * Регистрация «заявки на эскроу» (stub-строка в БД) — для демо потока.
 */
router.post(
  '/escrow-intent',
  requireAuth,
  (async (req: AuthedRequest, res) => {
    const b = req.body as { threadId?: string; note?: string }
    const threadId = String(b.threadId || '')
    if (!threadId) {
      res.status(400).json({ error: 'threadId required' })
      return
    }
    const t = await prisma.bookingThread.findUnique({ where: { id: threadId } })
    if (!t) {
      res.status(404).json({ error: 'thread not found' })
      return
    }
    const u = req.user!
    const email = u.email.toLowerCase()
    if (t.travelerId !== u.sub && t.organizerEmail !== email) {
      res.status(403).json({ error: 'forbidden' })
      return
    }
    const row = await prisma.fintechEscrowStub.create({
      data: {
        threadId,
        status: 'registered_intent',
        note: String(b.note || '').slice(0, 2000),
      },
    })
    res.status(201).json({
      id: row.id,
      status: row.status,
      note: row.note,
    })
  }) as RequestHandler
)

export { router as fintechRouter }
