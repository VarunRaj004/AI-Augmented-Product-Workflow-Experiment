# AI Product Workflow

[![CI](https://github.com/VarunRaj004/AI-Augmented-Product-Workflow-Experiment/actions/workflows/ci.yml/badge.svg)](https://github.com/VarunRaj004/AI-Augmented-Product-Workflow-Experiment/actions/workflows/ci.yml)

Turns a one-line product idea into ideation, a PRD, and a task breakdown — a small chained LLM pipeline, built around a pluggable provider so it runs (and is fully testable) with zero API cost by default.

```
idea → ideation (problem, users, user stories, feature ideas)
     → PRD (goals, non-goals, success metrics, risks)
     → tasks (titled, estimated, prioritized tickets)
```

Each stage calls an `LlmProvider` for a **structured, schema-validated** response — not prose parsed with regex. Two implementations exist:

- **`mock`** (default) — deterministic, template-based, built from the actual idea text. No network call, no cost, used by all the automated tests.
- **`claude`** — calls the real Anthropic API, using tool-use to force a response that actually matches the Zod schema. Needs `ANTHROPIC_API_KEY`.

Swap between them with the `LLM_PROVIDER` env var — nothing else in the pipeline code changes.

## API

| Method | Path              | Auth        | Description |
|--------|-------------------|-------------|--------------|
| POST   | `/workflows`       | `X-API-Key` | Run the pipeline on a new idea |
| GET    | `/workflows`       | —           | List past runs (cursor-paginated) |
| GET    | `/workflows/:id`   | —           | Get one run's full detail |
| GET    | `/health`          | —           | Liveness probe |
| GET    | `/ready`           | —           | Readiness probe |
| GET    | `/docs`            | —           | Swagger UI |

Starting a run is the one API-key-gated, rate-limited action — it's the one that costs money when `LLM_PROVIDER=claude`. If a stage fails partway through, the run record still has every stage that *did* complete, plus which stage failed and why.

## Local development

```bash
cp .env.example .env
docker compose up -d postgres
npm install
npm run dev
```

The dev server runs migrations automatically on startup. Visit `http://localhost:4200/docs` for the API docs.

### Trying it with a real idea

```bash
curl -X POST http://localhost:4200/workflows \
  -H "X-API-Key: dev-local-api-key" -H "Content-Type: application/json" \
  -d '{"idea":"a tool that tracks houseplant watering schedules"}'
```

### Using the real Claude provider instead of the mock

```bash
export LLM_PROVIDER=claude
export ANTHROPIC_API_KEY=sk-ant-...
npm run dev
```

## Tests

```bash
docker compose up -d postgres   # also creates the ai_workflow_test database
npm test
```

Every test runs against the mock provider — zero API cost, zero network, fully deterministic — including the orchestrator test that forces a mid-pipeline failure to verify partial progress is persisted correctly.

## Docker

```bash
docker compose up -d --build
```

Runs the full stack (Postgres + the service, mock provider by default) locally.
