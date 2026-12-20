import { existsSync, readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file)
}
if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL before running the connections migration.')
  process.exit(1)
}
try {
  const sql = neon(process.env.DATABASE_URL)
  const migration = readFileSync(new URL('../db/migrations/002_connected_applications.sql', import.meta.url), 'utf8')
  const statements = migration.split('\n-- statement-breakpoint\n').map((statement) => statement.trim()).filter(Boolean)
  await sql.transaction(statements.map((statement) => sql.query(statement)))
  console.log('Connected applications schema initialized.')
} catch {
  console.error('Connections migration failed. Check the database connection and schema permissions.')
  process.exit(1)
}
