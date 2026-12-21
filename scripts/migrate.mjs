import { existsSync, readFileSync } from 'node:fs'
import { neon } from '@neondatabase/serverless'

for (const file of ['.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file)
}

if (!process.env.DATABASE_URL) {
  console.error('Set DATABASE_URL before initializing the database.')
  process.exit(1)
}

const migrations = [
  '001_scenarios.sql',
  '002_connected_applications.sql',
  '003_user_ownership.sql',
]

try {
  const sql = neon(process.env.DATABASE_URL)
  for (const migration of migrations) {
    const contents = readFileSync(new URL(`../db/migrations/${migration}`, import.meta.url), 'utf8')
    const statements = contents.split('\n-- statement-breakpoint\n').map((part) => part.trim()).filter(Boolean)
    await sql.transaction(statements.map((statement) => sql.query(statement)))
    console.log(`Applied ${migration}`)
  }
} catch {
  console.error('Database initialization failed. Check DATABASE_URL, permissions and migration prerequisites.')
  process.exit(1)
}
