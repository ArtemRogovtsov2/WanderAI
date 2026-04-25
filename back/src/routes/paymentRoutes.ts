import { createHmac, timingSafeEqual } from 'node:crypto'
import { Router, type Request, type RequestHandler, type Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireAuth, type AuthedRequest } from '../middleware/authMiddleware.js'

const paymentIntentRouter = Router()

paymentIntentRouter.post('/intent', requireAuth, (async (req: AuthedRequest, res) => {
  const idem = String(req.headers['idempotency-key'] || '').trim()
  if (!idem) {
    res.status(400).json({ error: 'Idempotency-Key header required' })
    return
  }
  const body = req.body as { amountMinor?: number; currency?: string; metadata?: object }
  const amountMinor = Math.max(0, Math.floor(Number(body.amountMinor ?? 0)))
  const currency = String(body.currency || 'KGS').slice(0, 8).toUpperCase()
  if (!Number.isFinite(amountMinor)) {
    res.status(400).json({ error: 'amountMinor invalid' })
    return
  }

  const existing = await prisma.idempotencyKey.findUnique({ where: { key: idem } })
  if (existing && existing.userId === req.user!.sub) {
    const pi = await prisma.paymentIntent.findUnique({ where: { id: existing.resultRef } })
    if (pi) {
      res.json({ intent: mapIntent(pi) })
      return
    }
  } else if (existing) {
    res.status(409).json({ error: 'idempotency key conflict' })
    return
  }

  const created = await prisma.$transaction(async (tx) => {
    const intent = await tx.paymentIntent.create({
      data: {
        userId: req.user!.sub,
        amountMinor,
        currency,
        status: 'created',
        metadata: (body.metadata as object) ?? {},
        idempotencyKey: idem,
        provider: 'stub',
        providerRef: `stub_${Date.now()}`,
      },
    })
    await tx.idempotencyKey.create({
      data: {
        key: idem,
        userId: req.user!.sub,
        resultRef: intent.id,
      },
    })
    return intent
  })
  res.status(201).json({ intent: mapIntent(created) })
}) as RequestHandler)

/**
 * Сырой JSON для HMAC. Монтировать: `app.post('...', express.raw({ type: 'application/json' }), paymentWebhookHandler)`.
 */
export const paymentWebhookHandler: RequestHandler = (req, res) => {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim()
  if (!secret) {
    res.status(503).json({ error: 'PAYMENT_WEBHOOK_SECRET not configured' })
    return
  }
  const r = req as Request & { body: Buffer }
  const raw = r.body?.length ? r.body.toString('utf8') : '{}'
  const sig = String(req.headers['x-signature'] || '')
  const expected = createHmac('sha256', secret).update(raw, 'utf8').digest('hex')
  if (!sig || !timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expected, 'utf8'))) {
    res.status(401).json({ error: 'invalid signature' })
    return
  }
  let body: { eventId?: string; status?: string; paymentIntentId?: string }
  try {
    body = JSON.parse(raw) as typeof body
  } catch {
    res.status(400).json({ error: 'invalid json' })
    return
  }
  const eventId = String(body.eventId || '')
  if (!eventId) {
    res.status(400).json({ error: 'eventId required' })
    return
  }
  const provider = 'stub'
  void handleWebhookInbox(res, provider, eventId, body, async () => {
    if (body.paymentIntentId) {
      const status = body.status === 'paid' ? 'paid' : body.status === 'failed' ? 'failed' : 'processing'
      await prisma.paymentIntent.updateMany({
        where: { id: body.paymentIntentId },
        data: { status, updatedAt: new Date() },
      })
    }
  })
}

async function handleWebhookInbox(
  res: Response,
  provider: string,
  eventId: string,
  body: object,
  process: () => Promise<void>
) {
  try {
    const dup = await prisma.webhookInbox.findUnique({
      where: { provider_eventId: { provider, eventId } },
    })
    if (dup) {
      res.json({ ok: true, duplicate: true })
      return
    }
    await prisma.webhookInbox.create({
      data: { provider, eventId, payload: body, processedAt: new Date() },
    })
    await process()
    res.json({ ok: true })
  } catch (e) {
    if (e && typeof e === 'object' && 'code' in e && (e as { code?: string }).code === 'P2002') {
      res.json({ ok: true, duplicate: true })
      return
    }
    res.status(500).json({ error: 'webhook error' })
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapIntent(p: any) {
  return {
    id: p.id,
    provider: p.provider,
    providerRef: p.providerRef,
    amountMinor: p.amountMinor,
    currency: p.currency,
    status: p.status,
  }
}

export { paymentIntentRouter }
