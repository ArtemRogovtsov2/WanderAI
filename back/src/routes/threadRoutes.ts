import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { requireAuth, type AuthedRequest } from '../middleware/authMiddleware.js'

const router = Router()

function normalizeEmail(e: string) {
  return e.trim().toLowerCase()
}

/** Список тредов: путешественник — свои; организатор — по organizerEmail. */
router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const role = req.user!.role
  const email = normalizeEmail(req.user!.email)
  if (role === 'traveler') {
    const rows = await prisma.bookingThread.findMany({
      where: { travelerId: req.user!.sub },
      orderBy: { updatedAt: 'desc' },
    })
    res.json({ threads: rows.map(serializeThread) })
    return
  }
  const rows = await prisma.bookingThread.findMany({
    where: { organizerEmail: email },
    orderBy: { updatedAt: 'desc' },
  })
  res.json({ threads: rows.map(serializeThread) })
})

router.get('/:id', requireAuth, async (req: AuthedRequest, res) => {
  const id = String(req.params.id || '')
  const row = await prisma.bookingThread.findUnique({ where: { id } })
  if (!row) {
    res.status(404).json({ error: 'not found' })
    return
  }
  const email = normalizeEmail(req.user!.email)
  const okTraveler = row.travelerId === req.user!.sub
  const okOrganizer = row.organizerEmail === email
  if (!okTraveler && !okOrganizer) {
    res.status(403).json({ error: 'forbidden' })
    return
  }
  res.json({ thread: serializeThread(row) })
})

/** Создать тред (путешественник). */
router.post('/', requireAuth, async (req: AuthedRequest, res) => {
  if (req.user!.role !== 'traveler') {
    res.status(403).json({ error: 'travelers only' })
    return
  }
  const b = req.body as {
    tour?: Record<string, unknown>
    travelerName?: string
    organizerEmail?: string
    organizerId?: string
    kind?: string
    initialMessage?: string
    deal?: { quotedAmountKgs?: number; travelersCount?: number }
  }
  const tour = b.tour
  if (!tour || typeof tour.slug !== 'string' || !tour.title) {
    res.status(400).json({ error: 'tour with slug and title required' })
    return
  }
  const tourSlug = String(tour.slug)
  const te = normalizeEmail(req.user!.email)
  const orgEm = normalizeEmail(String(b.organizerEmail || ''))
  if (!orgEm) {
    res.status(400).json({ error: 'organizerEmail required' })
    return
  }
  const existing = await prisma.bookingThread.findFirst({
    where: { tourSlug, travelerId: req.user!.sub },
  })
  if (existing) {
    // append initial message if any
    if (b.initialMessage?.trim()) {
      const messages = (existing.messages as unknown[]) || []
      const msg = {
        id: `m-${Date.now()}`,
        from: 'traveler',
        text: b.initialMessage.trim(),
        at: new Date().toISOString(),
      }
      await prisma.bookingThread.update({
        where: { id: existing.id },
        data: { messages: [...messages, msg] as object, updatedAt: new Date() },
      })
    }
    const fresh = await prisma.bookingThread.findUnique({ where: { id: existing.id } })
    res.json({ thread: fresh ? serializeThread(fresh) : null })
    return
  }
  const now = new Date().toISOString()
  const messages: unknown[] = []
  if (b.kind === 'booking') {
    messages.push({ id: `m-${Date.now()}-sys`, from: 'system', text: '__BOOKING_REQUEST__', at: now })
  }
  if (b.initialMessage?.trim()) {
    messages.push({ id: `m-${Date.now()}-t`, from: 'traveler', text: b.initialMessage.trim(), at: now })
  }
  const deal = b.deal
  const quoted =
    deal?.quotedAmountKgs != null && Number.isFinite(Number(deal.quotedAmountKgs)) && Number(deal.quotedAmountKgs) >= 0
      ? Number(deal.quotedAmountKgs)
      : null
  const tcount =
    deal?.travelersCount != null ? Math.max(1, Math.floor(Number(deal.travelersCount))) : null

  const created = await prisma.bookingThread.create({
    data: {
      travelerId: req.user!.sub,
      tourSlug,
      tourTitle: String(tour.title),
      organizerId: String(b.organizerId || 'org'),
      organizerEmail: orgEm,
      travelerEmail: te,
      travelerName: String(b.travelerName || te.split('@')[0]),
      messages: messages as object,
      dealStatus: 'pending',
      quotedAmountKgs: quoted,
      travelersCount: tcount,
    },
  })
  res.status(201).json({ thread: serializeThread(created) })
})

