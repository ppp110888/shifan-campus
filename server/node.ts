import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import app from './app.ts'
import { createSqliteBinding } from './sqlite.ts'

const db = createSqliteBinding(process.env.SQLITE_PATH ?? 'data/shifan-campus.sqlite')
const web = new Hono()
web.all('/api/*', c => app.fetch(c.req.raw, { DB: db }))
web.get('/assets/*', serveStatic({ root: './dist' }))
web.get('/', serveStatic({ path: './dist/index.html' }))
serve({ fetch: web.fetch, hostname: '0.0.0.0', port: Number(process.env.PORT ?? 7860) })
