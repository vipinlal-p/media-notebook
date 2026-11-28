import { DatabaseSync } from 'node:sqlite'
import { randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import path from 'node:path'
import { demoTitles } from '../src/shared/catalog-data.js'
import type { Profile, PublicUser, Title } from '../src/shared/types.js'

export const DATA_DIR = process.env.DATA_DIR ?? path.resolve(process.cwd(), 'data')
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')

export function hashPassword(password: string): string {
  const salt = randomUUID().replaceAll('-', '')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, expected] = stored.split(':')
  if (!salt || !expected) return false
  const actual = scryptSync(password, salt, 64)
  const expectedBuffer = Buffer.from(expected, 'hex')
  return actual.length === expectedBuffer.length && timingSafeEqual(actual, expectedBuffer)
}

interface DbRow {
  [key: string]: string | number | bigint | null
}

export function createDatabase(filename: string): DatabaseSync {
  const db = new DatabaseSync(filename)
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      avatar TEXT NOT NULL,
      kids INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      profile_id TEXT,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS titles (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      kind TEXT NOT NULL,
      year INTEGER NOT NULL,
      rating TEXT NOT NULL,
      duration TEXT NOT NULL,
      genres TEXT NOT NULL,
      description TEXT NOT NULL,
      poster TEXT NOT NULL,
      backdrop TEXT NOT NULL,
      video TEXT,
      mime TEXT NOT NULL DEFAULT 'video/mp4',
      featured INTEGER NOT NULL DEFAULT 0,
      kids INTEGER NOT NULL DEFAULT 0,
      owner_id TEXT,
      added_at INTEGER NOT NULL,
      runtime_seconds INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS watchlist (
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
      added_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, title_id)
    );

    CREATE TABLE IF NOT EXISTS progress (
      profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
      title_id TEXT NOT NULL REFERENCES titles(id) ON DELETE CASCADE,
      seconds REAL NOT NULL,
      duration REAL NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (profile_id, title_id)
    );

    CREATE INDEX IF NOT EXISTS idx_titles_owner ON titles(owner_id);
    CREATE INDEX IF NOT EXISTS idx_progress_profile ON progress(profile_id);
    CREATE INDEX IF NOT EXISTS idx_watchlist_profile ON watchlist(profile_id);
  `)
  seedDatabase(db)
  return db
}

function seedDatabase(db: DatabaseSync): void {
  const now = Date.now()

  const insertTitle = db.prepare(`
    INSERT OR IGNORE INTO titles
      (id, title, kind, year, rating, duration, genres, description, poster, backdrop, video,
       mime, featured, kids, owner_id, added_at, runtime_seconds)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'video/mp4', ?, ?, NULL, ?, ?)
  `)

  demoTitles.forEach((item, index) => {
    insertTitle.run(
      item.id,
      item.title,
      item.kind,
      item.year,
      item.rating,
      item.duration,
      JSON.stringify(item.genres),
      item.description,
      `/assets/posters/${item.id}.svg`,
      `/assets/backdrops/${item.id}.svg`,
      `/assets/clips/${item.clip}.mp4`,
      item.featured ? 1 : 0,
      item.kids ? 1 : 0,
      now - index * 86_400_000,
      22,
    )
  })

  const userCount = (db.prepare('SELECT COUNT(*) AS count FROM users').get() as DbRow).count as number
  if (userCount === 0) {
    const userId = randomUUID()
    db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
      userId,
      'demo@netflix.local',
      hashPassword('demo123'),
      now,
    )
    const mainProfileId = randomUUID()
    const kidsProfileId = randomUUID()
    const insertProfile = db.prepare(
      'INSERT INTO profiles (id, user_id, name, avatar, kids) VALUES (?, ?, ?, ?, ?)',
    )
    insertProfile.run(mainProfileId, userId, 'Vipin', '#e50914', 0)
    insertProfile.run(kidsProfileId, userId, 'Kids', '#2a9d8f', 1)

    const insertProgress = db.prepare(
      'INSERT INTO progress (profile_id, title_id, seconds, duration, updated_at) VALUES (?, ?, ?, ?, ?)',
    )
    insertProgress.run(mainProfileId, 'aurora-skies', 560, 1320, now - 3_600_000)
    insertProgress.run(mainProfileId, 'neon-district', 180, 1320, now - 86_400_000)
    insertProgress.run(mainProfileId, 'orbit-nine', 940, 1320, now - 172_800_000)

    const insertWatch = db.prepare(
      'INSERT INTO watchlist (profile_id, title_id, added_at) VALUES (?, ?, ?)',
    )
    for (const titleId of ['crimson-harbor', 'orbit-nine', 'the-last-signal', 'wild-card']) {
      insertWatch.run(mainProfileId, titleId, now)
    }
    insertWatch.run(kidsProfileId, 'little-cosmos', now)
  }
}

export function rowToTitle(row: DbRow): Title {
  return {
    id: String(row.id),
    title: String(row.title),
    kind: String(row.kind) as Title['kind'],
    year: Number(row.year),
    rating: String(row.rating),
    duration: String(row.duration),
    genres: JSON.parse(String(row.genres)) as string[],
    description: String(row.description),
    poster: String(row.poster),
    backdrop: String(row.backdrop),
    video: row.video === null ? null : String(row.video),
    mime: String(row.mime ?? 'video/mp4'),
    featured: Number(row.featured) === 1,
    kids: Number(row.kids) === 1,
    ownerId: row.owner_id === null ? null : String(row.owner_id),
    addedAt: Number(row.added_at),
    runtimeSeconds: Number(row.runtime_seconds),
  }
}

export function rowToProfile(row: DbRow): Profile {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    avatar: String(row.avatar),
    kids: Number(row.kids) === 1,
  }
}

export function rowToUser(row: DbRow): PublicUser {
  return { id: String(row.id), email: String(row.email) }
}
