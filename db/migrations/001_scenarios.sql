CREATE TABLE IF NOT EXISTS scenarios (
  id uuid PRIMARY KEY,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  summary jsonb NOT NULL,
  snapshot jsonb NOT NULL
);
-- statement-breakpoint

CREATE INDEX IF NOT EXISTS scenarios_created_at_idx
  ON scenarios (created_at DESC, id DESC);
