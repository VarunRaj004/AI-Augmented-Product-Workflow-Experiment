import { randomUUID } from "crypto";
import { Router } from "express";
import { z } from "zod";
import { getLlmProvider } from "../llm/index.js";
import { requireApiKey } from "../middleware/apiKey.middleware.js";
import { createRunRateLimit } from "../middleware/rateLimit.middleware.js";
import { findRunById, listRuns } from "../models/workflowRuns.repo.js";
import { runWorkflow } from "../pipeline/orchestrator.js";
import { stringParam } from "../utils/requestParams.js";

// A factory, not a module-level router — see createRunRateLimit's comment.
export function createWorkflowsRouter() {
  const workflowsRouter = Router();

  const createRunSchema = z.object({ idea: z.string().min(3).max(500) });

  workflowsRouter.post("/", createRunRateLimit(), requireApiKey, async (req, res) => {
    const parsed = createRunSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const providerName = process.env.LLM_PROVIDER ?? "mock";
    let llm;
    try {
      llm = getLlmProvider();
    } catch (err) {
      res.status(503).json({ error: err instanceof Error ? err.message : "LLM provider unavailable" });
      return;
    }

    const id = randomUUID();
    try {
      await runWorkflow(id, llm, parsed.data.idea, providerName);
    } catch {
      // runWorkflow already persisted which stage failed and why — the
      // run record below carries that, so there's nothing more to do here
      // than let the response below reflect it.
    }

    const run = await findRunById(id);
    res.status(run?.status === "failed" ? 502 : 201).json(run);
  });

  const listQuerySchema = z.object({
    limit: z.coerce.number().int().positive().max(50).optional(),
    cursor: z.string().uuid().optional(),
  });

  workflowsRouter.get("/", async (req, res) => {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const page = await listRuns(parsed.data.limit ?? 20, parsed.data.cursor);
    res.json(page);
  });

  workflowsRouter.get("/:id", async (req, res) => {
    const run = await findRunById(stringParam(req, "id"));
    if (!run) {
      res.status(404).json({ error: "Run not found" });
      return;
    }
    res.json(run);
  });

  return workflowsRouter;
}
