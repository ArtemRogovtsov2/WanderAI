import { createHash } from 'node:crypto'
import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { hashPassword, verifyPassword } from '../auth/password.js'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../auth/jwt.js'
import { requireAuth, type AuthedRequest } from '../middleware/authMiddleware.js'

const router = Router()

function hashRefresh(raw: string): string {
  return createHash('sha256').update(raw, 'utf8').digest('hex')
}

/** Регистрация (MVP: без подтверждения email). */
router.post('/register', async (req, res) => {
  const body = req.body as {
    email?: string
    password?: string
    name?: string
    role?: string
  }
  const email = String(body.email || '')
    .trim()
    .toLowerCase()
  const password = String(body.password || '')
  const name = String(body.name || '').trim() || email.split('@')[0] || 'User'
  const role = body.role === 'organizer' ? 'organizer' : 'traveler'
  if (!email || !password || password.length < 6) {
    res.status(400).json({ error: 'email and password (min 6 chars) required' })
    return
  }
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    res.status(409).json({ error: 'email already registered' })
    return
  }
  const passwordHash = await hashPassword(password)
  const user = await prisma.user.create({
    data: { email, passwordHash, name, role: role as 'organizer' | 'traveler' },
  })
  const access = await signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role === 'organizer' ? 'organizer' : 'traveler',
  })
  const rawRefresh = await signRefreshToken(user.id)
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  await prisma.refreshToken.create({
    data: { userId: user.id, tokenHash: hashRefresh(rawRefresh), expiresAt },
  })
  res.status(201).json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role, profile: user.profileJson },
    access,
    refresh: rawRefresh,
  })
})

router.post('/login', async (req, res) => {
  const body = req.body as { email?: string; password?: string }
  const email = String(body.email || '')
    .trim()
    .toLowerCase()
  const password = String(body.password || '')
  if (!email || !password) {
    res.status(400).json({ error: 'email and password required' })
    return
  }
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    res.status(401).json({ error: 'invalid credentials' })
    return
  }
  const ok = await verifyPassword(password, user.passwordHash)
  if (!ok) {
    res.status(401).json({ error: 'invalid credentials' })
    return
  }
  const access = await signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role === 'organizer' ? 'organizer' : 'traveler',
  })
  const rawRefresh = await signRefreshToken(user.id)
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  await prisma.refreshToken.create({
    data: { userId: user.id, tokenHash: hashRefresh(rawRefresh), expiresAt },
  })
  res.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role, profile: user.profileJson },
    access,
    refresh: rawRefresh,
  })
})

router.post('/refresh', async (req, res) => {
  const body = req.body as { refresh?: string }
  const raw = String(body.refresh || '')
  if (!raw) {
    res.status(400).json({ error: 'refresh required' })
    return
  }
  let userId: string
  try {
    userId = await verifyRefreshToken(raw)
  } catch {
    res.status(401).json({ error: 'invalid refresh token' })
    return
  }
  const tokenHash = hashRefresh(raw)
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } })
  if (!stored || stored.userId !== userId || stored.expiresAt < new Date()) {
    res.status(401).json({ error: 'invalid refresh token' })
    return
  }
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) {
    res.status(401).json({ error: 'user not found' })
    return
  }
  const access = await signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role === 'organizer' ? 'organizer' : 'traveler',
  })
  res.json({ access, user: { id: user.id, email: user.email, name: user.name, role: user.role, profile: user.profileJson } })
})

router.get('/me', requireAuth, async (req: AuthedRequest, res) => {
  const u = await prisma.user.findUnique({ where: { id: req.user!.sub } })
  if (!u) {
    res.status(404).json({ error: 'not found' })
    return
  }
  res.json({ id: u.id, email: u.email, name: u.name, role: u.role, profile: u.profileJson })
})

/** PATCH /api/auth/profile — смержить с profileJson (телефон, органайзер и т.д.). */
router.patch('/me', requireAuth, async (req: AuthedRequest, res) => {
  const patch = req.body as Record<string, unknown> | null
  if (!patch || typeof patch !== 'object') {
    res.status(400).json({ error: 'invalid body' })
    return
  }
  const u = await prisma.user.findUnique({ where: { id: req.user!.sub } })
  if (!u) {
    res.status(404).json({ error: 'not found' })
    return
  }
  const current = (u.profileJson as Record<string, unknown>) || {}
  const name = typeof patch.name === 'string' && patch.name.trim() ? patch.name.trim() : u.name
  const nextProfile = { ...current }
  for (const key of [
    'phone',
    'age',
    'nationality',
    'travelerPreferences',
    'organizer',
    'avatarUrl',
    'organizerAiRoutePaid',
  ] as const) {
    if (Object.prototype.hasOwnProperty.call(patch, key)) {
      ;(nextProfile as Record<string, unknown>)[key] = patch[key as string]
    }
  }
  const updated = await prisma.user.update({
    where: { id: u.id },
    data: { name, profileJson: nextProfile as object },
  })
  res.json({
    id: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    profile: updated.profileJson,
  })
})

router.post('/logout', requireAuth, async (req: AuthedRequest, res) => {
  const body = req.body as { refresh?: string } | null
  const raw = String(body?.refresh || '')
  if (raw) {
    await prisma.refreshToken.deleteMany({ where: { tokenHash: hashRefresh(raw) } })
  } else if (req.user?.sub) {
    await prisma.refreshToken.deleteMany({ where: { userId: req.user.sub } })
  }
  res.status(204).end()
})

export { router as authRouter }
