import crypto from 'crypto'
import { cookies } from 'next/headers'
import { getDb } from './mongo'

const SECRET = process.env.AUTH_SECRET || 'salondekho-dev-secret-please-change'
const COOKIE = 'sd_session'

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false
  const [salt, hash] = stored.split(':')
  const test = crypto.scryptSync(password, salt, 64).toString('hex')
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(test, 'hex'))
}

function sign(value) {
  const sig = crypto.createHmac('sha256', SECRET).update(value).digest('hex')
  return `${value}.${sig}`
}

function unsign(signed) {
  if (!signed || !signed.includes('.')) return null
  const idx = signed.lastIndexOf('.')
  const value = signed.slice(0, idx)
  const sig = signed.slice(idx + 1)
  const expected = crypto.createHmac('sha256', SECRET).update(value).digest('hex')
  if (sig.length !== expected.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null
  return value
}

export function setSession(userId) {
  const c = cookies()
  // SameSite=None + Secure so the session cookie works when the app is
  // embedded inside an iframe (e.g. Emergent preview pane) – with 'lax' the
  // browser silently drops the cookie in cross-site iframe context and the
  // user appears to be "stuck" on the login page after a successful POST.
  c.set(COOKIE, sign(userId), {
    httpOnly: true,
    sameSite: 'none',
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}

export function clearSession() {
  cookies().set(COOKIE, '', {
    httpOnly: true,
    sameSite: 'none',
    secure: true,
    path: '/',
    maxAge: 0,
  })
}

export async function getCurrentUser() {
  const c = cookies()
  const token = c.get(COOKIE)?.value
  if (!token) return null
  const userId = unsign(token)
  if (!userId) return null
  const db = await getDb()
  const user = await db.collection('users').findOne({ _id: userId })
  if (!user) return null
  return { id: user._id, email: user.email, role: user.role }
}
