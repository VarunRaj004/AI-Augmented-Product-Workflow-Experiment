import { getPool } from "../db/pool.js";

export interface WorkflowRun {
  id: string;
  idea: string;
  status: "running" | "completed" | "failed";
  provider: string;
  ideation: unknown | null;
  prd: unknown | null;
  tasks: unknown | null;
  failedStage: string | null;
  error: string | null;
  createdAt: string;
  completedAt: string | null;
}

interface Row {
  id: string;
  idea: string;
  status: string;
  provider: string;
  ideation: unknown | null;
  prd: unknown | null;
  tasks: unknown | null;
  failed_stage: string | null;
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

function toRun(row: Row): WorkflowRun {
  return {
    id: row.id,
    idea: row.idea,
    status: row.status as WorkflowRun["status"],
    provider: row.provider,
    ideation: row.ideation,
    prd: row.prd,
    tasks: row.tasks,
    failedStage: row.failed_stage,
    error: row.error,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  };
}

export async function createRun(params: { id: string; idea: string; provider: string }): Promise<void> {
  await getPool().query(`INSERT INTO workflow_runs (id, idea, status, provider) VALUES ($1, $2, 'running', $3)`, [
    params.id,
    params.idea,
    params.provider,
  ]);
}

export async function setIdeation(id: string, ideation: unknown): Promise<void> {
  await getPool().query(`UPDATE workflow_runs SET ideation = $2 WHERE id = $1`, [id, ideation]);
}

export async function setPrd(id: string, prd: unknown): Promise<void> {
  await getPool().query(`UPDATE workflow_runs SET prd = $2 WHERE id = $1`, [id, prd]);
}

export async function setTasksAndComplete(id: string, tasks: unknown): Promise<void> {
  await getPool().query(
    `UPDATE workflow_runs SET tasks = $2, status = 'completed', completed_at = now() WHERE id = $1`,
    [id, tasks]
  );
}

export async function setFailed(id: string, failedStage: string, error: string): Promise<void> {
  await getPool().query(`UPDATE workflow_runs SET status = 'failed', failed_stage = $2, error = $3 WHERE id = $1`, [
    id,
    failedStage,
    error,
  ]);
}

export async function findRunById(id: string): Promise<WorkflowRun | null> {
  const { rows } = await getPool().query<Row>(`SELECT * FROM workflow_runs WHERE id = $1`, [id]);
  return rows[0] ? toRun(rows[0]) : null;
}

export interface RunsPage {
  items: WorkflowRun[];
  nextCursor: string | null;
}

// Keyset pagination on (created_at, id) rather than OFFSET: stable even if
// new runs are inserted between page fetches, and cheap at any depth.
export async function listRuns(limit: number, cursor?: string): Promise<RunsPage> {
  const { rows } = await getPool().query<Row>(
    cursor
      ? `SELECT * FROM workflow_runs
         WHERE created_at < (SELECT created_at FROM workflow_runs WHERE id = $2)
         ORDER BY created_at DESC LIMIT $1`
      : `SELECT * FROM workflow_runs ORDER BY created_at DESC LIMIT $1`,
    cursor ? [limit + 1, cursor] : [limit + 1]
  );
  const hasMore = rows.length > limit;
  const items = rows.slice(0, limit).map(toRun);
  return { items, nextCursor: hasMore ? items[items.length - 1].id : null };
}
