import type { Request, Response, NextFunction } from 'express'
import { verifyAccessToken, type AccessPayload } from '../auth/jwt.js'

export type AuthedRequest = Request & { user?: AccessPayload }

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const h = req.headers.authorization
  if (!h?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  const token = h.slice(7).trim()
  if (!token) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  try {
    req.user = await verifyAccessToken(token)
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}

export async function optionalAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const h = req.headers.authorization
  if (!h?.startsWith('Bearer ')) {
    next()
    return
  }
  const token = h.slice(7).trim()
  if (!token) {
    next()
    return
  }
  try {
    req.user = await verifyAccessToken(token)
  } catch {
    /* ignore */
  }
  next()
}
