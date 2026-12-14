import type { D1Database } from '@cloudflare/workers-types'
import { Hono } from 'hono'
import { secureHeaders } from 'hono/secure-headers'
import { bodyLimit } from 'hono/body-limit'
import { claimSchema, filterSchema, keySchema, postSchema, transitionSchema, type Notice } from '../shared/model.ts'

type Bindings = { DB: D1Database }
const app = new Hono<{ Bindings: Bindings }>()
const fields = 'id, kind, category, title, location, event_date AS eventDate, description, status, created_at AS createdAt, photo'
const badInput = { error: '请核对填写内容和字数。' }

async function hashKey(key: string) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key))
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
}

app.use('/api/*', secureHeaders(), bodyLimit({ maxSize: 8192 }))
app.use('/api/*', async (c, next) => {
  await next()
  c.header('Cache-Control', 'no-store')
})
app.get('/api/health', async c => {
  await c.env.DB.prepare('SELECT 1').first()
  return c.json({ ok: true })
})
app.get('/api/notices', async c => {
  const filters = filterSchema.safeParse(c.req.query())
  if (!filters.success) return c.json(badInput, 400)
  const { q, kind, status, category } = filters.data
  const records = await c.env.DB.prepare(
    'SELECT ' + fields + ' FROM notices WHERE (?1 IS NULL OR kind = ?1) AND (?2 IS NULL OR status = ?2) AND (?3 IS NULL OR category = ?3) AND (?4 IS NULL OR instr(lower(title || location || description), lower(?4)) > 0) ORDER BY event_date DESC, created_at DESC, id DESC LIMIT 100'
  ).bind(kind ?? null, status ?? null, category ?? null, q || null).all<Notice>()
  return c.json(records.results)
})
app.get('/api/notices/:id', async c => {
  const item = await c.env.DB.prepare('SELECT ' + fields + ' FROM notices WHERE id = ?').bind(c.req.param('id')).first<Notice>()
  return item ? c.json(item) : c.json({ error: '该公告不存在。' }, 404)
})
app.post('/api/notices', async c => {
  const body = postSchema.safeParse(await c.req.json<unknown>().catch(() => null))
  if (!body.success) return c.json(badInput, 400)
  const { kind, category, title, location, eventDate, description } = body.data
  const id = crypto.randomUUID()
  const key = crypto.randomUUID()
  await c.env.DB.prepare('INSERT INTO notices (id, kind, category, title, location, event_date, description, created_at, owner_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, kind, category, title, location, eventDate, description, new Date().toISOString(), await hashKey(key)).run()
  return c.json({ id, title, key }, 201)
})
app.post('/api/notices/:id/claims', async c => {
  const body = claimSchema.safeParse(await c.req.json<unknown>().catch(() => null))
  if (!body.success) return c.json(badInput, 400)
  const id = c.req.param('id')
  const [result] = await c.env.DB.batch([
    c.env.DB.prepare("INSERT INTO claims (id, notice_id, note, created_at) SELECT ?, id, ?, ? FROM notices WHERE id = ? AND status = 'open'")
      .bind(crypto.randomUUID(), body.data.note, new Date().toISOString(), id),
    c.env.DB.prepare("UPDATE notices SET status = 'pending' WHERE id = ? AND status = 'open'").bind(id),
  ])
  if (!result.meta.changes) return c.json({ error: '该公告当前无法接收登记，请刷新后查看。' }, 409)
  return c.json({ status: 'pending' }, 201)
})
app.post('/api/notices/:id/manage', async c => {
  const body = keySchema.safeParse(await c.req.json<unknown>().catch(() => null))
  if (!body.success) return c.json(badInput, 400)
  const item = await c.env.DB.prepare('SELECT id, status FROM notices WHERE id = ? AND owner_hash = ?')
    .bind(c.req.param('id'), await hashKey(body.data.key)).first<Pick<Notice, 'id' | 'status'>>()
  if (!item) return c.json({ error: '管理码不正确。' }, 403)
  const claim = item.status === 'pending' ? await c.env.DB.prepare('SELECT note FROM claims WHERE notice_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1')
    .bind(item.id).first<{ note: string }>() : null
  return c.json({ status: item.status, note: claim?.note ?? null })
})
app.post('/api/notices/:id/transition', async c => {
  const body = transitionSchema.safeParse(await c.req.json<unknown>().catch(() => null))
  if (!body.success) return c.json(badInput, 400)
  const result = await c.env.DB.prepare("UPDATE notices SET status = ? WHERE id = ? AND owner_hash = ? AND status = 'pending'")
    .bind(body.data.status, c.req.param('id'), await hashKey(body.data.key)).run()
  if (!result.meta.changes) return c.json({ error: '管理码或当前状态不允许此操作。' }, 409)
  return c.json({ status: body.data.status })
})
app.notFound(c => c.json({ error: '接口不存在。' }, 404))
app.onError((error, c) => {
  console.error(error)
  return c.json({ error: '服务暂时不可用，请重试。' }, 500)
})

export default app
