import type { NextFunction, Request, Response } from 'express'
import { randomBytes, randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { hashPassword, rowToProfile, rowToUser, verifyPassword } from './db.js'
import type { Profile, PublicUser } from '../src/shared/types.js'

export const SESSION_COOKIE = 'nf_session'
const SESSION_DAYS = 7

interface DbRow {
  [key: string]: string | number | bigint | null
}

export interface AuthContext {
  token: string
  user: PublicUser
  profiles: Profile[]
  activeProfile: Profile | null
}

export function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {}
  if (!header) return cookies
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index < 0) continue
    const key = part.slice(0, index).trim()
    const value = part.slice(index + 1).trim()
    if (key) cookies[key] = decodeURIComponent(value)
  }
  return cookies
}

export function createSession(db: DatabaseSync, userId: string, profileId?: string): string {
  const token = randomBytes(32).toString('hex')
  db.prepare(
    'INSERT INTO sessions (token, user_id, profile_id, expires_at) VALUES (?, ?, ?, ?)',
  ).run(token, userId, profileId ?? null, Date.now() + SESSION_DAYS * 86_400_000)
  return token
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 86_400_000,
    secure: process.env.NODE_ENV === 'production' && process.env.HTTPS === 'true',
  })
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: 'lax', path: '/' })
}

export function getAuth(db: DatabaseSync, req: Request): AuthContext | null {
  const token = parseCookies(req.headers.cookie)[SESSION_COOKIE]
  if (!token) return null

  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now())
  const session = db
    .prepare('SELECT token, user_id, profile_id, expires_at FROM sessions WHERE token = ?')
    .get(token) as DbRow | undefined
  if (!session) return null

  const userRow = db
    .prepare('SELECT id, email FROM users WHERE id = ?')
    .get(String(session.user_id)) as DbRow | undefined
  if (!userRow) return null

  const profiles = (
    db
      .prepare('SELECT id, user_id, name, avatar, kids FROM profiles WHERE user_id = ? ORDER BY rowid')
      .all(String(session.user_id)) as DbRow[]
  ).map(rowToProfile)

  const activeProfile =
    profiles.find((profile) => profile.id === session.profile_id) ?? profiles[0] ?? null

  return { token, user: rowToUser(userRow), profiles, activeProfile }
}

export function requireAuth(db: DatabaseSync, req: Request, res: Response, next: NextFunction): void {
  const auth = getAuth(db, req)
  if (!auth) {
    res.status(401).json({ error: 'Please sign in to continue.' })
    return
  }
  res.locals.auth = auth as AuthContext
  next()
}

export function authOf(res: Response): AuthContext {
  return res.locals.auth as AuthContext
}

export function registerUser(db: DatabaseSync, email: string, password: string, profileName: string): AuthContext | null {
  const normalized = email.trim().toLowerCase()
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(normalized)
  if (exists) return null

  const userId = randomUUID()
  const profileId = randomUUID()
  const now = Date.now()
  db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
    userId,
    normalized,
    hashPassword(password),
    now,
  )
  db.prepare(
    'INSERT INTO profiles (id, user_id, name, avatar, kids) VALUES (?, ?, ?, ?, 0)',
  ).run(profileId, userId, profileName.slice(0, 24) || 'Viewer', '#e50914')
  const token = createSession(db, userId, profileId)
  return {
    token,
    user: { id: userId, email: normalized },
    profiles: [
      { id: profileId, userId, name: profileName.slice(0, 24) || 'Viewer', avatar: '#e50914', kids: false },
    ],
    activeProfile: {
      id: profileId,
      userId,
      name: profileName.slice(0, 24) || 'Viewer',
      avatar: '#e50914',
      kids: false,
    },
  }
}

export function loginUser(db: DatabaseSync, email: string, password: string): AuthContext | null {
  const normalized = email.trim().toLowerCase()
  const row = db
    .prepare('SELECT id, email, password_hash FROM users WHERE email = ?')
    .get(normalized) as DbRow | undefined
  if (!row || !verifyPassword(password, String(row.password_hash))) return null

  const profiles = (
    db
      .prepare('SELECT id, user_id, name, avatar, kids FROM profiles WHERE user_id = ? ORDER BY rowid')
      .all(String(row.id)) as DbRow[]
  ).map(rowToProfile)
  const token = createSession(db, String(row.id), profiles[0]?.id)
  return {
    token,
    user: rowToUser(row),
    profiles,
    activeProfile: profiles[0] ?? null,
  }
}
