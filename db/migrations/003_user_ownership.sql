ALTER TABLE scenarios
  ADD COLUMN IF NOT EXISTS owner_id text,
  ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT false;
-- statement-breakpoint

ALTER TABLE connected_applications
  ADD COLUMN IF NOT EXISTS owner_id text;
-- statement-breakpoint

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'scenarios'::regclass AND conname = 'scenarios_owner_id_nonempty'
  ) THEN
    ALTER TABLE scenarios
      ADD CONSTRAINT scenarios_owner_id_nonempty
      CHECK (owner_id IS NULL OR length(trim(owner_id)) > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'connected_applications'::regclass AND conname = 'connected_applications_owner_id_nonempty'
  ) THEN
    ALTER TABLE connected_applications
      ADD CONSTRAINT connected_applications_owner_id_nonempty
      CHECK (owner_id IS NULL OR length(trim(owner_id)) > 0);
  END IF;
END $$;
-- statement-breakpoint

CREATE INDEX IF NOT EXISTS scenarios_owner_created_idx
  ON scenarios (owner_id, created_at DESC, id DESC)
  WHERE owner_id IS NOT NULL;
-- statement-breakpoint

CREATE INDEX IF NOT EXISTS scenarios_public_idx
  ON scenarios (id)
  WHERE is_public = true;
-- statement-breakpoint

CREATE INDEX IF NOT EXISTS connected_applications_owner_created_idx
  ON connected_applications (owner_id, created_at DESC, id DESC)
  WHERE owner_id IS NOT NULL;
