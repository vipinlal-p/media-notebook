import express, { type ErrorRequestHandler } from 'express'
import { existsSync } from 'node:fs'
import path from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { createApiRouter } from './api.js'

export function createApp(db: DatabaseSync) {
  const app = express()
  app.disable('x-powered-by')
  app.use(express.json({ limit: '1mb' }))
  app.use('/api', createApiRouter(db))

  const distDir = process.env.WEB_DIST ?? path.resolve(process.cwd(), 'dist')
  if (existsSync(path.join(distDir, 'index.html'))) {
    app.use(express.static(distDir, { maxAge: '1h' }))
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'))
    })
  }

  const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
    console.error('[api]', error)
    if (res.headersSent) return
    const status = typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status: unknown }).status)
      : 500
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: 'Request failed.' })
  }
  app.use(errorHandler)

  return app
}
