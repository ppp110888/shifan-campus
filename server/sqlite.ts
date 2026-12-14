import { DatabaseSync, type SQLInputValue } from 'node:sqlite'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { D1Database } from '@cloudflare/workers-types'

export function createSqliteBinding(path: string): D1Database {
  mkdirSync(dirname(path), { recursive: true })
  const db = new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;')
  db.exec('CREATE TABLE IF NOT EXISTS schema_migrations(name TEXT PRIMARY KEY)')
  function transaction<T>(run: () => T): T {
    db.exec('BEGIN IMMEDIATE')
    try {
      const result = run()
      db.exec('COMMIT')
      return result
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
  const migrations = new URL('../migrations/', import.meta.url)
  const applied = db.prepare('SELECT name FROM schema_migrations WHERE name = ?')
  const mark = db.prepare('INSERT INTO schema_migrations(name) VALUES (?)')
  for (const file of readdirSync(migrations).filter(name => name.endsWith('.sql')).sort()) {
    transaction(() => {
      if (applied.get(file)) return
      db.exec(readFileSync(new URL(file, migrations), 'utf8'))
      mark.run(file)
    })
  }

  class Statement {
    private readonly query: string
    private readonly args: SQLInputValue[]
    constructor(query: string, args: SQLInputValue[] = []) {
      this.query = query
      this.args = args
    }
    bind(...args: SQLInputValue[]) { return new Statement(this.query, args) }
    private execution() {
      const named = /\?\d/.test(this.query)
        ? Object.fromEntries(this.args.map((value, index) => ['?' + (index + 1), value]))
        : null
      return { statement: db.prepare(this.query), named }
    }
    async first() {
      const { statement, named } = this.execution()
      return (named ? statement.get(named) : statement.get(...this.args)) ?? null
    }
    async all() {
      const { statement, named } = this.execution()
      return { results: named ? statement.all(named) : statement.all(...this.args) }
    }
    runSync() {
      const { statement, named } = this.execution()
      const result = named ? statement.run(named) : statement.run(...this.args)
      return { meta: { changes: Number(result.changes) } }
    }
    async run() { return this.runSync() }
  }
  // Hono only uses prepare and batch and the statement methods above.
  return {
    prepare: (query: string) => new Statement(query),
    batch: async (statements: Statement[]) => transaction(() => statements.map(statement => statement.runSync())),
  } as unknown as D1Database
}
