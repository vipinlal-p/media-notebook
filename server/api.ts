import { Router, raw, type Request, type Response } from 'express'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import {
  authOf,
  clearSessionCookie,
  getAuth,
  loginUser,
  registerUser,
  requireAuth,
  setSessionCookie,
} from './auth.js'
import { UPLOAD_DIR, rowToTitle } from './db.js'
import type { CatalogResponse } from '../src/shared/types.js'

interface DbRow {
  [key: string]: string | number | bigint | null
}

const EXTENSIONS: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-matroska': '.mkv',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/svg+xml': '.svg',
  'application/pdf': '.pdf',
}

function mediaKind(mime: string): 'video' | 'image' | 'document' | null {
  if (mime.startsWith('video/')) return 'video'
  if (mime.startsWith('image/')) return 'image'
  if (mime === 'application/pdf') return 'document'
  return null
}

function probeDuration(file: string): number {
  try {
    const output = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file],
      { encoding: 'utf8', timeout: 10_000 },
    )
    const value = Number.parseFloat(output.trim())
    return Number.isFinite(value) ? value : 0
  } catch {
    return 0
  }
}

function makeThumbnail(file: string, output: string): boolean {
  try {
    execFileSync(
      'ffmpeg',
      ['-y', '-ss', '1', '-i', file, '-frames:v', '1', '-vf', 'scale=500:-1', '-q:v', '4', output],
      { stdio: 'ignore', timeout: 20_000 },
    )
    return existsSync(output)
  } catch {
    return false
  }
}

