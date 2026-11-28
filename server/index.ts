import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { createApp } from './app.js'
import { createDatabase, DATA_DIR } from './db.js'

mkdirSync(DATA_DIR, { recursive: true })
const dbPath = process.env.DB_PATH ?? path.join(DATA_DIR, 'app.db')
const db = createDatabase(dbPath)
const port = Number(process.env.PORT ?? 3001)

createApp(db).listen(port, '0.0.0.0', () => {
  console.log(`Netflix clone API listening on http://localhost:${port}`)
  console.log(`Database: ${dbPath}`)
})
