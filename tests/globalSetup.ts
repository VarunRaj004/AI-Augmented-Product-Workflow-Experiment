// Runs once, in its own process, before any test file. Setting
// DATABASE_URL here (not in setupFiles) is what keeps `npm test` off the
// dev database by default — see docker/init-test-db.sh for the matching
// ai_workflow_test database.
process.env.DATABASE_URL ??= "postgres://postgres:postgres@localhost:5435/ai_workflow_test";
process.env.API_KEY ??= "test-api-key";
process.env.LLM_PROVIDER ??= "mock";

export async function setup() {
  const { runMigrations } = await import("../src/db/migrate.js");
  const { closePool } = await import("../src/db/pool.js");
  await runMigrations();
  await closePool();
}