router.post('/:id/messages', requireAuth, async (req: AuthedRequest, res) => {
  const id = String(req.params.id || '')
  const b = req.body as { from?: string; text?: string }
  const from = b.from === 'organizer' ? 'organizer' : b.from === 'system' ? 'system' : 'traveler'
  const text = String(b.text || '').trim()
  if (!text) {
    res.status(400).json({ error: 'text required' })
    return
  }
  const row = await prisma.bookingThread.findUnique({ where: { id } })
  if (!row) {
    res.status(404).json({ error: 'not found' })
    return
  }
  const email = normalizeEmail(req.user!.email)
  const canTraveler = row.travelerId === req.user!.sub && from === 'traveler'
  const canOrganizer = row.organizerEmail === email && from === 'organizer'
  if (!canTraveler && !canOrganizer) {
    res.status(403).json({ error: 'forbidden' })
    return
  }
  const messages = (row.messages as unknown[]) || []
  const msg = { id: `m-${Date.now()}`, from, text, at: new Date().toISOString() }
  const updated = await prisma.bookingThread.update({
    where: { id },
    data: { messages: [...messages, msg] as object, updatedAt: new Date() },
  })
  res.json({ thread: serializeThread(updated) })
})

router.patch('/:id', requireAuth, async (req: AuthedRequest, res) => {
  const id = String(req.params.id || '')
  const b = req.body as {
    dealStatus?: string
    quotedAmountKgs?: number
    travelersCount?: number
    tourCompleted?: boolean
  }
  const row = await prisma.bookingThread.findUnique({ where: { id } })
  if (!row) {
    res.status(404).json({ error: 'not found' })
    return
  }
  const email = normalizeEmail(req.user!.email)
  const okTraveler = row.travelerId === req.user!.sub
  const okOrganizer = row.organizerEmail === email
  if (!okTraveler && !okOrganizer) {
    res.status(403).json({ error: 'forbidden' })
    return
  }
  const data: Record<string, unknown> = { updatedAt: new Date() }
  if (b.dealStatus && ['pending', 'confirmed', 'cancelled'].includes(b.dealStatus)) {
    if (!okOrganizer && b.dealStatus !== 'cancelled') {
      /* traveler can only cancel? allow both for MVP */
    }
    data.dealStatus = b.dealStatus
  }
  if (b.quotedAmountKgs != null) {
    const n = Number(b.quotedAmountKgs)
    data.quotedAmountKgs = Number.isFinite(n) && n >= 0 ? n : null
  }
  if (b.travelersCount != null) {
    const n = Math.floor(Number(b.travelersCount))
    data.travelersCount = n >= 1 ? n : null
  }
  if (b.tourCompleted === true && okOrganizer) {
    data.tourCompleted = true
  }
  const updated = await prisma.bookingThread.update({
    where: { id },
    data: data as object,
  })
  res.json({ thread: serializeThread(updated) })
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function serializeThread(row: any) {
  return {
    id: row.id,
    tourSlug: row.tourSlug,
    tourTitle: row.tourTitle,
    organizerId: row.organizerId,
    organizerEmail: row.organizerEmail,
    travelerEmail: row.travelerEmail,
    travelerName: row.travelerName,
    messages: row.messages,
    tourCompleted: row.tourCompleted,
    dealStatus: row.dealStatus,
    quotedAmountKgs: row.quotedAmountKgs,
    travelersCount: row.travelersCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export { router as threadRouter }
