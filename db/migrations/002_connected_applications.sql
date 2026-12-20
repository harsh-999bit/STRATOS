CREATE EXTENSION IF NOT EXISTS btree_gist;
-- statement-breakpoint
CREATE TABLE IF NOT EXISTS connected_applications (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- statement-breakpoint
CREATE TABLE IF NOT EXISTS application_metric_windows (
  application_id uuid NOT NULL REFERENCES connected_applications(id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL,
  window_end timestamptz NOT NULL CHECK (window_end > window_start),
  request_count bigint CHECK (request_count BETWEEN 0 AND 9007199254740991),
  error_count bigint CHECK (error_count BETWEEN 0 AND 9007199254740991),
  duration_sum_seconds double precision CHECK (duration_sum_seconds >= 0),
  duration_count bigint CHECK (duration_count BETWEEN 0 AND 9007199254740991),
  observed_seconds double precision CHECK (observed_seconds > 0),
  provenance jsonb NOT NULL,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (application_id, idempotency_key),
  CHECK (error_count IS NULL OR request_count IS NULL OR error_count <= request_count),
  CHECK (observed_seconds IS NULL OR observed_seconds <= extract(epoch FROM (window_end - window_start))),
  CHECK ((duration_sum_seconds IS NULL) = (duration_count IS NULL)),
  CHECK (duration_count IS NULL OR duration_count <> 0 OR duration_sum_seconds = 0),
  CHECK (request_count IS NOT NULL OR error_count IS NOT NULL OR duration_count IS NOT NULL),
  CHECK (window_end <= (date_trunc('hour', window_start AT TIME ZONE 'UTC') + interval '1 hour') AT TIME ZONE 'UTC')
);
-- statement-breakpoint
CREATE INDEX IF NOT EXISTS application_metric_windows_time_idx
  ON application_metric_windows (application_id, window_start, window_end);
-- statement-breakpoint
-- Also upgrades databases where the earlier version of 002 was already run.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'application_metric_windows'::regclass
      AND conname = 'application_metric_windows_duration_requests_check'
  ) THEN
    ALTER TABLE application_metric_windows
      ADD CONSTRAINT application_metric_windows_duration_requests_check
      CHECK (duration_count IS NULL OR request_count IS NULL OR duration_count <= request_count);
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'application_metric_windows'::regclass
      AND conname = 'application_metric_windows_no_overlap'
  ) THEN
    ALTER TABLE application_metric_windows
      ADD CONSTRAINT application_metric_windows_no_overlap
      EXCLUDE USING gist (
        application_id WITH =,
        tstzrange(window_start, window_end, '[)') WITH &&
      );
  END IF;
END;
$$;
