import * as jose from 'jose'

const ACCESS_TTL = '15m'
const REFRESH_TTL = '7d'

function getAccessSecret() {
  const s = process.env.JWT_ACCESS_SECRET?.trim()
  if (!s) throw new Error('JWT_ACCESS_SECRET is not set')
  return new TextEncoder().encode(s)
}

function getRefreshSecret() {
  const s = process.env.JWT_REFRESH_SECRET?.trim()
  if (!s) throw new Error('JWT_REFRESH_SECRET is not set')
  return new TextEncoder().encode(s)
}

export type AccessPayload = { sub: string; email: string; role: 'traveler' | 'organizer' }

export async function signAccessToken(payload: AccessPayload): Promise<string> {
  return new jose.SignJWT({ email: payload.email, role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(ACCESS_TTL)
    .sign(getAccessSecret())
}

export async function verifyAccessToken(token: string): Promise<AccessPayload> {
  const { payload } = await jose.jwtVerify(token, getAccessSecret())
  const sub = typeof payload.sub === 'string' ? payload.sub : ''
  const email = typeof payload.email === 'string' ? payload.email : ''
  const role = payload.role === 'organizer' || payload.role === 'traveler' ? payload.role : 'traveler'
  if (!sub || !email) throw new Error('Invalid token')
  return { sub, email, role }
}

export async function signRefreshToken(userId: string): Promise<string> {
  return new jose.SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(REFRESH_TTL)
    .sign(getRefreshSecret())
}

export async function verifyRefreshToken(token: string): Promise<string> {
  const { payload } = await jose.jwtVerify(token, getRefreshSecret())
  const sub = typeof payload.sub === 'string' ? payload.sub : ''
  if (!sub) throw new Error('Invalid refresh token')
  return sub
}
