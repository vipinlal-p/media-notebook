import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { createDatabase, DATA_DIR } from './db.js'

mkdirSync(DATA_DIR, { recursive: true })
const db = createDatabase(path.join(DATA_DIR, 'app.db'))
const titles = db.prepare('SELECT COUNT(*) AS count FROM titles').get() as { count: number }
const users = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
console.log(`Seeded ${titles.count} titles and ${users.count} account(s).`)
console.log('Demo login: demo@netflix.local / demo123')