function formatDuration(seconds: number): string {
  if (seconds <= 0) return 'Short clip'
  const minutes = Math.max(1, Math.round(seconds / 60))
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`
}

function parseHeader(value: string | string[] | undefined, fallback = ''): string {
  const raw = Array.isArray(value) ? value[0] : value ?? fallback
  try {
    return decodeURIComponent(raw).trim()
  } catch {
    return raw.trim()
  }
}

export function createApiRouter(db: DatabaseSync): Router {
  const router = Router()
  mkdirSync(UPLOAD_DIR, { recursive: true })

  router.get('/session', (req, res) => {
    const auth = getAuth(db, req)
    if (!auth) {
      res.json({ user: null, profiles: [], activeProfile: null })
      return
    }
    res.json(auth)
  })

  router.post('/auth/signup', (req, res) => {
    const { email, password, name } = req.body ?? {}
    if (typeof email !== 'string' || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Enter a valid email and a password of at least 6 characters.' })
      return
    }
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase())) {
      res.status(409).json({ error: 'An account with that email already exists.' })
      return
    }
    const auth = registerUser(
      db,
      email,
      password,
      typeof name === 'string' && name.trim() ? name : 'Viewer',
    )
    if (!auth) {
      res.status(409).json({ error: 'Unable to create that account.' })
      return
    }
    setSessionCookie(res, auth.token)
    res.status(201).json(auth)
  })

  router.post('/auth/login', (req, res) => {
    const { email, password } = req.body ?? {}
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Email and password are required.' })
      return
    }
    const auth = loginUser(db, email, password)
    if (!auth) {
      res.status(401).json({ error: 'Incorrect email or password.' })
      return
    }
    setSessionCookie(res, auth.token)
    res.json(auth)
  })

  router.post('/auth/logout', (req, res) => {
    const token = req.headers.cookie
      ?.split(';')
      .map((part) => part.trim().split('='))
      .find(([key]) => key === 'nf_session')?.[1]
    if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(decodeURIComponent(token))
    clearSessionCookie(res)
    res.json({ ok: true })
  })

  router.use('/profiles', requireAuth.bind(null, db))
  router.use('/catalog', requireAuth.bind(null, db))
  router.use('/titles', requireAuth.bind(null, db))
  router.use('/my-list', requireAuth.bind(null, db))
  router.use('/progress', requireAuth.bind(null, db))
  router.use('/media', requireAuth.bind(null, db))

  router.post('/profiles/select', (req, res) => {
    const { profileId } = req.body ?? {}
    const auth = authOf(res)
    if (!auth.profiles.some((profile) => profile.id === profileId)) {
      res.status(404).json({ error: 'Profile not found.' })
      return
    }
    db.prepare('UPDATE sessions SET profile_id = ? WHERE token = ?').run(profileId, auth.token)
    res.json(getAuth(db, req))
  })

  router.post('/profiles', (req, res) => {
    const { name, avatar, kids } = req.body ?? {}
    const cleanName = typeof name === 'string' ? name.trim().slice(0, 24) : ''
    if (!cleanName) {
      res.status(400).json({ error: 'Give the profile a name.' })
      return
    }
    const auth = authOf(res)
    if (auth.profiles.length >= 5) {
      res.status(400).json({ error: 'You can create up to 5 profiles.' })
      return
    }
    const id = randomUUID()
    db.prepare(
      'INSERT INTO profiles (id, user_id, name, avatar, kids) VALUES (?, ?, ?, ?, ?)',
    ).run(id, auth.user.id, cleanName, typeof avatar === 'string' ? avatar : '#e50914', kids ? 1 : 0)
    res.status(201).json(getAuth(db, req))
  })

  router.patch('/profiles/:id', (req, res) => {
    const auth = authOf(res)
    const profile = auth.profiles.find((item) => item.id === req.params.id)
    if (!profile) {
      res.status(404).json({ error: 'Profile not found.' })
      return
    }
    const { name, avatar, kids } = req.body ?? {}
    db.prepare('UPDATE profiles SET name = ?, avatar = ?, kids = ? WHERE id = ?').run(
      typeof name === 'string' && name.trim() ? name.trim().slice(0, 24) : profile.name,
      typeof avatar === 'string' ? avatar : profile.avatar,
      kids === undefined ? Number(profile.kids) : kids ? 1 : 0,
      profile.id,
    )
    res.json(getAuth(db, req))
  })

  router.delete('/profiles/:id', (req, res) => {
    const auth = authOf(res)
    if (auth.profiles.length <= 1) {
      res.status(400).json({ error: 'Keep at least one profile.' })
      return
    }
    if (!auth.profiles.some((item) => item.id === req.params.id)) {
      res.status(404).json({ error: 'Profile not found.' })
      return
    }
    db.prepare('DELETE FROM profiles WHERE id = ?').run(req.params.id)
    db.prepare('UPDATE sessions SET profile_id = NULL WHERE profile_id = ?').run(req.params.id)
    res.json(getAuth(db, req))
  })

  router.get('/catalog', (_req, res) => {
    const auth = authOf(res)
    if (!auth.activeProfile) {
      res.status(400).json({ error: 'Select a profile first.' })
      return
    }
    const rows = (
      auth.activeProfile.kids
        ? db
            .prepare('SELECT * FROM titles WHERE kids = 1 ORDER BY featured DESC, added_at DESC')
            .all()
        : db
            .prepare(
              'SELECT * FROM titles WHERE owner_id IS NULL OR owner_id = ? ORDER BY featured DESC, added_at DESC',
            )
            .all(auth.user.id)
    ) as DbRow[]

    const myList = (
      db
        .prepare('SELECT title_id FROM watchlist WHERE profile_id = ?')
        .all(auth.activeProfile.id) as DbRow[]
    ).map((row) => String(row.title_id))

    const progress = (
      db
        .prepare('SELECT title_id, seconds, duration, updated_at FROM progress WHERE profile_id = ?')
        .all(auth.activeProfile.id) as DbRow[]
    ).map((row) => ({
      titleId: String(row.title_id),
      seconds: Number(row.seconds),
      duration: Number(row.duration),
      updatedAt: Number(row.updated_at),
    }))

    const response: CatalogResponse & { myList: string[]; progress: typeof progress } = {
      titles: rows.map(rowToTitle),
      profile: auth.activeProfile,
      myList,
      progress,
    }
    res.json(response)
  })

  router.get('/titles/:id', (req, res) => {
    const auth = authOf(res)
    const row = db.prepare('SELECT * FROM titles WHERE id = ?').get(req.params.id) as
      | DbRow
      | undefined
    const visible = row && (!auth.activeProfile?.kids || Number(row.kids) === 1) &&
      (row.owner_id === null || row.owner_id === auth.user.id)
    if (!visible) {
      res.status(404).json({ error: 'Title not found.' })
      return
    }
    res.json(rowToTitle(row))
  })

  router.post('/my-list/:id', (req, res) => {
    const auth = authOf(res)
    if (!auth.activeProfile) {
      res.status(400).json({ error: 'Select a profile first.' })
      return
    }
    const title = db.prepare('SELECT id FROM titles WHERE id = ?').get(req.params.id)
    if (!title) {
      res.status(404).json({ error: 'Title not found.' })
      return
    }
    db.prepare(
      'INSERT OR IGNORE INTO watchlist (profile_id, title_id, added_at) VALUES (?, ?, ?)',
    ).run(auth.activeProfile.id, req.params.id, Date.now())
    res.json({ ok: true })
  })

  router.delete('/my-list/:id', (req, res) => {
    const auth = authOf(res)
    if (!auth.activeProfile) {
      res.status(400).json({ error: 'Select a profile first.' })
      return
    }
    db.prepare('DELETE FROM watchlist WHERE profile_id = ? AND title_id = ?').run(
      auth.activeProfile.id,
      req.params.id,
    )
    res.json({ ok: true })
  })

  router.post('/progress/:id', (req, res) => {
    const auth = authOf(res)
    if (!auth.activeProfile) {
      res.status(400).json({ error: 'Select a profile first.' })
      return
    }
    const seconds = Number(req.body?.seconds)
    const duration = Number(req.body?.duration)
    if (!Number.isFinite(seconds) || !Number.isFinite(duration) || seconds < 0 || duration < 0) {
      res.status(400).json({ error: 'Invalid playback position.' })
      return
    }
    db.prepare(
      `INSERT INTO progress (profile_id, title_id, seconds, duration, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(profile_id, title_id) DO UPDATE SET
         seconds = excluded.seconds, duration = excluded.duration, updated_at = excluded.updated_at`,
    ).run(auth.activeProfile.id, req.params.id, seconds, duration, Date.now())
    res.json({ ok: true })
  })

  router.post(
    '/media/upload',
    raw({ type: () => true, limit: '250mb' }),
    (req: Request, res: Response) => {
      const auth = authOf(res)
      const body = req.body as Buffer
      if (!Buffer.isBuffer(body) || body.length === 0) {
        res.status(400).json({ error: 'Choose a file to upload.' })
        return
      }
      if (body.length > 250 * 1024 * 1024) {
        res.status(413).json({ error: 'Files must be under 250 MB.' })
        return
      }

      const mime = parseHeader(req.headers['x-content-type'], 'application/octet-stream')
      const kind = mediaKind(mime)
      const extension = EXTENSIONS[mime]
      if (!kind || !extension) {
        res.status(415).json({ error: 'Supported files: MP4, WebM, MOV, images and PDF.' })
        return
      }

      const id = randomUUID()
      const filename = `${id}${extension}`
      const filePath = path.join(UPLOAD_DIR, filename)
      writeFileSync(filePath, body)

      const requestedTitle = parseHeader(req.headers['x-title']) || 'Untitled'
      const title = requestedTitle.slice(0, 80)
      const genre = parseHeader(req.headers['x-genre'], 'Personal') || 'Personal'
      const kids = parseHeader(req.headers['x-kids']) === 'true'
      const seconds = kind === 'video' ? probeDuration(filePath) : 0

      let poster = `/assets/posters/default.svg`
      if (kind === 'image') poster = `/api/media/file/${id}`
      if (kind === 'video') {
        const thumb = path.join(UPLOAD_DIR, `${id}.jpg`)
        if (makeThumbnail(filePath, thumb)) poster = `/api/media/thumb/${id}`
      }

      db.prepare(
        `INSERT INTO titles
          (id, title, kind, year, rating, duration, genres, description, poster, backdrop, video,
           mime, featured, kids, owner_id, added_at, runtime_seconds)
         VALUES (?, ?, 'movie', ?, 'NR', ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`,
      ).run(
        id,
        title,
        new Date().getFullYear(),
        formatDuration(seconds),
        JSON.stringify([genre.slice(0, 24) || 'Personal']),
        `Personal upload · ${formatDuration(seconds)}. Only visible to your account.`,
        poster,
        poster,
        kind === 'image' ? null : `/api/media/file/${id}`,
        mime,
        kids ? 1 : 0,
        auth.user.id,
        Date.now(),
        seconds,
      )

      const row = db.prepare('SELECT * FROM titles WHERE id = ?').get(id) as DbRow
      res.status(201).json({ title: rowToTitle(row) })
    },
  )

  router.get('/media/file/:id', (req, res) => {
    const auth = authOf(res)
    const row = db.prepare('SELECT id, owner_id, mime FROM titles WHERE id = ?').get(req.params.id) as
      | DbRow
      | undefined
    if (!row || row.owner_id !== auth.user.id) {
      res.status(404).json({ error: 'File not found.' })
      return
    }
    const extension = EXTENSIONS[String(row.mime)]
    if (!extension) {
      res.status(415).json({ error: 'Unsupported file.' })
      return
    }
    const filePath = path.join(UPLOAD_DIR, `${req.params.id}${extension}`)
    if (!existsSync(filePath)) {
      res.status(404).json({ error: 'File not found.' })
      return
    }
    res.type(String(row.mime))
    res.sendFile(filePath)
  })

  router.get('/media/thumb/:id', (req, res) => {
    const auth = authOf(res)
    const row = db.prepare('SELECT owner_id FROM titles WHERE id = ?').get(req.params.id) as
      | DbRow
      | undefined
    if (!row || row.owner_id !== auth.user.id) {
      res.status(404).json({ error: 'Thumbnail not found.' })
      return
    }
    const thumb = path.join(UPLOAD_DIR, `${req.params.id}.jpg`)
    if (!existsSync(thumb)) {
      res.status(404).json({ error: 'Thumbnail not found.' })
      return
    }
    res.sendFile(thumb)
  })

  router.delete('/media/:id', (req, res) => {
    const auth = authOf(res)
    const row = db.prepare('SELECT owner_id, mime FROM titles WHERE id = ?').get(req.params.id) as
      | DbRow
      | undefined
    if (!row || row.owner_id !== auth.user.id) {
      res.status(404).json({ error: 'Upload not found.' })
      return
    }
    const extension = EXTENSIONS[String(row.mime)]
    const files = [
      extension ? path.join(UPLOAD_DIR, `${req.params.id}${extension}`) : null,
      path.join(UPLOAD_DIR, `${req.params.id}.jpg`),
    ].filter((file): file is string => file !== null)
    for (const file of files) if (existsSync(file)) unlinkSync(file)
    db.prepare('DELETE FROM titles WHERE id = ?').run(req.params.id)
    res.json({ ok: true })
  })

  return router
}
