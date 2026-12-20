const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { randomUUID } = require('node:crypto')
const { spawnSync } = require('node:child_process')

// Opt in only with a disposable PostgreSQL database and psql installed.
// All schema changes and sample rows are rolled back, including on disconnect.
test('PostgreSQL migration is repeatable and enforces window constraints', {
  skip: !process.env.STRATOS_TEST_POSTGRES_URL,
}, () => {
  const schema = 'stratos_test_' + randomUUID().replaceAll('-', '')
  const migration = readFileSync(require.resolve('../db/migrations/002_connected_applications.sql'), 'utf8')
  const sql = [
    'BEGIN;',
    'CREATE SCHEMA ' + schema + ';',
    'SET LOCAL search_path TO ' + schema + ', public;',
    migration,
    migration,
    `INSERT INTO connected_applications (id, name) VALUES
      ('123e4567-e89b-42d3-a456-426614174000', 'First'),
      ('123e4567-e89b-42d3-a456-426614174001', 'Second');`,
    `INSERT INTO application_metric_windows
      (application_id, window_start, window_end, request_count, duration_count, duration_sum_seconds, provenance, idempotency_key)
      VALUES ('123e4567-e89b-42d3-a456-426614174000', '2026-01-01 10:00Z', '2026-01-01 10:30Z', 1, 1, 0.1, '{}', 'first');`,
    `DO $$
      DECLARE inserted integer;
      BEGIN
        WITH result AS (
          INSERT INTO application_metric_windows
            (application_id, window_start, window_end, request_count, duration_count, duration_sum_seconds, provenance, idempotency_key)
          VALUES ('123e4567-e89b-42d3-a456-426614174000', '2026-01-01 10:00Z', '2026-01-01 10:30Z', 1, 1, 0.1, '{}', 'first'),
                 ('123e4567-e89b-42d3-a456-426614174000', '2026-01-01 10:15Z', '2026-01-01 10:45Z', 1, 1, 0.1, '{}', 'overlap'),
                 ('123e4567-e89b-42d3-a456-426614174000', '2026-01-01 10:30Z', '2026-01-01 11:00Z', 1, 1, 0.1, '{}', 'adjacent'),
                 ('123e4567-e89b-42d3-a456-426614174001', '2026-01-01 10:00Z', '2026-01-01 10:30Z', 1, 1, 0.1, '{}', 'other')
          ON CONFLICT DO NOTHING RETURNING 1
        ) SELECT count(*) INTO inserted FROM result;
        IF inserted <> 2 THEN RAISE EXCEPTION 'Unexpected accepted window count'; END IF;
        BEGIN
          INSERT INTO application_metric_windows
            (application_id, window_start, window_end, request_count, duration_count, duration_sum_seconds, provenance, idempotency_key)
          VALUES ('123e4567-e89b-42d3-a456-426614174000', '2026-01-01 11:00Z', '2026-01-01 11:30Z', 0, 1, 0.1, '{}', 'invalid');
          RAISE EXCEPTION 'Expected duration constraint violation';
        EXCEPTION WHEN check_violation THEN NULL;
        END;
      END;
    $$;`,
    'ROLLBACK;',
  ].join('\n')
  const result = spawnSync('psql', ['--no-psqlrc', '--quiet', '--set=ON_ERROR_STOP=1', '--dbname=' + process.env.STRATOS_TEST_POSTGRES_URL], {
    input: sql, encoding: 'utf8', maxBuffer: 1024 * 1024,
  })
  assert.equal(result.status, 0, 'Disposable PostgreSQL check failed; verify psql and test database permissions.')
})
