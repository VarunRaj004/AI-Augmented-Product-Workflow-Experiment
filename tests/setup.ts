import { beforeEach } from "vitest";
import { getPool } from "../src/db/pool.js";

process.env.DATABASE_URL ??= "postgres://postgres:postgres@localhost:5435/ai_workflow_test";
process.env.API_KEY ??= "test-api-key";
process.env.LLM_PROVIDER ??= "mock";

// Each test starts from an empty table, not whatever a previous test left.
beforeEach(async () => {
  await getPool().query("TRUNCATE TABLE workflow_runs RESTART IDENTITY CASCADE");
});
