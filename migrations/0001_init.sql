CREATE TABLE workflow_runs (
  id UUID PRIMARY KEY,
  idea TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed')),
  provider TEXT NOT NULL,
  -- Each stage's structured output, stored as it was produced. NULL until
  -- that stage runs; stays NULL forever if an earlier stage failed first.
  ideation JSONB,
  prd JSONB,
  tasks JSONB,
  failed_stage TEXT,
  error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX workflow_runs_created_at_idx ON workflow_runs (created_at DESC);
