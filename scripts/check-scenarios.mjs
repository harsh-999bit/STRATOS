import { neon } from '@neondatabase/serverless'

// Read-only. Run with DATABASE_URL in the environment.
const url = process.env.DATABASE_URL?.trim()
if (!url) {
  console.error('DATABASE_URL is missing.')
  process.exit(1)
}

try {
  const parsed = new URL(url)
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol) || !parsed.hostname || !parsed.pathname.slice(1))
    throw new Error('Invalid URL')
  const sql = neon(url)
  await sql.query('SELECT id, name, created_at, summary, snapshot, owner_id, is_public FROM scenarios WHERE owner_id IS NULL OR is_public = true ORDER BY created_at DESC, id DESC LIMIT 0')
  const privileges = await sql.query(
    "SELECT has_table_privilege('scenarios', 'INSERT') AS can_insert, has_table_privilege('scenarios', 'DELETE') AS can_delete",
  )
  const tables = await sql.query(
    'SELECT to_regclass($1) IS NOT NULL AS scenarios, to_regclass($2) IS NOT NULL AS connected_applications, to_regclass($3) IS NOT NULL AS application_metric_windows',
    ['scenarios', 'connected_applications', 'application_metric_windows'],
  )
  console.log(JSON.stringify({ scenarioRead: true, privileges: privileges[0], tables: tables[0] }))
  if (!privileges[0]?.can_insert || !privileges[0]?.can_delete || Object.values(tables[0]).some((exists) => !exists))
    process.exitCode = 1
} catch (error) {
  const knownCodes = new Set(['42P01', '42703', '42501', '28P01', '28000', '3D000', '08001', '08006', '53300', '57P01'])
  const code = typeof error?.code === 'string' && knownCodes.has(error.code) ? error.code : 'unavailable'
  console.error('Scenario database check failed. Safe code:', code)
  process.exitCode = 1
}
