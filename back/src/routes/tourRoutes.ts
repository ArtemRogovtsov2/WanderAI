import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireAuth, type AuthedRequest } from '../middleware/authMiddleware.js'
import { tourPayloadHasContactLeak } from '../utils/platformContactHints.js'

const router = Router()

/** Публичный список опубликованных туров (только из БД). */
router.get('/public', async (_req, res) => {
  const rows = await prisma.publishedTour.findMany({ orderBy: { updatedAt: 'desc' } })
  const tours = rows.map((r) => {
    const data = r.data as Record<string, unknown>
    return { ...data, slug: r.slug, updatedAt: r.updatedAt.toISOString() }
  })
  res.json({ tours })
})

/** Мои туры. */
router.get('/mine', requireAuth, async (req: AuthedRequest, res) => {
  const rows = await prisma.publishedTour.findMany({
    where: { ownerId: req.user!.sub },
    orderBy: { updatedAt: 'desc' },
  })
  const tours = rows.map((r) => {
    const data = r.data as Record<string, unknown>
    return { ...data, slug: r.slug, updatedAt: r.updatedAt.toISOString() }
  })
  res.json({ tours })
})

/** Upsert по slug (владелец). */
router.put('/:slug', requireAuth, async (req: AuthedRequest, res) => {
  const slug = String(req.params.slug || '').trim()
  if (!slug) {
    res.status(400).json({ error: 'slug required' })
    return
  }
  const body = req.body as { tour?: Record<string, unknown> }
  const tour = body.tour
  if (!tour || typeof tour !== 'object') {
    res.status(400).json({ error: 'tour object required' })
    return
  }
  const ownerId = req.user!.sub
  const existing = await prisma.publishedTour.findUnique({ where: { slug } })
  if (existing && existing.ownerId !== ownerId) {
    res.status(403).json({ error: 'forbidden' })
    return
  }
  if (tourPayloadHasContactLeak(tour)) {
    res.status(400).json({ error: 'contact_leak' })
    return
  }
  const at = new Date().toISOString()
  const payload = { ...tour, slug, organizerOwnerEmail: req.user!.email, updatedAt: at }
  const row = await prisma.publishedTour.upsert({
    where: { slug },
    create: { slug, ownerId, data: payload as object },
    update: { data: payload as object },
  })
  res.json({ tour: { ...(row.data as object), slug: row.slug } })
})

router.delete('/:slug', requireAuth, async (req: AuthedRequest, res) => {
  const slug = String(req.params.slug || '').trim()
  if (!slug) {
    res.status(400).json({ error: 'slug required' })
    return
  }
  const row = await prisma.publishedTour.findUnique({ where: { slug } })
  if (!row) {
    res.status(404).json({ error: 'not found' })
    return
  }
  if (row.ownerId !== req.user!.sub) {
    res.status(403).json({ error: 'forbidden' })
    return
  }
  await prisma.publishedTour.delete({ where: { slug } })
  res.status(204).end()
})

export { router as tourRouter }
